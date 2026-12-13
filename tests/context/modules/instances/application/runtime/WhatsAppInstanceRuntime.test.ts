import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { WhatsAppInstanceRuntime } from '@modules/instances/application/runtime/WhatsAppInstanceRuntime';
import { InstanceAggregate } from '@modules/instances/domain/InstanceAggregate';
import { Name } from '@modules/instances/domain/Name';
import type { IEventBus } from '@shared/domain/event/IEventBus';

const { runtimeMocks } = vi.hoisted(() => ({
  runtimeMocks: {
    connection: {
      connect: vi.fn().mockResolvedValue(undefined),
      getSocket: vi.fn().mockReturnValue({}),
      disconnect: vi.fn().mockResolvedValue(undefined),
      onDisconnect: vi.fn(),
    },
    messaging: { sendText: vi.fn() },
    groups: { createGroup: vi.fn() },
    presence: { sendPresence: vi.fn() },
    profile: { getStatus: vi.fn() },
    privacy: { fetchBlocklist: vi.fn() },
    chatState: { archiveChat: vi.fn() },
    bind: vi.fn(),
  },
}));

vi.mock('@shared/infrastructure/baileys/adapter/BaileysConnection', () => ({
  BaileysConnection: vi.fn(function () {
    return runtimeMocks.connection;
  }),
}));

vi.mock('@shared/infrastructure/baileys/adapter/BaileysMessageService', () => ({
  BaileysMessageService: vi.fn(function () {
    return runtimeMocks.messaging;
  }),
}));

vi.mock('@shared/infrastructure/baileys/adapter/BaileysGroupsService', () => ({
  BaileysGroupsService: vi.fn(function () {
    return runtimeMocks.groups;
  }),
}));

vi.mock('@shared/infrastructure/baileys/adapter/BaileysPresenceService', () => ({
  BaileysPresenceService: vi.fn(function () {
    return runtimeMocks.presence;
  }),
}));

vi.mock('@shared/infrastructure/baileys/adapter/BaileysProfileService', () => ({
  BaileysProfileService: vi.fn(function () {
    return runtimeMocks.profile;
  }),
}));

vi.mock('@shared/infrastructure/baileys/adapter/BaileysPrivacyService', () => ({
  BaileysPrivacyService: vi.fn(function () {
    return runtimeMocks.privacy;
  }),
}));

vi.mock('@shared/infrastructure/baileys/adapter/BaileysChatStateService', () => ({
  BaileysChatStateService: vi.fn(function () {
    return runtimeMocks.chatState;
  }),
}));

vi.mock('@shared/infrastructure/baileys/adapter/BaileysEventRouter', () => ({
  BaileysEventRouter: vi.fn(function () {
    return { bind: runtimeMocks.bind };
  }),
}));

describe('WhatsAppInstanceRuntime', () => {
  const socket = {};

  let runtime: WhatsAppInstanceRuntime;
  let instance: InstanceAggregate;

  const createRuntime = () => {
    instance = InstanceAggregate.create({
      name: Name.create('Primary'),
    });

    runtime = new WhatsAppInstanceRuntime(instance, {
      publish: vi.fn(),
    } as unknown as IEventBus);

    return runtime;
  };

  beforeEach(() => {
    vi.clearAllMocks();

    runtimeMocks.connection.connect.mockResolvedValue(undefined);
    runtimeMocks.connection.getSocket.mockReturnValue(socket);
    runtimeMocks.connection.disconnect.mockResolvedValue(undefined);
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('connects using the provided phone number', async () => {
    createRuntime();

    await runtime.start('5215555555555');

    expect(runtimeMocks.connection.connect).toHaveBeenCalledWith('5215555555555');
  });

  it('connects without a phone number', async () => {
    createRuntime();

    await runtime.start();

    expect(runtimeMocks.connection.connect).toHaveBeenCalledWith(undefined);
  });

  it('registers a disconnect handler during initialization', async () => {
    createRuntime();

    await runtime.start();

    expect(runtimeMocks.connection.onDisconnect).toHaveBeenCalledOnce();
    expect(runtimeMocks.connection.onDisconnect).toHaveBeenCalledWith(expect.any(Function));
  });

  it('initializes all services using the connection socket', async () => {
    createRuntime();

    await runtime.start();

    expect(runtimeMocks.connection.getSocket).toHaveBeenCalledOnce();

    expect(runtime.messaging).toBe(runtimeMocks.messaging);
    expect(runtime.groups).toBe(runtimeMocks.groups);
    expect(runtime.presence).toBe(runtimeMocks.presence);
    expect(runtime.profile).toBe(runtimeMocks.profile);
    expect(runtime.privacy).toBe(runtimeMocks.privacy);
    expect(runtime.chatState).toBe(runtimeMocks.chatState);
  });

  it('binds the Baileys event router after connecting', async () => {
    createRuntime();

    await runtime.start();

    expect(runtimeMocks.connection.connect).toHaveBeenCalledOnce();
    expect(runtimeMocks.connection.getSocket).toHaveBeenCalledOnce();
    expect(runtimeMocks.bind).toHaveBeenCalledOnce();
  });

  it('stops the underlying connection', async () => {
    createRuntime();

    await runtime.start();
    await runtime.stop();

    expect(runtimeMocks.connection.disconnect).toHaveBeenCalledOnce();
  });

  it('forwards disconnect events to the registered handler', async () => {
    createRuntime();

    const handler = vi.fn();

    runtime.onDisconnect(handler);

    await runtime.start();

    const registeredCallback = runtimeMocks.connection.onDisconnect.mock.calls[0][0];

    const event = {
      type: 'TRANSIENT',
      reason: 'Connection lost',
    };

    registeredCallback(event);

    expect(handler).toHaveBeenCalledWith(event);
    expect(handler).toHaveBeenCalledOnce();
  });

  it('does not fail when no disconnect handler is registered', async () => {
    createRuntime();

    await runtime.start();

    const registeredCallback = runtimeMocks.connection.onDisconnect.mock.calls[0][0];

    expect(() => {
      registeredCallback({
        type: 'TRANSIENT',
        reason: 'Connection lost',
      });
    }).not.toThrow();
  });

  it('does not initialize services when connection fails', async () => {
    createRuntime();

    runtimeMocks.connection.connect.mockRejectedValueOnce(new Error('Connection failed'));

    await expect(runtime.start()).rejects.toThrow('Connection failed');

    expect(runtimeMocks.connection.getSocket).not.toHaveBeenCalled();
    expect(runtimeMocks.bind).not.toHaveBeenCalled();
  });
});
