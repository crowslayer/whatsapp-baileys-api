import { describe, expect, it, vi } from 'vitest';

import { RealtimeEventSubscriber } from '@apps/backend/realtime/RealtimeEventSubscriber';
import { RealtimeRooms } from '@apps/backend/realtime/RealtimeRooms';

import { EventSubscribers } from '@shared/infrastructure/event-bus/EventSubscribers';
import { InMemoryEventBus } from '@shared/infrastructure/event-bus/in-memory/InMemoryEventBus';

import { CampaignInitializeEvent } from '@modules/campaign/application/run/event/CampaignInitializeEvent';
import { CampaignProgressUpdatedEvent } from '@modules/campaign/domain/events/CampaignProgressUpdatedEvent';
import { QRCodeGeneratedEvent } from '@modules/instances/domain/events/QRCodeGeneratedEvent';

describe('RealtimeEventSubscriber', () => {
  it('publishes selected events to their rooms and ignores other domain events', async () => {
    const publisher = {
      publish: vi.fn(),
    };

    const bus = new InMemoryEventBus();

    bus.addSubscribers(new EventSubscribers([new RealtimeEventSubscriber(publisher)]));

    const metadata = {
      eventId: 'event-1',
      aggregateId: 'aggregate-1',
    };

    const qr = {
      instanceId: 'instance-1',
      qrCode: 'data:image/png;base64,abc',
      qrText: 'abc',
    };

    const progress = {
      campaignId: 'campaign-1',
      sent: 2,
      failed: 1,
      total: 5,
    };

    await bus.publish([
      QRCodeGeneratedEvent.create({
        ...metadata,
        payload: qr,
      }),
      CampaignProgressUpdatedEvent.create({ ...metadata, payload: progress }),
      CampaignInitializeEvent.create({
        ...metadata,
        payload: {
          campaignId: 'campaign-1',
          instanceId: 'instance-1',
          workerId: 'worker-1',
        },
      }),
    ]);

    expect(publisher.publish).toHaveBeenCalledTimes(2);

    expect(publisher.publish).toHaveBeenCalledWith({
      name: 'qr',
      room: RealtimeRooms.instance('instance-1'),
      payload: qr,
    });

    expect(publisher.publish).toHaveBeenCalledWith({
      name: 'campaign.progress',
      room: RealtimeRooms.campaign('campaign-1'),
      payload: progress,
    });
  });
});
