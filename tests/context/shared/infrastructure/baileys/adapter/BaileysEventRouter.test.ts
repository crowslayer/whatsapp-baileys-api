import type { WASocket } from '@whiskeysockets/baileys';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { InstanceAggregate } from '@modules/instances/domain/InstanceAggregate';
import { Name } from '@modules/instances/domain/Name';
import type { IEventBus } from '@shared/domain/event/IEventBus';
import { BaileysEventRouter } from '@shared/infrastructure/baileys/adapter/BaileysEventRouter';

describe('BaileysEventRouter', () => {
  let dispatch: ((events: never) => Promise<void>) | undefined;
  let publish: ReturnType<typeof vi.fn>;
  let socket: WASocket;
  let instance: InstanceAggregate;
  let router: BaileysEventRouter;

  beforeEach(() => {
    vi.clearAllMocks();

    dispatch = undefined;
    publish = vi.fn();

    socket = {
      ev: {
        process: vi.fn((handler: (events: never) => Promise<void>) => {
          dispatch = handler;
        }),
      },
    } as unknown as WASocket;

    instance = InstanceAggregate.create({
      name: Name.create('Primary'),
    });

    router = new BaileysEventRouter(socket, instance, { publish } as unknown as IEventBus);

    router.bind();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('registers the Baileys event processor', () => {
    expect(socket.ev.process).toHaveBeenCalledOnce();
    expect(dispatch).toBeDefined();
  });

  describe('Messages', () => {
    it('does not publish messages when the upsert type is not notify', async () => {
      await dispatch?.({
        'messages.upsert': {
          type: 'append',
          messages: [
            {
              key: {
                remoteJid: '1@s.whatsapp.net',
                fromMe: false,
              },
              message: {
                conversation: 'Hello',
              },
            },
          ],
        },
      } as never);

      expect(publish).not.toHaveBeenCalled();
    });

    it('ignores outgoing messages', async () => {
      await dispatch?.({
        'messages.upsert': {
          type: 'notify',
          messages: [
            {
              key: {
                remoteJid: '1@s.whatsapp.net',
                fromMe: true,
              },
              message: {
                conversation: 'Hello',
              },
            },
          ],
        },
      } as never);

      expect(publish).not.toHaveBeenCalled();
    });

    it('ignores messages without content', async () => {
      await dispatch?.({
        'messages.upsert': {
          type: 'notify',
          messages: [
            {
              key: {
                remoteJid: '1@s.whatsapp.net',
                fromMe: false,
              },
              message: undefined,
            },
          ],
        },
      } as never);

      expect(publish).not.toHaveBeenCalled();
    });
  });

  describe('History Sync', () => {
    it('publishes chats from history synchronization', async () => {
      await dispatch?.({
        'messaging-history.set': {
          chats: [
            {
              id: '1@s.whatsapp.net',
              name: 'Alice',
              unreadCount: 2,
              archived: false,
              muteEndTime: 0,
              lastMsgTimestamp: 1700000000,
            },
          ],
        },
      } as never);

      expect(publish).toHaveBeenCalledOnce();

      const [event] = publish.mock.calls[0][0];

      expect(event).toMatchObject({
        aggregateId: instance.instanceId,
        payload: {
          isHistorySync: true,
          chats: [
            expect.objectContaining({
              chatId: '1@s.whatsapp.net',
              instanceId: instance.id,
              name: 'Alice',
              type: 'chat',
              unreadCount: 2,
              isArchived: false,
              isMuted: false,
            }),
          ],
        },
      });
    });

    it('does not publish history when there are no chats', async () => {
      await dispatch?.({
        'messaging-history.set': {
          chats: [],
        },
      } as never);

      expect(publish).not.toHaveBeenCalled();
    });
  });

  describe('Chats', () => {
    it('publishes chat upsert events', async () => {
      await dispatch?.({
        'chats.upsert': [
          {
            id: '1@s.whatsapp.net',
            name: 'Alice',
            unreadCount: 2,
            archived: false,
            muteEndTime: 0,
            lastMsgTimestamp: 1700000000,
          },
        ],
      } as never);

      expect(publish).toHaveBeenCalledOnce();

      const [event] = publish.mock.calls[0][0];

      expect(event).toMatchObject({
        aggregateId: instance.instanceId,
        payload: {
          isHistorySync: false,
          chats: [
            expect.objectContaining({
              chatId: '1@s.whatsapp.net',
              instanceId: instance.id,
              name: 'Alice',
              type: 'chat',
              unreadCount: 2,
              isArchived: false,
              isMuted: false,
            }),
          ],
        },
      });
    });

    it('ignores chat records without an id', async () => {
      await dispatch?.({
        'chats.upsert': [{ name: 'No id' }],
      } as never);

      expect(publish).not.toHaveBeenCalled();
    });

    it('publishes chat update events', async () => {
      const futureMuteEndTime = Math.floor(Date.now() / 1000) + 3600;

      await dispatch?.({
        'chats.update': [
          {
            id: '1@s.whatsapp.net',
            unreadCount: 3,
            archived: true,
            muteEndTime: futureMuteEndTime,
          },
        ],
      } as never);

      expect(publish).toHaveBeenCalledOnce();

      const [event] = publish.mock.calls[0][0];

      expect(event).toMatchObject({
        aggregateId: instance.instanceId,
        payload: [
          {
            chatId: '1@s.whatsapp.net',
            instanceId: instance.instanceId,
            unreadCount: 3,
            isArchived: true,
            isMuted: true,
          },
        ],
      });
    });

    it('publishes isMuted false when muteEndTime has expired', async () => {
      const expiredMuteEndTime = Math.floor(Date.now() / 1000) - 3600;

      await dispatch?.({
        'chats.update': [
          {
            id: '1@s.whatsapp.net',
            muteEndTime: expiredMuteEndTime,
          },
        ],
      } as never);

      const [event] = publish.mock.calls[0][0];

      expect(event.payload[0]).toMatchObject({
        chatId: '1@s.whatsapp.net',
        isMuted: false,
      });
    });

    it('publishes chat delete events', async () => {
      await dispatch?.({
        'chats.delete': ['2@s.whatsapp.net'],
      } as never);

      expect(publish).toHaveBeenCalledOnce();

      const [event] = publish.mock.calls[0][0];

      expect(event).toMatchObject({
        aggregateId: instance.instanceId,
        payload: {
          chats: ['2@s.whatsapp.net'],
        },
      });
    });
  });

  describe('Contacts', () => {
    it('publishes contact upsert events', async () => {
      await dispatch?.({
        'contacts.upsert': [
          {
            id: '1@s.whatsapp.net',
            name: 'Alice',
          },
        ],
      } as never);

      expect(publish).toHaveBeenCalledOnce();

      const [event] = publish.mock.calls[0][0];

      expect(event).toMatchObject({
        aggregateId: instance.instanceId,
        payload: {
          contacts: [
            {
              contactId: '1@s.whatsapp.net',
              instanceId: instance.instanceId,
              jid: '1@s.whatsapp.net',
              name: 'Alice',
              aliases: [],
              source: 'agenda',
              observedAt: expect.any(Date),
            },
          ],
        },
      });
    });

    it('publishes contact update events', async () => {
      await dispatch?.({
        'contacts.update': [
          {
            id: '1@s.whatsapp.net',
            name: 'Alice Updated',
          },
        ],
      } as never);

      expect(publish).toHaveBeenCalledOnce();

      const [event] = publish.mock.calls[0][0];

      expect(event).toMatchObject({
        aggregateId: instance.instanceId,
        payload: {
          contacts: [
            {
              contactId: '1@s.whatsapp.net',
              instanceId: instance.instanceId,
              name: 'Alice Updated',
              observedAt: expect.any(Date),
            },
          ],
        },
      });
    });

    it('ignores contacts without an id on upsert', async () => {
      await dispatch?.({
        'contacts.upsert': [
          {
            name: 'Alice',
          },
        ],
      } as never);

      expect(publish).not.toHaveBeenCalled();
    });

    it('ignores contacts without an id on update', async () => {
      await dispatch?.({
        'contacts.update': [
          {
            name: 'Alice Updated',
          },
        ],
      } as never);

      expect(publish).not.toHaveBeenCalled();
    });
    it('marks agenda contacts with agenda source', async () => {
      await dispatch?.({
        'contacts.upsert': [
          {
            id: '1@s.whatsapp.net',
            name: 'Alice',
          },
        ],
      } as never);

      const [event] = publish.mock.calls[0][0];

      expect(event.payload.contacts[0].source).toBe('agenda');
    });
  });

  describe('Groups', () => {
    it('publishes group upsert events', async () => {
      await dispatch?.({
        'groups.upsert': [
          {
            id: '123@g.us',
            subject: 'Test Group',
            desc: 'Group description',
            owner: '1@s.whatsapp.net',
            creation: 1700000000,
            inviteCode: 'invite-code',
            participants: [
              {
                id: '1@s.whatsapp.net',
                admin: 'superadmin',
              },
              {
                id: '2@s.whatsapp.net',
                admin: null,
              },
            ],
          },
        ],
      } as never);

      expect(publish).toHaveBeenCalledOnce();

      const [event] = publish.mock.calls[0][0];

      expect(event).toMatchObject({
        aggregateId: instance.instanceId,
        payload: {
          groups: [
            {
              id: '123@g.us',
              subject: 'Test Group',
              description: 'Group description',
              ownerId: '1@s.whatsapp.net',
              participantCount: 2,
              inviteCode: 'invite-code',
              participants: [
                {
                  id: '1@s.whatsapp.net',
                  isAdmin: false,
                  isSuperAdmin: true,
                },
                {
                  id: '2@s.whatsapp.net',
                  isAdmin: false,
                  isSuperAdmin: false,
                },
              ],
            },
          ],
        },
      });
    });

    it('publishes group update events', async () => {
      await dispatch?.({
        'groups.update': [
          {
            id: '123@g.us',
            subject: 'Updated Group',
            desc: 'Updated description',
            owner: '1@s.whatsapp.net',
            creation: 1700000000,
            inviteCode: 'new-code',
            participants: [
              {
                id: '1@s.whatsapp.net',
                admin: 'admin',
              },
            ],
          },
        ],
      } as never);

      expect(publish).toHaveBeenCalledOnce();

      const [event] = publish.mock.calls[0][0];

      expect(event).toMatchObject({
        aggregateId: instance.instanceId,
        payload: {
          updates: [
            {
              id: '123@g.us',
              subject: 'Updated Group',
              description: 'Updated description',
              ownerId: '1@s.whatsapp.net',
              participantCount: 1,
              inviteCode: 'new-code',
              participants: [
                {
                  id: '1@s.whatsapp.net',
                  isAdmin: true,
                  isSuperAdmin: false,
                },
              ],
            },
          ],
        },
      });
    });

    it('publishes group participant update events', async () => {
      await dispatch?.({
        'group-participants.update': {
          id: '123@g.us',
          author: '1@s.whatsapp.net',
          action: 'add',
          participants: [
            {
              id: '2@s.whatsapp.net',
              isAdmin: false,
              isSuperAdmin: false,
            },
          ],
        },
      } as never);

      expect(publish).toHaveBeenCalledOnce();

      const [event] = publish.mock.calls[0][0];

      expect(event).toMatchObject({
        aggregateId: instance.instanceId,
        payload: {
          participants: {
            id: '123@g.us',
            author: '1@s.whatsapp.net',
            action: 'add',
            participants: [
              {
                id: '2@s.whatsapp.net',
                isAdmin: false,
                isSuperAdmin: false,
              },
            ],
          },
        },
      });
    });
  });

  describe('Calls', () => {
    it('publishes call events', async () => {
      const calls = [
        {
          id: 'call-1',
          from: '1@s.whatsapp.net',
        },
      ];

      await dispatch?.({
        call: calls,
      } as never);

      expect(publish).toHaveBeenCalledOnce();

      const [event] = publish.mock.calls[0][0];

      expect(event).toMatchObject({
        aggregateId: instance.instanceId,
        payload: { calls },
      });
    });
  });

  describe('Labels', () => {
    it('publishes label association events', async () => {
      const association = {
        chatId: '1@s.whatsapp.net',
        labelId: 'label-1',
        type: 'add',
      };

      await dispatch?.({
        'labels.association': {
          association,
          type: 'add',
        },
      } as never);

      expect(publish).toHaveBeenCalledOnce();

      const [event] = publish.mock.calls[0][0];

      expect(event).toMatchObject({
        aggregateId: instance.instanceId,
        payload: {
          association,
          type: 'add',
        },
      });
    });

    it('publishes label edit events', async () => {
      const label = {
        id: 'label-1',
        name: 'Important',
        color: 1,
      };

      await dispatch?.({
        'labels.edit': label,
      } as never);

      expect(publish).toHaveBeenCalledOnce();

      const [event] = publish.mock.calls[0][0];

      expect(event).toMatchObject({
        aggregateId: instance.instanceId,
        payload: label,
      });
    });
  });
});
