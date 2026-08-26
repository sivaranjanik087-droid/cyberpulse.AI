import {
  WebSocketGateway,
  WebSocketServer,
  OnGatewayConnection,
  OnGatewayDisconnect,
  SubscribeMessage,
} from '@nestjs/websockets';
import { Server, Socket } from 'socket.io';
import { Injectable } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { ConfigService } from '@nestjs/config';
import { EventBusService, BusEvent } from '../event-bus/event-bus.service';
import { WS_EVENTS } from '@cyberpulse/shared';

@WebSocketGateway({
  cors: { origin: '*', credentials: true },
  namespace: '/',
})
@Injectable()
export class RealtimeGateway implements OnGatewayConnection, OnGatewayDisconnect {
  @WebSocketServer()
  server: Server;

  private orgRooms = new Map<string, Set<string>>();

  constructor(
    private jwtService: JwtService,
    private config: ConfigService,
    private eventBus: EventBusService,
  ) {
    this.setupBusListeners();
  }

  private setupBusListeners() {
    const eventTypes = Object.values(WS_EVENTS);
    for (const type of eventTypes) {
      this.eventBus.on(type, (event) => this.broadcast(event));
    }
    this.eventBus.on('*', (event) => this.broadcast(event));
  }

  handleConnection(client: Socket) {
    try {
      const token = client.handshake.auth?.token || client.handshake.query?.token;
      if (token) {
        const payload = this.jwtService.verify(token as string, {
          secret: this.config.get<string>('JWT_ACCESS_SECRET'),
        });
        const orgId = payload.organizationId;
        client.data = { organizationId: orgId, userId: payload.sub };
        client.join(`org:${orgId}`);
        if (!this.orgRooms.has(orgId)) this.orgRooms.set(orgId, new Set());
        this.orgRooms.get(orgId)!.add(client.id);
      } else {
        client.join('public');
      }
    } catch {
      client.join('public');
    }
  }

  handleDisconnect(client: Socket) {
    const orgId = client.data?.organizationId;
    if (orgId) {
      this.orgRooms.get(orgId)?.delete(client.id);
    }
  }

  broadcast(event: BusEvent) {
    if (this.server) {
      this.server.to(`org:${event.organizationId}`).emit(event.type, event.payload);
    }
  }

  emitToOrg(orgId: string, event: string, payload: unknown) {
    this.server?.to(`org:${orgId}`).emit(event, payload);
  }

  @SubscribeMessage('ping')
  handlePing(client: Socket) {
    return { event: 'pong', data: { ts: Date.now() } };
  }
}
