import { describe, expect, it, vi } from 'vitest';
import type { ArgumentsHost } from '@nestjs/common';
import { HttpStatus, NotFoundException } from '@nestjs/common';
import { AllExceptionsFilter } from './all-exceptions.filter';
import { AppException } from './app-exception';
import { HealthController } from '../modules/health/health.controller';

interface MockResponse {
  statusCode: number;
  body: unknown;
  headers: Record<string, string>;
  setHeader: (name: string, value: string) => void;
  status: (code: number) => MockResponse;
  json: (payload: unknown) => void;
}

function createMockHost(requestId?: string): { host: ArgumentsHost; res: MockResponse } {
  const res: MockResponse = {
    statusCode: 200,
    body: null,
    headers: {},
    setHeader(name: string, value: string) {
      this.headers[name] = value;
    },
    status(code: number) {
      this.statusCode = code;
      return this;
    },
    json(payload: unknown) {
      this.body = payload;
    }
  };
  const req = {
    headers: requestId !== undefined ? { 'x-request-id': requestId } : {}
  };
  const host = {
    switchToHttp: () => ({
      getRequest: () => req,
      getResponse: () => res
    })
  } as unknown as ArgumentsHost;
  return { host, res };
}

describe('AllExceptionsFilter & HealthController', () => {
  it('formats AppException into standard ERROR_CATALOG envelope', () => {
    const filter = new AllExceptionsFilter();
    const { host, res } = createMockHost('req_abc_123');
    filter.catch(
      new AppException({
        code: 'TICKET_INVALID_TRANSITION',
        message: 'Two-step closure required.',
        httpStatus: HttpStatus.CONFLICT,
        details: [{ field: 'status', issue: 'IN_PROGRESS -> CLOSED forbidden' }]
      }),
      host
    );

    expect(res.statusCode).toBe(409);
    expect(res.headers['X-Request-Id']).toBe('req_abc_123');
    expect(res.body).toMatchObject({
      error: {
        code: 'TICKET_INVALID_TRANSITION',
        httpStatus: 409,
        requestId: 'req_abc_123'
      }
    });
  });

  it('maps Nest HttpException cleanly', () => {
    const filter = new AllExceptionsFilter();
    const { host, res } = createMockHost();
    filter.catch(new NotFoundException('Missing machine'), host);
    expect(res.statusCode).toBe(404);
    expect(res.body).toMatchObject({
      error: {
        code: 'RESOURCE_NOT_FOUND',
        httpStatus: 404
      }
    });
  });

  it('redacts unexpected exceptions to SYSTEM_INTERNAL_ERROR', () => {
    const spy = vi.spyOn(console, 'error').mockImplementation(() => undefined);
    const filter = new AllExceptionsFilter();
    const { host, res } = createMockHost('req_err_9');
    filter.catch(new Error('SECRET_DB_PASSWORD leaked!'), host);
    spy.mockRestore();

    expect(res.statusCode).toBe(500);
    expect(JSON.stringify(res.body)).not.toContain('SECRET_DB_PASSWORD');
    expect(res.body).toMatchObject({
      error: {
        code: 'SYSTEM_INTERNAL_ERROR',
        httpStatus: 500,
        requestId: 'req_err_9'
      }
    });
  });

  it('returns UTC ISO-8601 health status', () => {
    const controller = new HealthController();
    const result = controller.check();
    expect(result.status).toBe('ok');
    expect(result.service).toBe('physiotwin-api');
    expect(result.timestamp.endsWith('Z')).toBe(true);
  });
});
