import { Event, IEventMetadata, SerializedEvent } from '@shared/domain/event/Event';

import { IContactUpdate } from '@modules/contacts/domain/IContact';

type ContactsUpdatedPayload = {
  contacts: IContactUpdate[];
};

type ChatEventPrimitives = SerializedEvent<
  typeof WhatsAppContactsUpdatedEvent.EVENT_NAME,
  ContactsUpdatedPayload
>;

type CreateProps = IEventMetadata & {
  payload: ContactsUpdatedPayload;
};

export class WhatsAppContactsUpdatedEvent extends Event<
  typeof WhatsAppContactsUpdatedEvent.EVENT_NAME,
  ContactsUpdatedPayload
> {
  static readonly EVENT_NAME = 'whatsapp.contacts.updated' as const;

  readonly payload: ContactsUpdatedPayload;

  readonly eventName = WhatsAppContactsUpdatedEvent.EVENT_NAME;

  constructor(props: CreateProps) {
    super(props);
    this.payload = this.freezePayload(props.payload);
  }

  static create(props: CreateProps): WhatsAppContactsUpdatedEvent {
    return new WhatsAppContactsUpdatedEvent(props);
  }

  static fromPrimitives(primitives: ChatEventPrimitives): WhatsAppContactsUpdatedEvent {
    return new WhatsAppContactsUpdatedEvent({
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
