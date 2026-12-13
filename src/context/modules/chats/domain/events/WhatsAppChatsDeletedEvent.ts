import { Event, IEventMetadata, SerializedEvent } from '@shared/domain/event/Event';

type ChatsDeletePayload = {
  chats: string[];
};

type ChatEventPrimitives = SerializedEvent<
  typeof WhatsAppChatsDeletedEvent.EVENT_NAME,
  ChatsDeletePayload
>;

type CreateProps = IEventMetadata & {
  payload: ChatsDeletePayload;
};

export class WhatsAppChatsDeletedEvent extends Event<
  typeof WhatsAppChatsDeletedEvent.EVENT_NAME,
  ChatsDeletePayload
> {
  static readonly EVENT_NAME = 'whatsapp.chats.deleted' as const;

  readonly payload: Readonly<ChatsDeletePayload>;

  readonly eventName = WhatsAppChatsDeletedEvent.EVENT_NAME;

  constructor(props: CreateProps) {
    super(props);
    this.payload = this.freezePayload(props.payload);
  }

  static create(props: CreateProps): WhatsAppChatsDeletedEvent {
    return new WhatsAppChatsDeletedEvent(props);
  }

  static fromPrimitives(primitives: ChatEventPrimitives): WhatsAppChatsDeletedEvent {
    return new WhatsAppChatsDeletedEvent({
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
