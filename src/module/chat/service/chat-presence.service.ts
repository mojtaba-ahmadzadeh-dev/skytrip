import {
  Injectable,
  Logger,
  ServiceUnavailableException,
} from '@nestjs/common';

import { InjectRepository } from '@nestjs/typeorm';

import { Repository } from 'typeorm';

import { ChatSupportAgent } from '../entities/chat-support-agent.entity.js';
import { ChatGateway } from '../gateway/chat.gateway.js';

import { CHAT_SUPPORT_AGENT_ROOM_PREFIX } from '../constants/chat.constants.js';

@Injectable()
export class ChatPresenceService {
  private readonly logger = new Logger(ChatPresenceService.name);
  constructor(
    @InjectRepository(ChatSupportAgent)
    private readonly supportAgentRepository: Repository<ChatSupportAgent>,
    private readonly chatGateway: ChatGateway,
  ) {}

  async isOnline(userId: number): Promise<boolean> {
    const onlineSupportIds = await this.getOnlineSupportIds();

    return onlineSupportIds.includes(userId);
  }
  async getOnlineSupportIds(): Promise<number[]> {
    const server = this.chatGateway.server;

    if (!server) {
      throw new ServiceUnavailableException('Chat gateway is not available');
    }

    try {
      const agents = await this.supportAgentRepository.find({
        where: {
          isAvailable: true,
        },
        select: {
          userId: true,
        },
      });

      if (agents.length === 0) {
        return [];
      }

      const onlineSupportIds: number[] = [];

      for (const agent of agents) {
        const roomName = `${CHAT_SUPPORT_AGENT_ROOM_PREFIX}${agent.userId}`;

        const sockets = await server.in(roomName).fetchSockets();

        if (sockets.length > 0) {
          onlineSupportIds.push(agent.userId);
        }
      }

      return onlineSupportIds;
    } catch (error) {
      this.logger.error(
        'Failed to retrieve online support agents',
        error instanceof Error ? error.stack : undefined,
      );

      throw new ServiceUnavailableException(
        'Unable to retrieve support presence',
      );
    }
  }
}
