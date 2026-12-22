import { MessageContext } from '@shared/domain/whatsapp/MessageTypes';

import type { WAMessage, WAMessageContent } from 'baileys/lib/Types/Message';

export class BaileysMessageContextMapper {
  static toDomain(message: WAMessage): MessageContext | undefined {
    const msg = message.message;

    if (!msg) {
      return undefined;
    }

    const contextInfo = this.resolveContextInfo(msg);

    if (!contextInfo) {
      return undefined;
    }

    const quotedMessage = contextInfo.quotedMessage;

    const quotedText = quotedMessage ? this.extractQuotedText(quotedMessage) : undefined;

    const context: MessageContext = {
      quotedMessageId: contextInfo.stanzaId ?? undefined,
      quotedParticipantId: contextInfo.participant ?? undefined,
      quotedText,
      mentions: contextInfo.mentionedJid?.length ? contextInfo.mentionedJid : undefined,
      isForwarded: contextInfo.isForwarded === true ? true : undefined,
      forwardingScore:
        contextInfo.forwardingScore != null ? Number(contextInfo.forwardingScore) : undefined,
      participant: message.key.participantAlt ?? message.key.participant ?? undefined,
    };

    const hasContext = Object.values(context).some(
      (value) => value !== undefined && (!Array.isArray(value) || value.length > 0)
    );

    return hasContext ? context : undefined;
  }

  private static resolveContextInfo(msg: WAMessageContent) {
    return (
      msg.extendedTextMessage?.contextInfo ??
      msg.imageMessage?.contextInfo ??
      msg.videoMessage?.contextInfo ??
      msg.audioMessage?.contextInfo ??
      msg.documentMessage?.contextInfo ??
      msg.stickerMessage?.contextInfo ??
      msg.locationMessage?.contextInfo ??
      msg.liveLocationMessage?.contextInfo ??
      msg.contactMessage?.contextInfo ??
      msg.contactsArrayMessage?.contextInfo ??
      msg.pollCreationMessage?.contextInfo ??
      msg.pollCreationMessageV2?.contextInfo ??
      msg.pollCreationMessageV3?.contextInfo ??
      msg.pollResultSnapshotMessage?.contextInfo ??
      msg.buttonsMessage?.contextInfo ??
      msg.buttonsResponseMessage?.contextInfo ??
      msg.listMessage?.contextInfo ??
      msg.listResponseMessage?.contextInfo ??
      msg.interactiveMessage?.contextInfo ??
      msg.productMessage?.contextInfo ??
      msg.eventMessage?.contextInfo
    );
  }

  private static extractQuotedText(
    message: NonNullable<
      NonNullable<WAMessageContent['extendedTextMessage']>['contextInfo']
    >['quotedMessage']
  ): string | undefined {
    if (!message) {
      return undefined;
    }

    return (
      message.conversation ??
      message.extendedTextMessage?.text ??
      message.imageMessage?.caption ??
      message.videoMessage?.caption ??
      message.documentMessage?.caption ??
      undefined
    );
  }
}
