import { UpdateGroupParticipantsCommand } from '@modules/groups/application/participants/update/UpdateGroupParticipantsCommand';
import { IGroupRepository } from '@modules/groups/domain/IGroupRepository';
import { InstanceId } from '@modules/instances/domain/InstanceId';

export class GroupParticipantsUpdater {
  constructor(private readonly repository: IGroupRepository) {}

  async execute(command: UpdateGroupParticipantsCommand): Promise<void> {
    if (command.update.participants.length === 0) return;

    await this.repository.updateParticipants(
      InstanceId.fromString(command.instanceId),
      command.update
    );
  }
}
