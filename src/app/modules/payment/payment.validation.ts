import {
  PaymentReviewStatus,
  PaymentStatus,
  RefundStatus,
} from "@prisma/client";
import { z } from "zod";

const getPaymentsValidation = z.object({
  query: z.object({
    searchTerm: z.string().optional(),
    status: z.enum(PaymentStatus).optional(),
    startDate: z.string().optional(),
    endDate: z.string().optional(),
    page: z.string().regex(/^\d+$/).optional(),
    limit: z.string().regex(/^\d+$/).optional(),
    sortBy: z.string().optional(),
    sortOrder: z.enum(["asc", "desc"]).optional(),
  }),
});

const getRefundsValidation = z.object({
  query: z.object({
    searchTerm: z.string().optional(),
    status: z.enum(RefundStatus).optional(),
    page: z.string().regex(/^\d+$/).optional(),
    limit: z.string().regex(/^\d+$/).optional(),
    sortBy: z.string().optional(),
    sortOrder: z.enum(["asc", "desc"]).optional(),
  }),
});

const getPaymentReviewsValidation = z.object({
  query: z.object({
    searchTerm: z.string().optional(),
    status: z.enum(PaymentReviewStatus).optional(),
    startDate: z.string().optional(),
    endDate: z.string().optional(),
    page: z.string().regex(/^\d+$/).optional(),
    limit: z.string().regex(/^\d+$/).optional(),
    sortBy: z.string().optional(),
    sortOrder: z.enum(["asc", "desc"]).optional(),
  }),
});

const invoiceValidation = z.object({
  params: z.object({
    paymentId: z.string().trim().uuid("Invalid medical report ID."),
  }),
});

const updatePaymentReviewSchema = z.object({
  body: z.object({
    decision: z.enum(PaymentReviewStatus),
    adminNote: z.string().trim().min(5).max(500),
  }),
  params: z.object({
    reviewId: z.string().uuid(),
  }),
});

export type GetPaymentsQuery = z.infer<typeof getPaymentsValidation>["query"];
export type GetRefundsQuery = z.infer<typeof getRefundsValidation>["query"];
export type GetPaymentReviewsQuery = z.infer<
  typeof getPaymentReviewsValidation
>["query"];
export type UpdatePaymentReviewInput = z.infer<
  typeof updatePaymentReviewSchema
>["body"];

export const paymentValidators = {
  getPaymentsValidation,
  getRefundsValidation,
  invoiceValidation,
  updatePaymentReviewSchema,
  getPaymentReviewsValidation,
};
