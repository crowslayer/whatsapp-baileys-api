import { setTimeout as delay } from 'node:timers/promises';

export class InstanceRateLimiter {
  private _sentTimestamps: number[] = [];

  constructor(
    private readonly maxPerMinute: number,
    private readonly maxPerHour: number
  ) {}

  async waitTurn(): Promise<void> {
    while (true) {
      const now = Date.now();

      // limpiar ventana de hora
      this._sentTimestamps = this._sentTimestamps.filter((t) => now - t < 60 * 60 * 1000);

      const lastMinute = this._sentTimestamps.filter((t) => now - t < 60 * 1000);

      if (lastMinute.length < this.maxPerMinute && this._sentTimestamps.length < this.maxPerHour) {
        this._sentTimestamps.push(now);
        return;
      }

      await delay(1000);
    }
  }
}
