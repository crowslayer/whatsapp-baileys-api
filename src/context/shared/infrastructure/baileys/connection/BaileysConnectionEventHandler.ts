import { WASocket } from '@whiskeysockets/baileys';
import QRCode from 'qrcode';

import { EventId } from '@shared/domain/event/EventId';
import { IEventBus } from '@shared/domain/event/IEventBus';
import { BaileysAuthManager } from '@shared/infrastructure/baileys/connection/BaileysAuthManager';
import { DisconnectType } from '@shared/infrastructure/baileys/connection/types/DisconnectType';

import { InstanceConnectedEvent } from '@modules/instances/domain/events/InstanceConnectedEvent';
import { InstanceDisconnectedEvent } from '@modules/instances/domain/events/InstanceDisconnectedEvent';
import { PairingCodeGeneratedEvent } from '@modules/instances/domain/events/PairingCodeGeneratedEvent';
import { QRCodeGeneratedEvent } from '@modules/instances/domain/events/QRCodeGeneratedEvent';

import { BaileysDisconnectClassifier } from './BaileysDisconnectClassifier';

export class BaileysConnectionEventHandler {
  constructor(
    private readonly instanceId: string,
    private readonly eventBus: IEventBus,
    private readonly classifier: BaileysDisconnectClassifier,
    private readonly authManager: BaileysAuthManager,
    private readonly onConnected: () => void,
    private readonly onDisconnected: (event: { type: DisconnectType; reason?: string }) => void
  ) {}

  bind(socket: WASocket): void {
    socket.ev.on('connection.update', async (update) => {
      const { connection, qr, lastDisconnect } = update;

      if (qr) {
        const qrCode = await QRCode.toDataURL(qr);

        await this.eventBus.publish([
          QRCodeGeneratedEvent.create({
            aggregateId: this.instanceId,
            eventId: EventId.create().value,
            occurredOn: new Date(),
            payload: {
              instanceId: this.instanceId,
              qrCode,
              qrText: qr,
            },
          }),
        ]);
      }

      if (connection === 'open') {
        this.onConnected();

        const phoneNumber = socket.user?.id?.split(':')[0] || '';

        await this.eventBus.publish([
          InstanceConnectedEvent.create({
            aggregateId: this.instanceId,
            eventId: EventId.create().value,
            occurredOn: new Date(),
            payload: {
              instanceId: this.instanceId,
              phoneNumber,
            },
          }),
        ]);
      }

      if (connection === 'close') {
        const result = this.classifier.classify(lastDisconnect?.error);

        await this.eventBus.publish([
          InstanceDisconnectedEvent.create({
            aggregateId: this.instanceId,
            eventId: EventId.create().value,
            occurredOn: new Date(),
            payload: {
              instanceId: this.instanceId,
              reason: result.reason,
              type: result.type,
            },
          }),
        ]);

        this.onDisconnected(result);

        if (result.type === 'INVALID_SESSION' || result.type === 'LOGGED_OUT') {
          await this.authManager.clear(this.instanceId);
        }
      }
    });
  }

  bindCredentials(socket: WASocket, saveCreds: () => Promise<void>): void {
    socket.ev.on('creds.update', saveCreds);
  }

  async publishPairingCode(socket: WASocket, phoneNumber: string): Promise<string | undefined> {
    if (socket.authState.creds.registered || !phoneNumber) return;

    const code = await socket.requestPairingCode(phoneNumber);

    this.eventBus.publish([
      PairingCodeGeneratedEvent.create({
        aggregateId: this.instanceId,
        eventId: EventId.create().value,
        occurredOn: new Date(),
        payload: {
          instanceId: this.instanceId,
          pairingCode: code,
        },
      }),
    ]);

    return code;
  }
}
