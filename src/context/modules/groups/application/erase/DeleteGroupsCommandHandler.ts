import { ICommandHandler } from '@shared/domain/command/CommandHandler';

import { DeleteGroupsCommand } from '@modules/groups/application/erase/DeleteGroupsCommand';
import { GroupsEraser } from '@modules/groups/application/erase/GroupsEraser';

export class DeleteGroupsCommandHandler implements ICommandHandler<DeleteGroupsCommand> {
  constructor(private readonly useCase: GroupsEraser) {}

  subscribedTo(): typeof DeleteGroupsCommand {
    return DeleteGroupsCommand;
  }

  async handle(command: DeleteGroupsCommand): Promise<void> {
    await this.useCase.execute(command);
  }
}
