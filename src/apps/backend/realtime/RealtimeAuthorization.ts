import { IRealtimeAuthorization } from '@apps/backend/realtime/contracts/IRealtimeAuthorization';
import { ISocketUser } from '@apps/backend/realtime/contracts/ISocketUser';

import { IInstanceReadRepository } from '@modules/instances/domain/IInstanceReadRepository';

export interface IInstanceAccessChecker {
  canRead(userId: string, instanceId: string): Promise<boolean>;
}

export interface ICampaignAccessChecker {
  canRead(userId: string, campaignId: string): Promise<boolean>;
}

export class RealtimeAuthorization implements IRealtimeAuthorization {
  constructor(
    private readonly instanceAccessChecker: IInstanceReadRepository,
    private readonly campaignAccessChecker: ICampaignAccessChecker
  ) {}

  async canSubscribeToInstance(user: ISocketUser, instanceId: string): Promise<boolean> {
    if (!user.userId || !instanceId) {
      return false;
    }

    const instance = await this.instanceAccessChecker.findById(instanceId);

    return Boolean(instance); // && instance.userId === user.userId);
  }

  async canSubscribeToCampaign(user: ISocketUser, campaignId: string): Promise<boolean> {
    if (!user.userId || !campaignId) {
      return false;
    }

    const campaign = await this.campaignAccessChecker.canRead(user.userId, campaignId);

    return Boolean(campaign); // && campaign.userId === user.userId);
  }
}
