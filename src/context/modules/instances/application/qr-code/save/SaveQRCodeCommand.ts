import { Command } from '@shared/domain/command/Command';

export class SaveQRCodeCommand extends Command<void> {
  constructor(
    readonly instanceId: string,
    readonly qrCode: string,
    readonly qrText: string
  ) {
    super();
  }
}
