import { CampaignProgressPayload } from '@modules/campaign/domain/events/CampaignProgressUpdatedEvent';
import { QRCodeGeneratedEvent } from '@modules/instances/domain/events/QRCodeGeneratedEvent';

export type RealtimePublication =
  | { name: 'qr'; room: string; payload: QRCodeGeneratedEvent['payload'] }
  | { name: 'campaign.progress'; room: string; payload: CampaignProgressPayload };

export interface IRealtimePublisher {
  publish(message: RealtimePublication): void;
}
