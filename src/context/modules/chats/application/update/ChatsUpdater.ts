import { UpdateChatsCommand } from '@modules/chats/application/update/UpdateChatsCommand';
import { IChatRepository } from '@modules/chats/domain/IChatRepository';
import { InstanceId } from '@modules/instances/domain/InstanceId';

export interface IChatStateUpdate {
  chatId: string;
  unreadCount?: number;
  isArchived?: boolean;
  isMuted?: boolean;
  lastMessageTimestamp?: Date;
}

export class ChatsUpdater {
  private readonly _chunkSize = 500;

  constructor(private readonly repository: IChatRepository) {}

  async execute(command: UpdateChatsCommand): Promise<void> {
    if (command.updates.length === 0) return;

    const instanceId = InstanceId.fromString(command.instanceId);

    const updatesMap = new Map<string, IChatStateUpdate>();

    for (const update of command.updates) {
      const previous = updatesMap.get(update.chatId);

      updatesMap.set(update.chatId, { ...previous, ...update });
    }

    const updates = Array.from(updatesMap.values());

    for (let i = 0; i < updates.length; i += this._chunkSize) {
      const chunk = updates.slice(i, i + this._chunkSize);
      const chatIds = chunk.map((update) => update.chatId);
      const existingChats = await this.repository.findManyByIds(instanceId, chatIds);

      for (const chat of existingChats) {
        const update = updatesMap.get(chat.chatId.value);
        if (!update) continue;

        chat.update({
          ...(update.unreadCount !== undefined && { unreadCount: update.unreadCount }),
          ...(update.isArchived !== undefined && { isArchived: update.isArchived }),
          ...(update.isMuted !== undefined && { isMuted: update.isMuted }),
          ...(update.lastMessageTimestamp !== undefined && {
            lastMessageTimestamp: update.lastMessageTimestamp,
          }),
        });
      }

      if (existingChats.length > 0) {
        await this.repository.updateMany(existingChats);
      }
    }
  }
}
