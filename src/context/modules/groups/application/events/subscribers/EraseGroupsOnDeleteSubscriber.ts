import { IEventSubscriber } from '@shared/domain/event/IEventSubscriber';

import { DeleteGroupsCommand } from '@modules/groups/application/erase/DeleteGroupsCommand';
import { GroupsEraser } from '@modules/groups/application/erase/GroupsEraser';
import { WhatsAppGroupsDeletedEvent } from '@modules/groups/domain/events/WhatsAppGroupsDeletedEvent';

export class EraseGroupsOnDeleteSubscriber implements IEventSubscriber<WhatsAppGroupsDeletedEvent> {
  constructor(private readonly useCase: GroupsEraser) {}

  subscribedTo(): Array<typeof WhatsAppGroupsDeletedEvent> {
    return [WhatsAppGroupsDeletedEvent];
  }

  async on(event: WhatsAppGroupsDeletedEvent): Promise<void> {
    await this.useCase.execute(new DeleteGroupsCommand(event.aggregateId, event.payload.groups));
  }
}
