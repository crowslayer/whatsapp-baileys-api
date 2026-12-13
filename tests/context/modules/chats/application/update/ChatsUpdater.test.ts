import { beforeEach, describe, expect, it, vi } from 'vitest';

import { ChatsUpdater } from '@modules/chats/application/update/ChatsUpdater';
import { UpdateChatsCommand } from '@modules/chats/application/update/UpdateChatsCommand';
import { ChatAggregate } from '@modules/chats/domain/ChatAggregate';
import { ChatId } from '@modules/chats/domain/ChatId';
import { ChatType } from '@modules/chats/domain/ChatType';
import { IChatRepository } from '@modules/chats/domain/IChatRepository';
import { InstanceId } from '@modules/instances/domain/InstanceId';

describe('ChatsUpdater', () => {
  let repository: {
    findManyByIds: ReturnType<typeof vi.fn>;
    updateMany: ReturnType<typeof vi.fn>;
  };

  let updater: ChatsUpdater;

  const instanceId = '550e8400-e29b-41d4-a716-446655440000';

  const createChat = (chatId: string): ChatAggregate =>
    ChatAggregate.restore({
      chatId: ChatId.fromString(chatId),
      instanceId: InstanceId.fromString(instanceId),
      type: ChatType.create('chat'),
      name: `Chat ${chatId}`,
      phoneNumber: undefined,
      unreadCount: 0,
      lastMessageTimestamp: new Date('2025-01-01T00:00:00.000Z'),
      isArchived: false,
      isMuted: false,
      participantCount: undefined,
      description: undefined,
      profilePictureUrl: undefined,
    });

  beforeEach(() => {
    vi.clearAllMocks();

    repository = {
      findManyByIds: vi.fn().mockResolvedValue([]),
      updateMany: vi.fn().mockResolvedValue(undefined),
    };

    updater = new ChatsUpdater(repository as unknown as IChatRepository);
  });

  describe('execute', () => {
    it('does nothing when there are no updates', async () => {
      const command = {
        instanceId,
        updates: [],
      } as UpdateChatsCommand;

      await updater.execute(command);

      expect(repository.findManyByIds).not.toHaveBeenCalled();
      expect(repository.updateMany).not.toHaveBeenCalled();
    });

    it('finds existing chats using instance id and chat ids', async () => {
      const chat = createChat('chat-1');

      repository.findManyByIds.mockResolvedValue([chat]);

      const command = {
        instanceId,
        updates: [{ chatId: 'chat-1', unreadCount: 5 }],
      } as UpdateChatsCommand;

      await updater.execute(command);

      expect(repository.findManyByIds).toHaveBeenCalledOnce();
      expect(repository.findManyByIds).toHaveBeenCalledWith(expect.any(InstanceId), ['chat-1']);
    });

    it('updates existing chats with the provided properties', async () => {
      const chat = createChat('chat-1');

      repository.findManyByIds.mockResolvedValue([chat]);

      const timestamp = new Date('2025-02-01T00:00:00.000Z');

      const command = {
        instanceId,
        updates: [
          {
            chatId: 'chat-1',
            unreadCount: 5,
            isArchived: true,
            isMuted: true,
            lastMessageTimestamp: timestamp,
          },
        ],
      } as UpdateChatsCommand;

      await updater.execute(command);

      expect(chat.unreadCount).toBe(5);
      expect(chat.isArchived).toBe(true);
      expect(chat.isMuted).toBe(true);
      expect(chat.lastMessageTimestamp).toEqual(timestamp);

      expect(repository.updateMany).toHaveBeenCalledOnce();
      expect(repository.updateMany).toHaveBeenCalledWith([chat]);
    });

    it('preserves properties not included in the update', async () => {
      const chat = createChat('chat-1');

      repository.findManyByIds.mockResolvedValue([chat]);

      const command = {
        instanceId,
        updates: [
          {
            chatId: 'chat-1',
            unreadCount: 10,
          },
        ],
      } as UpdateChatsCommand;

      await updater.execute(command);

      expect(chat.unreadCount).toBe(10);
      expect(chat.isArchived).toBe(false);
      expect(chat.isMuted).toBe(false);

      expect(repository.updateMany).toHaveBeenCalledWith([chat]);
    });

    it('does not update chats that do not exist', async () => {
      repository.findManyByIds.mockResolvedValue([]);

      const command = {
        instanceId,
        updates: [
          {
            chatId: 'non-existing',
            unreadCount: 5,
          },
        ],
      } as UpdateChatsCommand;

      await updater.execute(command);

      expect(repository.findManyByIds).toHaveBeenCalledOnce();
      expect(repository.updateMany).not.toHaveBeenCalled();
    });

    it('updates only chats returned by the repository', async () => {
      const existingChat = createChat('chat-1');

      repository.findManyByIds.mockResolvedValue([existingChat]);

      const command = {
        instanceId,
        updates: [
          { chatId: 'chat-1', unreadCount: 5 },
          { chatId: 'chat-2', unreadCount: 10 },
        ],
      } as UpdateChatsCommand;

      await updater.execute(command);

      expect(repository.updateMany).toHaveBeenCalledWith([existingChat]);
      expect(existingChat.unreadCount).toBe(5);
    });

    it('processes updates in chunks of 500', async () => {
      const updates = Array.from({ length: 1001 }, (_, index) => ({
        chatId: `chat-${index}`,
        unreadCount: index,
      }));

      const command = {
        instanceId,
        updates,
      } as UpdateChatsCommand;

      // Return empty results to avoid creating 1001 aggregates.
      repository.findManyByIds.mockResolvedValue([]);

      await updater.execute(command);

      expect(repository.findManyByIds).toHaveBeenCalledTimes(3);

      expect(repository.findManyByIds).toHaveBeenNthCalledWith(
        1,
        expect.any(InstanceId),
        updates.slice(0, 500).map((update) => update.chatId)
      );

      expect(repository.findManyByIds).toHaveBeenNthCalledWith(
        2,
        expect.any(InstanceId),
        updates.slice(500, 1000).map((update) => update.chatId)
      );

      expect(repository.findManyByIds).toHaveBeenNthCalledWith(3, expect.any(InstanceId), [
        'chat-1000',
      ]);

      expect(repository.updateMany).not.toHaveBeenCalled();
    });

    it('updates each chunk independently', async () => {
      const firstChat = createChat('chat-1');
      const secondChat = createChat('chat-501');

      repository.findManyByIds
        .mockResolvedValueOnce([firstChat])
        .mockResolvedValueOnce([secondChat]);

      const updates = Array.from({ length: 501 }, (_, index) => ({
        chatId: `chat-${index + 1}`,
        unreadCount: index + 1,
      }));

      const command = {
        instanceId,
        updates,
      } as UpdateChatsCommand;

      await updater.execute(command);

      expect(repository.findManyByIds).toHaveBeenCalledTimes(2);
      expect(repository.updateMany).toHaveBeenCalledTimes(2);

      expect(repository.updateMany).toHaveBeenNthCalledWith(1, [firstChat]);

      expect(repository.updateMany).toHaveBeenNthCalledWith(2, [secondChat]);

      expect(firstChat.unreadCount).toBe(1);
      expect(secondChat.unreadCount).toBe(501);
    });

    it('propagates errors when repository lookup fails', async () => {
      repository.findManyByIds.mockRejectedValueOnce(new Error('Database error'));

      const command = {
        instanceId,
        updates: [{ chatId: 'chat-1', unreadCount: 5 }],
      } as UpdateChatsCommand;

      await expect(updater.execute(command)).rejects.toThrow('Database error');

      expect(repository.updateMany).not.toHaveBeenCalled();
    });

    it('propagates errors when bulk update fails', async () => {
      const chat = createChat('chat-1');

      repository.findManyByIds.mockResolvedValue([chat]);

      repository.updateMany.mockRejectedValueOnce(new Error('Bulk update failed'));

      const command = {
        instanceId,
        updates: [{ chatId: 'chat-1', unreadCount: 5 }],
      } as UpdateChatsCommand;

      await expect(updater.execute(command)).rejects.toThrow('Bulk update failed');
    });
  });
});
