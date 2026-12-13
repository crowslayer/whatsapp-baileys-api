import { ContainerBuilder } from 'node-dependency-injection';

import { AnyEvent } from '@shared/domain/event/Event';
import { IEventSubscriber } from '@shared/domain/event/IEventSubscriber';
import { IEventSubscribers } from '@shared/domain/event/IEventSubscribers';

export class EventSubscribers implements IEventSubscribers {
  constructor(public readonly items: Array<IEventSubscriber<AnyEvent>>) {}

  static from(container: ContainerBuilder): IEventSubscribers {
    const taggedServices = container.findTaggedServiceIds('subscriber');

    const subscribers: Array<IEventSubscriber<AnyEvent>> = [];

    for (const service of taggedServices) {
      const subscriber = container.get<IEventSubscriber<AnyEvent>>(service.id);
      subscribers.push(subscriber);
    }

    return new EventSubscribers(subscribers);
  }

  from(container: ContainerBuilder): IEventSubscribers {
    return EventSubscribers.from(container);
  }
}
