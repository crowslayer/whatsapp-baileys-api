import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { MongoCampaignRepository } from '@modules/campaign/infrastructure/persistence/mongo/MongoCampaignRepository';
import { CampaignModel } from '@modules/campaign/infrastructure/persistence/mongo/CampaignModel';
import { CampaignAggregate } from '@modules/campaign/domain/CampaignAggregate';
import { CampaignId } from '@modules/campaign/domain/CampaignId';
import { CampaignName } from '@modules/campaign/domain/CampaignName';
import { Description } from '@modules/campaign/domain/Description';
import { Message } from '@modules/campaign/domain/Message';
import { InstanceId } from '@modules/instances/domain/InstanceId';

describe('MongoCampaignRepository', () => {
  beforeEach(() => vi.clearAllMocks());
  afterEach(() => vi.restoreAllMocks());

  it('releases a campaign lock for its owning worker', async () => {
    // Arrange
    const updateOne = vi.spyOn(CampaignModel, 'updateOne').mockResolvedValue({ modifiedCount: 1 } as never);
    const repository = new MongoCampaignRepository();
    const campaignId = CampaignId.fromString('9c858901-8a57-4791-81fe-4c455b099bc9');

    // Act
    await repository.releaseLock(campaignId, 'worker-1');

    // Assert
    expect(updateOne).toHaveBeenCalledWith(
      { campaignId: campaignId.value, lockedBy: 'worker-1' },
      { $set: { lockedBy: null, lockedAt: null, lockExpiresAt: null } }
    );
  });

  it('persists raw primitive values and refuses to overwrite locked campaigns', async () => {
    // Arrange
    const updateOne = vi.spyOn(CampaignModel, 'updateOne').mockResolvedValue({ modifiedCount: 1 } as never);
    const repository = new MongoCampaignRepository();
    const campaign = CampaignAggregate.create({
      instanceId: InstanceId.fromString('3f2504e0-4f89-41d3-9a0c-0305e82c3301'),
      name: CampaignName.create('Winter Campaign'),
      description: Description.create('Promotional campaign'),
      message: Message.create('Hello world'),
      recipients: [{ jid: '5215512345678@s.whatsapp.net', status: 'pending', attempts: 0, lastError: null }],
    });

    // Act
    await repository.save(campaign);

    // Assert
    const [filter, update] = vi.mocked(updateOne).mock.calls[0] ?? [];
    expect(filter).toEqual({ campaignId: campaign.campaignId.value, lockedBy: null });
    const set = (update as { $set: Record<string, unknown> }).$set;
    expect(set.message).toBe('Hello world');
    expect(set.name).toBe('Winter Campaign');
    expect(updateOne).toHaveBeenCalledWith(filter, update, { upsert: true });
  });

  it('only updates progress when the worker still owns an active lock', async () => {
    // Arrange
    const updateOne = vi.spyOn(CampaignModel, 'updateOne').mockResolvedValue({ modifiedCount: 1 } as never);
    const repository = new MongoCampaignRepository();
    const campaignId = CampaignId.fromString('9c858901-8a57-4791-81fe-4c455b099bc9');

    // Act
    await repository.updateProgress(campaignId, 'worker-1', 2, {
      jid: '5215512345678@s.whatsapp.net',
      status: 'sent',
      retryAt: null,
    });

    // Assert
    const [filter, update] = vi.mocked(updateOne).mock.calls[0] ?? [];
    expect(filter).toEqual(expect.objectContaining({
      campaignId: campaignId.value,
      lockedBy: 'worker-1',
      'recipients.2.jid': '5215512345678@s.whatsapp.net',
      'recipients.2.status': 'pending',
    }));
    expect(filter).toHaveProperty('lockExpiresAt.$gt');
    expect((update as { $set: Record<string, unknown> }).$set).not.toHaveProperty('recipients.2.attempts');
  });

  it('only locks retry candidates with a due retryAt', async () => {
    // Arrange
    const findOneAndUpdate = vi
      .spyOn(CampaignModel, 'findOneAndUpdate')
      .mockResolvedValue(null as never);
    const repository = new MongoCampaignRepository();

    // Act
    await repository.lockNextRetry('worker-1-retry');

    // Assert
    const [filter] = vi.mocked(findOneAndUpdate).mock.calls[0] ?? [];
    expect(filter).toEqual(expect.objectContaining({
      status: 'running',
      recipients: { $elemMatch: { status: 'pending', retryAt: { $ne: null, $lte: expect.any(Date) } } },
    }));
  });
});
