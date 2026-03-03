// src/modules/chat/chat.controller.ts
import {
  Controller,
  Get,
  Post,
  Put,
  Delete,
  Body,
  Param,
  Query,
  UseGuards,
  HttpCode,
  HttpStatus,
} from '@nestjs/common';
import { ApiTags, ApiBearerAuth, ApiOperation, ApiResponse } from '@nestjs/swagger';
import { ChatService } from './chat.service';
import { 
  CreateConversationDto, 
  UpdateConversationDto 
} from './dto/create-conversation.dto';
import { SendMessageDto, EditMessageDto } from './dto/send-message.dto';
import { ConversationQueryDto, MessageQueryDto } from './dto/conversation-query.dto';
import { JwtAuthGuard } from '../../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../../auth/guards/roles.guard';
import { Roles } from '../../auth/decorators/roles.decorator';
import { CurrentUser } from '../../auth/decorators/current-user.decorator';
import { User, UserRole } from '../../users/entities/user.entity';

@ApiTags('chat')
@Controller('chat')
@UseGuards(JwtAuthGuard, RolesGuard)
@ApiBearerAuth()
export class ChatController {
  constructor(private readonly chatService: ChatService) {}

  // ============ CONVERSATIONS ============

  @Post('conversations')
  @ApiOperation({ summary: 'Yangi conversation yaratish' })
  async createConversation(
    @Body() createConversationDto: CreateConversationDto,
    @CurrentUser() user: User,
  ) {
    return this.chatService.createConversation(createConversationDto, user.id);
  }

  @Get('conversations')
  @ApiOperation({ summary: 'Foydalanuvchi conversations larini olish' })
  async getUserConversations(@CurrentUser() user: User) {
    return this.chatService.getUserConversations(user.id);
  }

  @Get('conversations/:id')
  @ApiOperation({ summary: 'Conversation ma\'lumotlarini olish' })
  async getConversation(@Param('id') id: string) {
    return this.chatService.getConversation(id);
  }

  @Put('conversations/:id')
  @ApiOperation({ summary: 'Conversationni tahrirlash' })
  async updateConversation(
    @Param('id') id: string,
    @Body() updateConversationDto: UpdateConversationDto,
    @CurrentUser() user: User,
  ) {
    return this.chatService.updateConversation(id, updateConversationDto, user.id);
  }

  @Delete('conversations/:id')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Conversationni o\'chirish' })
  async deleteConversation(
    @Param('id') id: string,
    @CurrentUser() user: User,
  ) {
    await this.chatService.deleteConversation(id, user.id);
  }

  // ============ MESSAGES ============

  @Post('messages')
  @ApiOperation({ summary: 'Xabar yuborish' })
  async sendMessage(
    @Body() sendMessageDto: SendMessageDto,
    @CurrentUser() user: User,
  ) {
    return this.chatService.sendMessage(user.id, sendMessageDto);
  }

  @Get('messages')
  @ApiOperation({ summary: 'Xabarlarni olish' })
  async getMessages(@Query() query: MessageQueryDto) {
    return this.chatService.getMessages(query);
  }

  @Get('messages/unread')
  @ApiOperation({ summary: 'O\'qilmagan xabarlar soni' })
  async getUnreadCount(
    @CurrentUser() user: User,
    @Query('conversationId') conversationId?: string,
  ) {
    return this.chatService.getUnreadCount(user.id, conversationId);
  }

  @Put('messages/:id')
  @ApiOperation({ summary: 'Xabarni tahrirlash' })
  async editMessage(
    @Param('id') id: string,
    @Body() editMessageDto: EditMessageDto,
    @CurrentUser() user: User,
  ) {
    return this.chatService.editMessage(id, user.id, editMessageDto.content);
  }

  @Delete('messages/:id')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Xabarni o\'chirish' })
  async deleteMessage(
    @Param('id') id: string,
    @CurrentUser() user: User,
  ) {
    await this.chatService.deleteMessage(id, user.id);
  }

  @Post('messages/read')
  @ApiOperation({ summary: 'Xabarlarni o\'qilgan deb belgilash' })
  async markAsRead(
    @Body() data: { conversationId: string; messageIds: string[] },
    @CurrentUser() user: User,
  ) {
    await this.chatService.markMessagesAsRead(data.conversationId, user.id, data.messageIds);
    return { success: true };
  }

  // ============ PARTICIPANTS ============

  @Post('conversations/:id/participants')
  @ApiOperation({ summary: 'Conversationga a\'zo qo\'shish' })
  async addParticipants(
    @Param('id') id: string,
    @Body() data: { userIds: string[] },
    @CurrentUser() user: User,
  ) {
    await this.chatService.addParticipants(id, data.userIds, user.id);
    return { success: true };
  }

  @Delete('conversations/:id/participants/:userId')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Conversationdan a\'zoni o\'chirish' })
  async removeParticipant(
    @Param('id') id: string,
    @Param('userId') userId: string,
    @CurrentUser() user: User,
  ) {
    await this.chatService.removeParticipant(id, userId, user.id);
  }

  @Put('conversations/:id/participants/:userId/role')
  @ApiOperation({ summary: 'A\'zo rolini o\'zgartirish' })
  async updateParticipantRole(
    @Param('id') id: string,
    @Param('userId') userId: string,
    @Body() data: { role: string },
    @CurrentUser() user: User,
  ) {
    await this.chatService.updateParticipantRole(id, userId, data.role as any, user.id);
    return { success: true };
  }

  // ============ ATTACHMENTS ============

  @Get('conversations/:id/attachments')
  @ApiOperation({ summary: 'Conversation attachmentlarini olish' })
  async getAttachments(
    @Param('id') id: string,
    @Query('type') type?: string,
  ) {
    return this.chatService.getAttachments(id, type);
  }

  // ============ SEARCH ============

  @Get('search')
  @ApiOperation({ summary: 'Xabarlardan qidirish' })
  async searchMessages(
    @CurrentUser() user: User,
    @Query('q') query: string,
    @Query('conversationId') conversationId?: string,
  ) {
    return this.chatService.searchMessages(user.id, query, conversationId);
  }

  // ============ ADMIN ============

  @Get('admin/stats')
  @Roles(UserRole.ADMIN)
  @ApiOperation({ summary: 'Chat statistikasi (admin)' })
  async getChatStats() {
    // Implement admin stats
    return { message: 'Admin stats' };
  }
}