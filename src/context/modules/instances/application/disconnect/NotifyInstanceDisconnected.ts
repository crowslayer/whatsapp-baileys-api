import { InstanceDisconnectedPayload } from '@modules/instances/domain/events/InstanceDisconnectedEvent';
import { IInstanceRepository } from '@modules/instances/domain/IInstanceRepository';
import { InstanceId } from '@modules/instances/domain/InstanceId';

export class NotifyInstanceDisconnected {
  constructor(private readonly repository: IInstanceRepository) {}

  async execute(payload: InstanceDisconnectedPayload): Promise<void> {
    if (!payload.instanceId) return;

    const instance = await this.repository.findById(InstanceId.fromString(payload.instanceId));
    if (!instance) return;

    instance.disconnect(payload.reason);
    await this.repository.update(instance);
  }
}
