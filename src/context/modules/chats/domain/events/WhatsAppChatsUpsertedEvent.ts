import { Event, IEventMetadata, SerializedEvent } from '@shared/domain/event/Event';

import { IChat } from '@modules/chats/domain/IChat';

type ChatsUpsertedPayload = {
  chats: IChat[];
  isHistorySync: boolean;
};

type ChatEventPrimitives = SerializedEvent<
  typeof WhatsAppChatsUpsertedEvent.EVENT_NAME,
  ChatsUpsertedPayload
>;

type CreateProps = IEventMetadata & {
  payload: ChatsUpsertedPayload;
};

export class WhatsAppChatsUpsertedEvent extends Event<
  typeof WhatsAppChatsUpsertedEvent.EVENT_NAME,
  ChatsUpsertedPayload
> {
  static readonly EVENT_NAME = 'whatsapp.chats.upserted' as const;

  readonly payload: Readonly<ChatsUpsertedPayload>;

  readonly eventName = WhatsAppChatsUpsertedEvent.EVENT_NAME;

  constructor(props: CreateProps) {
    super(props);
    this.payload = this.freezePayload(props.payload);
  }

  static create(props: CreateProps): WhatsAppChatsUpsertedEvent {
    return new WhatsAppChatsUpsertedEvent(props);
  }

  static fromPrimitives(primitives: ChatEventPrimitives): WhatsAppChatsUpsertedEvent {
    return new WhatsAppChatsUpsertedEvent({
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
