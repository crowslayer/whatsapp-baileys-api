import { UpdateChatsCommand } from '@modules/chats/application/update/UpdateChatsCommand';
import { IChatRepository } from '@modules/chats/domain/IChatRepository';
import { InstanceId } from '@modules/instances/domain/InstanceId';

export class ChatsUpdater {
  private readonly _chunkSize = 500;

  constructor(private readonly repository: IChatRepository) {}

  async execute(command: UpdateChatsCommand): Promise<void> {
    if (command.updates.length === 0) return;

    const instanceId = InstanceId.fromString(command.instanceId);

    for (let i = 0; i < command.updates.length; i += this._chunkSize) {
      const chunk = command.updates.slice(i, i + this._chunkSize);
      const chatIds = chunk.map((update) => update.chatId);
      const existingChats = await this.repository.findManyByIds(instanceId, chatIds);

      const updatesMap = new Map(chunk.map((update) => [update.chatId, update]));

      for (const chat of existingChats) {
        const update = updatesMap.get(chat.chatId.value);
        if (!update) continue;

        chat.update({
          ...(update.unreadCount !== undefined && { unreadCount: update.unreadCount }),
          ...(update.lastMessageTimestamp !== undefined && {
            lastMessageTimestamp: update.lastMessageTimestamp,
          }),
          ...(update.isArchived !== undefined && { isArchived: update.isArchived }),
          ...(update.isMuted !== undefined && { isMuted: update.isMuted }),
        });
      }

      if (existingChats.length === 0) continue;

      await this.repository.updateMany(existingChats);
    }
  }
}
