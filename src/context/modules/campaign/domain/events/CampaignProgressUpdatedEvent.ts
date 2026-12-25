import { Event, IEventMetadata, SerializedEvent } from '@shared/domain/event/Event';

export type CampaignProgressPayload = {
  campaignId: string;
  sent: number;
  failed: number;
  total: number;
};

type CreateProps = IEventMetadata & {
  payload: CampaignProgressPayload;
};

export class CampaignProgressUpdatedEvent extends Event<
  typeof CampaignProgressUpdatedEvent.EVENT_NAME,
  CampaignProgressPayload
> {
  static readonly EVENT_NAME = 'campaign.progress.updated' as const;

  readonly eventName = CampaignProgressUpdatedEvent.EVENT_NAME;
  readonly payload: Readonly<CampaignProgressPayload>;

  private constructor(props: CreateProps) {
    super(props);
    this.payload = this.freezePayload(props.payload);
  }

  static create(props: CreateProps): CampaignProgressUpdatedEvent {
    return new CampaignProgressUpdatedEvent(props);
  }

  static fromPrimitives(
    event: SerializedEvent<typeof CampaignProgressUpdatedEvent.EVENT_NAME, CampaignProgressPayload>
  ): CampaignProgressUpdatedEvent {
    return new CampaignProgressUpdatedEvent({
      eventId: event.eventId,
      aggregateId: event.aggregateId,
      occurredOn: new Date(event.occurredOn),
      correlationId: event.correlationId,
      causationId: event.causationId,
      aggregateVersion: event.aggregateVersion,
      payload: event.payload,
    });
  }
}
