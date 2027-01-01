import { ICorsConfig } from '@apps/backend/config';
import { parseEnvironment, parseOrigins, toBoolean } from '@apps/backend/config/builders/Utils';

export class CorsConfigBuilder {
  static build(): ICorsConfig {
    const raw = process.env.ACCEPTED_ORIGINS ?? '';
    const environment = parseEnvironment(process.env.NODE_ENV);

    if (!raw && environment === 'production')
      throw new Error('ACCEPTED_ORIGINS is required in production');

    const origins = raw
      ? parseOrigins(raw)
      : ['http://localhost:8080', 'http://localhost:4200', 'http://localhost:3000'];

    if (origins.length === 0) throw new Error('ACCEPTED_ORIGINS contains no valid URLs');
    const allowedHeaders = process.env.CORS_ALLOWED_HEADERS?.split(',') || [];
    const allowedMethods = process.env.CORS_ALLOWED_METHODS?.split(',') || [];
    const allowedCredentials = toBoolean(process.env.CORS_ALLOWED_CREDENTIALS);
    const allowedMaxAge = parseInt(process.env.CORS_ALLOWED_MAX_AGE || '3600');
    const allowedExposeHeaders = process.env.CORS_ALLOWED_EXPOSE_HEADERS?.split(',') || [];

    return Object.freeze({
      origins,
      allowedHeaders,
      allowedMethods,
      allowedCredentials,
      allowedMaxAge,
      allowedExposeHeaders,
    });
  }
}
