import { ICommandHandler } from '@shared/domain/command/CommandHandler';

import { ContactUpdater } from '@modules/contacts/application/update/ContactUpdater';
import { UpdateContactCommand } from '@modules/contacts/application/update/UpdateContactCommand';

export class UpdateContactCommandHandler implements ICommandHandler<UpdateContactCommand> {
  constructor(private readonly useCase: ContactUpdater) {}

  subscribedTo(): typeof UpdateContactCommand {
    return UpdateContactCommand;
  }

  async handle(command: UpdateContactCommand): Promise<void> {
    await this.useCase.execute(command);
  }
}
