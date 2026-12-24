import { setTimeout as delay } from 'node:timers/promises';

const BAN_RISK_MIN_SAMPLE = 20;
const BAN_RISK_FAILURE_RATE = 0.4;
const RETRY_BASE_DELAY_MS = 5_000;
const RETRY_MAX_DELAY_MS = 5 * 60 * 1000;

export class CampaignMessagingPolicy {
  static async delayControl(processed: number): Promise<void> {
    await delay(800 + Math.random() * 1000);

    if (processed % 20 === 0) {
      await delay(5000 + Math.random() * 5000);
    }

    if (processed % 100 === 0) {
      await delay(20000 + Math.random() * 15000);
    }
  }

  static detectBanRisk(success: number, failed: number): boolean {
    const total = success + failed;
    if (total < BAN_RISK_MIN_SAMPLE) return false;
    return failed / total > BAN_RISK_FAILURE_RATE;
  }

  static getRetryDelay(attempts: number): number {
    const backoff = Math.min(RETRY_BASE_DELAY_MS * Math.pow(2, attempts), RETRY_MAX_DELAY_MS);
    return backoff + Math.random() * 2000;
  }

  static describeError(error: unknown): string {
    return error instanceof Error && error.message ? error.message : 'Unknown error';
  }
}
