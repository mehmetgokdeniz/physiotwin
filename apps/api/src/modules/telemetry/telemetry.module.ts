import { Module } from '@nestjs/common';
import { MqttConsumerService } from './mqtt-consumer.service';
import { TelemetryController } from './telemetry.controller';
import { TelemetryService } from './telemetry.service';

@Module({
  controllers: [TelemetryController],
  providers: [TelemetryService, MqttConsumerService],
  exports: [TelemetryService]
})
export class TelemetryModule {}
