import { IEventSubscriber } from '@shared/domain/event/IEventSubscriber';

import { ContactUpdater } from '@modules/contacts/application/update/ContactUpdater';
import { UpdateContactCommand } from '@modules/contacts/application/update/UpdateContactCommand';
import { WhatsAppContactsUpdatedEvent } from '@modules/contacts/domain/events/WhatsAppContactsUpdatedEvent';

export class WhatsAppContactsUpdatedSubscriber implements IEventSubscriber<WhatsAppContactsUpdatedEvent> {
  constructor(private readonly useCase: ContactUpdater) {}

  subscribedTo(): Array<typeof WhatsAppContactsUpdatedEvent> {
    return [WhatsAppContactsUpdatedEvent];
  }

  async on(event: WhatsAppContactsUpdatedEvent): Promise<void> {
    const command = new UpdateContactCommand(event.payload.contacts);
    await this.useCase.execute(command);
  }
}
