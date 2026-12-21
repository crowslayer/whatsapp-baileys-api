export type WhatsAppPresenceStatus =
  'available' | 'unavailable' | 'composing' | 'recording' | 'paused';

export interface IPresence {
  participantId: string;
  status: WhatsAppPresenceStatus;
  lastSeen?: number;
}

export interface IPresenceUpdate {
  chatId: string;
  presences: IPresence[];
}
