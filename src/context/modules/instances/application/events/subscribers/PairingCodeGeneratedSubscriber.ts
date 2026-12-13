import { IEventSubscriber } from '@shared/domain/event/IEventSubscriber';

import { PairingCodeStore } from '@modules/instances/application/pairing-code/save/PairingCodeStore';
import { PairingCodeGeneratedEvent } from '@modules/instances/domain/events/PairingCodeGeneratedEvent';

export class PairingCodeGeneratedSubscriber implements IEventSubscriber<PairingCodeGeneratedEvent> {
  constructor(private readonly useCase: PairingCodeStore) {}

  subscribedTo(): Array<typeof PairingCodeGeneratedEvent> {
    return [PairingCodeGeneratedEvent];
  }

  async on(event: PairingCodeGeneratedEvent): Promise<void> {
    const payload = event.payload;
    await this.useCase.execute(payload);
  }
}
