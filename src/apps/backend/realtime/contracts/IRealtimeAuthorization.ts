import { ISocketUser } from '@apps/backend/realtime/contracts/ISocketUser';

export interface IRealtimeAuthorization {
  canSubscribeToInstance(user: ISocketUser, instanceId: string): Promise<boolean>;

  canSubscribeToCampaign(user: ISocketUser, campaignId: string): Promise<boolean>;
}
