import { IEventBus } from '@shared/domain/event/IEventBus';

import { WhatsAppInstanceRuntime } from '@modules/instances/application/runtime/WhatsAppInstanceRuntime';
import { InstanceAggregate } from '@modules/instances/domain/InstanceAggregate';

export class WhatsAppRuntimeFactory {
  constructor(private readonly domainEventBus: IEventBus) {}

  create(instance: InstanceAggregate): WhatsAppInstanceRuntime {
    return new WhatsAppInstanceRuntime(instance, this.domainEventBus);
  }
}
