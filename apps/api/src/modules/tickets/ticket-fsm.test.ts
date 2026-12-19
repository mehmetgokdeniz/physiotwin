import { describe, expect, it } from 'vitest';
import { assertCanTransitionTicket } from './ticket-fsm';

describe('TicketStatus FSM (INV-06 Two-Step Closure)', () => {
  it('blocks FIELD_TECHNICIAN from closing a ticket directly from any state', () => {
    expect(() =>
      assertCanTransitionTicket({
        from: 'IN_PROGRESS',
        to: 'CLOSED',
        role: 'FIELD_TECHNICIAN',
        assignedToUserId: 'tech-1',
        actorUserId: 'tech-1'
      })
    ).toThrow(/INV-06/);

    expect(() =>
      assertCanTransitionTicket({
        from: 'IN_REVIEW',
        to: 'CLOSED',
        role: 'FIELD_TECHNICIAN',
        assignedToUserId: 'tech-1',
        actorUserId: 'tech-1'
      })
    ).toThrow(/INV-06/);
  });

  it('allows assigned technician to submit for IN_REVIEW, then engineer to CLOSE', () => {
    expect(() =>
      assertCanTransitionTicket({
        from: 'IN_PROGRESS',
        to: 'IN_REVIEW',
        role: 'FIELD_TECHNICIAN',
        assignedToUserId: 'tech-1',
        actorUserId: 'tech-1'
      })
    ).not.toThrow();

    expect(() =>
      assertCanTransitionTicket({
        from: 'IN_REVIEW',
        to: 'CLOSED',
        role: 'MAINTENANCE_ENGINEER',
        assignedToUserId: 'tech-1',
        actorUserId: 'eng-1'
      })
    ).not.toThrow();
  });

  it('prevents non-assigned technician IDOR submission and terminal state edits', () => {
    expect(() =>
      assertCanTransitionTicket({
        from: 'IN_PROGRESS',
        to: 'IN_REVIEW',
        role: 'FIELD_TECHNICIAN',
        assignedToUserId: 'tech-1',
        actorUserId: 'tech-2'
      })
    ).toThrow(/assigned field technician/);

    expect(() =>
      assertCanTransitionTicket({
        from: 'CLOSED',
        to: 'IN_PROGRESS',
        role: 'SYSTEM_ADMIN',
        assignedToUserId: null,
        actorUserId: 'admin-1'
      })
    ).toThrow(/cannot be modified/);
  });
});
