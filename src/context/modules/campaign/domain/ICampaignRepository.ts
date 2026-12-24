import { CampaignAggregate, ICampaignRecipient } from '@modules/campaign/domain/CampaignAggregate';
import { CampaignId } from '@modules/campaign/domain/CampaignId';

export interface ICampaignRepository {
  findById(campaignId: CampaignId): Promise<CampaignAggregate>;
  save(campaign: CampaignAggregate): Promise<void>;
  updateProgress(
    campaignId: CampaignId,
    workerId: string,
    index: number,
    recipient: Partial<ICampaignRecipient>
  ): Promise<void>;
  activateNextScheduled(): Promise<CampaignAggregate | null>;
  complete(campaignId: CampaignId, workerId: string): Promise<void>;
  delete(campaignId: CampaignId): Promise<void>;
  lockNext(workerId: string): Promise<CampaignAggregate | null>;
  lockNextRetry(workerId: string): Promise<CampaignAggregate | null>;
  extendLock(campaignId: CampaignId, workerId: string): Promise<void>;
  releaseLock(campaignId: CampaignId, workerId: string): Promise<void>;
}
