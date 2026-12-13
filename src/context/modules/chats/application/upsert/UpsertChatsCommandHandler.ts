import { ICommandHandler } from '@shared/domain/command/CommandHandler';

import { ChatsUpsert } from '@modules/chats/application/upsert/ChatsUpsert';
import { UpsertChatsCommand } from '@modules/chats/application/upsert/UpsertChatsCommand';

export class UpsertChatsCommandHandler implements ICommandHandler<UpsertChatsCommand> {
  constructor(private readonly useCase: ChatsUpsert) {}

  subscribedTo(): typeof UpsertChatsCommand {
    return UpsertChatsCommand;
  }

  async handle(command: UpsertChatsCommand): Promise<void> {
    await this.useCase.execute(command.instanceId, command.chats, command.isFullSync);
  }
}
