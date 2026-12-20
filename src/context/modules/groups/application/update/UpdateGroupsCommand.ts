import { Command } from '@shared/domain/command/Command';

import { IGroupUpdate } from '@modules/groups/domain/IGroup';

export class UpdateGroupsCommand extends Command<void> {
  constructor(
    public readonly instanceId: string,
    public readonly updates: readonly IGroupUpdate[]
  ) {
    super();
  }
}
