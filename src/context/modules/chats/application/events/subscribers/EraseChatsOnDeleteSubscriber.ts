import { IEventSubscriber } from '@shared/domain/event/IEventSubscriber';

import { ChatsEraser } from '@modules/chats/application/delete/ChatsEraser';
import { DeleteChatsCommand } from '@modules/chats/application/delete/DeleteChatsCommand';
import { WhatsAppChatsDeletedEvent } from '@modules/chats/domain/events/WhatsAppChatsDeletedEvent';

export class EraseChatsOnDeleteSubscriber implements IEventSubscriber<WhatsAppChatsDeletedEvent> {
  constructor(private readonly useCase: ChatsEraser) {}

  subscribedTo(): Array<typeof WhatsAppChatsDeletedEvent> {
    return [WhatsAppChatsDeletedEvent];
  }

  async on(event: WhatsAppChatsDeletedEvent): Promise<void> {
    const command = new DeleteChatsCommand(event.aggregateId, event.payload.chats);
    await this.useCase.execute(command);
  }
}
