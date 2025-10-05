import { Request, Response } from 'express';
import type { Express } from 'express';
import { z } from 'zod';
import type { Prisma } from '@prisma/client';
import { paymentService } from '../services/payment.service';
import type { PaymentEventType, PaymentStatus } from '../types/payment';

const paymentSchema = z.object({
  accountId: z.string().uuid(),
  amount: z.string().regex(/^\d+(\.\d{1,2})?$/, 'Amount must be a decimal string with up to 2 decimal places'),
  currency: z.string().min(3).max(3).optional(),
  payerName: z.string().min(1),
  payerPhone: z.string().regex(/^[0-9+\-]{7,15}$/).optional(),
  referenceCode: z.string().min(4),
  notes: z.string().max(500).optional()
});

const statusSchema = z.object({
  message: z.string().max(250).optional()
});

const rejectSchema = z.object({
  reason: z.string().min(4)
});

const KNOWN_STATUSES: PaymentStatus[] = ['PENDING', 'CONFIRMED', 'REJECTED'];
const KNOWN_EVENT_TYPES: PaymentEventType[] = [
  'SLIP_UPLOADED',
  'PAYMENT_CONFIRMED',
  'PAYMENT_REJECTED',
  'AUTO_VERIFIED',
  'AUTO_VERIFY_FAILED'
];

const asPaymentStatus = (status: string): PaymentStatus =>
  KNOWN_STATUSES.includes(status as PaymentStatus) ? (status as PaymentStatus) : 'PENDING';

const asEventType = (type: string): PaymentEventType =>
  KNOWN_EVENT_TYPES.includes(type as PaymentEventType) ? (type as PaymentEventType) : 'SLIP_UPLOADED';

type PaymentWithRelations = Prisma.PaymentGetPayload<{
  include: {
    account: true;
    events: true;
  };
}>;

type PaymentEventWithRelations = PaymentWithRelations['events'][number];

const toPaymentResponse = (payment: PaymentWithRelations) => ({
  id: payment.id,
  accountId: payment.accountId,
  amount: (payment.amountSatang / 100).toFixed(2),
  amountSatang: payment.amountSatang,
  currency: payment.currency,
  payerName: payment.payerName,
  payerPhone: payment.payerPhone,
  referenceCode: payment.referenceCode,
  status: asPaymentStatus(payment.status),
  slipFilename: payment.slipFilename,
  slipUrl: `/api/payments/${payment.id}/slip`,
  slipMimeType: payment.slipMimeType,
  slipSize: payment.slipSize,
  slipUploadedAt: payment.slipUploadedAt.toISOString(),
  confirmedAt: payment.confirmedAt ? payment.confirmedAt.toISOString() : null,
  autoVerified: payment.autoVerified,
  autoVerifiedAt: payment.autoVerifiedAt ? payment.autoVerifiedAt.toISOString() : null,
  autoVerifyScore: payment.autoVerifyScore ?? null,
  ocrText: payment.ocrText ?? null,
  notes: payment.notes,
  account: {
    ...payment.account,
    createdAt: payment.account.createdAt.toISOString(),
    updatedAt: payment.account.updatedAt.toISOString()
  },
  events: payment.events.map((event: PaymentEventWithRelations) => ({
    id: event.id,
    paymentId: event.paymentId,
    type: asEventType(event.type),
    message: event.message,
    createdAt: event.createdAt.toISOString()
  }))
});

export class PaymentController {
  async create(req: Request, res: Response) {
    const parsed = paymentSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ errors: parsed.error.flatten() });
    }

    const slipFile = (req as Request & { file?: Express.Multer.File }).file;
    if (!slipFile) {
      return res.status(400).json({ errors: { slip: ['Slip file is required'] } });
    }

    const payload = parsed.data;

    const payment = await paymentService.createPayment({
      accountId: payload.accountId,
      amount: payload.amount,
      currency: payload.currency,
      payerName: payload.payerName,
      payerPhone: payload.payerPhone,
      referenceCode: payload.referenceCode,
      notes: payload.notes,
      slipFilename: slipFile.originalname,
      slipBuffer: slipFile.buffer,
      slipMimeType: slipFile.mimetype,
      slipSize: slipFile.size
    });

    return res.status(201).json(toPaymentResponse(payment as PaymentWithRelations));
  }

  async list(_req: Request, res: Response) {
    const payments = await paymentService.listPayments();
    const normalized = (payments as PaymentWithRelations[]).map(payment => toPaymentResponse(payment));
    return res.json(normalized);
  }

  async getById(req: Request, res: Response) {
    const payment = await paymentService.getPaymentById(req.params.id);
    if (!payment) {
      return res.status(404).json({ message: 'Payment not found' });
    }
    return res.json(toPaymentResponse(payment as PaymentWithRelations));
  }

  async confirm(req: Request, res: Response) {
    const parsed = statusSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ errors: parsed.error.flatten() });
    }

    const payment = await paymentService.confirmPayment(req.params.id, parsed.data.message);
    return res.json(toPaymentResponse(payment as PaymentWithRelations));
  }

  async reject(req: Request, res: Response) {
    const parsed = rejectSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ errors: parsed.error.flatten() });
    }

    const payment = await paymentService.rejectPayment(req.params.id, parsed.data.reason);
    return res.json(toPaymentResponse(payment as PaymentWithRelations));
  }

  async getSlip(req: Request, res: Response) {
    const slip = await paymentService.getPaymentSlip(req.params.id);
    if (!slip || !slip.slipData) {
      return res.status(404).json({ message: 'Slip not found' });
    }

    const mimeType = slip.slipMimeType ?? 'application/octet-stream';
    const filename = slip.slipFilename ?? 'slip.bin';

    res.contentType(mimeType);
    res.setHeader(
      'Content-Disposition',
      `inline; filename="${encodeURIComponent(filename)}"`
    );
    return res.send(Buffer.from(slip.slipData));
  }
}

export const paymentController = new PaymentController();
