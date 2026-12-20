import { IEventSubscriber } from '@shared/domain/event/IEventSubscriber';

import { ChatsUpdater } from '@modules/chats/application/update/ChatsUpdater';
import { UpdateChatsCommand } from '@modules/chats/application/update/UpdateChatsCommand';
import { WhatsAppChatsUpdatedEvent } from '@modules/chats/domain/events/WhatsAppChatsUpdatedEvent';

export class PersistChatsOnUpdateSubscriber implements IEventSubscriber<WhatsAppChatsUpdatedEvent> {
  constructor(private readonly useCase: ChatsUpdater) {}

  subscribedTo(): Array<typeof WhatsAppChatsUpdatedEvent> {
    return [WhatsAppChatsUpdatedEvent];
  }

  async on(event: WhatsAppChatsUpdatedEvent): Promise<void> {
    const command = new UpdateChatsCommand(event.aggregateId, event.payload);
    await this.useCase.execute(command);
  }
}
