import {
  ConnectedSocket,
  MessageBody,
  OnGatewayConnection,
  SubscribeMessage,
  WebSocketGateway,
  WebSocketServer
} from '@nestjs/websockets';
import { JwtService } from '@nestjs/jwt';
import type { Server, Socket } from 'socket.io';
import type { MachineStatus, SensorReadingDto } from '@physiotwin/shared';
import { AppConfigService } from '../../config/app-config.service';

@WebSocketGateway({
  namespace: '/realtime',
  cors: { origin: true, credentials: true }
})
export class RealtimeGateway implements OnGatewayConnection {
  @WebSocketServer()
  public server!: Server;

  constructor(
    private readonly jwtService: JwtService,
    private readonly config: AppConfigService
  ) {}

  public async handleConnection(client: Socket): Promise<void> {
    const authPayload = client.handshake.auth as { token?: unknown } | undefined;
    const rawToken = typeof authPayload?.token === 'string' ? authPayload.token : '';
    if (!rawToken) {
      client.disconnect(true);
      return;
    }
    try {
      await this.jwtService.verifyAsync(rawToken, {
        secret: this.config.env.JWT_ACCESS_SECRET
      });
    } catch {
      client.disconnect(true);
    }
  }

  @SubscribeMessage('subscribe:machine')
  public async onSubscribeMachine(
    @ConnectedSocket() client: Socket,
    @MessageBody() payload: { machineId?: unknown }
  ): Promise<{ joined: string | null }> {
    if (typeof payload?.machineId !== 'string' || payload.machineId.length === 0) {
      return { joined: null };
    }
    const room = `machine:${payload.machineId}`;
    await client.join(room);
    return { joined: room };
  }

  @SubscribeMessage('subscribe:fleet')
  public async onSubscribeFleet(@ConnectedSocket() client: Socket): Promise<{ joined: string }> {
    await client.join('fleet');
    return { joined: 'fleet' };
  }

  public emitTelemetry(reading: SensorReadingDto): void {
    this.server.to(`machine:${reading.machineId}`).emit('telemetry:update', reading);
  }

  public emitMachineStatus(machineId: string, status: MachineStatus): void {
    const payload = { machineId, status, time: new Date().toISOString() };
    this.server.to('fleet').to(`machine:${machineId}`).emit('machine:status', payload);
  }
}
