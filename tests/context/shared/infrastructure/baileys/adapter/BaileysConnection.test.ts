import type { IEventBus } from '@shared/domain/event/IEventBus';
import { BaileysConnection } from '@shared/infrastructure/baileys/adapter/BaileysConnection';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const { mocks } = vi.hoisted(() => {
  const socket = {
    authState: {
      creds: { registered: true },
      keys: {},
    },
    requestPairingCode: vi.fn().mockResolvedValue('123456'),
    ev: { on: vi.fn() },
    user: { id: '5215555555555:1@s.whatsapp.net' },
    end: vi.fn().mockResolvedValue(undefined),
  };

  return {
    mocks: {
      socket,
      create: vi.fn(),
      bind: vi.fn(),
      bindCredentials: vi.fn(),
      publishPairingCode: vi.fn(),
      publish: vi.fn(),
    },
  };
});

vi.mock('@cacheable/node-cache', () => ({
  default: class {
    get() {
      return undefined;
    }

    set() {}
    del() {}
  },
}));

vi.mock('@shared/infrastructure/baileys/connection/BaileysAuthManager', () => ({
  BaileysAuthManager: class {
    constructor(_instanceId?: string) {}
  },
}));

vi.mock('@shared/infrastructure/baileys/connection/BaileysSocketFactory', () => ({
  BaileysSocketFactory: class {
    create = mocks.create;
  },
}));

vi.mock('@shared/infrastructure/baileys/connection/BaileysConnectionEventHandler', () => ({
  BaileysConnectionEventHandler: class {
    bind = mocks.bind;
    bindCredentials = mocks.bindCredentials;
    publishPairingCode = mocks.publishPairingCode;
  },
}));

vi.mock('@shared/infrastructure/baileys/connection/BaileysDisconnectClassifier', () => ({
  BaileysDisconnectClassifier: class {},
}));

vi.mock('pino', () => {
  const logger = {
    warn: vi.fn(),
    error: vi.fn(),
    info: vi.fn(),
    debug: vi.fn(),
    trace: vi.fn(),
    fatal: vi.fn(),
    child: vi.fn(),
    level: 'info',
  };

  logger.child.mockReturnValue(logger);

  return {
    default: vi.fn(() => logger),
  };
});

describe('BaileysConnection', () => {
  let connection: BaileysConnection;

  const createSocketResult = () => ({
    socket: mocks.socket,
    saveCreds: vi.fn(),
  });

  beforeEach(() => {
    vi.clearAllMocks();

    mocks.socket.end.mockResolvedValue(undefined);
    mocks.create.mockResolvedValue(createSocketResult());
    mocks.publishPairingCode.mockResolvedValue(undefined);

    connection = new BaileysConnection('instance-1', {
      publish: mocks.publish,
    } as unknown as IEventBus);
  });

  it('initializes the socket and exposes it after connecting', async () => {
    await connection.connect();

    expect(mocks.create).toHaveBeenCalledOnce();

    expect(mocks.bindCredentials).toHaveBeenCalledWith(mocks.socket, expect.any(Function));

    expect(mocks.bind).toHaveBeenCalledWith(mocks.socket);

    expect(connection.getSocket()).toBe(mocks.socket);
  });

  it('does not initialize multiple sockets when already connected', async () => {
    await connection.connect();
    await connection.connect();

    expect(mocks.create).toHaveBeenCalledOnce();
  });

  it('does not initialize multiple sockets when already connecting', async () => {
    let resolveCreate!: (value: ReturnType<typeof createSocketResult>) => void;

    mocks.create.mockImplementationOnce(
      () =>
        new Promise((resolve) => {
          resolveCreate = resolve;
        })
    );

    const firstConnection = connection.connect();
    const secondConnection = connection.connect();

    expect(mocks.create).toHaveBeenCalledOnce();

    resolveCreate(createSocketResult());

    await Promise.all([firstConnection, secondConnection]);

    expect(connection.getSocket()).toBe(mocks.socket);
  });

  it('publishes pairing code when a phone number is provided', async () => {
    await connection.connect('5215555555555');

    expect(mocks.publishPairingCode).toHaveBeenCalledWith(mocks.socket, '5215555555555');
  });

  it('does not publish pairing code without a phone number', async () => {
    await connection.connect();

    expect(mocks.publishPairingCode).not.toHaveBeenCalled();
  });

  it('throws when the socket has not been initialized', () => {
    expect(() => connection.getSocket()).toThrow('Socket not initialized');
  });

  it('disconnects the socket', async () => {
    await connection.connect();

    await connection.disconnect();

    expect(mocks.socket.end).toHaveBeenCalledOnce();

    expect(() => connection.getSocket()).toThrow('Socket not initialized');
  });

  it('does nothing when disconnecting without an initialized socket', async () => {
    await connection.disconnect();

    expect(mocks.socket.end).not.toHaveBeenCalled();
  });

  it('resets connecting state when socket creation fails', async () => {
    mocks.create.mockRejectedValueOnce(new Error('Connection failed'));

    await expect(connection.connect()).rejects.toThrow('Connection failed');

    mocks.create.mockResolvedValueOnce(createSocketResult());

    await expect(connection.connect()).resolves.toBeUndefined();

    expect(mocks.create).toHaveBeenCalledTimes(2);
  });

  it('resets connecting state when pairing code publication fails', async () => {
    mocks.publishPairingCode.mockRejectedValueOnce(new Error('Pairing code failed'));

    await expect(connection.connect('5215555555555')).rejects.toThrow('Pairing code failed');

    // A subsequent attempt must be allowed.
    mocks.publishPairingCode.mockResolvedValueOnce(undefined);

    await expect(connection.connect('5215555555555')).resolves.toBeUndefined();

    expect(mocks.create).toHaveBeenCalledTimes(2);
  });

  it('allows reconnection after disconnecting', async () => {
    await connection.connect();

    await connection.disconnect();

    await connection.connect();

    expect(mocks.create).toHaveBeenCalledTimes(2);
    expect(connection.getSocket()).toBe(mocks.socket);
  });

  it('allows only one connection attempt while pairing code is pending', async () => {
    let resolvePairing!: () => void;

    const pairingPromise = new Promise<void>((resolve) => {
      resolvePairing = resolve;
    });

    mocks.publishPairingCode.mockReturnValueOnce(pairingPromise);

    const firstConnection = connection.connect('5215555555555');

    await vi.waitFor(() => {
      expect(mocks.publishPairingCode).toHaveBeenCalledOnce();
    });

    const secondConnection = connection.connect();

    expect(mocks.create).toHaveBeenCalledOnce();

    resolvePairing();

    await Promise.all([firstConnection, secondConnection]);

    expect(mocks.create).toHaveBeenCalledOnce();
  });
});
