import { Command } from '@shared/domain/command/Command';

import { IChatStateUpdate } from '@modules/chats/application/update/ChatsUpdater';

export class UpdateChatsCommand extends Command<void> {
  constructor(
    public readonly instanceId: string,
    public readonly updates: Readonly<Array<IChatStateUpdate>>
  ) {
    super();
  }
}
