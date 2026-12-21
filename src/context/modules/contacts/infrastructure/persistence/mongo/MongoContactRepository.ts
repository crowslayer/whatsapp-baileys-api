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

  async upsertMany(contacts: IContactUpsert[]): Promise<void> {
    if (!contacts.length) return;

    for (const contact of contacts) {
      await this.upsertOne(contact);
    }
  }
  // eslint-disable-next-line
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
      // Dos eventos concurrentes pueden intentar crear
      // la misma identidad. El índice único protege la colección.
      if (this.isDuplicateKeyError(error)) {
        await this.model
          .updateOne(
            filter,
            {
              $set,
              $addToSet: {
                sources: contact.source,
                identifiers: { $each: identifiers },
                aliases: { $each: contact.aliases ?? [] },
              },
              $max: {
                lastSeenAt: contact.observedAt,
              },
            },
            {
              runValidators: true,
            }
          )
          .exec();

        return;
      }

      throw error;
    }
  }

  async updateManyIfExists(contacts: IContactUpdate[]): Promise<void> {
    if (!contacts.length) return;

    for (const contact of contacts) {
      await this.updateOneIfExists(contact);
    }
  }

  private async updateOneIfExists(contact: IContactUpdate): Promise<void> {
    const $set: Record<string, unknown> = {};

    this.setDefined($set, 'name', contact.name);
    this.setDefined($set, 'notify', contact.notify);
    this.setDefined($set, 'verifiedName', contact.verifiedName);
    this.setDefined($set, 'isBusiness', contact.isBusiness);

    const update: Record<string, unknown> = {};

    if (Object.keys($set).length > 0) {
      update.$set = $set;
    }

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

    if (Object.keys($addToSet).length > 0) {
      update.$addToSet = $addToSet;
    }

    update.$max = {
      lastSeenAt: contact.observedAt,
    };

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

      isBusiness: document.isBusiness,

      sources: document.sources ?? [],

      firstSeenAt: new Date(document.firstSeenAt),
      lastSeenAt: new Date(document.lastSeenAt),
    };
  }
  async upsert(contact: IContactUpsert): Promise<void> {
    await this.upsertOne(contact);
  }

  async updateIfExists(contact: IContactUpdate): Promise<void> {
    await this.updateOneIfExists(contact);
  }
}
