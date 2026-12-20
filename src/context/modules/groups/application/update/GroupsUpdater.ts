import { UpdateGroupsCommand } from '@modules/groups/application/update/UpdateGroupsCommand';
import { IGroupRepository } from '@modules/groups/domain/IGroupRepository';
import { InstanceId } from '@modules/instances/domain/InstanceId';

export class GroupsUpdater {
  constructor(private readonly repository: IGroupRepository) {}

  async execute(command: UpdateGroupsCommand): Promise<void> {
    if (command.updates.length === 0) return;

    await this.repository.updateMany(InstanceId.fromString(command.instanceId), command.updates);
  }
}
