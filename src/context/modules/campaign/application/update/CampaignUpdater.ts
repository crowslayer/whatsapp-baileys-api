import { toPendingRecipients } from '@modules/campaign/application/CampaignRecipients';
import { CampaignError } from '@modules/campaign/domain/CampaignError';
import { CampaignId } from '@modules/campaign/domain/CampaignId';
import { CampaignName } from '@modules/campaign/domain/CampaignName';
import { Description } from '@modules/campaign/domain/Description';
import { ICampaignRepository } from '@modules/campaign/domain/ICampaignRepository';
import { Message } from '@modules/campaign/domain/Message';
import { InstanceId } from '@modules/instances/domain/InstanceId';

type CampaignProps = {
  campaignId: string;
  instanceId: string;
  name: string;
  description: string;
  message: string;
  numbers: string[];
};

export class CampaignUpdater {
  constructor(private readonly repository: ICampaignRepository) {}

  async execute(props: CampaignProps): Promise<void> {
    const entity = await this.repository.findById(CampaignId.fromString(props.campaignId));

    if (entity.status !== 'draft' && entity.status !== 'scheduled') {
      throw new CampaignError('Only draft or scheduled campaigns can be updated');
    }

    entity.updated({
      name: CampaignName.create(props.name),
      instanceId: InstanceId.fromString(props.instanceId),
      description: Description.create(props.description),
      message: Message.create(props.message),
      recipients: toPendingRecipients(props.numbers),
    });

    await this.repository.save(entity);
  }
}
