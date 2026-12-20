import { IEventSubscriber } from '@shared/domain/event/IEventSubscriber';

import { GroupsUpserter } from '@modules/groups/application/upsert/GroupsUpserter';
import { UpsertGroupsCommand } from '@modules/groups/application/upsert/UpsertGroupsCommand';
import { WhatsAppGroupUpsertEvent } from '@modules/groups/domain/events/WhatsAppGroupUpsertEvent';

export class PersistGroupsOnUpsertSubscriber implements IEventSubscriber<WhatsAppGroupUpsertEvent> {
  constructor(private readonly useCase: GroupsUpserter) {}

  subscribedTo(): Array<typeof WhatsAppGroupUpsertEvent> {
    return [WhatsAppGroupUpsertEvent];
  }

  async on(event: WhatsAppGroupUpsertEvent): Promise<void> {
    await this.useCase.execute(new UpsertGroupsCommand(event.aggregateId, event.payload.groups));
  }
}
