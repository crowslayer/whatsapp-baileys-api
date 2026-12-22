import { USyncQueryResultList, WABusinessProfile, WASocket } from 'baileys';

import { InfrastructureError } from '@shared/domain/error/InfrastructureError';
import { IProfileService } from '@shared/domain/whatsapp/IProfileService';
import { BaileysError } from '@shared/infrastructure/baileys/adapter/BaileysError';
import { WhatsAppConnectionError } from '@shared/infrastructure/errors/WhatsAppConnectionError';

export class BaileysProfileService implements IProfileService {
  constructor(private readonly socket: WASocket) {}

  /**
   * Obtiene la URL de la foto de perfil de un JID (usuario o grupo).
   * @param type 'image' para alta resolución, undefined para baja.
   */
  async getProfilePictureUrl(jid: string, type?: 'image'): Promise<string | undefined> {
    try {
      this.isValidJid(jid);

      return await this.socket.profilePictureUrl(jid, type);
    } catch (error) {
      if (error instanceof InfrastructureError) {
        throw error;
      }
      return undefined;
    }
  }

  /**
   * Obtiene el estado/bio de texto de un JID.
   */
  async getStatus(jid: string): Promise<USyncQueryResultList[] | undefined> {
    try {
      this.isValidJid(jid);

      return await this.socket.fetchStatus(jid);
    } catch (error) {
      throw new WhatsAppConnectionError(`Failed to fetch status for instance `, { cause: error });
    }
  }

  /**
   * Verifica si uno o más números están registrados en WhatsApp.
   * Retorna el JID canónico (puede ser LID en v7) si existe.
   */
  async checkWhatsAppNumber(
    jids: string | string[]
  ): Promise<Array<{ jid: string; exists: boolean }>> {
    try {
      const result = await this.socket.onWhatsApp(...(Array.isArray(jids) ? jids : [jids]));
      if (!result) throw new Error('Not found');
      return result.map((r) => ({ jid: r.jid, exists: r.exists }));
    } catch (error) {
      throw new WhatsAppConnectionError(`Failed to check WhatsApp numbers for instance `, {
        cause: error,
      });
    }
  }

  /**
   * Actualiza la foto de perfil propia o de un grupo del que se es admin.
   */
  async updateProfilePicture(jid: string, image: Buffer | { url: string }): Promise<void> {
    try {
      this.isValidJid(jid);

      await this.socket.updateProfilePicture(jid, image);
    } catch (error) {
      throw new WhatsAppConnectionError(`Failed to update profile picture for instance`, {
        cause: error,
      });
    }
  }

  /**
   * Actualiza el nombre de perfil propio.
   */
  async updateProfileName(name: string): Promise<void> {
    try {
      await this.socket.updateProfileName(name);
    } catch (error) {
      throw new WhatsAppConnectionError(`Failed to update profile name for instance `, {
        cause: error,
      });
    }
  }

  /**
   * Obtiene el perfil de negocio de un JID (solo cuentas Business).
   */
  async getBusinessProfile(jid: string): Promise<WABusinessProfile | void> {
    try {
      this.isValidJid(jid);

      return await this.socket.getBusinessProfile(jid);
    } catch (error) {
      throw new WhatsAppConnectionError(`Failed to get business profile for instance`, {
        cause: error,
      });
    }
  }
  /**
   *  Remueve la imagen del perfil
   * @param jid string
   */
  async removeProfilePicture(jid: string): Promise<void> {
    try {
      await this.socket.removeProfilePicture(jid);
    } catch (error) {
      throw new WhatsAppConnectionError(`Failed to remove profile picture for instance `, {
        cause: error,
      });
    }
  }

  private isValidJid(jid: string): boolean {
    const isValid =
      jid.endsWith('@s.whatsapp.net') || jid.endsWith('@g.us') || jid.endsWith('@lid');
    if (!isValid) throw new BaileysError('Jid is not valid');

    return true;
  }
}
