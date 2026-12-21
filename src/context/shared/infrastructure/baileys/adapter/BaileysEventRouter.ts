import { Chat, GroupMetadata, WAMessage, WASocket } from 'baileys';

import { EventId } from '@shared/domain/event/EventId';
import { IEventBus } from '@shared/domain/event/IEventBus';
import { BaileysMessageMapper } from '@shared/infrastructure/baileys/mappers/BaileysMessageMapper';

import { WhatsAppChatsDeletedEvent } from '@modules/chats/domain/events/WhatsAppChatsDeletedEvent';
import { WhatsAppChatsUpdatedEvent } from '@modules/chats/domain/events/WhatsAppChatsUpdatedEvent';
import { WhatsAppChatsUpsertedEvent } from '@modules/chats/domain/events/WhatsAppChatsUpsertedEvent';
import { IChat } from '@modules/chats/domain/IChat';
import { WhatsAppContactDiscoveredEvent } from '@modules/contacts/domain/events/WhatsAppContactDiscoveredEvent';
import { WhatsAppContactIdentityMappedEvent } from '@modules/contacts/domain/events/WhatsAppContactIdentityMappedEvent';
import { WhatsAppContactsUpdatedEvent } from '@modules/contacts/domain/events/WhatsAppContactsUpdatedEvent';
import { WhatsAppContactsUpsertedEvent } from '@modules/contacts/domain/events/WhatsAppContactsUpsertedEvent';
import { BaileysContactMapper } from '@modules/contacts/infrastructure/mappers/BaileysContactMapper';
import { WhatsAppGroupParticipantsUpdateEvent } from '@modules/groups/domain/events/WhatsAppGroupParticipantsUpdateEvent';
import { WhatsAppGroupUpdateEvent } from '@modules/groups/domain/events/WhatsAppGroupUpdateEvent';
import { WhatsAppGroupUpsertEvent } from '@modules/groups/domain/events/WhatsAppGroupUpsertEvent';
import { IGroupUpdate } from '@modules/groups/domain/IGroup';
import { IGroupDetails } from '@modules/groups/domain/IGroupService';
import { WhatsAppCallReceivedEvent } from '@modules/instances/domain/events/WhatsAppCallReceivedEvent';
import { InstanceAggregate } from '@modules/instances/domain/InstanceAggregate';
import { WhastAppLabelAssociationEvent } from '@modules/labels/domain/events/WhastAppLabelAssociationEvent';
import { WhastAppLabelEditEvent } from '@modules/labels/domain/events/WhastAppLabelEditEvent';
import { IncomingWhatsAppMessage } from '@modules/messages/domain/events/IncomingWhatsAppMessage';
import { WhatsAppPresenceUpdatedEvent } from '@modules/presence/domain/events/WhatsAppPresenceUpdatedEvent';
import { IPresence } from '@modules/presence/domain/IPresence';

export class BaileysEventRouter {
  constructor(
    private readonly socket: WASocket,
    private readonly instance: InstanceAggregate,
    private readonly eventBus: IEventBus
  ) {}

  // eslint-disable-next-line
  bind() {
    // eslint-disable-next-line
    this.socket.ev.process(async (events) => {
      // ─────────────────────────────────────────────
      // Messages
      // ─────────────────────────────────────────────
      if (events['messages.upsert']) {
        const { messages, type } = events['messages.upsert'];

        if (type === 'notify') {
          const domainEvents = messages
            .filter((msg) => !msg.key.fromMe && msg.message)
            .map((msg) => {
              this.publishContactFromMessage(msg);
              return BaileysMessageMapper.toIncomingMessage(this.instance.instanceId, msg);
            })
            .filter((payload): payload is NonNullable<typeof payload> => Boolean(payload))
            .map((payload) =>
              IncomingWhatsAppMessage.create({
                aggregateId: this.instance.instanceId,
                eventId: EventId.create().value,
                occurredOn: new Date(),
                payload,
              })
            );
          if (domainEvents.length > 0) {
            this.eventBus.publish(domainEvents);
          }
        }
      }

      // ─────────────────────────────────────────────
      // History Sync
      // ─────────────────────────────────────────────
      if (events['messaging-history.set']) {
        const { chats } = events['messaging-history.set'];

        if (chats?.length) {
          const mapped = chats.map((chat) => this.mapChat(chat)).filter((c) => c !== null);
          if (mapped.length > 0) {
            this.eventBus.publish([
              WhatsAppChatsUpsertedEvent.create({
                aggregateId: this.instance.instanceId,
                eventId: EventId.create().value,
                occurredOn: new Date(),
                payload: { chats: mapped, isHistorySync: true },
              }),
            ]);
          }
        }
      }

      // ─────────────────────────────────────────────
      // Chats
      // ─────────────────────────────────────────────
      if (events['chats.upsert']) {
        const mapped = events['chats.upsert'].map((c) => this.mapChat(c)).filter((c) => c !== null);

        if (mapped.length > 0) {
          this.eventBus.publish([
            WhatsAppChatsUpsertedEvent.create({
              aggregateId: this.instance.instanceId,
              eventId: EventId.create().value,
              occurredOn: new Date(),
              payload: { chats: mapped, isHistorySync: false },
            }),
          ]);
        }
      }

      if (events['chats.update']) {
        const updates = events['chats.update']
          .filter((u) => u.id)
          .map((u) => {
            const muteEndTime = Number(u.muteEndTime?.toString() ?? 0);

            return {
              chatId: String(u.id),
              instanceId: this.instance.instanceId,
              ...(u.unreadCount !== undefined &&
                u.unreadCount !== null && { unreadCount: u.unreadCount }),
              ...(u.archived !== undefined && { isArchived: u.archived ?? false }),
              ...(u.muteEndTime !== undefined && { isMuted: muteEndTime > Date.now() / 1000 }),
              ...(u.lastMessageRecvTimestamp != null && {
                lastMessageTimestamp: new Date(Number(u.lastMessageRecvTimestamp) * 1000),
              }),
            };
          });

        if (updates.length > 0) {
          this.eventBus.publish([
            WhatsAppChatsUpdatedEvent.create({
              aggregateId: this.instance.instanceId,
              eventId: EventId.create().value,
              occurredOn: new Date(),
              payload: updates,
            }),
          ]);
        }
      }

      if (events['chats.delete']) {
        const chats = events['chats.delete'];

        if (chats) {
          this.eventBus.publish([
            WhatsAppChatsDeletedEvent.create({
              aggregateId: this.instance.instanceId,
              eventId: EventId.create().value,
              occurredOn: new Date(),
              payload: { chats },
            }),
          ]);
        }
      }

      // ─────────────────────────────────────────────
      // Contacts
      // ─────────────────────────────────────────────
      if (events['contacts.upsert']) {
        const contacts = events['contacts.upsert']
          .map((contact) =>
            BaileysContactMapper.toDomain(this.instance.instanceId, contact, 'agenda')
          )
          .filter((contact) => contact !== null);

        if (contacts.length > 0) {
          this.eventBus.publish([
            WhatsAppContactsUpsertedEvent.create({
              aggregateId: this.instance.instanceId,
              eventId: EventId.create().value,
              occurredOn: new Date(),
              payload: { contacts },
            }),
          ]);
        }
      }

      if (events['contacts.update']) {
        const contacts = events['contacts.update']
          .map((contact) =>
            BaileysContactMapper.toUpdateDomain(this.instance.instanceId, contact, 'agenda')
          )
          .filter((contact): contact is NonNullable<typeof contact> => contact !== null);

        if (contacts.length > 0) {
          this.eventBus.publish([
            WhatsAppContactsUpdatedEvent.create({
              aggregateId: this.instance.instanceId,
              eventId: EventId.create().value,
              occurredOn: new Date(),
              payload: { contacts },
            }),
          ]);
        }
      }

      // ─────────────────────────────────────────────
      // Presence
      // ─────────────────────────────────────────────
      if (events['presence.update']) {
        const presence = events['presence.update'];
        const presences: IPresence[] = Object.entries(presence.presences).map(
          ([participantId, data]) => ({
            participantId,
            status: data.lastKnownPresence,
            ...(data.lastSeen !== undefined && {
              lastSeen: data.lastSeen,
            }),
          })
        );

        if (presences.length > 0) {
          this.eventBus.publish([
            WhatsAppPresenceUpdatedEvent.create({
              aggregateId: this.instance.instanceId,
              eventId: EventId.create().value,
              occurredOn: new Date(),
              payload: {
                chatId: presence.id,
                presences,
              },
            }),
          ]);
        }
      }

      // ─────────────────────────────────────────────
      // Groups
      // ─────────────────────────────────────────────
      if (events['groups.upsert']) {
        const groups = events['groups.upsert'].map((group) => this.toGroupDetails(group));
        const event = WhatsAppGroupUpsertEvent.create({
          aggregateId: this.instance.instanceId,
          eventId: EventId.create().value,
          occurredOn: new Date(),
          payload: { groups },
        });

        this.eventBus.publish([event]);
      }

      if (events['groups.update']) {
        const groups: IGroupUpdate[] = events['groups.update']
          .filter(
            (group): group is typeof group & { id: string } =>
              typeof group.id === 'string' && group.id.length > 0
          )
          .map((group) => {
            const participants = group.participants?.map((participant) => ({
              id: participant.id,
              isAdmin: participant.admin === 'admin',
              isSuperAdmin: participant.admin === 'superadmin',
            }));

            return {
              id: group.id,
              ...(group.subject !== undefined && {
                subject: group.subject,
              }),
              ...(group.desc !== undefined && {
                description: group.desc,
              }),
              ...(group.owner !== undefined && {
                ownerId: group.owner,
              }),
              ...(group.creation !== undefined && {
                creationDate: new Date(group.creation * 1000),
              }),
              ...(group.inviteCode !== undefined && {
                inviteCode: group.inviteCode,
              }),
              ...(participants !== undefined && {
                participants,
                participantCount: participants.length,
              }),
            };
          });

        if (groups.length > 0) {
          const event = WhatsAppGroupUpdateEvent.create({
            aggregateId: this.instance.instanceId,
            eventId: EventId.create().value,
            occurredOn: new Date(),
            payload: { updates: groups },
          });

          this.eventBus.publish([event]);
        }
      }

      if (events['group-participants.update']) {
        const participant = events['group-participants.update'];
        const participants = participant.participants.map((participant) => {
          return {
            id: participant.id,
            isAdmin: participant.isAdmin ?? false,
            isSuperAdmin: participant.isSuperAdmin ?? false,
          };
        });

        const update = {
          id: participant.id,
          author: participant.author,
          authorPn: participant.authorPn ?? undefined,
          authorUsername: participant.authorUsername ?? undefined,
          participants,
          action: participant.action,
        };

        const event = WhatsAppGroupParticipantsUpdateEvent.create({
          aggregateId: this.instance.instanceId,
          eventId: EventId.create().value,
          occurredOn: new Date(),
          payload: { participants: update },
        });

        this.eventBus.publish([event]);
      }

      // ─────────────────────────────────────────────
      // Calls
      // ─────────────────────────────────────────────
      if (events['call']) {
        const calls = events['call'];
        this.eventBus.publish([
          WhatsAppCallReceivedEvent.create({
            aggregateId: this.instance.instanceId,
            eventId: EventId.create().value,
            occurredOn: new Date(),
            payload: { calls },
          }),
        ]);
      }

      // ─────────────────────────────────────────────
      // Labels
      // ─────────────────────────────────────────────
      if (events['labels.association']) {
        const label = events['labels.association'];
        const association = {
          association: {
            chatId: label.association.chatId,
            labelId: label.association.labelId,
            type: label.association.type,
          },
          type: label.type,
        };

        this.eventBus.publish([
          WhastAppLabelAssociationEvent.create({
            aggregateId: this.instance.instanceId,
            eventId: EventId.create().value,
            occurredOn: new Date(),
            payload: association,
          }),
        ]);
      }

      if (events['labels.edit']) {
        const label = events['labels.edit'];

        this.eventBus.publish([
          WhastAppLabelEditEvent.create({
            aggregateId: this.instance.instanceId,
            // eslint-disable-next-line
            eventId: EventId.create().value,
            occurredOn: new Date(),
            payload: label,
          }),
        ]);
      }
      // ─────────────────────────────────────────────
      // Lid
      // ─────────────────────────────────────────────
      if (events['lid-mapping.update']) {
        const lidMapping = events['lid-mapping.update'];
        const mapping = BaileysContactMapper.toIdentityMapping(lidMapping);
        if (mapping) {
          this.eventBus.publish([
            WhatsAppContactIdentityMappedEvent.create({
              aggregateId: this.instance.instanceId,
              eventId: EventId.create().value,
              occurredOn: new Date(),
              payload: { mapping },
            }),
          ]);
        }
      }
    });
  }

  private publishContactFromMessage(msg: WAMessage): void {
    if (msg.key.fromMe || !msg.message) return;

    const isGroup = msg.key.remoteJid?.endsWith('@g.us');

    if (isGroup) return;

    const contact = BaileysContactMapper.fromIncomingMessage(
      this.instance.instanceId,
      msg.key.remoteJid ?? '',
      msg.key.remoteJidAlt
    );

    if (!contact) return;

    this.eventBus.publish([
      WhatsAppContactDiscoveredEvent.create({
        aggregateId: this.instance.instanceId,
        eventId: EventId.create().value,
        occurredOn: new Date(),
        payload: contact,
      }),
    ]);
  }

  // ─────────────────────────────────────────────
  // Mapper → Infra → Domain shape
  // ─────────────────────────────────────────────
  private mapChat(chat: Chat): IChat | null {
    if (!chat?.id) return null;

    return {
      chatId: String(chat.id),
      instanceId: this.instance.id,
      name: chat.name || chat.id,
      type: chat.id.endsWith('@g.us') ? 'group' : 'chat',
      unreadCount: chat.unreadCount ?? 0,
      isArchived: chat.archived ?? false,
      isMuted: !!chat.muteEndTime,
      lastMessageTimestamp: chat.lastMessageRecvTimestamp
        ? new Date(chat.lastMessageRecvTimestamp * 1000)
        : undefined,
      participantCount: chat.participant ? chat.participant.length : undefined,
      description: chat.description || undefined,
    };
  }

  private toGroupDetails(metadata: GroupMetadata): IGroupDetails {
    const participants = metadata.participants.map((participant) => ({
      id: participant.id,
      isAdmin: participant.admin === 'admin',
      isSuperAdmin: participant.admin === 'superadmin',
    }));

    return {
      id: metadata.id,
      subject: metadata.subject,
      description: metadata.desc ?? undefined,
      ownerId: metadata.owner ?? undefined,
      participants,
      creationDate: metadata.creation ? new Date(metadata.creation * 1000) : undefined,
      participantCount: participants.length,
      inviteCode: metadata.inviteCode,
    };
  }
}
