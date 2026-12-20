import { Event, IEventMetadata, SerializedEvent } from '@shared/domain/event/Event';

type GroupsDeletedPayload = {
  groups: string[];
};

type GroupsEventPrimitives = SerializedEvent<
  typeof WhatsAppGroupsDeletedEvent.EVENT_NAME,
  GroupsDeletedPayload
>;

type CreateProps = IEventMetadata & {
  payload: GroupsDeletedPayload;
};

export class WhatsAppGroupsDeletedEvent extends Event<
  typeof WhatsAppGroupsDeletedEvent.EVENT_NAME,
  GroupsDeletedPayload
> {
  static readonly EVENT_NAME = 'whatsapp.groups.deleted' as const;

  readonly payload: Readonly<GroupsDeletedPayload>;

  readonly eventName = WhatsAppGroupsDeletedEvent.EVENT_NAME;

  constructor(props: CreateProps) {
    super(props);
    this.payload = this.freezePayload(props.payload);
  }

  static create(props: CreateProps): WhatsAppGroupsDeletedEvent {
    return new WhatsAppGroupsDeletedEvent(props);
  }

  static fromPrimitives(primitives: GroupsEventPrimitives): WhatsAppGroupsDeletedEvent {
    return new WhatsAppGroupsDeletedEvent({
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
