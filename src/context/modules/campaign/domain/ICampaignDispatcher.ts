import { CampaignAggregate } from '@modules/campaign/domain/CampaignAggregate';

export interface ICampaignDispatcher {
  pickNew(workerId: string): Promise<CampaignAggregate | null>;
  pickRetry(workerId: string): Promise<CampaignAggregate | null>;
}
