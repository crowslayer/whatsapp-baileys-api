import { ISocketUser } from '@apps/backend/realtime/contracts/ISocketUser';

export interface ISocketData {
  user: ISocketUser;
  connectedAt: number;
  subscriptions: Set<string>;
  pendingSubscriptions: Set<string>;
}
