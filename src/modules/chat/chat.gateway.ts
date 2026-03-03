// src/modules/chat/chat.gateway.ts
import {
  WebSocketGateway,
  WebSocketServer,
  SubscribeMessage,
  OnGatewayConnection,
  OnGatewayDisconnect,
  ConnectedSocket,
  MessageBody,
  WsException
} from '@nestjs/websockets';
import { Server, Socket } from 'socket.io';
import { UseGuards } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { ChatService } from './chat.service';
import { SendMessageDto } from './dto/send-message.dto';
import { ConfigService } from '@nestjs/config';

interface AuthenticatedSocket extends Socket {
  userId?: string;
  user?: any;
}

@WebSocketGateway({
  cors: {
    origin: '*',
    credentials: true
  },
  namespace: 'chat'
})
export class ChatGateway implements OnGatewayConnection, OnGatewayDisconnect {
  @WebSocketServer()
  server: Server;

  private connectedUsers: Map<string, string[]> = new Map(); // userId -> socketIds[]

  constructor(
    private jwtService: JwtService,
    private chatService: ChatService,
    private configService: ConfigService
  ) {}

  async handleConnection(client: AuthenticatedSocket) {
    try {
      // Authenticate user via JWT token
      const token = client.handshake.auth.token || client.handshake.headers.authorization?.split(' ')[1];
      
      if (!token) {
        client.disconnect();
        return;
      }

      const payload = this.jwtService.verify(token, {
        secret: this.configService.get('JWT_SECRET')
      });

      client.userId = payload.sub;
      client.user = payload;

      // Add to connected users
      if (this.connectedUsers.has(payload.sub)) {
        this.connectedUsers.get(payload.sub)!.push(client.id);
      } else {
        this.connectedUsers.set(payload.sub, [client.id]);
      }

      // Join user to their personal room
      client.join(`user:${payload.sub}`);

      // Join all user's conversations
      const conversations = await this.chatService.getUserConversations(payload.sub);
      conversations.forEach(conv => {
        client.join(`conversation:${conv.id}`);
      });

      // Broadcast online status
      this.server.emit('user:online', { userId: payload.sub, online: true });

      console.log(`User connected: ${payload.sub} (${client.id})`);
    } catch (error) {
      console.error('Connection error:', error);
      client.disconnect();
    }
  }

  handleDisconnect(client: AuthenticatedSocket) {
    if (client.userId) {
      // Remove from connected users
      const userSockets = this.connectedUsers.get(client.userId);
      if (userSockets) {
        const index = userSockets.indexOf(client.id);
        if (index > -1) {
          userSockets.splice(index, 1);
        }
        if (userSockets.length === 0) {
          this.connectedUsers.delete(client.userId);
          // Broadcast offline status if no more connections
          this.server.emit('user:offline', { userId: client.userId, online: false });
        }
      }
    }
    console.log(`User disconnected: ${client.userId} (${client.id})`);
  }

  @SubscribeMessage('message:send')
  async handleSendMessage(
    @ConnectedSocket() client: AuthenticatedSocket,
    @MessageBody() data: SendMessageDto
  ) {
    try {
      if (!client.userId) {
        throw new WsException('Not authenticated');
      }

      const message = await this.chatService.sendMessage(client.userId, data);

      // Get all participants in the conversation to emit
      const conversation = await this.chatService.getConversation(data.conversationId);
      const participantIds = conversation.participants.map(p => p.userId);

      // Emit to conversation room
      this.server.to(`conversation:${data.conversationId}`).emit('message:new', message);

      // Also emit to each participant's personal room for notifications
      participantIds.forEach(userId => {
        this.server.to(`user:${userId}`).emit('message:notification', {
          conversationId: data.conversationId,
          message: message,
          unreadCount: 1 // You might want to calculate actual unread count
        });
      });

      return { success: true, message };
    } catch (error) {
      throw new WsException(error.message);
    }
  }

  @SubscribeMessage('message:edit')
  async handleEditMessage(
    @ConnectedSocket() client: AuthenticatedSocket,
    @MessageBody() data: { messageId: string; content: string }
  ) {
    try {
      if (!client.userId) {
        throw new WsException('Not authenticated');
      }

      const message = await this.chatService.editMessage(
        data.messageId,
        client.userId,
        data.content
      );

      this.server.to(`conversation:${message.conversationId}`).emit('message:updated', message);

      return { success: true, message };
    } catch (error) {
      throw new WsException(error.message);
    }
  }

  @SubscribeMessage('message:delete')
  async handleDeleteMessage(
    @ConnectedSocket() client: AuthenticatedSocket,
    @MessageBody() data: { messageId: string }
  ) {
    try {
      if (!client.userId) {
        throw new WsException('Not authenticated');
      }

      const message = await this.chatService.deleteMessage(data.messageId, client.userId);

      this.server.to(`conversation:${message.conversationId}`).emit('message:deleted', {
        messageId: data.messageId,
        conversationId: message.conversationId
      });

      return { success: true };
    } catch (error) {
      throw new WsException(error.message);
    }
  }

  @SubscribeMessage('message:read')
  async handleMarkAsRead(
    @ConnectedSocket() client: AuthenticatedSocket,
    @MessageBody() data: { conversationId: string; messageIds: string[] }
  ) {
    try {
      if (!client.userId) {
        throw new WsException('Not authenticated');
      }

      await this.chatService.markMessagesAsRead(
        data.conversationId,
        client.userId,
        data.messageIds
      );

      // Notify others that messages were read
      this.server.to(`conversation:${data.conversationId}`).emit('messages:read', {
        userId: client.userId,
        conversationId: data.conversationId,
        messageIds: data.messageIds,
        readAt: new Date()
      });

      return { success: true };
    } catch (error) {
      throw new WsException(error.message);
    }
  }

  @SubscribeMessage('conversation:join')
  async handleJoinConversation(
    @ConnectedSocket() client: AuthenticatedSocket,
    @MessageBody() data: { conversationId: string }
  ) {
    client.join(`conversation:${data.conversationId}`);
    
    // Mark user as online in this conversation
    this.server.to(`conversation:${data.conversationId}`).emit('user:presence', {
      userId: client.userId,
      conversationId: data.conversationId,
      status: 'online'
    });

    return { success: true };
  }

  @SubscribeMessage('conversation:leave')
  async handleLeaveConversation(
    @ConnectedSocket() client: AuthenticatedSocket,
    @MessageBody() data: { conversationId: string }
  ) {
    client.leave(`conversation:${data.conversationId}`);
    
    this.server.to(`conversation:${data.conversationId}`).emit('user:presence', {
      userId: client.userId,
      conversationId: data.conversationId,
      status: 'offline'
    });

    return { success: true };
  }

  @SubscribeMessage('typing:start')
  async handleTypingStart(
    @ConnectedSocket() client: AuthenticatedSocket,
    @MessageBody() data: { conversationId: string }
  ) {
    client.to(`conversation:${data.conversationId}`).emit('typing:started', {
      userId: client.userId,
      conversationId: data.conversationId
    });
  }

  @SubscribeMessage('typing:stop')
  async handleTypingStop(
    @ConnectedSocket() client: AuthenticatedSocket,
    @MessageBody() data: { conversationId: string }
  ) {
    client.to(`conversation:${data.conversationId}`).emit('typing:stopped', {
      userId: client.userId,
      conversationId: data.conversationId
    });
  }

  @SubscribeMessage('user:presence')
  async handleUserPresence(
    @ConnectedSocket() client: AuthenticatedSocket,
    @MessageBody() data: { status: 'online' | 'away' | 'busy' | 'offline' }
  ) {
    // Broadcast presence to all conversations user is in
    if (client.userId) {
      const conversations = await this.chatService.getUserConversations(client.userId);
      conversations.forEach(conv => {
        this.server.to(`conversation:${conv.id}`).emit('user:presence', {
          userId: client.userId,
          conversationId: conv.id,
          status: data.status
        });
      });
    }
  }

  // Helper method to check if user is online
  isUserOnline(userId: string): boolean {
    return this.connectedUsers.has(userId) && this.connectedUsers.get(userId)!.length > 0;
  }

  // Get all online users
  getOnlineUsers(): string[] {
    return Array.from(this.connectedUsers.keys());
  }
}