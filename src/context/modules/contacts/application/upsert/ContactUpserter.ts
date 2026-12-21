import { UpsertContactCommand } from '@modules/contacts/application/upsert/UpsertContactCommand';
import { IContactUpsert } from '@modules/contacts/domain/IContact';
import { IContactRepository } from '@modules/contacts/domain/IContactRepository';

export class ContactUpserter {
  constructor(private readonly repository: IContactRepository) {}

  async execute(command: UpsertContactCommand): Promise<void> {
    if (command.contacts?.length === 0) return;

    const uniqueContacts = this.deduplicate(command.contacts);

    await this.repository.upsertMany(uniqueContacts);
  }

  private deduplicate(contacts: IContactUpsert[]): IContactUpsert[] {
    const result = new Map<string, IContactUpsert>();

    for (const contact of contacts) {
      const key = `${contact.instanceId}:${contact.contactId}`;

      const existing = result.get(key);

      if (!existing) {
        result.set(key, {
          ...contact,
          aliases: [...new Set(contact.aliases ?? [])],
        });

        continue;
      }

      result.set(key, {
        ...existing,

        jid: contact.jid || existing.jid,

        name: contact.name ?? existing.name,
        notify: contact.notify ?? existing.notify,
        verifiedName: contact.verifiedName ?? existing.verifiedName,

        phoneNumber: contact.phoneNumber ?? existing.phoneNumber,
        lid: contact.lid ?? existing.lid,

        isBusiness: contact.isBusiness ?? existing.isBusiness,

        aliases: [...new Set([...(existing.aliases ?? []), ...(contact.aliases ?? [])])],

        // El origen se conserva en cada evento.
        // La persistencia acumula las fuentes.

        observedAt:
          contact.observedAt > existing.observedAt ? contact.observedAt : existing.observedAt,
      });
    }

    return [...result.values()];
  }
}
