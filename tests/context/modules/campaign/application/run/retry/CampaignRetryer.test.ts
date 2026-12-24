import { describe, it, expect, vi, beforeEach } from 'vitest';

import { CampaignRetryWorker } from '@modules/campaign/application/processor/CampaignRetryWorker';
import { CampaignRetryer } from '@modules/campaign/application/run/retry/CampaignRetryer';

describe('CampaignRetryer', () => {
  let retryWorker: { start: ReturnType<typeof vi.fn> };
  let retryer: CampaignRetryer;

  beforeEach(() => {
    vi.clearAllMocks();

    retryWorker = { start: vi.fn() };
    retryer = new CampaignRetryer(retryWorker as unknown as CampaignRetryWorker);
  });

  it('should start the retry worker appending the retry suffix to the worker identifier', async () => {
    vi.mocked(retryWorker.start).mockResolvedValue(undefined);

    await retryer.execute('worker-1');

    expect(retryWorker.start).toHaveBeenCalledWith('worker-1-retry');
    expect(retryWorker.start).toHaveBeenCalledTimes(1);
  });

  it('should resolve without content when the retry worker finishes', async () => {
    vi.mocked(retryWorker.start).mockResolvedValue(undefined);

    const result = await retryer.execute('worker-1');

    expect(result).toBeUndefined();
  });

  it('should propagate the error thrown by the retry worker', async () => {
    vi.mocked(retryWorker.start).mockRejectedValue(new Error('worker crashed'));

    await expect(retryer.execute('worker-1')).rejects.toThrow('worker crashed');
  });
});
