import { IConnectionStateStore } from '@modules/instances/application/runtime/IConnectionStateStore';
import { IInstanceReadRepository } from '@modules/instances/domain/IInstanceReadRepository';
import { WhatsAppQRCodeStatus } from '@modules/instances/domain/IWhatsAppQRCodeReadRepository';

export class QRCodeStatus {
  constructor(
    private readonly repository: IInstanceReadRepository,
    private readonly connectionStore: IConnectionStateStore
  ) {}

  async execute(id: string): Promise<WhatsAppQRCodeStatus> {
    const instance = await this.repository.findById(id);

    if (!instance) {
      throw new Error('Instance not found');
    }
    const connectionState = await this.connectionStore.get(id);

    const qrCode = connectionState?.qr?.qrCode ?? null;
    const qrText = connectionState?.qr?.qrText ?? null;

    let qrStatus: 'pending' | 'ready' | 'expired' = 'pending';

    if (qrCode) {
      qrStatus = 'ready';
    } else if (connectionState) {
      qrStatus = 'expired';
    }
    return {
      status: connectionState?.status ?? instance.status,
      qrCode,
      qrText,
      phoneNumber: instance.phoneNumber,
      qrStatus,
      connected: instance.status === 'connected',
    };
  }
}
