import { Command } from '@shared/domain/command/Command';

import { IContactUpsert } from '@modules/contacts/domain/IContact';

export class UpsertContactCommand extends Command<void> {
  constructor(readonly contacts: IContactUpsert[]) {
    super();
  }
}
