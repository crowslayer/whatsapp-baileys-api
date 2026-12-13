import makeWASocket, {
  CacheStore,
  WASocket,
  fetchLatestBaileysVersion,
  isJidBroadcast,
  makeCacheableSignalKeyStore,
} from '@whiskeysockets/baileys';
import pino from 'pino';

import { BaileysAuthManager } from '@shared/infrastructure/baileys/connection/BaileysAuthManager';

export interface IBaileysSocketContext {
  socket: WASocket;
  saveCreds: () => Promise<void>;
}

const date = new Date();
const trasport = {
  transport: {
    targets: [
      {
        target: 'pino/file',
        level: 'trace',
        options: {
          destination: `./logs/bayileys/logs/baileys.connection-${'trace'}-${date.toJSON().slice(0, 10)}.log`,
          mkdir: true,
        },
      },
    ],
  },
};

export class BaileysSocketFactory {
  private _logger = pino({ level: 'info', ...trasport });

  constructor(
    private readonly authManager: BaileysAuthManager,
    private readonly msgRetryCounterCache: CacheStore
  ) {}

  async create(instanceId: string): Promise<IBaileysSocketContext> {
    const { state, saveCreds } = await this.authManager.load(instanceId);
    const { version } = await fetchLatestBaileysVersion();

    const socket = makeWASocket({
      version,
      logger: this._logger,
      auth: {
        creds: state.creds,
        keys: makeCacheableSignalKeyStore(state.keys, this._logger),
      },
      browser: ['WhatsApp API', 'Chrome', '4.0.0'],
      markOnlineOnConnect: false,
      syncFullHistory: false,
      msgRetryCounterCache: this.msgRetryCounterCache,
      generateHighQualityLinkPreview: true,
      maxMsgRetryCount: 5,
      connectTimeoutMs: 20_000,
      defaultQueryTimeoutMs: 60_000,
      keepAliveIntervalMs: 30_000,
      shouldIgnoreJid: isJidBroadcast,
    });

    return { socket, saveCreds };
  }
}
