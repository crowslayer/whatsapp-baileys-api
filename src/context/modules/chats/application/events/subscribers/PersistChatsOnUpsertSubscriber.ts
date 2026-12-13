import { IEventSubscriber } from '@shared/domain/event/IEventSubscriber';

import { ChatsUpsert } from '@modules/chats/application/upsert/ChatsUpsert';
import { WhatsAppChatsUpsertedEvent } from '@modules/chats/domain/events/WhatsAppChatsUpsertedEvent';

export class PersistChatsOnUpsertSubscriber implements IEventSubscriber<WhatsAppChatsUpsertedEvent> {
  constructor(private readonly useCase: ChatsUpsert) {}

  subscribedTo(): [typeof WhatsAppChatsUpsertedEvent] {
    return [WhatsAppChatsUpsertedEvent];
  }

  async on(event: WhatsAppChatsUpsertedEvent): Promise<void> {
    const { chats, isHistorySync } = event.payload;

    await this.useCase.execute(event.aggregateId, chats, isHistorySync);
  }
}
