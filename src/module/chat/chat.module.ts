import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { User } from '../user/entities/user.entity.js';
import { UserModule } from '../user/user.module.js';
import { AuthModule } from '../auth/auth.module.js';
import { ChatRoom } from './entities/chat-room.entity.js';
import { ChatMessage } from './entities/chat-message.entity.js';
import { ChatController } from './chat.controller.js';
import { ChatService } from './service/chat-room.service.js';
import { JwtService } from '@nestjs/jwt';
import { ChatMessageService } from './service/chat-message.service.js';
import { ChatGateway } from './gateway/chat.gateway.js';
import { JwtTokenService } from '../auth/service/token.service.js';
import { Ticket } from '../tickets/entities/ticket.entity.js';

@Module({
  imports: [
    TypeOrmModule.forFeature([ChatRoom, ChatMessage, Ticket, User]),
    UserModule,
    AuthModule,
  ],
  controllers: [ChatController],
  providers: [
    ChatService,
    ChatMessageService,
    ChatGateway,
    JwtService,
    JwtTokenService,
  ],
  exports: [ChatService],
})
export class ChatModule {}
