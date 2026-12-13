import { Event, IEventMetadata, SerializedEvent } from '@shared/domain/event/Event';

import { IGroupDetails } from '@modules/groups/domain/IGroupService';

type GroupUpdatePayload = {
  updates: Partial<IGroupDetails>[];
};

type GroupEventPrimitives = SerializedEvent<
  typeof WhatsAppGroupUpdateEvent.EVENT_NAME,
  GroupUpdatePayload
>;

type CreateProps = IEventMetadata & {
  payload: GroupUpdatePayload;
};

export class WhatsAppGroupUpdateEvent extends Event<
  typeof WhatsAppGroupUpdateEvent.EVENT_NAME,
  GroupUpdatePayload
> {
  static readonly EVENT_NAME = 'whatsapp.groups.update' as const;

  readonly payload: Readonly<GroupUpdatePayload>;

  readonly eventName = WhatsAppGroupUpdateEvent.EVENT_NAME;

  constructor(props: CreateProps) {
    super(props);
    this.payload = this.freezePayload(props.payload);
  }

  static create(props: CreateProps): WhatsAppGroupUpdateEvent {
    return new WhatsAppGroupUpdateEvent(props);
  }

  static fromPrimitives(primitives: GroupEventPrimitives): WhatsAppGroupUpdateEvent {
    return new WhatsAppGroupUpdateEvent({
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
