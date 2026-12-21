import { IResponse } from '@shared/domain/Response';

import { IResolvedContact } from '@modules/contacts/application/resolver/ContactResolver';

export class ContactRespose implements IResponse {
  private constructor(readonly content: IResolvedContact) {}

  static create(content: IResolvedContact): ContactRespose {
    return new ContactRespose(content);
  }
}
