import { WAMessage } from 'baileys/lib/Types/Message';

import { MessagePayload } from '@shared/domain/whatsapp/MessageTypes';
import { BaileysMessageContentMapper } from '@shared/infrastructure/baileys/mappers/BaileysMessageContentMapper';
import { BaileysMessageIdentityMapper } from '@shared/infrastructure/baileys/mappers/BaileysMessageIdentityMapper';

export class BaileysMessageMapper {
  static toIncomingMessage(instanceId: string, message: WAMessage): MessagePayload | null {
    if (message.key.fromMe) {
      return null;
    }

    const content = BaileysMessageContentMapper.toDomain(message);

    if (content === null) return null;

    const identity = BaileysMessageIdentityMapper.resolve(message);

    return {
      instanceId,
      messageId: message.key.id ?? '',
      chatId: identity.chatId,
      senderId: identity.senderId ?? instanceId,
      timestamp: this.resolveTimestamp(message),
      content,
    };
  }

  private static resolveTimestamp(message: WAMessage): Date {
    const timestamp = Number(message.messageTimestamp);

    if (!Number.isFinite(timestamp) || timestamp <= 0) {
      return new Date();
    }

    return new Date(timestamp * 1000);
  }
}
