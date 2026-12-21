import { Query } from '@shared/domain/query/Query';

import { ContactRespose } from '@modules/contacts/application/resolver/ContactResponse';
import { IContactIdentityMapping } from '@modules/contacts/domain/events/WhatsAppContactIdentityMappedEvent';

export class ResolveContactQuery extends Query<ContactRespose> {
  constructor(
    readonly instanceId: string,
    readonly mapping: IContactIdentityMapping
  ) {
    super();
  }
}
