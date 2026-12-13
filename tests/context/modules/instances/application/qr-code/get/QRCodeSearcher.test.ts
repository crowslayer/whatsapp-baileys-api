import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { QRCodeSearcher } from '@modules/instances/application/qr-code/get/QRCodeSearcher';
import type { IConnectionStateStore } from '@modules/instances/application/runtime/IConnectionStateStore';

describe('QRCodeSearcher', () => {
  beforeEach(() => vi.clearAllMocks());
  afterEach(() => vi.restoreAllMocks());

  it('returns ready data when a QR code exists and pending when state is absent', async () => {
    // Arrange
    const store = {
      get: vi
        .fn()
        .mockResolvedValueOnce({
          status: 'connecting',
          qr: {
            qrCode: 'data:image/png;base64,abc',
            qrText: 'scan-me',
          },
        })
        .mockResolvedValueOnce(null),
    } as unknown as IConnectionStateStore;

    const searcher = new QRCodeSearcher(store);

    // Act
    const ready = await searcher.execute('instance-1');
    const pending = await searcher.execute('instance-2');

    // Assert
    expect(ready).toMatchObject({
      instanceId: 'instance-1',
      status: 'connecting',
      name: '',
      qrCode: 'data:image/png;base64,abc',
      qrText: 'scan-me',
      qrStatus: 'ready',
    });

    expect(pending).toMatchObject({
      instanceId: 'instance-2',
      status: 'pending',
      name: '',
      qrCode: null,
      qrText: null,
      qrStatus: 'pending',
    });

    expect(store.get).toHaveBeenNthCalledWith(1, 'instance-1');
    expect(store.get).toHaveBeenNthCalledWith(2, 'instance-2');
  });
});
