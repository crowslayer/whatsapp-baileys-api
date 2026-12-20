import { DeleteChatsCommand } from '@modules/chats/application/delete/DeleteChatsCommand';
import { IChatRepository } from '@modules/chats/domain/IChatRepository';
import { InstanceId } from '@modules/instances/domain/InstanceId';

export class ChatsEraser {
  private readonly _chunkSize = 500;
  constructor(private readonly repository: IChatRepository) {}

  async execute(command: DeleteChatsCommand): Promise<void> {
    if (command.chatIds.length === 0) return;
    const instanceId = InstanceId.fromString(command.instanceId);

    for (let i = 0; i < command.chatIds.length; i += this._chunkSize) {
      const chunk = command.chatIds.slice(i, i + this._chunkSize);

      await this.repository.deleteMany(instanceId, chunk);
    }
  }
}
