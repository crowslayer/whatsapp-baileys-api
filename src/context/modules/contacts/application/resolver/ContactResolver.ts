import { IContact } from '@modules/contacts/domain/IContact';
import { IContactRepository } from '@modules/contacts/domain/IContactRepository';

export interface IResolvedContact {
  contactId: string;
  instanceId: string;
  jid: string;

  name: string;
  phoneNumber?: string;

  isKnown: boolean;
  contact?: IContact;
}

export class ContactResolver {
  constructor(private readonly repository: IContactRepository) {}

  async resolve(instanceId: string, jid: string): Promise<IResolvedContact> {
    const contact = await this.repository.findByIdentifier(instanceId, jid);

    if (!contact) {
      return {
        contactId: jid,
        instanceId,
        jid,
        name: this.fallbackName(jid),
        phoneNumber: this.extractPhoneNumber(jid),
        isKnown: false,
      };
    }

    return {
      contactId: contact.contactId,
      instanceId,
      jid,
      name: this.resolveName(contact),
      phoneNumber: contact.phoneNumber,
      isKnown: true,
      contact,
    };
  }

  private resolveName(contact: IContact): string {
    return (
      contact.name ||
      contact.notify ||
      contact.verifiedName ||
      contact.phoneNumber ||
      this.fallbackName(contact.jid)
    );
  }

  private fallbackName(jid: string): string {
    return jid.split('@')[0].split(':')[0];
  }

  private extractPhoneNumber(jid: string): string | undefined {
    if (!jid.endsWith('@s.whatsapp.net')) {
      return undefined;
    }

    return jid.split('@')[0].split(':')[0];
  }
}
