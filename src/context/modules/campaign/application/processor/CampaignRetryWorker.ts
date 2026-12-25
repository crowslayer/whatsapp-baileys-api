import { setTimeout as delay } from 'node:timers/promises';

import { MessageOrchestrator } from '@shared/application/services/MessageOrchestrator';
import { EventId } from '@shared/domain/event/EventId';
import { IEventBus } from '@shared/domain/event/IEventBus';
import { ILogger } from '@shared/domain/Logger';

import { CampaignMessagingPolicy } from '@modules/campaign/application/processor/CampaignMessagingPolicy';
import { InstanceRateLimiterFactory } from '@modules/campaign/application/processor/InstanceRateLimiterFactory';
import { CampaignAggregate } from '@modules/campaign/domain/CampaignAggregate';
import { CampaignId } from '@modules/campaign/domain/CampaignId';
import { CampaignProgressUpdatedEvent } from '@modules/campaign/domain/events/CampaignProgressUpdatedEvent';
import { ICampaignDispatcher } from '@modules/campaign/domain/ICampaignDispatcher';
import { ICampaignRepository } from '@modules/campaign/domain/ICampaignRepository';
import { IWorker } from '@modules/campaign/domain/IWorker';

export class CampaignRetryWorker implements IWorker {
  private _running: boolean = false;
  private _workerId?: string;

  constructor(
    private readonly repository: ICampaignRepository,
    private readonly orchestrator: MessageOrchestrator,
    private readonly limiterFactory: InstanceRateLimiterFactory,
    private readonly dispatcher: ICampaignDispatcher,
    private readonly eventBus: IEventBus,
    private readonly logger: ILogger
  ) {}

  async start(workerId: string): Promise<void> {
    if (this._running) return;

    this._running = true;
    this._workerId = workerId;

    this.logger.info({ event: 'WORKER.RETRY.START', workerId });

    while (this._running) {
      let campaign = null;

      try {
        campaign = await this.dispatcher.pickRetry(workerId);

        if (!campaign) {
          await delay(3000);
          continue;
        }
        await this.processCampaign(campaign, workerId);
      } catch (error) {
        this.logger.error({ event: 'WORKER.RETRY.ERROR', workerId, error });
        if (campaign) {
          await this.safeReleaseLock(campaign.campaignId, workerId);
        }
        await this.sleep(3000);
      }
    }
    this.logger.info({ event: 'WORKER.RETRY.STOPPED', workerId });
  }

  stop(): Promise<void> {
    if (!this._running) return Promise.resolve();

    this.logger.info({
      event: 'WORKER.RETRY.STOP.REQUESTED',
      workerId: this._workerId,
    });

    this._running = false;

    return Promise.resolve();
  }
  // eslint-disable-next-line
  private async processCampaign(campaign: CampaignAggregate, workerId: string): Promise<void> {
    const limiter = this.limiterFactory.get(campaign.instanceId.value);

    let success = 0;
    let failed = 0;

    try {
      while (this._running) {
        const fresh = await this.repository.findById(campaign.campaignId);

        // pérdida de lock
        if (fresh.lockedBy !== workerId) {
          this.logger.warn({
            event: 'LOCK.LOST',
            campaignId: campaign.id,
            workerId,
          });
          return;
        }

        // pausa manual
        if (fresh.status !== 'running') return;

        const index = fresh.findNextRetryRecipient();

        // sin reintentos listos: completar si no queda trabajo pendiente
        if (index === -1) {
          if (fresh.canComplete()) {
            await this.repository.complete(fresh.campaignId, workerId);
          }
          return;
        }

        const outcome = await this.sendToRecipient(fresh, index, limiter.waitTurn.bind(limiter));
        const updated = fresh.recipients[index];

        await this.repository.updateProgress(fresh.campaignId, workerId, index, {
          ...updated,
          retryAt: updated.retryAt ?? null,
        });

        if (outcome === 'sent') success++;
        else failed++;

        await this.eventBus.publish([
          CampaignProgressUpdatedEvent.create({
            eventId: EventId.create().value,
            aggregateId: fresh.id,
            occurredOn: new Date(),
            payload: {
              campaignId: fresh.id,
              sent: fresh.sentRecipients,
              failed: fresh.failedRecipients,
              total: fresh.totalRecipients,
            },
          }),
        ]);

        // heartbeat del lock
        await this.repository.extendLock(fresh.campaignId, workerId);

        // delays anti-ban
        const processed = success + failed;
        await CampaignMessagingPolicy.delayControl(processed);

        // detección de bloqueo
        if (CampaignMessagingPolicy.detectBanRisk(success, failed)) {
          this.logger.warn({ event: 'BAN_RISK', campaignId: fresh.id });
          return;
        }
      }
    } finally {
      await this.safeReleaseLock(campaign.campaignId, workerId);
    }
  }

  private async sendToRecipient(
    campaign: CampaignAggregate,
    index: number,
    waitTurn: () => Promise<void>
  ): Promise<'sent' | 'failed'> {
    const recipient = campaign.recipients[index];

    try {
      await waitTurn();
      await this.orchestrator.send(
        campaign.instanceId.value,
        recipient.jid,
        campaign.message.value
      );
      campaign.markRecipientAsSent(index);
      return 'sent';
    } catch (error) {
      const retryAt = new Date(
        Date.now() + CampaignMessagingPolicy.getRetryDelay(recipient.attempts + 1)
      );
      campaign.recordRecipientFailure(index, CampaignMessagingPolicy.describeError(error), retryAt);
      return 'failed';
    }
  }

  private async safeReleaseLock(campaignId: CampaignId, workerId: string): Promise<void> {
    try {
      await this.repository.releaseLock(campaignId, workerId);
    } catch (error) {
      this.logger.error({ event: 'LOCK.RELEASE.ERROR', campaignId: campaignId.value, error });
    }
  }

  private sleep(ms: number): Promise<void> {
    return delay(ms);
  }
}
