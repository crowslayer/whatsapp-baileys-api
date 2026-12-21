import { IEventSubscriber } from '@shared/domain/event/IEventSubscriber';

import { ContactUpdater } from '@modules/contacts/application/update/ContactUpdater';
import { UpdateContactCommand } from '@modules/contacts/application/update/UpdateContactCommand';
import { WhatsAppContactsUpsertedEvent } from '@modules/contacts/domain/events/WhatsAppContactsUpsertedEvent';

export class WhatsAppContactsUpsertedSubscriber implements IEventSubscriber<WhatsAppContactsUpsertedEvent> {
  constructor(private readonly useCase: ContactUpdater) {}

  subscribedTo(): Array<typeof WhatsAppContactsUpsertedEvent> {
    return [WhatsAppContactsUpsertedEvent];
  }

  async on(event: WhatsAppContactsUpsertedEvent): Promise<void> {
    const updates = event.payload.contacts.map((contact) => ({
      contactId: contact.contactId,
      instanceId: contact.instanceId,
      name: contact.name ?? undefined,
      notify: contact.notify ?? undefined,
      verifiedName: contact.verifiedName ?? undefined,
      isBusiness: contact.isBusiness,
      aliases: contact.aliases,
      observedAt: contact.observedAt,
    }));
    const command = new UpdateContactCommand(updates);
    await this.useCase.execute(command);
  }
}
