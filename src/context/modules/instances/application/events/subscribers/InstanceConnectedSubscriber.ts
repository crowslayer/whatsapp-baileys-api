import { IEventSubscriber } from '@shared/domain/event/IEventSubscriber';

import { NotifyInstanceConnected } from '@modules/instances/application/connect/NotifyInstanceConnected';
import { InstanceConnectedEvent } from '@modules/instances/domain/events/InstanceConnectedEvent';

export class InstanceConnectedSubscriber implements IEventSubscriber<InstanceConnectedEvent> {
  constructor(private readonly connected: NotifyInstanceConnected) {}

  subscribedTo(): [typeof InstanceConnectedEvent] {
    return [InstanceConnectedEvent];
  }

  async on(event: InstanceConnectedEvent): Promise<void> {
    const data = event.payload;

    await this.connected.execute(data);
  }
}
