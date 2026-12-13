import NodeCache from '@cacheable/node-cache';
import { Boom } from '@hapi/boom';
import { CacheStore, WASocket } from '@whiskeysockets/baileys';

import { IEventBus } from '@shared/domain/event/IEventBus';
import { BaileysAuthManager } from '@shared/infrastructure/baileys/connection/BaileysAuthManager';
import { BaileysConnectionEventHandler } from '@shared/infrastructure/baileys/connection/BaileysConnectionEventHandler';
import { BaileysDisconnectClassifier } from '@shared/infrastructure/baileys/connection/BaileysDisconnectClassifier';
import { BaileysSocketFactory } from '@shared/infrastructure/baileys/connection/BaileysSocketFactory';
import { DisconnectType } from '@shared/infrastructure/baileys/connection/types/DisconnectType';
import { WhatsAppConnectionError } from '@shared/infrastructure/errors/WhatsAppConnectionError';

type EventType = { type: DisconnectType; reason?: string };
// ===============================
// CLASS
// ===============================
export class BaileysConnection {
  private _socket?: WASocket;
  private _intentionalClose: boolean = false;

  private _msgRetryCounterCache = new NodeCache({
    stdTTL: 3600,
    checkperiod: 600,
  }) as CacheStore;

  private _isConnecting = false;
  private _disconnectHandler?: (event: EventType) => void;

  private readonly _socketFactory: BaileysSocketFactory;
  private readonly _eventHandler: BaileysConnectionEventHandler;

  constructor(
    private readonly instanceId: string,
    private readonly eventBus: IEventBus
  ) {
    const authManager = new BaileysAuthManager();
    this._socketFactory = new BaileysSocketFactory(authManager, this._msgRetryCounterCache);

    this._eventHandler = new BaileysConnectionEventHandler(
      this.instanceId,
      this.eventBus,
      new BaileysDisconnectClassifier(),
      authManager,
      () => {
        this._isConnecting = false;
      },
      (event: EventType) => {
        this._isConnecting = false;
        if (!this._intentionalClose) this._disconnectHandler?.(event);
      }
    );
  }

  // ===============================
  // CONNECT
  // ===============================

  async connect(phoneNumber?: string): Promise<void> {
    if (this._isConnecting) return;

    this._isConnecting = true;
    this._intentionalClose = false;

    try {
      const { socket, saveCreds } = await this._socketFactory.create(this.instanceId);
      this._socket = socket;
      this._eventHandler.bindCredentials(socket, saveCreds);
      this._eventHandler.bind(socket);

      if (phoneNumber) {
        await this._eventHandler.publishPairingCode(socket, phoneNumber);
      }
    } catch (error) {
      if (this._socket) {
        try {
          await this._socket.end(new Boom('Connection initialization failed'));
        } catch {
          // Preserve the original initialization error.
        }
      }
      this._socket = undefined;
      this._isConnecting = false;
      throw error;
    }
  }

  // ===============================
  // SOCKET ACCESS
  // ===============================
  getSocket(): WASocket {
    if (!this._socket) {
      throw new WhatsAppConnectionError('Socket not initialized');
    }
    return this._socket;
  }

  onDisconnect(handler: (event: EventType) => void): void {
    this._disconnectHandler = handler;
  }

  // ===============================
  // DISCONNECT
  // ===============================
  async disconnect(): Promise<void> {
    this._intentionalClose = true;
    if (!this._socket) {
      this._isConnecting = false;
      return;
    }

    await this._socket.end(new Boom('Manual disconnect'));
    this._socket = undefined;
    this._isConnecting = false;
  }
}
