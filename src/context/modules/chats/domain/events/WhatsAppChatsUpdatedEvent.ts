import { Event, IEventMetadata, SerializedEvent } from '@shared/domain/event/Event';

type ChatsUpdatedPayload = {
  instanceId: string;
  chatId: string;
  unreadCount?: number;
  isArchived?: boolean;
  isMuted?: boolean;
  lastMessageTimestamp?: Date;
};

type ChatEventPrimitives = SerializedEvent<
  typeof WhatsAppChatsUpdatedEvent.EVENT_NAME,
  ChatsUpdatedPayload[]
>;

type CreateProps = IEventMetadata & {
  payload: ChatsUpdatedPayload[];
};

export class WhatsAppChatsUpdatedEvent extends Event<
  typeof WhatsAppChatsUpdatedEvent.EVENT_NAME,
  ChatsUpdatedPayload[]
> {
  static readonly EVENT_NAME = 'whatsapp.chats.updated' as const;

  readonly payload: Readonly<ChatsUpdatedPayload[]>;

  readonly eventName = WhatsAppChatsUpdatedEvent.EVENT_NAME;

  constructor(props: CreateProps) {
    super(props);
    this.payload = this.freezePayload(props.payload);
  }

  static create(props: CreateProps): WhatsAppChatsUpdatedEvent {
    return new WhatsAppChatsUpdatedEvent(props);
  }

  static fromPrimitives(primitives: ChatEventPrimitives): WhatsAppChatsUpdatedEvent {
    return new WhatsAppChatsUpdatedEvent({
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
