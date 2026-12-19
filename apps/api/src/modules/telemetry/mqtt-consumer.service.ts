import { Injectable, OnModuleDestroy, OnModuleInit } from '@nestjs/common';
import { readFileSync } from 'node:fs';
import mqtt, { type MqttClient } from 'mqtt';
import { MqttHeartbeatPayloadSchema, MqttTelemetryPayloadSchema } from '@physiotwin/shared';
import { AppConfigService } from '../../config/app-config.service';
import { PrismaService } from '../prisma/prisma.service';
import { TelemetryService } from './telemetry.service';

@Injectable()
export class MqttConsumerService implements OnModuleInit, OnModuleDestroy {
  private client: MqttClient | null = null;
  private heartbeatTimer: NodeJS.Timeout | null = null;

  constructor(
    private readonly config: AppConfigService,
    private readonly prisma: PrismaService,
    private readonly telemetryService: TelemetryService
  ) {}

  public onModuleInit(): void {
    if (this.config.env.NODE_ENV === 'test') {
      return;
    }
    const caPath = this.config.env.MQTT_TLS_CA_PATH;
    const options: mqtt.IClientOptions = {
      username: this.config.env.MQTT_USERNAME,
      password: this.config.env.MQTT_PASSWORD,
      rejectUnauthorized: this.config.env.MQTT_REJECT_UNAUTHORIZED,
      ...(caPath !== undefined && caPath.length > 0 ? { ca: readFileSync(caPath) } : {})
    };

    this.client = mqtt.connect(this.config.env.MQTT_BROKER_URL, options);
    this.client.on('connect', () => {
      this.client?.subscribe(['physiotwin/+/telemetry', 'physiotwin/+/heartbeat'], { qos: 1 });
    });
    this.client.on('message', (topic: string, message: Buffer) => {
      void this.handleMessage(topic, message);
    });
    this.heartbeatTimer = setInterval(() => {
      void this.telemetryService.markStaleMachinesOffline();
    }, 5_000);
  }

  public async handleMessage(topic: string, message: Buffer): Promise<void> {
    const parts = topic.split('/');
    if (parts.length !== 3 || parts[0] !== 'physiotwin' || !parts[1]) {
      return;
    }
    const topicKey = parts[1];
    const channel = parts[2];

    let parsedJson: unknown;
    try {
      parsedJson = JSON.parse(message.toString('utf8'));
    } catch {
      return;
    }

    if (channel === 'telemetry') {
      const result = MqttTelemetryPayloadSchema.safeParse(parsedJson);
      if (result.success) {
        await this.telemetryService.ingest(topicKey, result.data);
      }
      return;
    }

    if (channel === 'heartbeat') {
      const result = MqttHeartbeatPayloadSchema.safeParse(parsedJson);
      if (result.success) {
        await this.prisma.machine.updateMany({
          where: { mqttTopicKey: topicKey },
          data: { lastSeenAt: new Date() }
        });
      }
    }
  }

  public onModuleDestroy(): void {
    if (this.heartbeatTimer !== null) {
      clearInterval(this.heartbeatTimer);
    }
    this.client?.end(true);
  }
}
