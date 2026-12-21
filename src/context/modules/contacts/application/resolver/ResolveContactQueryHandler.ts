import { IQueryHandler } from '@shared/domain/query/QueryHandler';

import { ContactResolver } from '@modules/contacts/application/resolver/ContactResolver';
import { ContactRespose } from '@modules/contacts/application/resolver/ContactResponse';
import { ResolveContactQuery } from '@modules/contacts/application/resolver/ResolveContactQuery';

export class ResolveContactQueryHandler implements IQueryHandler<
  ResolveContactQuery,
  ContactRespose
> {
  constructor(private readonly useCase: ContactResolver) {}

  subscribedTo(): typeof ResolveContactQuery {
    return ResolveContactQuery;
  }

  async handle(query: ResolveContactQuery): Promise<ContactRespose> {
    const contact = await this.useCase.execute(query);

    return ContactRespose.create(contact);
  }
}
