import { UpsertGroupsCommand } from '@modules/groups/application/upsert/UpsertGroupsCommand';
import { IGroupRepository } from '@modules/groups/domain/IGroupRepository';
import { InstanceId } from '@modules/instances/domain/InstanceId';

export class GroupsUpserter {
  private readonly _chunkSize = 500;

  constructor(private readonly repository: IGroupRepository) {}

  async execute(command: UpsertGroupsCommand): Promise<void> {
    if (command.groups.length === 0) return;

    const instanceId = InstanceId.fromString(command.instanceId);

    for (let i = 0; i < command.groups.length; i += this._chunkSize) {
      const chunk = command.groups.slice(i, i + this._chunkSize);

      await this.repository.upsertMany(instanceId, chunk);
    }
  }
}
