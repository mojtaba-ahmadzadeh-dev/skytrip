import type { Socket } from 'socket.io';

// Authenticated User
export interface AuthenticatedUser {
  id: number;
  roles: string[];
}

// Chat Socket
export interface ChatSocket extends Socket {
  data: Socket['data'] & {
    user?: AuthenticatedUser;
  };
}

// Join Room Payload
export interface JoinRoomPayload {
  roomId: number;
}

// Send Message Payload
export interface SendMessagePayload {
  roomId: number;
  content: string;
}

// History Payload
export interface HistoryPayload {
  roomId: number;
  page?: number;
  limit?: number;
}

// JWT Payload
export interface JwtPayload {
  sub?: string | number;
  id?: string | number;
  userId?: string | number;

  role?: unknown;
  roles?: unknown;

  roleName?: unknown;
  userRole?: unknown;

  authorities?: unknown;

  user?: {
    id?: string | number;
    role?: unknown;
    roles?: unknown;
  };

  [key: string]: unknown;
}
