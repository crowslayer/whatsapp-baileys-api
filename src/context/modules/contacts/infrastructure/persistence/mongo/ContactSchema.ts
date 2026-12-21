import { Schema, Types } from 'mongoose';

import { ContactSource } from '@modules/contacts/domain/IContact';

export interface IContactDocument {
  _id: Types.ObjectId;

  contactId: string;
  instanceId: string;

  jid: string;
  phoneNumber?: string;
  lid?: string;
  aliases: string[];

  // Índice interno para resolver identidades.
  identifiers: string[];

  name?: string;
  notify?: string;
  verifiedName?: string;
  username?: string;

  isBusiness?: boolean;

  sources: ContactSource[];

  firstSeenAt: Date;
  lastSeenAt: Date;
}

export const ContactSchema = new Schema<IContactDocument>(
  {
    contactId: {
      type: String,
      required: true,
      trim: true,
    },

    instanceId: {
      type: String,
      required: true,
      index: true,
    },

    jid: {
      type: String,
      required: true,
      trim: true,
    },

    phoneNumber: {
      type: String,
      default: undefined,
    },

    lid: {
      type: String,
      default: undefined,
    },

    aliases: {
      type: [String],
      default: [],
    },

    identifiers: {
      type: [String],
      required: true,
      default: [],
    },

    name: {
      type: String,
      default: undefined,
    },

    notify: {
      type: String,
      default: undefined,
    },

    verifiedName: {
      type: String,
      default: undefined,
    },

    username: {
      type: String,
      default: undefined,
    },

    isBusiness: {
      type: Boolean,
      default: undefined,
    },

    sources: {
      type: [String],
      enum: ['agenda', 'message', 'group'],
      default: [],
    },

    firstSeenAt: {
      type: Date,
      required: true,
    },

    lastSeenAt: {
      type: Date,
      required: true,
    },
  },
  {
    collection: 'whatsapp_contacts',
    timestamps: false,
    versionKey: false,
  }
);

// Identidad única dentro de una instancia.
ContactSchema.index({ instanceId: 1, contactId: 1 }, { unique: true });

// Evita que un identificador pertenezca a dos contactos
// diferentes de la misma instancia.
ContactSchema.index({ instanceId: 1, identifiers: 1 }, { unique: true });

ContactSchema.index({ instanceId: 1, phoneNumber: 1 });

ContactSchema.index({ instanceId: 1, lastSeenAt: -1 });

ContactSchema.index({ instanceId: 1, jid: 1 });
