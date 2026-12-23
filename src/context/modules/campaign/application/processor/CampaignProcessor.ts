import { setTimeout as delay } from 'node:timers/promises';

import { MessageOrchestrator } from '@shared/application/services/MessageOrchestrator';
import { ILogger } from '@shared/domain/Logger';

import { InstanceRateLimiterFactory } from '@modules/campaign/application/processor/InstanceRateLimiterFactory';
import { CampaignAggregate } from '@modules/campaign/domain/CampaignAggregate';
import { ICampaignRepository } from '@modules/campaign/domain/ICampaignRepository';
import { IWorker } from '@modules/campaign/domain/IWorker';
import { CampaignDispatcher } from '@modules/campaign/infrastructure/dispatchers/CampaignDispatcher';
import { IConnectionEventBus } from '@modules/instances/domain/IConnectionEventBus';

export class CampaignProcessor implements IWorker {
  private _running: boolean = false;
  private _workerId?: string;

  constructor(
    private readonly repository: ICampaignRepository,
    private readonly orchestrator: MessageOrchestrator,
    private readonly limiterFactory: InstanceRateLimiterFactory,
    private readonly dispatcher: CampaignDispatcher,
    private readonly eventBus: IConnectionEventBus,
    private readonly logger: ILogger
  ) {}

  async start(workerId: string): Promise<void> {
    if (this._running) return;

    this._running = true;
    this._workerId = workerId;

    this.logger.info({ event: 'WORKER.START', workerId });

    while (this._running) {
      try {
        const campaign = await this.dispatcher.pick(workerId);

        if (!campaign) {
          await this.sleep(2000);
          continue;
        }
        await this.executeCampaign(campaign, workerId);
      } catch (error) {
        this.logger.error({ event: 'WORKER.ERROR', error });
        await this.sleep(2000);
      }
    }
    this.logger.info({
      event: 'WORKER.STOPPED',
      workerId,
    });
  }

  async stop(): Promise<void> {
    this._running = false;

    this.logger.info({
      event: 'WORKER.STOP.REQUESTED',
      workerId: this._workerId,
    });
  }

  // eslint-disable-next-line
  private async executeCampaign(campaign: CampaignAggregate, workerId: string): Promise<void> {
    const limiter = this.limiterFactory.get(campaign.instanceId.value);

    const success = 0;
    const failed = 0;
    const total = campaign.recipients.length;

    while (this._running) {
      const fresh = await this.repository.findById(campaign.campaignId);

      // pérdida de lock
      if (!fresh || fresh.lockedBy !== workerId) {
        this.logger.warn('Lost lock, exiting campaign');
        return;
      }

      // pausado manual
      if (fresh.status !== 'running') {
        await this.repository.releaseLock(campaign.campaignId, workerId);
        return;
      }

      const index = fresh.findNextNewRecipient();

      if (index === -1) return;

      const recipient = fresh.recipients[index];

      try {
        await limiter.waitTurn();

        await this.orchestrator.send(fresh.instanceId.value, recipient.jid, fresh.message.value);

        fresh.markRecipientAsSent(index);
        // this.eventBus.emit|({
        //   type: 'campaign.message.sent',
        //   payload: {
        //     campaignId,
        //     jid
        //   }
        // });
      } catch (error) {
        const retryAt = new Date(Date.now() + this.getRetryDelay(recipient.attempts + 1));

        fresh.recordRecipientFailure(
          index,
          error instanceof Error ? error.message : 'Unknown error',
          retryAt
        );
      }
      this.eventBus.emit('campaignProgress', {
        campaignId: campaign.id,
        sent: success,
        failed,
        total,
      });
      await this.repository.save(fresh);
      // heartbeat del lock
      await this.repository.extendLock(fresh.campaignId, workerId);

      // delays anti-ban
      await this.delayControl(success + failed);

      // detección básica de bloqueo
      if (this.detectBanRisk(success, failed)) {
        this.logger.warn({ event: 'BAN_RISK' });
        await this.repository.releaseLock(fresh.campaignId, workerId);
        return;
      }
    }

    await this.repository.complete(campaign.campaignId);

    await this.repository.releaseLock(campaign.campaignId, workerId);

    this.logger.info({
      event: 'CAMPAIGN.COMPLETED',
      campaignId: campaign.id,
      success,
      failed,
      total,
    });
  }

  // ===============================
  // NEXT RECIPIENT LOGIC (CRÍTICO)
  // ===============================
  private findNextRecipient(campaign: CampaignAggregate): number {
    const now = Date.now();

    // random start → evita hotspots
    const start = Math.floor(Math.random() * campaign.recipients.length);

    for (let i = 0; i < campaign.recipients.length; i++) {
      const index = (start + i) % campaign.recipients.length;
      const r = campaign.recipients[index];

      if (r.status === 'pending' && (!r.retryAt || r.retryAt.getTime() <= now)) {
        return index;
      }
    }

    return -1;
  }

  // ===============================
  // BAN DETECTION
  // ===============================
  private detectBanRisk(success: number, failed: number): boolean {
    const total = success + failed;

    if (total < 20) return false;

    const failureRate = failed / total;

    return failureRate > 0.4;
  }

  // ===============================
  // HUMAN DELAY
  // ===============================
  private async delayControl(i: number): Promise<void> {
    await this.sleep(800 + Math.random() * 1000);

    if ((i + 1) % 20 === 0) {
      await this.sleep(5000 + Math.random() * 5000);
    }

    if ((i + 1) % 100 === 0) {
      await this.sleep(20000 + Math.random() * 15000);
    }
  }

  private getRetryDelay(attempts: number): number {
    const base = 5000; // 5s
    const max = 5 * 60 * 1000; // 5 min

    const delay = Math.min(base * Math.pow(2, attempts), max);

    return delay + Math.random() * 2000; // jitter
  }

  private sleep(ms: number): Promise<void> {
    return delay(ms);
  }
}
