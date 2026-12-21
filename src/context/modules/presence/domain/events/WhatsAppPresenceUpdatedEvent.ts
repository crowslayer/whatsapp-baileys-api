import { Event, IEventMetadata, SerializedEvent } from '@shared/domain/event/Event';

import { IPresenceUpdate } from '@modules/presence/domain/IPresence';

type PresenceEventPrimitives = SerializedEvent<
  typeof WhatsAppPresenceUpdatedEvent.EVENT_NAME,
  IPresenceUpdate
>;

type CreateProps = IEventMetadata & {
  payload: IPresenceUpdate;
};

export class WhatsAppPresenceUpdatedEvent extends Event<
  typeof WhatsAppPresenceUpdatedEvent.EVENT_NAME,
  IPresenceUpdate
> {
  static readonly EVENT_NAME = 'whatsapp.presence.updated' as const;

  readonly payload: Readonly<IPresenceUpdate>;

  readonly eventName = WhatsAppPresenceUpdatedEvent.EVENT_NAME;

  constructor(props: CreateProps) {
    super(props);
    this.payload = this.freezePayload(props.payload);
  }

  static create(props: CreateProps): WhatsAppPresenceUpdatedEvent {
    return new WhatsAppPresenceUpdatedEvent(props);
  }

  static fromPrimitives(primitives: PresenceEventPrimitives): WhatsAppPresenceUpdatedEvent {
    return new WhatsAppPresenceUpdatedEvent({
      aggregateId: primitives.aggregateId,
      eventId: primitives.eventId,
      occurredOn: new Date(primitives.occurredOn),
      correlationId: primitives.correlationId,
      causationId: primitives.causationId,
      aggregateVersion: primitives.aggregateVersion,
      payload: primitives.payload,
    });
  }
}
