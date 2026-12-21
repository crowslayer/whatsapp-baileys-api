import { IEventSubscriber } from '@shared/domain/event/IEventSubscriber';

import { ContactResolver } from '@modules/contacts/application/resolver/ContactResolver';
import { ResolveContactQuery } from '@modules/contacts/application/resolver/ResolveContactQuery';
import { WhatsAppContactIdentityMappedEvent } from '@modules/contacts/domain/events/WhatsAppContactIdentityMappedEvent';

export class ContactIdentityMappedSubscriber implements IEventSubscriber<WhatsAppContactIdentityMappedEvent> {
  constructor(private readonly resolver: ContactResolver) {}

  subscribedTo(): Array<typeof WhatsAppContactIdentityMappedEvent> {
    return [WhatsAppContactIdentityMappedEvent];
  }

  async on(event: WhatsAppContactIdentityMappedEvent): Promise<void> {
    const query = new ResolveContactQuery(event.aggregateId, event.payload.mapping);
    await this.resolver.execute(query);
  }
}
