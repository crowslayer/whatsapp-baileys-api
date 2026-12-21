export type ContactSource = 'agenda' | 'message' | 'group';

export interface IContact {
  contactId: string;
  instanceId: string;

  // Información de identidad
  jid: string;
  phoneNumber?: string;
  lid?: string;
  aliases: string[];

  name?: string;
  notify?: string;
  verifiedName?: string;
  isBusiness?: boolean;

  // Trazabilidad
  sources: ContactSource[];
  firstSeenAt: Date;
  lastSeenAt: Date;
}

export interface IContactUpdate {
  contactId: string;
  instanceId: string;

  name?: string;
  notify?: string;
  verifiedName?: string;
  isBusiness?: boolean;

  aliases?: string[];
  source?: ContactSource;
  observedAt: Date;
}

export interface IContactUpsert {
  contactId: string;
  instanceId: string;

  jid: string;
  phoneNumber?: string;
  lid?: string;
  aliases?: string[];

  name?: string;
  notify?: string;
  verifiedName?: string;

  isBusiness?: boolean;

  source: ContactSource;
  observedAt: Date;
}
