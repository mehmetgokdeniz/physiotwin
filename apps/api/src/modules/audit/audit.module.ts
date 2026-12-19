import { Global, Module } from '@nestjs/common';
import { ZodValidationHelper } from '../../common/validation/zod-validation.helper';
import { AuditController } from './audit.controller';
import { AuditService } from './audit.service';

@Global()
@Module({
  controllers: [AuditController],
  providers: [AuditService, ZodValidationHelper],
  exports: [AuditService, ZodValidationHelper]
})
export class AuditModule {}
