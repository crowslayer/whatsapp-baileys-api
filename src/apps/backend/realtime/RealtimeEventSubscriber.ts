import { IRealtimePublisher } from '@apps/backend/realtime/contracts/IRealtimePublisher';
import { RealtimeRooms } from '@apps/backend/realtime/RealtimeRooms';

import { IEventSubscriber } from '@shared/domain/event/IEventSubscriber';

import { CampaignProgressUpdatedEvent } from '@modules/campaign/domain/events/CampaignProgressUpdatedEvent';
import { QRCodeGeneratedEvent } from '@modules/instances/domain/events/QRCodeGeneratedEvent';

type RealtimeEvent = QRCodeGeneratedEvent | CampaignProgressUpdatedEvent;

export class RealtimeEventSubscriber implements IEventSubscriber<RealtimeEvent> {
  constructor(private readonly publisher: IRealtimePublisher) {}

  subscribedTo(): Array<typeof QRCodeGeneratedEvent | typeof CampaignProgressUpdatedEvent> {
    return [QRCodeGeneratedEvent, CampaignProgressUpdatedEvent];
  }

  async on(event: RealtimeEvent): Promise<void> {
    switch (event.eventName) {
      case QRCodeGeneratedEvent.EVENT_NAME:
        this.publisher.publish({
          name: 'qr',
          room: RealtimeRooms.instance(event.payload.instanceId),
          payload: event.payload,
        });
        break;
      case CampaignProgressUpdatedEvent.EVENT_NAME:
        this.publisher.publish({
          name: 'campaign.progress',
          room: RealtimeRooms.campaign(event.payload.campaignId),
          payload: event.payload,
        });
        break;
    }
  }
}
