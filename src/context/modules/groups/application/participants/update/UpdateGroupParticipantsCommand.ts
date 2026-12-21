import { Command } from '@shared/domain/command/Command';

import { IGroupParticipantsUpdate } from '@modules/groups/domain/IGroup';

export class UpdateGroupParticipantsCommand extends Command<void> {
  constructor(
    public readonly instanceId: string,
    public readonly update: IGroupParticipantsUpdate
  ) {
    super();
  }
}
