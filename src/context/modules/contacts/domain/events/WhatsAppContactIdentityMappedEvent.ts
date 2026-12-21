import { Event, IEventMetadata, SerializedEvent } from '@shared/domain/event/Event';

export interface IContactIdentityMapping {
  pn: string;
  lid: string;
}

type ContactIdentityMappedPayload = {
  mapping: IContactIdentityMapping;
};

type Primitives = SerializedEvent<
  typeof WhatsAppContactIdentityMappedEvent.EVENT_NAME,
  ContactIdentityMappedPayload
>;

type CreateProps = IEventMetadata & {
  payload: ContactIdentityMappedPayload;
};

export class WhatsAppContactIdentityMappedEvent extends Event<
  typeof WhatsAppContactIdentityMappedEvent.EVENT_NAME,
  ContactIdentityMappedPayload
> {
  static readonly EVENT_NAME = 'whatsapp.contact.identity.mapped' as const;

  readonly payload: ContactIdentityMappedPayload;

  readonly eventName = WhatsAppContactIdentityMappedEvent.EVENT_NAME;

  constructor(props: CreateProps) {
    super(props);
    this.payload = this.freezePayload(props.payload);
  }

  static create(props: CreateProps): WhatsAppContactIdentityMappedEvent {
    return new WhatsAppContactIdentityMappedEvent(props);
  }

  static fromPrimitives(primitives: Primitives): WhatsAppContactIdentityMappedEvent {
    return new WhatsAppContactIdentityMappedEvent({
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
