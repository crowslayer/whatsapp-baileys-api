import { Boom } from '@hapi/boom';
import { DisconnectReason } from '@whiskeysockets/baileys';

import { DisconnectType } from './types/DisconnectType';

export class BaileysDisconnectClassifier {
  classify(error: unknown): {
    type: DisconnectType;
    reason?: string;
  } {
    const boom = error instanceof Boom ? error : undefined;
    const code = boom?.output?.statusCode;

    if (!code) {
      return {
        type: 'TRANSIENT',
        reason: 'unknown',
      };
    }

    switch (code) {
      case DisconnectReason.loggedOut:
        return {
          type: 'LOGGED_OUT',
          reason: 'loggedOut',
        };

      case DisconnectReason.badSession:
      case DisconnectReason.multideviceMismatch:
        return {
          type: 'INVALID_SESSION',
          reason: 'invalidSession',
        };

      default:
        return {
          type: 'TRANSIENT',
          reason: `transient`,
        };
    }
  }
}
