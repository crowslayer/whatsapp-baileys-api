import { Event, IEventMetadata, SerializedEvent } from '@shared/domain/event/Event';

import { IGroupDetails } from '@modules/groups/domain/IGroupService';

type GroupUpsertPayload = {
  groups: IGroupDetails[];
};

type GroupEventPrimitives = SerializedEvent<
  typeof WhatsAppGroupUpsertEvent.EVENT_NAME,
  GroupUpsertPayload
>;

type CreateProps = IEventMetadata & {
  payload: GroupUpsertPayload;
};

export class WhatsAppGroupUpsertEvent extends Event<
  typeof WhatsAppGroupUpsertEvent.EVENT_NAME,
  GroupUpsertPayload
> {
  static readonly EVENT_NAME = 'whatsapp.groups.upsert' as const;

  readonly payload: Readonly<GroupUpsertPayload>;

  readonly eventName = WhatsAppGroupUpsertEvent.EVENT_NAME;

  constructor(props: CreateProps) {
    super(props);
    this.payload = this.freezePayload(props.payload);
  }

  static create(props: CreateProps): WhatsAppGroupUpsertEvent {
    return new WhatsAppGroupUpsertEvent(props);
  }

  static fromPrimitives(primitives: GroupEventPrimitives): WhatsAppGroupUpsertEvent {
    return new WhatsAppGroupUpsertEvent({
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
