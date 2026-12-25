import { Server as HttpServer } from 'http';

import { Server, Socket } from 'socket.io';

import {
  IRealtimePublisher,
  RealtimePublication,
} from '@apps/backend/realtime/contracts/IRealtimePublisher';
import { IServerToClientEvents } from '@apps/backend/realtime/contracts/IServerToClientEvents';
import { ISocketAuthenticator } from '@apps/backend/realtime/contracts/ISocketAuthenticator';
import { ISocketData } from '@apps/backend/realtime/contracts/ISocketData';
import { SubscribeAck } from '@apps/backend/realtime/contracts/ISubscribeFailure';
import { RealtimeRooms } from '@apps/backend/realtime/RealtimeRooms';

import { ILogger } from '@shared/domain/Logger';
import { UnauthorizedError } from '@shared/infrastructure/errors/UnauthorizedError';

interface ISubscribeInstancePayload {
  type: 'instance';
  instanceId: string;
}

interface ISubscribeCampaignPayload {
  type: 'campaign';
  campaignId: string;
}

type SubscribePayload = ISubscribeInstancePayload | ISubscribeCampaignPayload;

// eslint-disable-next-line
interface IAuthenticatedSocket extends Socket<
  IClientToServerEvents,
  IServerToClientEvents,
  InterServerEvents,
  ISocketData
> {}

interface IClientToServerEvents {
  subscribe: (payload: SubscribePayload, ack?: SubscribeAck) => void;

  unsubscribe: (payload: SubscribePayload, ack?: SubscribeAck) => void;
}

// eslint-disable-next-line
interface InterServerEvents {}

export class SocketGateway implements IRealtimePublisher {
  private _io: Server<IClientToServerEvents, IServerToClientEvents, InterServerEvents, ISocketData>;

  private _initialized = false;

  private readonly _allowedOrigins: ReadonlySet<string>;

  private readonly _subscribeWindowMs = 60_000;

  private readonly _maxSubscriptionsPerWindow = 30;

  private readonly _maxRoomsPerSocket = 20;

  private readonly _subscribeCounters = new Map<
    string,
    {
      count: number;
      resetAt: number;
    }
  >();

  private readonly _roomQueues = new WeakMap<IAuthenticatedSocket, Map<string, Promise<void>>>();

  private readonly _maxRateLimitEntries = 10_000;

  constructor(
    server: HttpServer,
    private readonly authenticator: ISocketAuthenticator,
    // private readonly authorization: IRealtimeAuthorization,
    private readonly logger: ILogger,
    allowedOrigins: readonly string[]
  ) {
    this._allowedOrigins = new Set(allowedOrigins.map((origin) => origin.trim()).filter(Boolean));

    this._io = new Server<
      IClientToServerEvents,
      IServerToClientEvents,
      InterServerEvents,
      ISocketData
    >(server, {
      cors: {
        origin: [...this._allowedOrigins],
        methods: ['GET'],
        credentials: true,
      },
      allowRequest: (req, callback) => {
        const origin = req.headers.origin;

        if (!origin) {
          callback(null, true);
          return;
        }
        const allowed = this._allowedOrigins.has(origin);

        if (!allowed) {
          this.logger.warn('Reject Socket connection');
        }

        callback(null, allowed);
      },
      maxHttpBufferSize: 64 * 1024,
      perMessageDeflate: false,
      serveClient: false,
      transports: ['websocket', 'polling'],
    });
  }

  init(): void {
    if (this._initialized) return;

    this._initialized = true;

    this.registerAuthenticationMiddleware();
    this.registerConnectionHandler();

    this.logger.info('Socket.IO gateway initialized');
  }

  private registerAuthenticationMiddleware(): void {
    this._io.use(async (socket, next) => {
      try {
        const token = this.extractToken(socket);

        if (!token) {
          this.logger.warn(`Socket authentication failed: missing token`);

          next(new UnauthorizedError('Unauthorized'));
          return;
        }

        const user = await this.authenticator.authenticate(token);

        socket.data.user = user;
        socket.data.connectedAt = Date.now();
        socket.data.subscriptions = new Set<string>();
        socket.data.pendingSubscriptions = new Set<string>();

        next();
      } catch (error) {
        this.logger.warn(`Socket authentication failed`, error);

        next(new UnauthorizedError('Unauthorized'));
      }
    });
  }

  private extractToken(socket: Socket): string | null {
    const authToken = socket.handshake.auth?.token;

    if (typeof authToken === 'string' && authToken.length > 0 && authToken.length <= 4096) {
      return authToken;
    }

    const authorizationHeader = socket.handshake.headers.authorization;

    if (typeof authorizationHeader === 'string' && authorizationHeader.startsWith('Bearer ')) {
      const token = authorizationHeader.slice(7).trim();

      if (token.length > 0 && token.length <= 4096) {
        return token;
      }
    }

    return null;
  }

  private registerConnectionHandler(): void {
    this._io.on('connection', (socket: IAuthenticatedSocket) => {
      const user = socket.data.user;

      this.logger.info(`Socket connected: socketId=${socket.id} userId=${user.userId}`);

      socket.on('subscribe', (payload, ack) => {
        void this.handleSubscribe(socket, payload, ack);
      });

      socket.on('disconnect', (reason) => {
        this.handleDisconnect(socket, reason);
      });

      socket.on('unsubscribe', (payload, ack) => {
        void this.handleUnsubscribe(socket, payload, ack);
      });
    });
  }

  // eslint-disable-next-line
  private async handleSubscribe(
    socket: IAuthenticatedSocket,
    payload: unknown,
    ack?: SubscribeAck
  ): Promise<void> {
    if (!this.consumeSubscribeRateLimit(socket)) {
      ack?.({
        success: false,
        error: 'RATE_LIMITED',
      });
      return;
    }

    if (!this.isValidSubscribePayload(payload)) {
      ack?.({
        success: false,
        error: 'INVALID_PAYLOAD',
      });
      return;
    }

    const room =
      payload.type === 'instance'
        ? this.instanceRoom(payload.instanceId)
        : this.campaignRoom(payload.campaignId);

    try {
      await this.serializeRoomOperation(socket, room, async () => {
        if (!socket.connected) return;

        if (socket.data.subscriptions.has(room)) {
          ack?.({
            success: true,
            room,
          });
          return;
        }

        if (socket.data.subscriptions.size >= this._maxRoomsPerSocket) {
          ack?.({
            success: false,
            error: 'ROOM_LIMIT_REACHED',
          });
          return;
        }

        socket.data.pendingSubscriptions.add(room);

        try {
          const user = socket.data.user;

          const authorized =
            payload.type === 'instance'
              ? false // await this.authorization.canSubscribeToInstance(user, payload.instanceId)
              : false; // await this.authorization.canSubscribeToCampaign(user, payload.campaignId);

          if (!authorized) {
            this.logger.warn(`Unauthorized subscription: userId=${user.userId} room=${room}`);

            ack?.({
              success: false,
              error: 'FORBIDDEN',
            });
            return;
          }

          if (!socket.connected) return;

          await socket.join(room);

          socket.data.subscriptions.add(room);

          ack?.({
            success: true,
            room,
          });
        } finally {
          socket.data.pendingSubscriptions.delete(room);
        }
      });
    } catch (error) {
      this.logger.error('Socket subscription failed', error);

      ack?.({
        success: false,
        error: 'INTERNAL_ERROR',
      });
    }
  }

  private async handleUnsubscribe(
    socket: IAuthenticatedSocket,
    payload: unknown,
    ack?: SubscribeAck
  ): Promise<void> {
    if (!this.isValidSubscribePayload(payload)) {
      ack?.({
        success: false,
        error: 'INVALID_PAYLOAD',
      });
      return;
    }

    const room =
      payload.type === 'instance'
        ? this.instanceRoom(payload.instanceId)
        : this.campaignRoom(payload.campaignId);

    try {
      await this.serializeRoomOperation(socket, room, async () => {
        await socket.leave(room);

        socket.data.subscriptions.delete(room);

        ack?.({
          success: true,
          room,
        });
      });
    } catch (error) {
      this.logger.error('Socket unsubscribe failed', error);

      ack?.({
        success: false,
        error: 'FORBIDDEN',
      });
    }
  }

  private isValidSubscribePayload(payload: unknown): payload is SubscribePayload {
    if (typeof payload !== 'object' || payload === null || Array.isArray(payload)) {
      return false;
    }

    const value = payload as Record<string, unknown>;

    if (value.type === 'instance') {
      return Object.keys(value).length === 2 && this.isValidIdentifier(value.instanceId);
    }

    if (value.type === 'campaign') {
      return Object.keys(value).length === 2 && this.isValidIdentifier(value.campaignId);
    }

    return false;
  }

  private isValidIdentifier(value: unknown): value is string {
    if (typeof value !== 'string') {
      return false;
    }

    if (value.length < 1 || value.length > 128) {
      return false;
    }

    return /^[0-9a-f]{8}-[0-9a-fA-F]{4}-4[0-9a-fA-F]{3}-[89abAB][0-9a-fA-F]{3}-[0-9a-fA-F]{12}$/.test(
      value
    );
  }

  private consumeSubscribeRateLimit(socket: IAuthenticatedSocket): boolean {
    const key = socket.data.user.userId;
    const now = Date.now();

    let counter = this._subscribeCounters.get(key);

    if (!counter || counter.resetAt <= now) {
      if (!counter && this._subscribeCounters.size >= this._maxRateLimitEntries) {
        for (const [userId, value] of this._subscribeCounters) {
          if (value.resetAt <= now) {
            this._subscribeCounters.delete(userId);
          }
        }

        if (this._subscribeCounters.size >= this._maxRateLimitEntries) {
          return false;
        }
      }

      counter = {
        count: 0,
        resetAt: now + this._subscribeWindowMs,
      };

      this._subscribeCounters.set(key, counter);
    }

    if (counter.count >= this._maxSubscriptionsPerWindow) {
      return false;
    }

    counter.count++;

    return true;
  }
  // eslint-disable-next-line
  publish(message: RealtimePublication): void {
    if (!this._initialized) return;

    switch (message.name) {
      case 'qr':
        this._io.to(message.room).emit('qr', message.payload);
        break;
      case 'campaign.progress':
        this._io.to(message.room).emit('campaign', message.payload);
        break;
    }
  }

  private instanceRoom(instanceId: string): string {
    return RealtimeRooms.instance(instanceId);
  }

  private campaignRoom(campaignId: string): string {
    return RealtimeRooms.campaign(campaignId);
  }

  private handleDisconnect(socket: IAuthenticatedSocket, reason: string): void {
    const user = socket.data.user;

    this.logger.info(
      `Socket disconnected: socketId=${socket.id} userId=${user.userId} reason=${reason}`
    );

    socket.data.subscriptions.clear();
  }

  private async serializeRoomOperation<T>(
    socket: IAuthenticatedSocket,
    room: string,
    operation: () => Promise<T>
  ): Promise<T> {
    let queues = this._roomQueues.get(socket);

    if (!queues) {
      queues = new Map<string, Promise<void>>();
      this._roomQueues.set(socket, queues);
    }

    const previous = queues.get(room);

    let release!: () => void;

    const current = new Promise<void>((resolve) => {
      release = resolve;
    });

    queues.set(room, current);

    await previous?.catch(() => undefined);

    try {
      return await operation();
    } finally {
      release();

      if (queues.get(room) === current) {
        queues.delete(room);
      }
    }
  }

  async close(): Promise<void> {
    if (!this._initialized) return;
    this._initialized = false;

    this._subscribeCounters.clear();

    await new Promise<void>((resolve) => {
      this._io.close(() => resolve());
    });

    this.logger.info('Socket.IO gateway cloased');
  }
}
