export enum ChatMessageType {
  TEXT = 'text',
  IMAGE = 'image',
  FILE = 'file',
}

export enum ChatMessageStatus {
  SENT = 'sent',
  DELIVERED = 'delivered',
  READ = 'read',
}

export enum ChatRoomStatus {
  OPEN = 'open',
  CLOSED = 'closed',
}

export enum ChatSenderType {
  USER = 'user',
  ADMIN = 'admin',
  SYSTEM = 'system',
}

export enum ChatQueueJobStatus {
  WAITING = 'waiting',
  PROCESSING = 'processing',
  COMPLETED = 'completed',
  FAILED = 'failed',
  CANCELLED = 'cancelled',
}

export enum ChatAssignmentType {
  AUTO = 'auto',
  MANUAL = 'manual',
  REASSIGN = 'reassign',
  UNASSIGN = 'unassign',
}
