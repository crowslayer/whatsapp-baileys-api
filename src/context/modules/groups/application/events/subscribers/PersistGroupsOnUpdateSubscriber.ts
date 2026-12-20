import { IEventSubscriber } from '@shared/domain/event/IEventSubscriber';

import { GroupsUpdater } from '@modules/groups/application/update/GroupsUpdater';
import { UpdateGroupsCommand } from '@modules/groups/application/update/UpdateGroupsCommand';
import { WhatsAppGroupUpdateEvent } from '@modules/groups/domain/events/WhatsAppGroupUpdateEvent';

export class PersistGroupsOnUpdateSubscriber implements IEventSubscriber<WhatsAppGroupUpdateEvent> {
  constructor(private readonly useCase: GroupsUpdater) {}

  subscribedTo(): Array<typeof WhatsAppGroupUpdateEvent> {
    return [WhatsAppGroupUpdateEvent];
  }

  async on(event: WhatsAppGroupUpdateEvent): Promise<void> {
    const command = new UpdateGroupsCommand(event.aggregateId, event.payload.updates);
    await this.useCase.execute(command);
  }
}
