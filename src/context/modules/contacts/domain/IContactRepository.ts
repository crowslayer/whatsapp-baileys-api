import { IContact, IContactUpdate, IContactUpsert } from './IContact';

export interface IContactRepository {
  /**
   * Crea o enriquece un contacto descubierto.
   */
  upsert(input: IContactUpsert): Promise<void>;

  /**
   * Actualiza exclusivamente contactos existentes.
   */
  updateIfExists(input: IContactUpdate): Promise<void>;

  /**
   * Busca por cualquiera de los identificadores asociados.
   */
  findByIdentifier(instanceId: string, identifier: string): Promise<IContact | null>;

  /**
   * Busca por identidad interna.
   */
  findById(instanceId: string, contactId: string): Promise<IContact | null>;

  upsertMany(contacts: IContactUpsert[]): Promise<void>;

  updateManyIfExists(contacts: IContactUpdate[]): Promise<void>;

  resolveIdentity(instanceId: string, pn: string, lid: string): Promise<IContact | null>;
}
