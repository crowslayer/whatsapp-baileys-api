export type ConnectionState = {
  qr?: {
    qrCode: string;
    qrText: string;
  };
  pairingCode?: string;
  status?: 'idle' | 'qr' | 'connected';
};

export interface IConnectionStateStore {
  get(instanceId: string): Promise<ConnectionState | null>;

  setQR(instanceId: string, qrCode: string, qrText: string): Promise<void>;

  setPairingCode(instanceId: string, code: string): Promise<void>;

  setStatus(instanceId: string, status: ConnectionState['status']): Promise<void>;

  clear(instanceId: string): Promise<void>;
}
