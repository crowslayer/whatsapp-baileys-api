import fs from 'node:fs';
import { rm } from 'node:fs/promises';
import path, { dirname } from 'node:path';

import { AuthenticationState, useSqliteAuthState } from 'baileys';

export interface IBaileysAuthContext {
  state: AuthenticationState;
  saveCreds: () => Promise<void>;
}

export class BaileysAuthManager {
  private _connections = new Map<string, () => Promise<void> | void>();

  constructor(private readonly basePath: string = path.join(process.cwd(), 'sessions')) {}

  async load(instanceId: string): Promise<IBaileysAuthContext> {
    await this.close(instanceId);

    const authPath = this.getPath(instanceId);

    const { state, saveCreds, close } = await useSqliteAuthState({
      dbPath: authPath,
    });

    this._connections.set(instanceId, async () => {
      if (close) await close();
    });

    return {
      state,
      saveCreds,
    };
  }

  async close(instanceId: string): Promise<void> {
    const closeConnection = this._connections.get(instanceId);
    if (closeConnection) {
      await closeConnection();
      this._connections.delete(instanceId);
    }
  }

  async clear(instanceId: string): Promise<void> {
    this.close(instanceId);

    const authPath = this.getPath(instanceId);
    const instanceDir = dirname(authPath);

    await rm(instanceDir, {
      recursive: true,
      force: true,
      maxRetries: 3,
      retryDelay: 100,
    });
  }

  getPath(instanceId: string): string {
    const safeId = instanceId.replace(/[^a-zA-Z0-9-_]/g, '');

    if (!safeId) {
      throw new Error('Invalid instance identifier');
    }

    const sessionDir = path.resolve(process.cwd(), 'sessions', safeId);

    if (!fs.existsSync(sessionDir)) {
      fs.mkdirSync(sessionDir, { recursive: true });
    }

    return path.join(sessionDir, 'session.db');
  }
}
