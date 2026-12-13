import { ICommandHandler } from '@shared/domain/command/CommandHandler';

import { QRCodePersist } from '@modules/instances/application/qr-code/save/QRCodePersist';
import { SaveQRCodeCommand } from '@modules/instances/application/qr-code/save/SaveQRCodeCommand';

export class SaveQRCodeCommandHandler implements ICommandHandler<SaveQRCodeCommand> {
  constructor(private readonly useCase: QRCodePersist) {}

  subscribedTo(): typeof SaveQRCodeCommand {
    return SaveQRCodeCommand;
  }

  async handle(command: SaveQRCodeCommand): Promise<void> {
    await this.useCase.execute(command);
  }
}
