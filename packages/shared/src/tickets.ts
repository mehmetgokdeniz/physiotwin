import { z } from 'zod';
import {
  AlertSeveritySchema,
  KnowledgeDocumentStatusSchema,
  TechnicianFeedbackTypeSchema,
  TicketStatusSchema
} from './enums.js';
import { PaginationQuerySchema } from './auth.js';

export const TicketCitationSchema = z.object({
  docId: z.string().min(1),
  title: z.string().min(1),
  pageNumber: z.number().int().positive(),
  sectionRef: z.string().min(1)
});
export type TicketCitation = z.infer<typeof TicketCitationSchema>;

export const CreateTicketSchema = z.object({
  machineId: z.string().uuid(),
  componentId: z.string().uuid().nullable().optional(),
  severity: AlertSeveritySchema,
  title: z.string().trim().min(3).max(200),
  rootCauseKey: z.string().trim().min(2).max(120).default('manual_investigation'),
  runAgentChecklist: z.boolean().default(false)
});
export type CreateTicketRequest = z.infer<typeof CreateTicketSchema>;

export const SubmitTicketReviewSchema = z.object({
  technicianFeedback: TechnicianFeedbackTypeSchema,
  feedbackNotes: z.string().trim().min(5).max(2000)
});
export type SubmitTicketReviewRequest = z.infer<typeof SubmitTicketReviewSchema>;

export const CloseTicketSchema = z.object({
  engineerNotes: z.string().trim().max(2000).optional()
});
export type CloseTicketRequest = z.infer<typeof CloseTicketSchema>;

export const ReasonSchema = z.object({
  reason: z.string().trim().min(5).max(1000)
});
export type ReasonRequest = z.infer<typeof ReasonSchema>;

export const ListTicketsQuerySchema = PaginationQuerySchema.extend({
  status: TicketStatusSchema.optional(),
  severity: AlertSeveritySchema.optional(),
  machineId: z.string().uuid().optional()
});
export type ListTicketsQuery = z.infer<typeof ListTicketsQuerySchema>;

export interface TicketDto {
  id: string;
  machineId: string;
  componentId: string | null;
  sourceAlertId: string | null;
  assignedToUserId: string | null;
  approvedByUserId: string | null;
  rootCauseKey: string;
  severity: z.infer<typeof AlertSeveritySchema>;
  status: z.infer<typeof TicketStatusSchema>;
  title: string;
  rootCauseAi: string | null;
  checklistMarkdown: string | null;
  citationsJson: TicketCitation[];
  technicianFeedback: z.infer<typeof TechnicianFeedbackTypeSchema> | null;
  feedbackNotes: string | null;
  engineerNotes: string | null;
  cancelReason: string | null;
  createdAt: string;
  updatedAt: string;
  closedAt: string | null;
}

export const ListDocumentsQuerySchema = PaginationQuerySchema.extend({
  machineModel: z.string().trim().min(1).max(120).optional(),
  status: KnowledgeDocumentStatusSchema.optional()
});
export type ListDocumentsQuery = z.infer<typeof ListDocumentsQuerySchema>;

export interface KnowledgeDocumentDto {
  id: string;
  title: string;
  machineModel: string;
  storageKey: string;
  checksumSha256: string;
  pageCount: number | null;
  nodeCount: number;
  status: z.infer<typeof KnowledgeDocumentStatusSchema>;
  errorMessage: string | null;
  uploadedByUserId: string;
  createdAt: string;
  updatedAt: string;
}
