import { DeleteGroupsCommand } from '@modules/groups/application/erase/DeleteGroupsCommand';
import { IGroupRepository } from '@modules/groups/domain/IGroupRepository';
import { InstanceId } from '@modules/instances/domain/InstanceId';

export class GroupsEraser {
  constructor(private readonly repository: IGroupRepository) {}

  async execute(command: DeleteGroupsCommand): Promise<void> {
    if (command.groupIds.length === 0) return;

    await this.repository.deleteMany(InstanceId.fromString(command.instanceId), command.groupIds);
  }
}
