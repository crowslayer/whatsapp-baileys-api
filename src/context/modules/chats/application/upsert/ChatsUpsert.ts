import { ChatAggregate } from '@modules/chats/domain/ChatAggregate';
import { ChatId } from '@modules/chats/domain/ChatId';
import { ChatType } from '@modules/chats/domain/ChatType';
import { IChat } from '@modules/chats/domain/IChat';
import { IChatRepository } from '@modules/chats/domain/IChatRepository';
import { InstanceId } from '@modules/instances/domain/InstanceId';

export class ChatsUpsert {
  constructor(private readonly repository: IChatRepository) {}

  async execute(instanceId: string, chats: IChat[], isFullSync: boolean): Promise<void> {
    if (chats.length === 0) return;

    const aggregates = chats.map((raw) => this.toAggregate(instanceId, raw));

    if (isFullSync) {
      await this.repository.saveMany(aggregates);
    } else {
      await this.repository.upsertMany(aggregates);
    }
  }

  private toAggregate(instanceId: string, raw: IChat): ChatAggregate {
    return ChatAggregate.create({
      chatId: ChatId.fromString(raw.chatId),
      instanceId: InstanceId.fromString(raw.instanceId),
      type: ChatType.create(raw.type),
      name: raw.name,
      phoneNumber: raw.phoneNumber,
      unreadCount: raw.unreadCount,
      lastMessageTimestamp: raw.lastMessageTimestamp,
      isArchived: raw.isArchived,
      isMuted: raw.isMuted,
      participantCount: raw.participantCount,
      description: raw.description,
      profilePictureUrl: raw.profilePictureUrl,
    });
  }
}
