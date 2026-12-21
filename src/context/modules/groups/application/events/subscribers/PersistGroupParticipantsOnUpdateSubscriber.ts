import { IEventSubscriber } from '@shared/domain/event/IEventSubscriber';

import { GroupParticipantsUpdater } from '@modules/groups/application/participants/update/GroupParticipantsUpdater';
import { UpdateGroupParticipantsCommand } from '@modules/groups/application/participants/update/UpdateGroupParticipantsCommand';
import { WhatsAppGroupParticipantsUpdateEvent } from '@modules/groups/domain/events/WhatsAppGroupParticipantsUpdateEvent';
import { GroupParticipantAction } from '@modules/groups/domain/IGroup';

export class PersistGroupParticipantsOnUpdateSubscriber implements IEventSubscriber<WhatsAppGroupParticipantsUpdateEvent> {
  constructor(private readonly useCase: GroupParticipantsUpdater) {}

  subscribedTo(): Array<typeof WhatsAppGroupParticipantsUpdateEvent> {
    return [WhatsAppGroupParticipantsUpdateEvent];
  }

  async on(event: WhatsAppGroupParticipantsUpdateEvent): Promise<void> {
    const { participants } = event.payload;

    await this.useCase.execute(
      new UpdateGroupParticipantsCommand(event.aggregateId, {
        groupId: participants.id,
        participants: participants.participants,
        action: participants.action as GroupParticipantAction,
      })
    );
  }
}
