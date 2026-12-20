import mongoose, { Document, Schema } from 'mongoose';

export interface IWhatsAppGroupDocument extends Document {
  instanceId: string;
  groupId: string;
  subject: string;
  description?: string;
  ownerId?: string;
  creationDate?: Date;
  participantCount: number;
  inviteCode?: string;
  participants: {
    id: string;
    isAdmin: boolean;
    isSuperAdmin: boolean;
  }[];
  createdAt: Date;
  updatedAt: Date;
}

const WhatsAppGroupSchema = new Schema<IWhatsAppGroupDocument>(
  {
    instanceId: {
      type: String,
      required: true,
      index: true,
    },
    groupId: {
      type: String,
      required: true,
      trim: true,
    },
    subject: {
      type: String,
      required: true,
      trim: true,
      maxlength: 255,
    },
    description: {
      type: String,
      trim: true,
    },
    ownerId: {
      type: String,
      sparse: true,
    },
    creationDate: Date,
    participantCount: {
      type: Number,
      required: true,
      default: 0,
      min: 0,
    },
    inviteCode: String,
    participants: {
      type: [
        {
          _id: false,
          id: {
            type: String,
            required: true,
          },
          isAdmin: {
            type: Boolean,
            default: false,
          },
          isSuperAdmin: {
            type: Boolean,
            default: false,
          },
        },
      ],
      default: [],
    },
  },
  {
    timestamps: true,
    collection: 'whatsapp_groups',
  }
);

// Índices compuestos
WhatsAppGroupSchema.index(
  { instanceId: 1, groupId: 1 },
  { unique: true, name: 'instance_group_unique' }
);

WhatsAppGroupSchema.index({ instanceId: 1, subject: 1 });

export const WhatsAppGroupModel = mongoose.model<IWhatsAppGroupDocument>(
  'WhatsAppGroup',
  WhatsAppGroupSchema
);
