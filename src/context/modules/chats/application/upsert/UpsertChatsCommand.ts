import { Command } from '@shared/domain/command/Command';

import { IChat } from '@modules/chats/domain/IChat';

export class UpsertChatsCommand extends Command<void> {
  constructor(
    readonly instanceId: string,
    readonly chats: IChat[],
    readonly isFullSync: boolean
  ) {
    super();
  }
}
