import { Event, IEventMetadata, SerializedEvent } from '@shared/domain/event/Event';

type Contact = {
  contactId: string;
  name?: string;
  notify?: string;
  lid?: string;
  phoneNumber?: string;
  username?: string;
  verifiedName?: string;
  imgUrl?: string | null;
  status?: string;
};

type ContactsUpsertedPayload = {
  contacts: Contact[];
};

type ChatEventPrimitives = SerializedEvent<
  typeof WhatsAppContactsUpsertedEvent.EVENT_NAME,
  ContactsUpsertedPayload
>;

type CreateProps = IEventMetadata & {
  payload: ContactsUpsertedPayload;
};

export class WhatsAppContactsUpsertedEvent extends Event<
  typeof WhatsAppContactsUpsertedEvent.EVENT_NAME,
  ContactsUpsertedPayload
> {
  static readonly EVENT_NAME = 'whatsapp.contacts.upserted' as const;

  readonly payload: ContactsUpsertedPayload;

  readonly eventName = WhatsAppContactsUpsertedEvent.EVENT_NAME;

  constructor(props: CreateProps) {
    super(props);
    this.payload = this.freezePayload(props.payload);
  }

  static create(props: CreateProps): WhatsAppContactsUpsertedEvent {
    return new WhatsAppContactsUpsertedEvent(props);
  }

  static fromPrimitives(primitives: ChatEventPrimitives): WhatsAppContactsUpsertedEvent {
    return new WhatsAppContactsUpsertedEvent({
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
