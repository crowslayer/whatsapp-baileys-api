import { IChatRepository } from '@modules/chats/domain/IChatRepository';

export class ChatsEraser {
  private readonly _chunkSize = 500;
  constructor(private readonly repository: IChatRepository) {}

  async execute(instanceId: string, chatIds: string[]): Promise<void> {
    if (chatIds.length === 0) return;

    for (let i = 0; i < chatIds.length; i += this._chunkSize) {
      const chunk = chatIds.slice(i, i + this._chunkSize);

      await this.repository.deleteMany(instanceId, chunk);
    }
  }
}
