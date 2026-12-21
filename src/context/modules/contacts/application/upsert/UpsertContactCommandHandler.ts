import { ICommandHandler } from '@shared/domain/command/CommandHandler';

import { ContactUpserter } from '@modules/contacts/application/upsert/ContactUpserter';
import { UpsertContactCommand } from '@modules/contacts/application/upsert/UpsertContactCommand';

export class UpsertContactCommandHandler implements ICommandHandler<UpsertContactCommand> {
  constructor(private readonly useCase: ContactUpserter) {}

  subscribedTo(): typeof UpsertContactCommand {
    return UpsertContactCommand;
  }

  async handle(command: UpsertContactCommand): Promise<void> {
    await this.useCase.execute(command);
  }
}
