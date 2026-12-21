import { Model } from 'mongoose';

import { MongoRepository } from '@shared/infrastructure/persistence/mongo/MongoRepository';

import { IContact, IContactUpdate, IContactUpsert } from '@modules/contacts/domain/IContact';
import { IContactRepository } from '@modules/contacts/domain/IContactRepository';
import { ContactModel } from '@modules/contacts/infrastructure/persistence/mongo/ContactModel';

import { IContactDocument } from './ContactSchema';

export class MongoContactRepository extends MongoRepository implements IContactRepository {
  constructor(private readonly model: Model<IContactDocument> = ContactModel) {
    super();
  }

  async upsert(contact: IContactUpsert): Promise<void> {
    await this.upsertOne(contact);
  }

  async upsertMany(contacts: IContactUpsert[]): Promise<void> {
    if (!contacts.length) return;

    for (const contact of contacts) {
      await this.upsertOne(contact);
    }
  }

  private async upsertOne(contact: IContactUpsert): Promise<void> {
    const identifiers = this.getIdentifiers(contact);

    const filter = {
      instanceId: contact.instanceId,
      $or: [{ contactId: contact.contactId }, { identifiers: { $in: identifiers } }],
    };

    const $set: Record<string, unknown> = {};

    // Solo actualizamos valores definidos.
    this.setDefined($set, 'phoneNumber', contact.phoneNumber);
    this.setDefined($set, 'lid', contact.lid);
    this.setDefined($set, 'name', contact.name);
    this.setDefined($set, 'notify', contact.notify);
    this.setDefined($set, 'verifiedName', contact.verifiedName);
    this.setDefined($set, 'isBusiness', contact.isBusiness);
    this.setDefined($set, 'username', contact.username);

    const update = {
      $set,
      $setOnInsert: {
        contactId: contact.contactId,
        instanceId: contact.instanceId,
        jid: contact.jid,
        firstSeenAt: contact.observedAt,
      },
      $addToSet: {
        sources: contact.source,
        identifiers: {
          $each: identifiers,
        },
        aliases: {
          $each: contact.aliases ?? [],
        },
      },
      $max: {
        lastSeenAt: contact.observedAt,
      },
    };

    try {
      await this.model
        .updateOne(filter, update, {
          upsert: true,
          runValidators: true,
        })
        .exec();
    } catch (error) {
      if (this.isDuplicateKeyError(error)) {
        throw error;
      }

      throw error;
    }
  }

  async updateIfExists(contact: IContactUpdate): Promise<void> {
    await this.updateOneIfExists(contact);
  }

  async updateManyIfExists(contacts: IContactUpdate[]): Promise<void> {
    if (!contacts.length) return;

    for (const contact of contacts) {
      await this.updateOneIfExists(contact);
    }
  }

  private async updateOneIfExists(contact: IContactUpdate): Promise<void> {
    const update = this.buildUpdate(contact);

    if (!Object.keys(update).length) return;

    await this.model
      .updateOne(
        {
          instanceId: contact.instanceId,
          $or: [{ contactId: contact.contactId }, { identifiers: contact.contactId }],
        },
        update,
        {
          upsert: false,
          runValidators: true,
        }
      )
      .exec();
  }

  private buildUpdate(contact: IContactUpdate): Record<string, unknown> {
    const $set: Record<string, unknown> = {};

    this.setDefined($set, 'name', contact.name);
    this.setDefined($set, 'notify', contact.notify);
    this.setDefined($set, 'verifiedName', contact.verifiedName);
    this.setDefined($set, 'isBusiness', contact.isBusiness);
    this.setDefined($set, 'username', contact.username);

    const $addToSet: Record<string, unknown> = {};

    if (contact.source) {
      $addToSet.sources = contact.source;
    }

    if (contact.aliases?.length) {
      $addToSet.aliases = {
        $each: contact.aliases,
      };

      $addToSet.identifiers = {
        $each: contact.aliases,
      };
    }

    const update: Record<string, unknown> = {};

    if (Object.keys($set).length) {
      update.$set = $set;
    }

    if (Object.keys($addToSet).length > 0) {
      update.$addToSet = $addToSet;
    }

    update.$max = {
      lastSeenAt: contact.observedAt,
    };

    return update;
  }

  async resolveIdentity(instanceId: string, pn: string, lid: string): Promise<IContact | null> {
    const documents = await this.model
      .find({
        instanceId,
        identifiers: {
          $in: [pn, lid],
        },
      })
      .limit(2)
      .lean()
      .exec();

    // Ningún contacto conocido.
    if (!documents.length) {
      return null;
    }

    // PN y LID pertenecen a documentos diferentes.
    // No fusionamos identidades automáticamente.
    if (documents.length > 1) {
      throw new Error(
        `Contact identity conflict: PN ${pn} and LID ${lid} ` +
          `belong to different contacts in instance ${instanceId}`
      );
    }

    const document = documents[0];

    const updated = await this.model
      .findOneAndUpdate(
        {
          instanceId,
          contactId: document.contactId,
        },
        {
          $set: {
            lid,
            phoneNumber: this.extractPhoneNumber(pn),
          },
          $addToSet: {
            identifiers: {
              $each: [pn, lid],
            },
          },
        },
        {
          new: true,
          runValidators: true,
        }
      )
      .lean()
      .exec();

    return updated ? this.toDomain(updated) : null;
  }

  async findByIdentifier(instanceId: string, identifier: string): Promise<IContact | null> {
    const document = await this.model
      .findOne({
        instanceId,
        identifiers: identifier,
      })
      .lean()
      .exec();

    return document ? this.toDomain(document) : null;
  }

  async findById(instanceId: string, contactId: string): Promise<IContact | null> {
    const document = await this.model
      .findOne({
        instanceId,
        contactId,
      })
      .lean()
      .exec();

    return document ? this.toDomain(document) : null;
  }

  private getIdentifiers(contact: IContactUpsert): string[] {
    return [contact.jid, contact.lid, ...(contact.aliases ?? [])]
      .filter((value): value is string => Boolean(value))
      .filter((value, index, values) => values.indexOf(value) === index);
  }

  private extractPhoneNumber(jid: string): string | undefined {
    if (!jid.endsWith('@s.whatsapp.net')) {
      return undefined;
    }

    return jid.split('@')[0].split(':')[0];
  }

  private setDefined(target: Record<string, unknown>, key: string, value: unknown): void {
    if (value !== undefined) {
      target[key] = value;
    }
  }

  private isDuplicateKeyError(error: unknown): boolean {
    return typeof error === 'object' && error !== null && 'code' in error && error.code === 11000;
  }

  private toDomain(document: IContactDocument): IContact {
    return {
      contactId: document.contactId,
      instanceId: document.instanceId,

      jid: document.jid,
      phoneNumber: document.phoneNumber,
      lid: document.lid,
      aliases: document.aliases ?? [],

      name: document.name,
      notify: document.notify,
      verifiedName: document.verifiedName,
      username: document.username,

      isBusiness: document.isBusiness,

      sources: document.sources ?? [],

      firstSeenAt: new Date(document.firstSeenAt),
      lastSeenAt: new Date(document.lastSeenAt),
    };
  }
}
