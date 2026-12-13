import { rm } from 'node:fs/promises';
import path from 'node:path';

import { AuthenticationState, useMultiFileAuthState } from '@whiskeysockets/baileys';

export interface IBaileysAuthContext {
  state: AuthenticationState;
  saveCreds: () => Promise<void>;
}

export class BaileysAuthManager {
  constructor(private readonly basePath: string = path.join(process.cwd(), 'sessions')) {}

  async load(instanceId: string): Promise<IBaileysAuthContext> {
    const authPath = this.getPath(instanceId);

    const { state, saveCreds } = await useMultiFileAuthState(authPath);

    return {
      state,
      saveCreds,
    };
  }

  async clear(instanceId: string): Promise<void> {
    const authPath = this.getPath(instanceId);

    await rm(authPath, {
      recursive: true,
      force: true,
    });
  }

  getPath(instanceId: string): string {
    const safeId = instanceId.replace(/[^a-zA-Z0-9-_]/g, '');

    if (!safeId) {
      throw new Error('Invalid instance identifier');
    }

    return path.join(this.basePath, safeId);
  }
}
