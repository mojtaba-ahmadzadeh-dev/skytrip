import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { BullModule } from '@nestjs/bullmq';
import { User } from '../user/entities/user.entity.js';
import { UserModule } from '../user/user.module.js';
import { AuthModule } from '../auth/auth.module.js';
import { Ticket } from '../tickets/entities/ticket.entity.js';
import { ChatRoom } from './entities/chat-room.entity.js';
import { ChatMessage } from './entities/chat-message.entity.js';
import { ChatSupportAgent } from './entities/chat-support-agent.entity.js';
import { ChatQueueJob } from './entities/chat-queue-job.entity.js';
import { ChatAssignmentHistory } from './entities/chat-assignment-history.entity.js';
import { ChatController } from './chat.controller.js';
import { ChatService } from './service/chat-room.service.js';
import { ChatMessageService } from './service/chat-message.service.js';
import { ChatPresenceService } from './service/chat-presence.service.js';
import { ChatQueueService } from './service/chat-queue.service.js';
import { ChatAssignmentService } from './service/chat-assignment.service.js';
import { ChatGateway } from './gateway/chat.gateway.js';
import { ChatQueueProcessor } from './processor/chat-queue.processor.js';
import { CHAT_QUEUE_NAME } from './constants/chat.constants.js';
import { JwtService } from '@nestjs/jwt';
import { JwtTokenService } from '../auth/service/token.service.js';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      ChatRoom,
      ChatMessage,
      Ticket,
      User,
      ChatSupportAgent,
      ChatQueueJob,
      ChatAssignmentHistory,
    ]),

    BullModule.registerQueue({
      name: CHAT_QUEUE_NAME,
    }),

    UserModule,
    AuthModule,
  ],

  controllers: [ChatController],

  providers: [
    ChatService,
    ChatMessageService,
    ChatPresenceService,
    ChatQueueService,
    ChatAssignmentService,
    ChatGateway,
    ChatQueueProcessor,
    JwtService,
    JwtTokenService
  ],

  exports: [ChatService],
})
export class ChatModule {}