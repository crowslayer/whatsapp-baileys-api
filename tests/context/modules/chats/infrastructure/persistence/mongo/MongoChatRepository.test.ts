import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { MongoChatRepository } from '@modules/chats/infrastructure/persistence/mongo/MongoChatRepository';
import { WhatsAppChatModel } from '@modules/chats/infrastructure/persistence/mongo/WhatsAppChatModel';
import { InstanceId } from '@modules/instances/domain/InstanceId';

const VALID_UUID = '018f6c2a-1b2c-7def-89ab-0123456789ab';

describe('MongoChatRepository', () => {
  beforeEach(() => vi.clearAllMocks());
  afterEach(() => vi.restoreAllMocks());

  it('skips bulk upsert for an empty batch', async () => {
    // Arrange
    const bulkWrite = vi.spyOn(WhatsAppChatModel, 'bulkWrite');
    const repository = new MongoChatRepository();

    // Act
    await repository.upsertMany([]);

    // Assert
    expect(bulkWrite).not.toHaveBeenCalled();
  });

  it('deletes all chats for an instance', async () => {
    // Arrange
    const deleteMany = vi
      .spyOn(WhatsAppChatModel, 'deleteMany')
      .mockResolvedValue({ deletedCount: 2 } as never);
    const repository = new MongoChatRepository();
    const instanceId = InstanceId.fromString(VALID_UUID);

    // Act
    await repository.deleteByInstance(instanceId);

    // Assert
    expect(deleteMany).toHaveBeenCalledWith({ instanceId: instanceId.value });
  });
});
