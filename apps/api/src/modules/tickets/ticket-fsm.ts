import { HttpStatus } from '@nestjs/common';
import type { TicketStatus, UserRole } from '@physiotwin/shared';
import { AppException } from '../../common/app-exception';

export function assertCanTransitionTicket(params: {
  from: TicketStatus;
  to: TicketStatus;
  role: UserRole;
  assignedToUserId: string | null;
  actorUserId: string;
}): void {
  const { from, to, role, assignedToUserId, actorUserId } = params;

  if (from === 'CLOSED' || from === 'CANCELLED') {
    throw new AppException({
      code: 'TICKET_TERMINAL_STATE',
      message: 'Closed or cancelled tickets cannot be modified.',
      httpStatus: HttpStatus.CONFLICT
    });
  }

  // INV-06: FIELD_TECHNICIAN can NEVER transition directly to CLOSED.
  if (to === 'CLOSED' && role === 'FIELD_TECHNICIAN') {
    throw new AppException({
      code: 'RBAC_FORBIDDEN',
      message: 'Field technicians cannot close tickets directly; submit feedback for review (INV-06).',
      httpStatus: HttpStatus.FORBIDDEN
    });
  }

  const allowed: Record<TicketStatus, TicketStatus[]> = {
    OPEN: ['IN_PROGRESS', 'CANCELLED'],
    IN_PROGRESS: ['IN_REVIEW', 'OPEN', 'CANCELLED'],
    IN_REVIEW: ['CLOSED', 'IN_PROGRESS', 'CANCELLED'],
    CLOSED: [],
    CANCELLED: []
  };

  if (!allowed[from].includes(to)) {
    throw new AppException({
      code: 'TICKET_INVALID_TRANSITION',
      message: `Transition ${from} -> ${to} is not allowed.`,
      httpStatus: HttpStatus.CONFLICT
    });
  }

  if (to === 'IN_REVIEW' && role === 'FIELD_TECHNICIAN' && assignedToUserId !== actorUserId) {
    throw new AppException({
      code: 'RBAC_FORBIDDEN',
      message: 'Only the assigned field technician may submit this ticket for review.',
      httpStatus: HttpStatus.FORBIDDEN
    });
  }

  if ((to === 'CLOSED' || to === 'CANCELLED') && role === 'FIELD_TECHNICIAN') {
    throw new AppException({
      code: 'RBAC_FORBIDDEN',
      message: 'Only maintenance engineers or admins may close or cancel tickets.',
      httpStatus: HttpStatus.FORBIDDEN
    });
  }
}
