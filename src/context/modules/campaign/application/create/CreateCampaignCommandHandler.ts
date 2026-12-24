import { ICommandHandler } from '@shared/domain/command/CommandHandler';

import { CampaignCreator } from '@modules/campaign/application/create/CampaignCreator';
import { CreateCampaignCommand } from '@modules/campaign/application/create/CreateCampaignCommand';

export class CreateCampaignCommandHandler implements ICommandHandler<CreateCampaignCommand> {
  constructor(private readonly useCase: CampaignCreator) {}

  subscribedTo(): typeof CreateCampaignCommand {
    return CreateCampaignCommand;
  }

  async handle(command: CreateCampaignCommand): Promise<void> {
    await this.useCase.execute(command);
  }
}
