import { ICommandHandler } from '@shared/domain/command/CommandHandler';

import { CampaignUpdater } from '@modules/campaign/application/update/CampaignUpdater';
import { UpdateCampaignCommand } from '@modules/campaign/application/update/UpdateCampaignCommand';

export class UpdateCampaignCommandHandler implements ICommandHandler<UpdateCampaignCommand> {
  constructor(private readonly useCase: CampaignUpdater) {}

  subscribedTo(): typeof UpdateCampaignCommand {
    return UpdateCampaignCommand;
  }

  async handle(command: UpdateCampaignCommand): Promise<void> {
    await this.useCase.execute(command);
  }
}
