import { IGroupParticipantsUpdate, IGroupUpdate } from '@modules/groups/domain/IGroup';
import { IGroupDetails } from '@modules/groups/domain/IGroupService';
import { InstanceId } from '@modules/instances/domain/InstanceId';

export interface IGroupRepository {
  upsertMany(instanceId: InstanceId, groups: readonly IGroupDetails[]): Promise<void>;
  updateMany(instanceId: InstanceId, updates: readonly IGroupUpdate[]): Promise<void>;
  deleteMany(instanceId: InstanceId, groupIds: readonly string[]): Promise<void>;
  updateParticipants(instanceId: InstanceId, update: IGroupParticipantsUpdate): Promise<void>;
}
