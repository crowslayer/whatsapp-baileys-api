import { Command } from '@shared/domain/command/Command';

export class DeleteChatsCommand extends Command<void> {
  constructor(
    readonly instanceId: string,
    readonly chats: string[]
  ) {
    super();
  }
}
