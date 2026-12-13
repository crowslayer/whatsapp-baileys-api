import { IConnectionStateStore } from '@modules/instances/application/runtime/IConnectionStateStore';

export class PairingCodeStore {
  constructor(private readonly connectionStore: IConnectionStateStore) {}

  async execute(params: { instanceId: string; pairingCode: string }): Promise<void> {
    if (!params.instanceId) return;

    await this.connectionStore.setPairingCode(params.instanceId, params.pairingCode);
  }
}
