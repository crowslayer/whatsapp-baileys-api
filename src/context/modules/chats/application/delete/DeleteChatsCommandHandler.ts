import { ICommandHandler } from '@shared/domain/command/CommandHandler';

import { ChatsEraser } from '@modules/chats/application/delete/ChatsEraser';
import { DeleteChatsCommand } from '@modules/chats/application/delete/DeleteChatsCommand';

export class DeleteChatsCommandHandler implements ICommandHandler<DeleteChatsCommand> {
  constructor(private readonly useCase: ChatsEraser) {}

  subscribedTo(): typeof DeleteChatsCommand {
    return DeleteChatsCommand;
  }

  async handle(command: DeleteChatsCommand): Promise<void> {
    await this.useCase.execute(command.instanceId, command.chats);
  }
}
