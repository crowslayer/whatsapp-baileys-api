import { Event, IEventMetadata, SerializedEvent } from '@shared/domain/event/Event';

import { IContactUpsert } from '@modules/contacts/domain/IContact';

type ContactDiscoveredPayload = IContactUpsert;

type ContactDiscoveredPrimitives = SerializedEvent<
  typeof WhatsAppContactDiscoveredEvent.EVENT_NAME,
  ContactDiscoveredPayload
>;

type CreateProps = IEventMetadata & {
  payload: ContactDiscoveredPayload;
};

export class WhatsAppContactDiscoveredEvent extends Event<
  typeof WhatsAppContactDiscoveredEvent.EVENT_NAME,
  ContactDiscoveredPayload
> {
  static readonly EVENT_NAME = 'whatsapp.contact.discovered' as const;

  readonly payload: ContactDiscoveredPayload;

  readonly eventName = WhatsAppContactDiscoveredEvent.EVENT_NAME;

  constructor(props: CreateProps) {
    super(props);
    this.payload = this.freezePayload(props.payload);
  }

  static create(props: CreateProps): WhatsAppContactDiscoveredEvent {
    return new WhatsAppContactDiscoveredEvent(props);
  }

  static fromPrimitives(primitives: ContactDiscoveredPrimitives): WhatsAppContactDiscoveredEvent {
    return new WhatsAppContactDiscoveredEvent({
      aggregateId: primitives.aggregateId,
      eventId: primitives.eventId,
      occurredOn: new Date(primitives.occurredOn),
      correlationId: primitives.correlationId,
      causationId: primitives.causationId,
      aggregateVersion: primitives.aggregateVersion,
      payload: {
        ...primitives.payload,
        observedAt: new Date(primitives.payload.observedAt),
      },
    });
  }
}
