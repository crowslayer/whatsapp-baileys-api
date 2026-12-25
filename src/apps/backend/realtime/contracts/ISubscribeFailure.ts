export interface ISubscribeFailure {
  success: false;
  error:
    | 'UNAUTHORIZED'
    | 'FORBIDDEN'
    | 'INVALID_PAYLOAD'
    | 'RATE_LIMITED'
    | 'ROOM_LIMIT_REACHED'
    | 'INTERNAL_ERROR';
}

export interface ISubscribeSuccess {
  success: true;
  room: string;
}

export type SubscribeAck = (response: ISubscribeSuccess | ISubscribeFailure) => void;
