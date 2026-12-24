import { DomainError } from '@shared/domain/error/DomainError';
import { MongoRepository } from '@shared/infrastructure/persistence/mongo/MongoRepository';

import {
  CampaignAggregate,
  CampaignStatus,
  ICampaignRecipient,
} from '@modules/campaign/domain/CampaignAggregate';
import { CampaignError } from '@modules/campaign/domain/CampaignError';
import { CampaignId } from '@modules/campaign/domain/CampaignId';
import { CAMPAIGN_LOCK_TTL_MS } from '@modules/campaign/domain/CampaignLockPolicy';
import { CampaignName } from '@modules/campaign/domain/CampaignName';
import { CampaignNotFoundError } from '@modules/campaign/domain/CampaignNotFoundError';
import { CompletedAt } from '@modules/campaign/domain/CompletedAt';
import { Description } from '@modules/campaign/domain/Description';
import { ICampaignRepository } from '@modules/campaign/domain/ICampaignRepository';
import { LockedAt } from '@modules/campaign/domain/LockedAt';
import { LockExpiresAt } from '@modules/campaign/domain/LockExpiresAt';
import { Message } from '@modules/campaign/domain/Message';
import { ScheduledAt } from '@modules/campaign/domain/ScheduledAt';
import { StartedAt } from '@modules/campaign/domain/StartedAt';
import {
  CampaignModel,
  ICampaignDocument,
} from '@modules/campaign/infrastructure/persistence/mongo/CampaignModel';
import { InstanceId } from '@modules/instances/domain/InstanceId';
import { CreatedAt } from '@modules/shared/domain/CreatedAt';
import { UpdatedAt } from '@modules/shared/domain/UpdatedAt';

export class MongoCampaignRepository extends MongoRepository implements ICampaignRepository {
  async findById(campaignId: CampaignId): Promise<CampaignAggregate> {
    try {
      const document = await CampaignModel.findOne({ campaignId: campaignId.value });

      if (!document) {
        throw new CampaignNotFoundError('Campaign not exist');
      }

      return this.toAggregate(document);
    } catch (error) {
      if (error instanceof DomainError) throw error;
      throw this.translateError(error);
    }
  }

  async save(instance: CampaignAggregate): Promise<void> {
    try {
      const now = new Date();

      await CampaignModel.updateOne(
        { campaignId: instance.campaignId.value, lockedBy: null },
        {
          $set: this.toSaveFields(instance, now),
          $setOnInsert: {
            createdAt: instance.createdAt ?? now,
          },
        },
        { upsert: true }
      );
    } catch (error) {
      // A duplicate key on upsert means the document exists but is locked by a worker.
      if ((error as { code?: number })?.code === 11000) {
        throw new CampaignError('Campaign is locked and cannot be overwritten');
      }
      throw this.translateError(error);
    }
  }

  async lockNext(workerId: string): Promise<CampaignAggregate | null> {
    try {
      const now = new Date();

      const model = await CampaignModel.findOneAndUpdate(
        {
          status: 'running',
          recipients: {
            $elemMatch: {
              status: 'pending',
              retryAt: null,
            },
          },
          $or: [{ lockedBy: null }, { lockExpiresAt: { $lt: now } }],
        },
        {
          $set: {
            lockedBy: workerId,
            lockedAt: now,
            lockExpiresAt: new Date(now.getTime() + CAMPAIGN_LOCK_TTL_MS),
          },
        },
        {
          sort: { updatedAt: 1 },
          new: true,
        }
      );

      return model ? this.toAggregate(model) : null;
    } catch (error) {
      throw this.translateError(error);
    }
  }

  async lockNextRetry(workerId: string): Promise<CampaignAggregate | null> {
    try {
      const now = new Date();

      const document = await CampaignModel.findOneAndUpdate(
        {
          status: 'running',
          recipients: {
            $elemMatch: {
              status: 'pending',
              retryAt: { $ne: null, $lte: now },
            },
          },
          $or: [{ lockedBy: null }, { lockExpiresAt: { $lt: now } }],
        },
        {
          $set: {
            lockedBy: workerId,
            lockedAt: now,
            lockExpiresAt: new Date(now.getTime() + CAMPAIGN_LOCK_TTL_MS),
          },
        },
        { sort: { updatedAt: 1 }, new: true }
      );

      return document ? this.toAggregate(document) : null;
    } catch (error) {
      throw this.translateError(error);
    }
  }

  async activateNextScheduled(): Promise<CampaignAggregate | null> {
    try {
      const now = new Date();

      const doc = await CampaignModel.findOneAndUpdate(
        {
          status: 'scheduled',
          scheduledAt: { $lte: now },
          lockedBy: null,
        },
        {
          $set: {
            status: 'running',
            startedAt: now,
          },
        },
        {
          sort: { scheduledAt: 1 },
          new: true,
        }
      );

      return doc ? this.toAggregate(doc) : null;
    } catch (error) {
      throw this.translateError(error);
    }
  }

  async extendLock(campaignId: CampaignId, workerId: string): Promise<void> {
    try {
      const now = new Date();

      const result = await CampaignModel.updateOne(
        {
          campaignId: campaignId.value,
          lockedBy: workerId,
          lockExpiresAt: { $gt: now },
        },
        {
          $set: {
            lockExpiresAt: new Date(now.getTime() + CAMPAIGN_LOCK_TTL_MS),
          },
        }
      );

      if (result.modifiedCount === 0) {
        throw new CampaignError('Lock lost or expired');
      }
    } catch (error) {
      if (error instanceof DomainError) throw error;
      throw this.translateError(error);
    }
  }

  async releaseLock(campaignId: CampaignId, workerId: string): Promise<void> {
    try {
      await CampaignModel.updateOne(
        { campaignId: campaignId.value, lockedBy: workerId },
        {
          $set: {
            lockedBy: null,
            lockedAt: null,
            lockExpiresAt: null,
          },
        }
      );
    } catch (error) {
      throw this.translateError(error);
    }
  }

  // ===============================
  // PROGRESS
  // ===============================
  async updateProgress(
    campaignId: CampaignId,
    workerId: string,
    index: number,
    recipient: Partial<ICampaignRecipient>
  ): Promise<void> {
    try {
      const now = new Date();
      const update: Record<string, unknown> = { updatedAt: now };

      if (recipient.status !== undefined) update[`recipients.${index}.status`] = recipient.status;
      if (recipient.attempts !== undefined)
        update[`recipients.${index}.attempts`] = recipient.attempts;
      if (recipient.lastError !== undefined) {
        update[`recipients.${index}.lastError`] = recipient.lastError;
      }
      if (recipient.retryAt !== undefined)
        update[`recipients.${index}.retryAt`] = recipient.retryAt;

      const result = await CampaignModel.updateOne(
        {
          campaignId: campaignId.value,
          lockedBy: workerId,
          lockExpiresAt: { $gt: now },
          [`recipients.${index}.jid`]: recipient.jid,
          [`recipients.${index}.status`]: 'pending',
        },
        { $set: update }
      );

      if (result.modifiedCount === 0) {
        throw new CampaignError('Unable to update recipient: lock lost or recipient changed');
      }
    } catch (error) {
      if (error instanceof DomainError) throw error;
      throw this.translateError(error);
    }
  }

  // ===============================
  // COMPLETE
  // ===============================
  async complete(campaignId: CampaignId, workerId: string): Promise<void> {
    try {
      const now = new Date();

      const result = await CampaignModel.updateOne(
        {
          campaignId: campaignId.value,
          status: 'running',
          lockedBy: workerId,
          lockExpiresAt: { $gt: now },
          recipients: {
            $not: {
              $elemMatch: {
                status: 'pending',
              },
            },
          },
        },
        {
          $set: {
            status: 'completed',
            lockedBy: null,
            lockedAt: null,
            lockExpiresAt: null,
            completedAt: now,
            updatedAt: now,
          },
        }
      );

      if (result.modifiedCount === 0) {
        throw new CampaignError('Campaign cannot be completed');
      }
    } catch (error) {
      if (error instanceof DomainError) throw error;
      throw this.translateError(error);
    }
  }

  // ===============================
  // DELETE
  // ===============================
  async delete(campaignId: CampaignId): Promise<void> {
    try {
      await CampaignModel.deleteOne({ campaignId: campaignId.value });
    } catch (error) {
      throw this.translateError(error);
    }
  }

  // ===============================
  // MAPPER
  // ===============================
  private toSaveFields(instance: CampaignAggregate, now: Date): Record<string, unknown> {
    return {
      instanceId: instance.instanceId.value,
      name: instance.name.value,
      description: instance.description.value,
      status: instance.status,
      message: instance.message.value,
      recipients: instance.recipients,

      lockedAt: null,
      lockedBy: null,
      lockExpiresAt: null,

      scheduledAt: instance.scheduledAt?.value ?? null,
      startedAt: instance.startedAt?.value ?? null,
      completedAt: instance.completedAt?.value ?? null,

      cronExpression: instance.cronExpression ?? null,
      updatedAt: now,
    };
  }

  private toAggregate(document: ICampaignDocument): CampaignAggregate {
    return CampaignAggregate.restore({
      campaignId: CampaignId.fromString(document.campaignId),
      instanceId: InstanceId.fromString(document.instanceId),
      name: CampaignName.create(document.name),
      description: Description.create(document.description),
      status: document.status as CampaignStatus,
      message: Message.create(document.message),
      recipients: document.recipients.map((r) => ({ ...r })),

      lockedAt: document.lockedAt ? LockedAt.create(document.lockedAt) : null,
      lockedBy: document.lockedBy,
      lockExpiresAt: document.lockExpiresAt ? LockExpiresAt.create(document.lockExpiresAt) : null,
      createdAt: CreatedAt.create(document.createdAt),
      updatedAt: UpdatedAt.create(document.updatedAt),
      scheduledAt: document.scheduledAt ? ScheduledAt.create(document.scheduledAt) : undefined,
      startedAt: document.startedAt ? StartedAt.create(document.startedAt) : undefined,
      completedAt: document.completedAt ? CompletedAt.create(document.completedAt) : undefined,
      cronExpression: document.cronExpression ?? undefined,
    });
  }
}
