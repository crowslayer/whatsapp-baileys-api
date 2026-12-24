import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { CampaignDispatcher } from '@modules/campaign/infrastructure/dispatchers/CampaignDispatcher';
import type { ICampaignRepository } from '@modules/campaign/domain/ICampaignRepository';

describe('CampaignDispatcher', () => {
  beforeEach(() => vi.clearAllMocks());
  afterEach(() => vi.restoreAllMocks());

  it('locks the next campaign with new recipients for the worker', async () => {
    // Arrange
    const campaign = { campaignId: 'campaign-1' };
    const repository = { lockNext: vi.fn().mockResolvedValue(campaign) } as unknown as ICampaignRepository;

    // Act
    const result = await new CampaignDispatcher(repository).pickNew('worker-1');

    // Assert
    expect(result).toBe(campaign);
    expect(repository.lockNext).toHaveBeenCalledWith('worker-1');
  });

  it('locks the next campaign with ready retries for the worker', async () => {
    // Arrange
    const campaign = { campaignId: 'campaign-1' };
    const repository = { lockNextRetry: vi.fn().mockResolvedValue(campaign) } as unknown as ICampaignRepository;

    // Act
    const result = await new CampaignDispatcher(repository).pickRetry('worker-1-retry');

    // Assert
    expect(result).toBe(campaign);
    expect(repository.lockNextRetry).toHaveBeenCalledWith('worker-1-retry');
  });

  it('returns null if no campaign could be locked', async () => {
    // Arrange
    const repository = { lockNext: vi.fn().mockResolvedValue(null) } as unknown as ICampaignRepository;

    // Act
    const result = await new CampaignDispatcher(repository).pickNew('worker-1');

    // Assert
    expect(result).toBeNull();
  });
});
