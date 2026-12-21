import { UpdateContactCommand } from '@modules/contacts/application/update/UpdateContactCommand';
import { IContactRepository } from '@modules/contacts/domain/IContactRepository';

export class ContactUpdater {
  constructor(private readonly repository: IContactRepository) {}

  async execute(command: UpdateContactCommand): Promise<void> {
    if (command.contacts.length === 0) return;

    await this.repository.updateManyIfExists(command.contacts);
  }
}
