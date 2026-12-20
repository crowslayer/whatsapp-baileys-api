import { IGroupParticipantsUpdate, IGroupUpdate } from '@modules/groups/domain/IGroup';
import { IGroupRepository } from '@modules/groups/domain/IGroupRepository';
import { IGroupDetails } from '@modules/groups/domain/IGroupService';
import { WhatsAppGroupModel } from '@modules/groups/infrastructure/persistence/mongo/WhatsAppGroupModel';
import { InstanceId } from '@modules/instances/domain/InstanceId';

export class MongoGroupRepository implements IGroupRepository {
  private readonly _chunkSize = 500;

  async upsertMany(instanceId: InstanceId, groups: readonly IGroupDetails[]): Promise<void> {
    if (groups.length === 0) return;

    for (let i = 0; i < groups.length; i += this._chunkSize) {
      const chunk = groups.slice(i, i + this._chunkSize);

      const operations = chunk.map((group) => {
        const document = Object.fromEntries(
          Object.entries({
            subject: group.subject,
            description: group.description,
            ownerId: group.ownerId,
            creationDate: group.creationDate,
            participantCount: group.participantCount,
            inviteCode: group.inviteCode,
            participants: group.participants,
          }).filter(([, value]) => value !== undefined)
        );

        return {
          updateOne: {
            filter: {
              instanceId: instanceId.value,
              groupId: group.id,
            },
            update: {
              $set: document,
              $setOnInsert: {
                instanceId: instanceId.value,
                groupId: group.id,
              },
            },
            upsert: true,
          },
        };
      });

      await WhatsAppGroupModel.bulkWrite(operations, {
        ordered: false,
      });
    }
  }

  async updateMany(instanceId: InstanceId, updates: readonly IGroupUpdate[]): Promise<void> {
    if (updates.length === 0) return;

    for (let i = 0; i < updates.length; i += this._chunkSize) {
      const chunk = updates.slice(i, i + this._chunkSize);

      const operations = chunk.map((group) => {
        const { id, ...fields } = group;

        return {
          updateOne: {
            filter: {
              instanceId: instanceId.value,
              groupId: id,
            },
            update: {
              $set: this.removeUndefined(fields),
            },
            upsert: false,
          },
        };
      });

      await WhatsAppGroupModel.bulkWrite(operations, {
        ordered: false,
      });
    }
  }

  async deleteMany(instanceId: InstanceId, groupIds: readonly string[]): Promise<void> {
    if (groupIds.length === 0) return;

    for (let i = 0; i < groupIds.length; i += this._chunkSize) {
      const chunk = groupIds.slice(i, i + this._chunkSize);

      await WhatsAppGroupModel.deleteMany({
        instanceId: instanceId.value,
        groupId: { $in: chunk },
      });
    }
  }

  async updateParticipants(
    instanceId: InstanceId,
    update: IGroupParticipantsUpdate
  ): Promise<void> {
    if (update.participants.length === 0) return;

    const participantIds = update.participants.map((p) => p.id);

    let participantsExpression: Record<string, unknown>;

    switch (update.action) {
      case 'add':
        participantsExpression = {
          $concatArrays: [
            {
              $filter: {
                input: { $ifNull: ['$participants', []] },
                as: 'participant',
                cond: {
                  $not: [
                    {
                      $in: ['$$participant.id', participantIds],
                    },
                  ],
                },
              },
            },
            { $literal: update.participants },
          ],
        };
        break;

      case 'remove':
        participantsExpression = {
          $filter: {
            input: { $ifNull: ['$participants', []] },
            as: 'participant',
            cond: {
              $not: [
                {
                  $in: ['$$participant.id', participantIds],
                },
              ],
            },
          },
        };
        break;

      case 'promote':
      case 'demote':
        participantsExpression = {
          $map: {
            input: { $ifNull: ['$participants', []] },
            as: 'participant',
            in: {
              $let: {
                vars: {
                  updated: {
                    $arrayElemAt: [
                      {
                        $filter: {
                          input: { $literal: update.participants },
                          as: 'updated',
                          cond: {
                            $eq: ['$$updated.id', '$$participant.id'],
                          },
                        },
                      },
                      0,
                    ],
                  },
                },
                in: {
                  $cond: [
                    { $ne: ['$$updated', null] },
                    {
                      $mergeObjects: ['$$participant', '$$updated'],
                    },
                    '$$participant',
                  ],
                },
              },
            },
          },
        };
        break;
    }

    await WhatsAppGroupModel.updateOne(
      {
        instanceId: instanceId.value,
        groupId: update.groupId,
      },
      [
        {
          $set: {
            participants: participantsExpression,
          },
        },
        {
          $set: {
            participantCount: {
              $size: { $ifNull: ['$participants', []] },
            },
          },
        },
      ]
    );
  }

  private removeUndefined<T extends Record<string, unknown>>(value: T): Partial<T> {
    return Object.fromEntries(
      Object.entries(value).filter(([, v]) => v !== undefined)
    ) as Partial<T>;
  }
}
