import { Event, IEventMetadata, SerializedEvent } from '@shared/domain/event/Event';

type CallEvent = {
  chatId: string;
  from: string;
  callerPn?: string;
  isGroup?: boolean;
  groupJid?: string;
  id: string;
  date: Date;
  isVideo?: boolean;
  status: string;
  offline: boolean;
  latencyMs?: number;
};

type CallEventPayload = {
  calls: CallEvent[];
};

type CallEventPrimitives = SerializedEvent<
  typeof WhatsAppCallReceivedEvent.EVENT_NAME,
  CallEventPayload
>;

type CreateProps = IEventMetadata & {
  payload: CallEventPayload;
};

export class WhatsAppCallReceivedEvent extends Event<
  typeof WhatsAppCallReceivedEvent.EVENT_NAME,
  CallEventPayload
> {
  static readonly EVENT_NAME = 'whatsapp.call.received' as const;

  readonly payload: Readonly<CallEventPayload>;

  readonly eventName = WhatsAppCallReceivedEvent.EVENT_NAME;

  constructor(props: CreateProps) {
    super(props);
    this.payload = this.freezePayload(props.payload);
  }

  static create(props: CreateProps): WhatsAppCallReceivedEvent {
    return new WhatsAppCallReceivedEvent(props);
  }

  static fromPrimitives(primitives: CallEventPrimitives): WhatsAppCallReceivedEvent {
    return new WhatsAppCallReceivedEvent({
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
