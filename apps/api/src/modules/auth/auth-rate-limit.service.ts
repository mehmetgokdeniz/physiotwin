import { HttpStatus, Injectable } from '@nestjs/common';
import { AppException } from '../../common/app-exception';

interface BucketEntry {
  count: number;
  resetAtMs: number;
}

const WINDOW_MS = 60_000;
const MAX_ATTEMPTS = 5;

@Injectable()
export class AuthRateLimitService {
  private readonly buckets = new Map<string, BucketEntry>();

  public checkAndIncrement(key: string, nowMs: number = Date.now()): void {
    const existing = this.buckets.get(key);
    if (existing === undefined || nowMs >= existing.resetAtMs) {
      this.buckets.set(key, { count: 1, resetAtMs: nowMs + WINDOW_MS });
      return;
    }

    if (existing.count >= MAX_ATTEMPTS) {
      throw new AppException({
        code: 'AUTH_RATE_LIMITED',
        message: 'Too many authentication attempts. Please try again later.',
        httpStatus: HttpStatus.TOO_MANY_REQUESTS
      });
    }

    existing.count += 1;
    this.buckets.set(key, existing);
  }

  public reset(key: string): void {
    this.buckets.delete(key);
  }
}
