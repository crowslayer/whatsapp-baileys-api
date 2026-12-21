import mongoose from 'mongoose';

import { ContactSchema, IContactDocument } from './ContactSchema';

export const ContactModel = mongoose.model<IContactDocument>('Contact', ContactSchema);
