import { Command } from '@shared/domain/command/Command';

export class DeleteGroupsCommand extends Command<void> {
  constructor(
    public readonly instanceId: string,
    public readonly groupIds: readonly string[]
  ) {
    super();
  }
}
