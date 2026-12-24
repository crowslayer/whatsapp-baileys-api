import { setTimeout as delay } from 'node:timers/promises';

import { ILogger } from '@shared/domain/Logger';

import { ICampaignRepository } from '@modules/campaign/domain/ICampaignRepository';
import { IWorker } from '@modules/campaign/domain/IWorker';

export class CampaignScheduler implements IWorker {
  private _running: boolean = false;
  private _workerId?: string;

  constructor(
    private readonly repo: ICampaignRepository,
    private readonly logger: ILogger
  ) {}

  async start(workerId: string): Promise<void> {
    this._running = true;
    this._workerId = workerId;

    while (this._running) {
      let activated = 0;

      while (this._running) {
        try {
          const campaign = await this.repo.activateNextScheduled();
          if (!campaign) break;
          activated++;
        } catch (error) {
          this.logger.error({ event: 'SCHEDULER.ERROR', error });
          break;
        }
      }

      if (activated > 0) {
        this.logger.info(
          `[Scheduler] Activated ${activated} campaigns in worker ${this._workerId}`
        );
      }

      await this.sleep(5000);
    }
  }

  stop(): Promise<void> {
    if (!this._running) return Promise.resolve();
    this._running = false;
    this.logger.info({ event: 'SCHEDULER.STOP.REQUESTED', workerId: this._workerId });
    return Promise.resolve();
  }

  private sleep(ms: number): Promise<void> {
    return delay(ms);
  }
}
