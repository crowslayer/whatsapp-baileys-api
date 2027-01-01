import type { IRateLimitConfig } from '@apps/backend/config';
import { toBoolean, toNumber } from '@apps/backend/config/builders/Utils';

export class RateLimitsBuilder {
  static build(): IRateLimitConfig {
    const enabled = toBoolean(process.env.RATE_LIMITS_ENABLED);
    const windowMs = toNumber('RATE_LIMITS_WINDOW_MS', process.env.RATE_LIMITS_WINDOW_MS);
    const max = toNumber('RATE_LIMITS_MAX', process.env.RATE_LIMITS_MAX);

    return Object.freeze({ enabled, windowMs, max });
  }
}
