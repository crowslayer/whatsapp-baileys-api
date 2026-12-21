import { IEventSubscriber } from '@shared/domain/event/IEventSubscriber';

import { ContactUpserter } from '@modules/contacts/application/upsert/ContactUpserter';
import { UpsertContactCommand } from '@modules/contacts/application/upsert/UpsertContactCommand';
import { WhatsAppContactDiscoveredEvent } from '@modules/contacts/domain/events/WhatsAppContactDiscoveredEvent';

export class WhatsAppContactDiscoveredSubscriber implements IEventSubscriber<WhatsAppContactDiscoveredEvent> {
  constructor(private readonly useCase: ContactUpserter) {}

  subscribedTo(): Array<typeof WhatsAppContactDiscoveredEvent> {
    return [WhatsAppContactDiscoveredEvent];
  }

  async on(event: WhatsAppContactDiscoveredEvent): Promise<void> {
    const command = new UpsertContactCommand([event.payload]);
    await this.useCase.execute(command);
  }
}
