import { ICommandHandler } from '@shared/domain/command/CommandHandler';

import { GroupsUpdater } from '@modules/groups/application/update/GroupsUpdater';
import { UpdateGroupsCommand } from '@modules/groups/application/update/UpdateGroupsCommand';

export class UpdateGroupsCommandHandler implements ICommandHandler<UpdateGroupsCommand> {
  constructor(private readonly useCase: GroupsUpdater) {}

  subscribedTo(): typeof UpdateGroupsCommand {
    return UpdateGroupsCommand;
  }

  async handle(command: UpdateGroupsCommand): Promise<void> {
    await this.useCase.execute(command);
  }
}
