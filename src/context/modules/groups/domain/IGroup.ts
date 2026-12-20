export interface IGroup {
  id: string;
  instanceId: string;
  subject: string;
  description?: string;
  ownerId?: string;
  creationDate?: Date;
  participantCount: number;
  inviteCode?: string;
  participants: IGroupParticipant[];
}

export interface IGroupParticipant {
  id: string;
  isAdmin: boolean;
  isSuperAdmin: boolean;
}

export type IGroupUpdate = Partial<Omit<IGroup, 'id' | 'instanceId' | 'participants'>> & {
  id: string;
  participants?: IGroupParticipant[];
};

export type GroupParticipantAction = 'add' | 'remove' | 'promote' | 'demote';

export interface IGroupParticipantsUpdate {
  groupId: string;
  participants: readonly IGroupParticipant[];
  action: GroupParticipantAction;
}
