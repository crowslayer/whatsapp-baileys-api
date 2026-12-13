import { Event, IEventMetadata, SerializedEvent } from '@shared/domain/event/Event';

type LabelPayload = {
  id: string;
  name: string;
  color: number;
  deleted: boolean;
  predefinedId?: string;
};

type LabelEventPrimitives = SerializedEvent<typeof WhastAppLabelEditEvent.EVENT_NAME, LabelPayload>;

type CreateProps = IEventMetadata & {
  payload: LabelPayload;
};

export class WhastAppLabelEditEvent extends Event<
  typeof WhastAppLabelEditEvent.EVENT_NAME,
  LabelPayload
> {
  static readonly EVENT_NAME = 'whatsapp.label.edit' as const;

  readonly payload: Readonly<LabelPayload>;

  readonly eventName = WhastAppLabelEditEvent.EVENT_NAME;

  constructor(props: CreateProps) {
    super(props);
    this.payload = this.freezePayload(props.payload);
  }

  static create(props: CreateProps): WhastAppLabelEditEvent {
    return new WhastAppLabelEditEvent(props);
  }

  static fromPrimitives(primitives: LabelEventPrimitives): WhastAppLabelEditEvent {
    return new WhastAppLabelEditEvent({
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
