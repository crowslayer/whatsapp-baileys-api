import { ICommandHandler } from '@shared/domain/command/CommandHandler';

import { GroupsUpserter } from '@modules/groups/application/upsert/GroupsUpserter';
import { UpsertGroupsCommand } from '@modules/groups/application/upsert/UpsertGroupsCommand';

export class UpsertGroupsCommandHandler implements ICommandHandler<UpsertGroupsCommand> {
  constructor(private readonly useCase: GroupsUpserter) {}

  subscribedTo(): typeof UpsertGroupsCommand {
    return UpsertGroupsCommand;
  }

  async handle(command: UpsertGroupsCommand): Promise<void> {
    await this.useCase.execute(command);
  }
}
