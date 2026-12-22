import type { WAMessage } from 'baileys/lib/Types/Message';

export interface IMessageIdentity {
  chatId: string;
  senderId: string | null;
}

export class BaileysMessageIdentityMapper {
  static resolve(message: WAMessage): IMessageIdentity {
    const key = message.key;

    const chatId = key.remoteJid ?? key.remoteJidAlt ?? '';

    const isGroup = key.remoteJid?.endsWith('@g.us') === true;

    const senderId = isGroup
      ? (key.participantAlt ?? key.participant ?? null)
      : (key.remoteJidAlt ?? key.remoteJid ?? null);

    return {
      chatId,
      senderId,
    };
  }
}
