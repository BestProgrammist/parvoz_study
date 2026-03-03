// src/modules/chat/chat.service.ts
import { 
  Injectable, 
  NotFoundException, 
  BadRequestException,
  ForbiddenException,
  Logger 
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, In, LessThan, MoreThan, IsNull, Not, ArrayContains } from 'typeorm';
import { Conversation, ConversationType } from './entities/conversation.entity';
import { ConversationParticipant, ParticipantRole } from './entities/conversation-participant.entity';
import { Message, MessageType } from './entities/message.entity';
import { MessageRead } from './entities/message-read.entity';
import { MessageAttachment } from './entities/message-attachment.entity';
import { User, UserRole } from '../../users/entities/user.entity';
import { 
  CreateConversationDto, 
  UpdateConversationDto 
} from './dto/create-conversation.dto';
import { SendMessageDto, EditMessageDto, AttachmentDto } from './dto/send-message.dto';
import { ConversationQueryDto, MessageQueryDto } from './dto/conversation-query.dto';

@Injectable()
export class ChatService {
  private readonly logger = new Logger(ChatService.name);

  constructor(
    @InjectRepository(Conversation)
    private conversationRepository: Repository<Conversation>,
    @InjectRepository(ConversationParticipant)
    private participantRepository: Repository<ConversationParticipant>,
    @InjectRepository(Message)
    private messageRepository: Repository<Message>,
    @InjectRepository(MessageRead)
    private messageReadRepository: Repository<MessageRead>,
    @InjectRepository(MessageAttachment)
    private attachmentRepository: Repository<MessageAttachment>,
    @InjectRepository(User)
    private userRepository: Repository<User>
  ) {}

  // ============ CONVERSATIONS ============

  async createConversation(createConversationDto: CreateConversationDto, creatorId: string): Promise<Conversation> {
    this.logger.log(`Creating conversation by user: ${creatorId}`);

    // Check if private conversation already exists
    if (createConversationDto.type === ConversationType.PRIVATE) {
      const existing = await this.findPrivateConversation(
        creatorId,
        createConversationDto.participantIds[0]
      );
      if (existing) {
        return existing;
      }
    }

    // Create conversation
    const conversation = this.conversationRepository.create({
      ...createConversationDto,
      createdById: creatorId,
      lastMessageAt: new Date()
    });

    const savedConversation = await this.conversationRepository.save(conversation);

    // Add participants
    const participants = [
      { userId: creatorId, role: ParticipantRole.ADMIN },
      ...createConversationDto.participantIds.map(id => ({ 
        userId: id, 
        role: ParticipantRole.MEMBER 
      }))
    ];

    const participantEntities = this.participantRepository.create(
      participants.map(p => ({
        ...p,
        conversationId: savedConversation.id,
        lastReadAt: new Date()
      }))
    );

    await this.participantRepository.save(participantEntities);

    return this.getConversation(savedConversation.id);
  }

  async getConversation(id: string): Promise<Conversation> {
    const conversation = await this.conversationRepository.findOne({
      where: { id },
      relations: [
        'participants', 
        'participants.user',
        'createdBy',
        'messages',
        'messages.sender',
        'messages.attachments'
      ],
      order: {
        messages: {
          createdAt: 'DESC'
        }
      }
    });

    if (!conversation) {
      throw new NotFoundException('Conversation topilmadi');
    }

    return conversation;
  }

  async getUserConversations(userId: string): Promise<Conversation[]> {
    const participantEntries = await this.participantRepository.find({
      where: { userId },
      relations: ['conversation']
    });

    const conversationIds = participantEntries.map(p => p.conversationId);

    if (conversationIds.length === 0) {
      return [];
    }

    const conversations = await this.conversationRepository.find({
      where: { id: In(conversationIds), isArchived: false },
      relations: [
        'participants', 
        'participants.user',
        'createdBy',
        'messages'
      ],
      order: {
        lastMessageAt: 'DESC'
      }
    });

    // Add last message and unread count
    for (const conv of conversations) {
      const lastMessage = await this.messageRepository.findOne({
        where: { conversationId: conv.id },
        order: { createdAt: 'DESC' }
      });

      const unreadCount = await this.messageRepository.count({
        where: {
          conversationId: conv.id,
          senderId: Not(userId),
          readBy: {
            userId: Not(userId)
          }
        }
      });

      (conv as any).lastMessage = lastMessage;
      (conv as any).unreadCount = unreadCount;
    }

    return conversations;
  }

  async updateConversation(id: string, updateConversationDto: UpdateConversationDto, userId: string): Promise<Conversation> {
    const conversation = await this.getConversation(id);

    // Check if user is admin
    const participant = await this.participantRepository.findOne({
      where: { conversationId: id, userId }
    });

    if (!participant || (participant.role !== ParticipantRole.ADMIN && participant.role !== ParticipantRole.MODERATOR)) {
      throw new ForbiddenException('Siz bu conversationni tahrirlay olmaysiz');
    }

    await this.conversationRepository.update(id, updateConversationDto);
    return this.getConversation(id);
  }

  async archiveConversation(id: string, userId: string): Promise<void> {
    const participant = await this.participantRepository.findOne({
      where: { conversationId: id, userId }
    });

    if (!participant) {
      throw new NotFoundException('Siz bu conversation a\'zosi emassiz');
    }

    participant.isMuted = true;
    await this.participantRepository.save(participant);
  }

  async deleteConversation(id: string, userId: string): Promise<void> {
    const conversation = await this.getConversation(id);

    // Only creator or admin can delete
    if (conversation.createdById !== userId && userId !== 'admin') {
      throw new ForbiddenException('Siz bu conversationni o\'chira olmaysiz');
    }

    await this.conversationRepository.delete(id);
  }

  private async findPrivateConversation(user1Id: string, user2Id: string): Promise<Conversation | null> {
    const participants = await this.participantRepository.find({
      where: { userId: In([user1Id, user2Id]) },
      relations: ['conversation']
    });

    const conversationIds = participants.map(p => p.conversationId);
    const uniqueIds = [...new Set(conversationIds)];

    for (const convId of uniqueIds) {
      const convParticipants = participants.filter(p => p.conversationId === convId);
      if (convParticipants.length === 2 && 
          convParticipants[0].conversation.type === ConversationType.PRIVATE) {
        return convParticipants[0].conversation;
      }
    }

    return null;
  }

  // ============ MESSAGES ============

  async sendMessage(senderId: string, sendMessageDto: SendMessageDto): Promise<Message> {
    this.logger.log(`Sending message from user: ${senderId}`);

    // Check if user is participant
    const participant = await this.participantRepository.findOne({
      where: {
        conversationId: sendMessageDto.conversationId,
        userId: senderId
      }
    });

    if (!participant) {
      throw new ForbiddenException('Siz bu conversationda emassiz');
    }

    // Create message
    const message = this.messageRepository.create({
      ...sendMessageDto,
      senderId,
      conversationId: sendMessageDto.conversationId
    });

    const savedMessage = await this.messageRepository.save(message);

    // Save attachments if any
    if (sendMessageDto.attachments && sendMessageDto.attachments.length > 0) {
      const attachments = this.attachmentRepository.create(
        sendMessageDto.attachments.map(att => ({
          ...att,
          messageId: savedMessage.id
        }))
      );
      await this.attachmentRepository.save(attachments);
    }

    // Update conversation last message time
    await this.conversationRepository.update(sendMessageDto.conversationId, {
      lastMessageAt: new Date()
    });

    return this.getMessageById(savedMessage.id);
  }

  async getMessages(query: MessageQueryDto): Promise<{ messages: Message[]; total: number }> {
    const { conversationId, page = 1, limit = 50, before } = query;

    const where: any = { conversationId };

    if (before) {
      where.createdAt = LessThan(before);
    }

    const [messages, total] = await this.messageRepository.findAndCount({
      where,
      relations: ['sender', 'attachments', 'readBy', 'readBy.user'],
      order: { createdAt: 'DESC' },
      skip: (page - 1) * limit,
      take: limit
    });

    // Mark messages as read
    // This should be done when user views messages

    return { messages, total };
  }

  async getMessageById(id: string): Promise<Message> {
    const message = await this.messageRepository.findOne({
      where: { id },
      relations: ['sender', 'attachments', 'readBy', 'readBy.user']
    });

    if (!message) {
      throw new NotFoundException('Xabar topilmadi');
    }

    return message;
  }

  async editMessage(messageId: string, userId: string, content: string): Promise<Message> {
    const message = await this.getMessageById(messageId);

    if (message.senderId !== userId) {
      throw new ForbiddenException('Faqat o\'z xabaringizni tahrirlay olasiz');
    }

    // Check if message is not too old (e.g., 1 hour limit)
    const messageAge = Date.now() - message.createdAt.getTime();
    const oneHour = 60 * 60 * 1000;
    if (messageAge > oneHour) {
      throw new BadRequestException('1 soatdan eski xabarlarni tahrirlab bo\'lmaydi');
    }

    message.content = content;
    message.isEdited = true;
    message.editedAt = new Date();

    return this.messageRepository.save(message);
  }

  async deleteMessage(messageId: string, userId: string): Promise<Message> {
    const message = await this.getMessageById(messageId);

    // Check if user is sender or admin/mod of conversation
    const participant = await this.participantRepository.findOne({
      where: { conversationId: message.conversationId, userId }
    });

    if (message.senderId !== userId && 
        (!participant || (participant.role !== ParticipantRole.ADMIN && participant.role !== ParticipantRole.MODERATOR))) {
      throw new ForbiddenException('Siz bu xabarni o\'chira olmaysiz');
    }

    message.isDeleted = true;
    message.deletedAt = new Date();
    message.content = '[Xabar o\'chirildi]';

    return this.messageRepository.save(message);
  }

  async markMessagesAsRead(conversationId: string, userId: string, messageIds: string[]): Promise<void> {
    const reads = messageIds.map(messageId => ({
      messageId,
      userId,
      readAt: new Date()
    }));

    await this.messageReadRepository.upsert(reads, ['messageId', 'userId']);

    // Update participant's last read
    await this.participantRepository.update(
      { conversationId, userId },
      { lastReadAt: new Date() }
    );
  }

  async getUnreadCount(userId: string, conversationId?: string): Promise<any> {
    const where: any = {};

    if (conversationId) {
      where.conversationId = conversationId;
    }

    const unreadMessages = await this.messageRepository
      .createQueryBuilder('message')
      .leftJoin('message.readBy', 'read')
      .where('message.conversationId IN ...', {
        // Get user's conversations
      })
      .andWhere('read.userId IS NULL OR read.userId != :userId', { userId })
      .getCount();

    return { unreadCount: unreadMessages };
  }

  // ============ PARTICIPANTS ============

  async addParticipants(conversationId: string, userIds: string[], adderId: string): Promise<void> {
    const conversation = await this.getConversation(conversationId);

    // Check if adder is admin
    const adder = await this.participantRepository.findOne({
      where: { conversationId, userId: adderId }
    });

    if (!adder || (adder.role !== ParticipantRole.ADMIN && adder.role !== ParticipantRole.MODERATOR)) {
      throw new ForbiddenException('Siz a\'zo qo\'sha olmaysiz');
    }

    const existingParticipants = await this.participantRepository.find({
      where: { conversationId, userId: In(userIds) }
    });

    const existingIds = existingParticipants.map(p => p.userId);
    const newIds = userIds.filter(id => !existingIds.includes(id));

    const newParticipants = this.participantRepository.create(
      newIds.map(id => ({
        conversationId,
        userId: id,
        role: ParticipantRole.MEMBER
      }))
    );

    await this.participantRepository.save(newParticipants);
  }

  async removeParticipant(conversationId: string, userId: string, removerId: string): Promise<void> {
    const remover = await this.participantRepository.findOne({
      where: { conversationId, userId: removerId }
    });

    if (!remover || remover.role !== ParticipantRole.ADMIN) {
      throw new ForbiddenException('Siz a\'zoni o\'chira olmaysiz');
    }

    await this.participantRepository.delete({
      conversationId,
      userId
    });
  }

  async updateParticipantRole(conversationId: string, userId: string, role: ParticipantRole, updaterId: string): Promise<void> {
    const updater = await this.participantRepository.findOne({
      where: { conversationId, userId: updaterId }
    });

    if (!updater || updater.role !== ParticipantRole.ADMIN) {
      throw new ForbiddenException('Siz rolni o\'zgartira olmaysiz');
    }

    await this.participantRepository.update(
      { conversationId, userId },
      { role }
    );
  }

  // ============ ATTACHMENTS ============

  async getAttachments(conversationId: string, type?: string): Promise<MessageAttachment[]> {
    const query = this.attachmentRepository
      .createQueryBuilder('attachment')
      .innerJoin('attachment.message', 'message')
      .where('message.conversationId = :conversationId', { conversationId });

    if (type) {
      query.andWhere('attachment.type = :type', { type });
    }

    return query
      .orderBy('attachment.createdAt', 'DESC')
      .limit(100)
      .getMany();
  }

  // ============ SEARCH ============

  async searchMessages(userId: string, query: string, conversationId?: string): Promise<Message[]> {
    const searchQuery = this.messageRepository
      .createQueryBuilder('message')
      .innerJoin('message.conversation', 'conversation')
      .innerJoin('conversation.participants', 'participant', 'participant.userId = :userId', { userId })
      .where('message.content LIKE :query', { query: `%${query}%` })
      .andWhere('message.isDeleted = false');

    if (conversationId) {
      searchQuery.andWhere('message.conversationId = :conversationId', { conversationId });
    }

    return searchQuery
      .orderBy('message.createdAt', 'DESC')
      .limit(50)
      .getMany();
  }

  // ============ SYSTEM MESSAGES ============

  async sendSystemMessage(conversationId: string, content: string): Promise<Message> {
    const systemUser = await this.userRepository.findOne({ where: { role: UserRole.ADMIN } });
    
    const message = this.messageRepository.create({
      conversationId,
      senderId: systemUser?.id,
      type: MessageType.SYSTEM,
      content
    });

    return this.messageRepository.save(message);
  }
}