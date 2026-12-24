import { afterEach, beforeEach, describe,expect, it, vi } from 'vitest';

const sleepMock = vi.hoisted(() => vi.fn());
vi.mock('node:timers/promises', () => ({ setTimeout: sleepMock }));

import { CampaignMessagingPolicy } from '@modules/campaign/application/processor/CampaignMessagingPolicy';
import { CampaignProcessor } from '@modules/campaign/application/processor/CampaignProcessor';
import { CampaignAggregate } from '@modules/campaign/domain/CampaignAggregate';
import { CampaignId } from '@modules/campaign/domain/CampaignId';
import { CampaignName } from '@modules/campaign/domain/CampaignName';
import { Description } from '@modules/campaign/domain/Description';
import { Message } from '@modules/campaign/domain/Message';
import { InstanceId } from '@modules/instances/domain/InstanceId';
import { CreatedAt } from '@modules/shared/domain/CreatedAt';
import { UpdatedAt } from '@modules/shared/domain/UpdatedAt';

describe('CampaignProcessor execution flow', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.spyOn(CampaignMessagingPolicy, 'delayControl').mockResolvedValue();
  });

  afterEach(() => vi.restoreAllMocks());

  it('writes recipient progress atomically, extends the lock and always releases it', async () => {
    // Arrange
    const campaign = CampaignAggregate.restore({
      campaignId: CampaignId.fromString('9c858901-8a57-4791-81fe-4c455b099bc9'),
      instanceId: InstanceId.fromString('3f2504e0-4f89-41d3-9a0c-0305e82c3301'),
      name: CampaignName.create('Winter Campaign'),
      description: Description.create('Promotional campaign'),
      message: Message.create('Hello world'),
      status: 'running',
      lockedBy: 'worker-1',
      lockedAt: null,
      lockExpiresAt: null,
      createdAt: CreatedAt.create(new Date()),
      updatedAt: UpdatedAt.create(new Date()),
      recipients: [
        { jid: '5215512345678@s.whatsapp.net', status: 'pending', attempts: 0, lastError: null },
      ],
    });

    const repository = {
      findById: vi.fn().mockResolvedValue(campaign),
      updateProgress: vi.fn().mockResolvedValue(undefined),
      save: vi.fn(),
      extendLock: vi.fn().mockResolvedValue(undefined),
      releaseLock: vi.fn().mockResolvedValue(undefined),
      complete: vi.fn().mockResolvedValue(undefined),
    };
    const dispatcher = {
      pickNew: vi.fn().mockResolvedValueOnce(campaign).mockResolvedValueOnce(null),
    };
    const orchestrator = { send: vi.fn().mockResolvedValue({ messageId: 'msg-1' }) };
    const limiterFactory = { get: vi.fn().mockReturnValue({ waitTurn: vi.fn().mockResolvedValue() }) };
    const eventBus = { emit: vi.fn() };
    const logger = { info: vi.fn(), warn: vi.fn(), error: vi.fn() };

    sleepMock.mockResolvedValueOnce(undefined).mockRejectedValue(new Error('stop loop'));

    const processor = new CampaignProcessor(
      repository as never,
      orchestrator as never,
      limiterFactory as never,
      dispatcher as never,
      eventBus as never,
      logger as never
    );

    // Act
    await expect(processor.start('worker-1')).rejects.toThrow('stop loop');

    // Assert
    expect(orchestrator.send).toHaveBeenCalledOnce();
    expect(repository.updateProgress).toHaveBeenCalledWith(
      campaign.campaignId,
      'worker-1',
      0,
      expect.objectContaining({ status: 'sent', retryAt: null })
    );
    expect(repository.save).not.toHaveBeenCalled();
    expect(repository.extendLock).toHaveBeenCalledOnce();
    expect(repository.complete).toHaveBeenCalledWith(campaign.campaignId, 'worker-1');
    expect(repository.releaseLock).toHaveBeenCalledWith(campaign.campaignId, 'worker-1');
    expect(eventBus.emit).toHaveBeenCalledWith('campaignProgress', {
      campaignId: campaign.id,
      sent: 1,
      failed: 0,
      total: 1,
    });
  });
});
