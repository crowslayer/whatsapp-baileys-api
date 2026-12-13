enum WAMessageAddressingMode {
  PN = 'pn',
  LID = 'lid',
}

export interface IGroupMetadata {
  id: string;
  notify?: string;
  addressingMode?: WAMessageAddressingMode;
  owner: string | undefined;
  ownerPn?: string | undefined;
  ownerUsername?: string | undefined;
  owner_country_code?: string | undefined;
  subject: string;
  subjectOwner?: string;
  subjectOwnerPn?: string;
  subjectOwnerUsername?: string;
  subjectTime?: number;
  creation?: number;
  desc?: string;
  descOwner?: string;
  descOwnerPn?: string;
  descOwnerUsername?: string;
  descId?: string;
  descTime?: number;
  linkedParent?: string;
  restrict?: boolean;
  announce?: boolean;
  memberAddMode?: boolean;
  joinApprovalMode?: boolean;
  isCommunity?: boolean;
  isCommunityAnnounce?: boolean;
  size?: number;
  participants: GroupParticipant[];
  ephemeralDuration?: number;
  inviteCode?: string;
  author?: string;
  authorPn?: string;
  authorUsername?: string;
}

type ParticipantAction = 'add' | 'promote' | 'demote' | 'remove' | 'modify';

type GroupParticipant = Contact & {
  isAdmin?: boolean;
  isSuperAdmin?: boolean;
  admin?: 'admin' | 'superadmin' | null;
};

type Contact = {
  id: string;
  lid?: string;
  phoneNumber?: string;
  name?: string;
  notify?: string;
  username?: string;
  verifiedName?: string;
  imgUrl?: string | null;
  status?: string;
};

export type ParticipantsUpdate = {
  id: string;
  author: string;
  authorPn?: string;
  authorUsername?: string;
  participants: GroupParticipant[];
  action: ParticipantAction;
};
