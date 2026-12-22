export interface IChat {
  chatId: string;
  instanceId: string;
  name: string;
  type: 'chat' | 'group';
  phoneNumber?: string;
  unreadCount: number;
  lastMessageTimestamp?: Date;
  isArchived: boolean;
  isMuted: boolean;
  participantCount?: number;
  description?: string;
  profilePictureUrl?: string;
}

/**
 * Payload del evento chats.update de Baileys v7.
 * Solo contiene los campos que cambiaron en esa actualización + chatId obligatorio.
 */
export type IChatUpdate = Partial<IChat> & { chatId: string };

export interface IChatStateUpdate {
  chatId: string;
  unreadCount?: number;
  isArchived?: boolean;
  isMuted?: boolean;
  lastMessageTimestamp?: Date;
}
