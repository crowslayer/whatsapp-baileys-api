import { ICommandHandler } from '@shared/domain/command/CommandHandler';

import { GroupParticipantsUpdater } from '@modules/groups/application/participants/update/GroupParticipantsUpdater';
import { UpdateGroupParticipantsCommand } from '@modules/groups/application/participants/update/UpdateGroupParticipantsCommand';

export class UpdateGroupParticipantsCommandHandler implements ICommandHandler<UpdateGroupParticipantsCommand> {
  constructor(private readonly useCase: GroupParticipantsUpdater) {}

  subscribedTo(): typeof UpdateGroupParticipantsCommand {
    return UpdateGroupParticipantsCommand;
  }

  async handle(command: UpdateGroupParticipantsCommand): Promise<void> {
    await this.useCase.execute(command);
  }
}
