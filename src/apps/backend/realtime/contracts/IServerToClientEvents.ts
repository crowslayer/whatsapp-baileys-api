import { CampaignProgressPayload } from '@modules/campaign/domain/events/CampaignProgressUpdatedEvent';
import { QRCodeGeneratedEvent } from '@modules/instances/domain/events/QRCodeGeneratedEvent';

export interface IServerToClientEvents {
  qr: (data: QRCodeGeneratedEvent['payload']) => void;

  campaign: (data: CampaignProgressPayload) => void;
}
