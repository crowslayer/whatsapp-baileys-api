import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { CampaignUpdater } from '@modules/campaign/application/update/CampaignUpdater';
import { CampaignError } from '@modules/campaign/domain/CampaignError';
import type { ICampaignRepository } from '@modules/campaign/domain/ICampaignRepository';

describe('CampaignUpdater', () => {
  beforeEach(() => vi.clearAllMocks());
  afterEach(() => vi.restoreAllMocks());

  it('loads, updates and persists the campaign aggregate with deduplicated recipients', async () => {
    // Arrange
    const aggregate = { status: 'draft', updated: vi.fn() };
    const repository = {
      findById: vi.fn().mockResolvedValue(aggregate),
      save: vi.fn().mockResolvedValue(undefined),
    } as unknown as ICampaignRepository;

    // Act
    await new CampaignUpdater(repository).execute({
      campaignId: '0198f0f7-2a3b-7c4d-8e5f-6a7b8c9d0e1f',
      instanceId: '0198f0f7-2a3b-7c4d-8e5f-6a7b8c9d0e2f',
      name: 'Launch', description: 'Updated', message: 'Hello again',
      numbers: ['jid-1', 'jid-2', 'jid-1'],
    });

    // Assert
    expect(aggregate.updated).toHaveBeenCalledWith(expect.objectContaining({
      name: expect.objectContaining({ value: 'Launch' }),
      instanceId: expect.objectContaining({ value: '0198f0f7-2a3b-7c4d-8e5f-6a7b8c9d0e2f' }),
      recipients: [
        { jid: 'jid-1', status: 'pending', attempts: 0, lastError: null },
        { jid: 'jid-2', status: 'pending', attempts: 0, lastError: null },
      ],
    }));
    expect(repository.save).toHaveBeenCalledWith(aggregate);
  });

  it('rejects updates on running campaigns', async () => {
    // Arrange
    const aggregate = { status: 'running', updated: vi.fn() };
    const repository = {
      findById: vi.fn().mockResolvedValue(aggregate),
      save: vi.fn(),
    } as unknown as ICampaignRepository;

    // Act & Assert
    await expect(
      new CampaignUpdater(repository).execute({
        campaignId: '0198f0f7-2a3b-7c4d-8e5f-6a7b8c9d0e1f',
        instanceId: '0198f0f7-2a3b-7c4d-8e5f-6a7b8c9d0e2f',
        name: 'Launch', description: 'Updated', message: 'Hello again',
        numbers: ['jid-1'],
      })
    ).rejects.toThrow(CampaignError);
    expect(repository.save).not.toHaveBeenCalled();
  });
});
