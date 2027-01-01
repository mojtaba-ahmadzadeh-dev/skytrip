import { Injectable, Logger } from '@nestjs/common';

import { InjectRepository } from '@nestjs/typeorm';

import { DataSource, Repository } from 'typeorm';

import { ChatRoom } from '../entities/chat-room.entity.js';
import { ChatSupportAgent } from '../entities/chat-support-agent.entity.js';
import { ChatQueueJob } from '../entities/chat-queue-job.entity.js';
import { ChatAssignmentHistory } from '../entities/chat-assignment-history.entity.js';
import { ChatGateway } from '../gateway/chat.gateway.js';
import {
  ChatQueueJobStatus,
  ChatAssignmentType,
  ChatRoomStatus,
} from '../enums/chat.enums.js';
import { ChatPresenceService } from './chat-presence.service.js';
import {
  CHAT_ROOM_PREFIX,
  CHAT_SUPPORT_AGENT_ROOM_PREFIX,
} from '../constants/chat.constants.js';

export interface ChatAssignmentResult {
  assigned: boolean;
  alreadyAssigned?: boolean;
  skipped?: boolean;
  supportId?: number;
  reason?: string;
}

@Injectable()
export class ChatAssignmentService {
  private readonly logger = new Logger(ChatAssignmentService.name);

  constructor(
    private readonly dataSource: DataSource,

    @InjectRepository(ChatRoom)
    private readonly chatRoomRepository: Repository<ChatRoom>,

    @InjectRepository(ChatSupportAgent)
    private readonly supportAgentRepository: Repository<ChatSupportAgent>,

    private readonly chatPresenceService: ChatPresenceService,

    private readonly chatGateway: ChatGateway,
  ) {}

  async assignSupport(roomId: number): Promise<ChatAssignmentResult> {
    const room = await this.chatRoomRepository.findOne({
      where: {
        id: roomId,
      },
    });

    if (!room) {
      return {
        assigned: false,
        skipped: true,
        reason: 'ROOM_NOT_FOUND',
      };
    }

    if (room.status !== 'open') {
      return {
        assigned: false,
        skipped: true,
        reason: 'ROOM_NOT_OPEN',
      };
    }

    if (room.assignedSupportId) {
      return {
        assigned: true,
        alreadyAssigned: true,
        supportId: room.assignedSupportId,
      };
    }

    const onlineSupportIds =
      await this.chatPresenceService.getOnlineSupportIds();

    if (onlineSupportIds.length === 0) {
      return {
        assigned: false,
        reason: 'NO_ONLINE_SUPPORT',
      };
    }

    const candidates = await this.supportAgentRepository.find({
      where: onlineSupportIds.map((userId) => ({
        userId,
        isAvailable: true,
      })),
      order: {
        lastAssignedAt: 'ASC',
      },
    });

    for (const candidate of candidates) {
      const result = await this.tryAssign(roomId, candidate.userId);

      if (result.assigned || result.skipped) {
        return result;
      }
    }

    return {
      assigned: false,
      reason: 'NO_SUPPORT_CAPACITY',
    };
  }
  private async tryAssign(
    roomId: number,
    supportId: number,
  ): Promise<ChatAssignmentResult> {
    const result = await this.dataSource.transaction(
      async (manager): Promise<ChatAssignmentResult> => {
        const roomRepository = manager.getRepository(ChatRoom);
        const agentRepository = manager.getRepository(ChatSupportAgent);
        const queueRepository = manager.getRepository(ChatQueueJob);
        const historyRepository = manager.getRepository(ChatAssignmentHistory);

        // Lock room first.
        const room = await roomRepository.findOne({
          where: {
            id: roomId,
          },
          lock: {
            mode: 'pessimistic_write',
          },
        });

        if (!room) {
          return {
            assigned: false,
            skipped: true,
            reason: 'ROOM_NOT_FOUND',
          };
        }

        if (room.status !== 'open') {
          return {
            assigned: false,
            skipped: true,
            reason: 'ROOM_NOT_OPEN',
          };
        }

        if (room.assignedSupportId) {
          return {
            assigned: true,
            alreadyAssigned: true,
            supportId: room.assignedSupportId,
          };
        }

        // Lock candidate agent to serialize capacity checks.
        const agent = await agentRepository.findOne({
          where: {
            userId: supportId,
            isAvailable: true,
          },
          lock: {
            mode: 'pessimistic_write',
          },
        });

        if (!agent) {
          return {
            assigned: false,
            reason: 'SUPPORT_NOT_AVAILABLE',
          };
        }

        const activeChats = await roomRepository.count({
          where: {
            assignedSupportId: supportId,
            status: ChatRoomStatus.OPEN,
          },
        });

        if (activeChats >= agent.maxActiveChats) {
          return {
            assigned: false,
            reason: 'SUPPORT_CAPACITY_REACHED',
          };
        }

        const previousSupportId = room.assignedSupportId ?? null;

        room.assignedSupportId = supportId;
        room.assignedAt = new Date();
        room.lastMessageAt = room.lastMessageAt ?? new Date();

        await roomRepository.save(room);

        agent.lastAssignedAt = new Date();

        await agentRepository.save(agent);

        const history = historyRepository.create({
          roomId,
          previousSupportId,
          newSupportId: supportId,
          assignedBy: null,
          assignmentType: ChatAssignmentType.AUTO,
        });

        await historyRepository.save(history);

        const queueJob = await queueRepository.findOne({
          where: {
            roomId,
          },
        });

        if (queueJob) {
          queueJob.status = ChatQueueJobStatus.COMPLETED;
          queueJob.processedAt = new Date();
          queueJob.lastError = null;

          await queueRepository.save(queueJob);
        }

        return {
          assigned: true,
          supportId,
        };
      },
    );

    // Notify only after the transaction commits.
    if (result.assigned && !result.alreadyAssigned && result.supportId) {
      this.notifyAssignment(roomId, result.supportId);
    }

    return result;
  }
  private notifyAssignment(roomId: number, supportId: number): void {
    try {
      const server = this.chatGateway.server;

      if (!server) {
        return;
      }

      server.to(`${CHAT_ROOM_PREFIX}${roomId}`).emit('chat:assigned', {
        roomId,
        supportId,
      });

      server
        .to(`${CHAT_SUPPORT_AGENT_ROOM_PREFIX}${supportId}`)
        .emit('chat:new-assignment', {
          roomId,
          supportId,
        });
    } catch (error) {
      this.logger.error(
        `Failed to notify assignment for room ${roomId}`,
        error instanceof Error ? error.stack : undefined,
      );
    }
  }
}
