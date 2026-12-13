import { Event, IEventMetadata, SerializedEvent } from '@shared/domain/event/Event';

import { IGroupParticipant } from '@modules/groups/domain/IGroupService';

type ParticipantUpdate = {
  id: string;
  author: string;
  authorPn?: string;
  authorUsername?: string;
  participants: IGroupParticipant[];
  action: string;
};

type ParticipantUpdatePayload = {
  participants: ParticipantUpdate;
};

type GroupEventPrimitives = SerializedEvent<
  typeof WhatsAppGroupParticipantsUpdateEvent.EVENT_NAME,
  ParticipantUpdatePayload
>;

type CreateProps = IEventMetadata & {
  payload: ParticipantUpdatePayload;
};

export class WhatsAppGroupParticipantsUpdateEvent extends Event<
  typeof WhatsAppGroupParticipantsUpdateEvent.EVENT_NAME,
  ParticipantUpdatePayload
> {
  static readonly EVENT_NAME = 'whatsapp.groups.participants.update' as const;

  readonly payload: Readonly<ParticipantUpdatePayload>;

  readonly eventName = WhatsAppGroupParticipantsUpdateEvent.EVENT_NAME;

  constructor(props: CreateProps) {
    super(props);
    this.payload = this.freezePayload(props.payload);
  }

  static create(props: CreateProps): WhatsAppGroupParticipantsUpdateEvent {
    return new WhatsAppGroupParticipantsUpdateEvent(props);
  }

  static fromPrimitives(primitives: GroupEventPrimitives): WhatsAppGroupParticipantsUpdateEvent {
    return new WhatsAppGroupParticipantsUpdateEvent({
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
