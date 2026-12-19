import { Injectable } from '@nestjs/common';
import { parseApiEnv, type ApiEnv } from '@physiotwin/shared';

@Injectable()
export class AppConfigService {
  public readonly env: ApiEnv;

  constructor(rawEnv: Record<string, string | undefined> = process.env) {
    this.env = parseApiEnv(rawEnv);
  }
}
