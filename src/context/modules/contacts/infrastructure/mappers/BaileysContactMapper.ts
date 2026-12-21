import { IContactIdentityMapping } from '@modules/contacts/domain/events/WhatsAppContactIdentityMappedEvent';
import { ContactSource, IContactUpdate, IContactUpsert } from '@modules/contacts/domain/IContact';

export class BaileysContactMapper {
  static toDomain(
    instanceId: string,
    contact: {
      id: string;
      name?: string | null;
      notify?: string | null;
      verifiedName?: string | null;
      username?: string | null;
    },
    source: ContactSource = 'agenda'
  ): IContactUpsert | null {
    if (!contact.id) return null;

    return this.buildContact(instanceId, contact.id, undefined, source, {
      name: contact.name ?? undefined,
      notify: contact.notify ?? undefined,
      verifiedName: contact.verifiedName ?? undefined,
    });
  }

  static fromIncomingMessage(
    instanceId: string,
    jid: string,
    alternateJid?: string | null
  ): IContactUpsert | null {
    if (!jid || !this.isValidContactJid(jid)) {
      return null;
    }

    const alternate =
      alternateJid && this.isValidContactJid(alternateJid) ? alternateJid : undefined;

    return this.buildContact(instanceId, jid, alternate, 'message');
  }

  static fromGroupParticipant(
    instanceId: string,
    jid: string,
    alternateJid?: string | null
  ): IContactUpsert | null {
    if (!jid || !this.isValidContactJid(jid)) {
      return null;
    }

    const alternate =
      alternateJid && this.isValidContactJid(alternateJid) ? alternateJid : undefined;

    return this.buildContact(instanceId, jid, alternate, 'group');
  }

  private static buildContact(
    instanceId: string,
    jid: string,
    alternateJid: string | undefined,
    source: ContactSource,
    profile?: {
      name?: string;
      notify?: string;
      verifiedName?: string;
      username?: string;
    }
  ): IContactUpsert {
    const identifiers = [jid, alternateJid].filter((value): value is string => Boolean(value));

    const phoneJid = identifiers.find((value) => value.endsWith('@s.whatsapp.net'));

    const lidJid = identifiers.find((value) => value.endsWith('@lid'));

    const canonicalJid = phoneJid ?? jid;

    const phoneNumber = phoneJid ? this.extractPhoneNumber(phoneJid) : undefined;

    return {
      instanceId,
      contactId: canonicalJid,
      jid: canonicalJid,

      ...(phoneNumber && { phoneNumber }),
      ...(lidJid && { lid: lidJid }),

      aliases: [...new Set(identifiers.filter((id) => id !== canonicalJid))],

      ...profile,

      source,
      observedAt: new Date(),
    };
  }

  private static isValidContactJid(jid: string): boolean {
    return jid.endsWith('@s.whatsapp.net') || jid.endsWith('@lid');
  }

  private static extractPhoneNumber(jid: string): string | undefined {
    if (!jid.endsWith('@s.whatsapp.net')) {
      return undefined;
    }

    return jid.split('@')[0].split(':')[0];
  }

  static toUpdateDomain(
    instanceId: string,
    contact: {
      id?: string;
      name?: string | null;
      notify?: string | null;
      verifiedName?: string | null;
      username?: string | null;
    },
    source: ContactSource = 'agenda'
  ): IContactUpdate | null {
    if (!contact.id) return null;

    return {
      contactId: contact.id,
      instanceId,

      ...(contact.name !== undefined && {
        name: contact.name ?? undefined,
      }),

      ...(contact.notify !== undefined && {
        notify: contact.notify ?? undefined,
      }),

      ...(contact.verifiedName !== undefined && {
        verifiedName: contact.verifiedName ?? undefined,
      }),

      source,
      observedAt: new Date(),
    };
  }

  static toIdentityMapping(
    mapping: { pn: string; lid: string } | null
  ): IContactIdentityMapping | null {
    if (!mapping?.pn?.endsWith('@s.whatsapp.net') || !mapping.lid?.endsWith('@lid')) {
      return null;
    }

    return {
      pn: mapping.pn,
      lid: mapping.lid,
    };
  }
}
