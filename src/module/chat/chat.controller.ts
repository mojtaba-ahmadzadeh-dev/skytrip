import {
  Controller,
  Delete,
  Get,
  Param,
  ParseIntPipe,
  Patch,
  Post,
  UseGuards,
} from '@nestjs/common';

import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';

import { RbacGuard } from '../RBAC/guard/rbac.guard.js';

import { ChatService } from './service/chat-room.service.js';
import { ChatMessageService } from './service/chat-message.service.js';

import { Permissions } from '../../common/decorator/permission.decorator.js';
import { PermissionsList } from '../../common/constants/permissions.constants.js';

@ApiTags('Chat')
@ApiBearerAuth()
@UseGuards(RbacGuard)
@Controller('chat')
export class ChatController {
  constructor(
    private readonly chatService: ChatService,
    private readonly chatMessageService: ChatMessageService,
  ) {}

  @Post('ticket/room/:ticketId')
  @Permissions(PermissionsList.CREATE_CHAT_ROOM)
  async createOrGetRoom(@Param('ticketId', ParseIntPipe) ticketId: number) {
    return this.chatService.createOrGetByTicket(ticketId);
  }

  @Get('room/me')
  @Permissions(PermissionsList.FIND_MY_CHAT_ROOMS)
  async findMyRooms() {
    return this.chatService.findMyRooms();
  }

  @Get('room/:id')
  @Permissions(PermissionsList.FIND_CHAT_ROOM)
  async findOne(@Param('id', ParseIntPipe) id: number) {
    return this.chatService.findOne(id);
  }

  @Get('room/messages/:id')
  @Permissions(PermissionsList.FIND_CHAT_MESSAGES)
  async findRoomMessages(@Param('id', ParseIntPipe) id: number) {
    return this.chatMessageService.findRoomMessages(id);
  }

  @Patch('room/read/:id')
  @Permissions(PermissionsList.MARK_CHAT_MESSAGES_AS_READ)
  async markRoomMessagesAsRead(@Param('id', ParseIntPipe) id: number) {
    return this.chatMessageService.markRoomMessagesAsRead(id);
  }

  @Get('room/unread-count/:id')
  @Permissions(PermissionsList.FIND_CHAT_UNREAD_COUNT)
  async getRoomUnreadCount(@Param('id', ParseIntPipe) id: number) {
    return this.chatMessageService.getRoomUnreadCount(id);
  }

  @Delete('room/:id')
  @Permissions(PermissionsList.CLOSE_CHAT_ROOM)
  async closeRoom(@Param('id', ParseIntPipe) id: number) {
    return this.chatService.closeRoom(id);
  }
}
