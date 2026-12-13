import { IEventSubscriber } from '@shared/domain/event/IEventSubscriber';

import { NotifyInstanceDisconnected } from '@modules/instances/application/disconnect/NotifyInstanceDisconnected';
import { InstanceDisconnectedEvent } from '@modules/instances/domain/events/InstanceDisconnectedEvent';

export class InstanceDisconnectedSubscriber implements IEventSubscriber<InstanceDisconnectedEvent> {
  constructor(private readonly useCase: NotifyInstanceDisconnected) {}

  subscribedTo(): [typeof InstanceDisconnectedEvent] {
    return [InstanceDisconnectedEvent];
  }

  async on(event: InstanceDisconnectedEvent): Promise<void> {
    const data = event.payload;
    await this.useCase.execute(data);
  }
}
