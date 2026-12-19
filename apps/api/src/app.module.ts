import { Module } from '@nestjs/common';
import { AppConfigModule } from './config/app-config.module';
import { AlertsModule } from './modules/alerts/alerts.module';
import { AuditModule } from './modules/audit/audit.module';
import { AuthModule } from './modules/auth/auth.module';
import { HealthController } from './modules/health/health.controller';
import { KnowledgeModule } from './modules/knowledge/knowledge.module';
import { MachinesModule } from './modules/machines/machines.module';
import { ModelsModule } from './modules/models/models.module';
import { PredictionsModule } from './modules/predictions/predictions.module';
import { PrismaModule } from './modules/prisma/prisma.module';
import { ProductionLinesModule } from './modules/production-lines/production-lines.module';
import { RealtimeModule } from './modules/realtime/realtime.module';
import { StorageModule } from './modules/storage/storage.module';
import { TelemetryModule } from './modules/telemetry/telemetry.module';
import { ThresholdProfilesModule } from './modules/threshold-profiles/threshold-profiles.module';
import { TicketsModule } from './modules/tickets/tickets.module';
import { UsersModule } from './modules/users/users.module';
import { VisualInspectionsModule } from './modules/visual-inspections/visual-inspections.module';

@Module({
  imports: [
    AppConfigModule,
    PrismaModule,
    StorageModule,
    RealtimeModule,
    AuditModule,
    AuthModule,
    UsersModule,
    ProductionLinesModule,
    ThresholdProfilesModule,
    MachinesModule,
    TelemetryModule,
    AlertsModule,
    ModelsModule,
    PredictionsModule,
    VisualInspectionsModule,
    KnowledgeModule,
    TicketsModule
  ],
  controllers: [HealthController]
})
export class AppModule {}
