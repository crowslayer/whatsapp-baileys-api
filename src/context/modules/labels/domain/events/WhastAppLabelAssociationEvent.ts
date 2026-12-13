import { Event, IEventMetadata, SerializedEvent } from '@shared/domain/event/Event';

type LabelAssociation = {
  type: string;
  chatId: string;
  labelId: string;
};

type LabelPayload = {
  association: LabelAssociation;
  type: string;
};

type LabelEventPrimitives = SerializedEvent<
  typeof WhastAppLabelAssociationEvent.EVENT_NAME,
  LabelPayload
>;

type CreateProps = IEventMetadata & {
  payload: LabelPayload;
};

export class WhastAppLabelAssociationEvent extends Event<
  typeof WhastAppLabelAssociationEvent.EVENT_NAME,
  LabelPayload
> {
  static readonly EVENT_NAME = 'whatsapp.label.association' as const;

  readonly payload: Readonly<LabelPayload>;

  readonly eventName = WhastAppLabelAssociationEvent.EVENT_NAME;

  constructor(props: CreateProps) {
    super(props);
    this.payload = this.freezePayload(props.payload);
  }

  static create(props: CreateProps): WhastAppLabelAssociationEvent {
    return new WhastAppLabelAssociationEvent(props);
  }

  static fromPrimitives(primitives: LabelEventPrimitives): WhastAppLabelAssociationEvent {
    return new WhastAppLabelAssociationEvent({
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
