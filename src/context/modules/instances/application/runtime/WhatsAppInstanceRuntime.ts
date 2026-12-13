import { IEventBus } from '@shared/domain/event/IEventBus';
import { IMessageService } from '@shared/domain/whatsapp/IMessageService';
import { IPresenceService } from '@shared/domain/whatsapp/IPresenceService';
import { IPrivacyService } from '@shared/domain/whatsapp/IPrivacyService';
import { IProfileService } from '@shared/domain/whatsapp/IProfileService';
import { IWhatsAppRuntime } from '@shared/domain/whatsapp/IWhatsAppRuntime';
import { BaileysChatStateService } from '@shared/infrastructure/baileys/adapter/BaileysChatStateService';
import { BaileysConnection } from '@shared/infrastructure/baileys/adapter/BaileysConnection';
import { BaileysEventRouter } from '@shared/infrastructure/baileys/adapter/BaileysEventRouter';
import { BaileysGroupsService } from '@shared/infrastructure/baileys/adapter/BaileysGroupsService';
import { BaileysMessageService } from '@shared/infrastructure/baileys/adapter/BaileysMessageService';
import { BaileysPresenceService } from '@shared/infrastructure/baileys/adapter/BaileysPresenceService';
import { BaileysPrivacyService } from '@shared/infrastructure/baileys/adapter/BaileysPrivacyService';
import { BaileysProfileService } from '@shared/infrastructure/baileys/adapter/BaileysProfileService';

import { IChatStateService } from '@modules/chats/application/IChatStateService';
import { IGroupService } from '@modules/groups/domain/IGroupService';
import { InstanceAggregate } from '@modules/instances/domain/InstanceAggregate';

type DisconnectEvent = {
  type: 'TRANSIENT' | 'INVALID_SESSION' | 'LOGGED_OUT';
  reason?: string;
};

export class WhatsAppInstanceRuntime implements IWhatsAppRuntime {
  private _connection!: BaileysConnection;
  private _messaging!: IMessageService;
  private _groups!: IGroupService;
  private _presence!: IPresenceService;
  private _profile!: IProfileService;
  private _privacy!: IPrivacyService;
  private _chatState!: IChatStateService;
  private _disconnectHandler?: (event: DisconnectEvent) => void;

  constructor(
    private readonly instance: InstanceAggregate,
    private readonly domainEventBus: IEventBus
  ) {}

  async start(phoneNumber?: string): Promise<void> {
    this._connection = new BaileysConnection(this.instance.instanceId, this.domainEventBus);
    this._connection.onDisconnect((event) => this._disconnectHandler?.(event));

    await this._connection.connect(phoneNumber);

    const socket = this._connection.getSocket();

    const eventRouter = new BaileysEventRouter(socket, this.instance, this.domainEventBus);
    eventRouter.bind();

    this._messaging = new BaileysMessageService(socket);
    this._groups = new BaileysGroupsService(socket);
    this._presence = new BaileysPresenceService(socket);
    this._profile = new BaileysProfileService(socket);
    this._chatState = new BaileysChatStateService(socket);
    this._privacy = new BaileysPrivacyService(socket);
  }

  onDisconnect(handler: (event: DisconnectEvent) => void): void {
    this._disconnectHandler = handler;
  }

  async stop(): Promise<void> {
    await this._connection.disconnect();
  }

  get messaging(): IMessageService {
    return this._messaging;
  }

  get groups(): IGroupService {
    return this._groups;
  }

  get profile(): IProfileService {
    return this._profile;
  }

  get presence(): IPresenceService {
    return this._presence;
  }

  get privacy(): IPrivacyService {
    return this._privacy;
  }

  get chatState(): IChatStateService {
    return this._chatState;
  }
}
