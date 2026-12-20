import { Command } from '@shared/domain/command/Command';

import { IGroupDetails } from '@modules/groups/domain/IGroupService';

export class UpsertGroupsCommand extends Command<void> {
  constructor(
    public readonly instanceId: string,
    public readonly groups: readonly IGroupDetails[]
  ) {
    super();
  }
}
