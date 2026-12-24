import { CampaignAggregate } from '@modules/campaign/domain/CampaignAggregate';
import { ICampaignDispatcher } from '@modules/campaign/domain/ICampaignDispatcher';
import { ICampaignRepository } from '@modules/campaign/domain/ICampaignRepository';

export class CampaignDispatcher implements ICampaignDispatcher {
  constructor(private readonly repository: ICampaignRepository) {}

  pickNew(workerId: string): Promise<CampaignAggregate | null> {
    return this.repository.lockNext(workerId);
  }

  pickRetry(workerId: string): Promise<CampaignAggregate | null> {
    return this.repository.lockNextRetry(workerId);
  }
}
