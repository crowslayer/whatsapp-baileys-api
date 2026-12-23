import { setTimeout as delay } from 'node:timers/promises';

import { MessageOrchestrator } from '@shared/application/services/MessageOrchestrator';
import { InfrastructureError } from '@shared/domain/error/InfrastructureError';
import { ILogger } from '@shared/domain/Logger';

import { InstanceRateLimiterFactory } from '@modules/campaign/application/processor/InstanceRateLimiterFactory';
import { CampaignAggregate } from '@modules/campaign/domain/CampaignAggregate';
import { ICampaignRepository } from '@modules/campaign/domain/ICampaignRepository';
import { IWorker } from '@modules/campaign/domain/IWorker';
import { CampaignDispatcher } from '@modules/campaign/infrastructure/dispatchers/CampaignDispatcher';
import { IConnectionEventBus } from '@modules/instances/domain/IConnectionEventBus';

export class CampaignRetryWorker implements IWorker {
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
      const campaign = await this.dispatcher.pick(workerId);

      if (!campaign) {
        await delay(3000);
        continue;
      }
      try {
        await this.processCampaign(campaign, workerId);
      } catch (error) {
        this.logger.error({
          event: 'WORKER.ERROR',
          workerId,
          error,
        });
        await this.repository.releaseLock(campaign.campaignId, workerId);
      }
    }
  }

  async stop(): Promise<void> {
    if (!this._running) return;

    this.logger.info({
      event: 'WORKER.STOP.REQUESTED',
      workerId: this._workerId,
    });

    this._running = false;
  }

  // ===============================
  // CORE
  // ===============================
  // eslint-disable-next-line
  private async processCampaign(campaign: CampaignAggregate, workerId: string): Promise<void> {
    const limiter = this.limiterFactory.get(campaign.instanceId.value);

    let success = 0;
    let failed = 0;

    while (true) {
      const fresh = await this.repository.findById(campaign.campaignId);

      // pérdida de lock
      if (!fresh || fresh.lockedBy !== workerId) {
        this.logger.warn({
          event: 'LOCK.LOST',
          campaignId: campaign.id,
          workerId,
        });
        return;
      }

      // pausa manual
      if (fresh.status !== 'running') {
        await this.repository.releaseLock(campaign.campaignId, workerId);
        return;
      }

      const index = fresh.findNextRetryRecipient();

      // campaña terminada
      if (index === -1) break;

      const recipient = fresh.recipients[index];

      try {
        await limiter.waitTurn();

        await this.orchestrator.send(fresh.instanceId.value, recipient.jid, fresh.message.value);

        await this.repository.updateProgress(fresh.campaignId, index, {
          ...recipient,
          status: 'sent',
          retryAt: null,
        });

        success++;
      } catch (error) {
        let errorMessage = '';
        if (error instanceof InfrastructureError) errorMessage = error.message;

        const attempts = (recipient.attempts ?? 0) + 1;
        // límite de intentos
        if (attempts >= 3) {
          await this.repository.updateProgress(fresh.campaignId, index, {
            ...recipient,
            status: 'failed',
            attempts,
            lastError: errorMessage,
            retryAt: null,
          });
          failed++;
        } else {
          //  retry inteligente
          const retryAt = new Date(Date.now() + this.getRetryDelay(attempts));

          await this.repository.updateProgress(fresh.campaignId, index, {
            ...recipient,
            status: 'pending',
            attempts,
            lastError: errorMessage,
            retryAt,
          });
        }
      } // catvh
      this.eventBus.emit('campaignProgress', {
        campaignId: campaign.id,
        sent: success,
        failed,
        total: fresh.recipients.length,
      });
      // heartbeat del lock
      await this.repository.extendLock(fresh.campaignId, workerId);
      // delays anti-ban
      await this.delayControl(success + failed);
      // detección de bloqueo
      if (this.detectBanRisk(success, failed)) {
        this.logger.warn({
          event: 'BAN.RISK',
          campaignId: campaign.id,
        });

        await this.repository.releaseLock(fresh.campaignId, workerId);
        return;
      }
    }
    // ===============================
    // FINALIZACIÓN
    // ===============================
    await this.repository.complete(campaign.campaignId);

    await this.repository.releaseLock(campaign.campaignId, workerId);

    this.logger.info({
      event: 'CAMPAIGN.COMPLETED',
      campaignId: campaign.id,
      success,
      failed,
      total: campaign.recipients.length,
    });
  }

  // ===============================
  // HUMAN-LIKE DELAYS
  // ===============================
  private async delayControl(i: number): Promise<void> {
    await this.sleep(800 + Math.random() * 1000);

    if (i % 20 === 0) {
      await this.sleep(5000 + Math.random() * 5000);
    }

    if (i % 100 === 0) {
      await this.sleep(20000 + Math.random() * 15000);
    }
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
  // BACKOFF
  // ===============================
  private getRetryDelay(attempts: number): number {
    const base = 5000; // 5s
    const max = 5 * 60 * 1000; // 5 min

    const delay = Math.min(base * Math.pow(2, attempts), max);

    return delay + Math.random() * 2000;
  }

  private sleep(ms: number): Promise<void> {
    return delay(ms);
  }
}
