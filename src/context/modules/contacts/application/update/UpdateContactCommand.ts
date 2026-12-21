import { Command } from '@shared/domain/command/Command';

import { IContactUpdate } from '@modules/contacts/domain/IContact';

export class UpdateContactCommand extends Command<void> {
  constructor(readonly contacts: IContactUpdate[]) {
    super();
  }
}
