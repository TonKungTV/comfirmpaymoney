import { prisma } from '../utils/prisma';
import { paymentEventBus } from '../events/eventBus';
import { slipVerificationService } from './slipVerification.service';
import type { PaymentStatus, PaymentEventType } from '../types/payment';

const STATUS_CONFIRMED: PaymentStatus = 'CONFIRMED';
const STATUS_REJECTED: PaymentStatus = 'REJECTED';
const EVENT_SLIP_UPLOADED: PaymentEventType = 'SLIP_UPLOADED';
const EVENT_PAYMENT_CONFIRMED: PaymentEventType = 'PAYMENT_CONFIRMED';
const EVENT_PAYMENT_REJECTED: PaymentEventType = 'PAYMENT_REJECTED';
const EVENT_PAYMENT_AUTO_VERIFIED: PaymentEventType = 'AUTO_VERIFIED';
const EVENT_PAYMENT_AUTO_VERIFY_FAILED: PaymentEventType = 'AUTO_VERIFY_FAILED';

export type CreatePaymentInput = {
  accountId: string;
  amount: string;
  currency?: string;
  payerName: string;
  payerPhone?: string;
  referenceCode: string;
  notes?: string;
  slipFilename: string;
  slipBuffer: Buffer;
  slipMimeType: string;
  slipSize: number;
};

export class PaymentService {
  async createPayment(data: CreatePaymentInput) {
    const amountSatang = Math.round(parseFloat(data.amount) * 100);
    if (Number.isNaN(amountSatang)) {
      throw new Error('Invalid amount');
    }

    const payment = await prisma.payment.create({
      data: {
        accountId: data.accountId,
        amountSatang,
        currency: data.currency ?? 'THB',
        payerName: data.payerName,
        payerPhone: data.payerPhone,
        referenceCode: data.referenceCode,
        notes: data.notes,
        slipFilename: data.slipFilename,
        slipData: data.slipBuffer,
        slipMimeType: data.slipMimeType,
        slipSize: data.slipSize,
        events: {
          create: {
            type: EVENT_SLIP_UPLOADED,
            message: 'Slip uploaded and awaiting verification.'
          }
        }
      },
      include: {
        account: true,
        events: {
          orderBy: { createdAt: 'desc' }
        }
      }
    });

    paymentEventBus.emitPaymentEvent({
      type: EVENT_SLIP_UPLOADED,
      paymentId: payment.id,
      message: `Slip uploaded for ${payment.payerName}`
    });

    let resultPayment = payment;

    const verification = await slipVerificationService.verifySlip({
      buffer: data.slipBuffer,
      amountSatang,
      referenceCode: data.referenceCode,
      currency: data.currency ?? 'THB'
    });

    if (verification.enabled) {
      const matches = Boolean(verification.matchesAmount && verification.matchesReference);
      const hasError = Boolean(verification.error);
      const eventType = matches ? EVENT_PAYMENT_AUTO_VERIFIED : EVENT_PAYMENT_AUTO_VERIFY_FAILED;
      const eventMessage = hasError
        ? `การยืนยันสลิปอัตโนมัติเกิดข้อผิดพลาด: ${verification.error}`
        : matches
        ? `ระบบยืนยันสลิปอัตโนมัติสำเร็จ: ${payment.payerName} โอน ${(amountSatang / 100).toFixed(2)} ${payment.currency}`
        : 'ระบบอัตโนมัติไม่พบข้อมูลตรงกัน กรุณาตรวจสอบด้วยตนเอง';

      resultPayment = await prisma.payment.update({
        where: { id: payment.id },
        data: {
          ocrText: verification.ocrText ?? null,
          autoVerifyScore: verification.score ?? null,
          autoVerified: matches,
          autoVerifiedAt: matches ? new Date() : null,
          status: matches ? STATUS_CONFIRMED : undefined,
          confirmedAt: matches ? new Date() : undefined,
          events: {
            create: {
              type: eventType,
              message: eventMessage
            }
          }
        },
        include: {
          account: true,
          events: {
            orderBy: { createdAt: 'desc' }
          }
        }
      });

      paymentEventBus.emitPaymentEvent({
        type: eventType,
        paymentId: payment.id,
        message: eventMessage
      });
    }

    return resultPayment;
  }

  async listPayments() {
    return prisma.payment.findMany({
      orderBy: { slipUploadedAt: 'desc' },
      include: {
        account: true,
        events: {
          orderBy: { createdAt: 'desc' }
        }
      }
    });
  }

  async getPaymentById(id: string) {
    return prisma.payment.findUnique({
      where: { id },
      include: { account: true, events: { orderBy: { createdAt: 'desc' } } }
    });
  }

  async confirmPayment(id: string, message?: string) {
    const payment = await prisma.payment.update({
      where: { id },
      data: {
        status: STATUS_CONFIRMED,
        confirmedAt: new Date(),
        events: {
          create: {
            type: EVENT_PAYMENT_CONFIRMED,
            message: message ?? 'Payment confirmed.'
          }
        }
      },
      include: { account: true, events: { orderBy: { createdAt: 'desc' } } }
    });

    paymentEventBus.emitPaymentEvent({
      type: EVENT_PAYMENT_CONFIRMED,
      paymentId: payment.id,
      message:
        message ??
        `Payment confirmed for ${(payment.amountSatang / 100).toFixed(2)} ${payment.currency}`
    });

    return payment;
  }

  async rejectPayment(id: string, reason: string) {
    const payment = await prisma.payment.update({
      where: { id },
      data: {
        status: STATUS_REJECTED,
        events: {
          create: {
            type: EVENT_PAYMENT_REJECTED,
            message: reason
          }
        }
      },
      include: { account: true, events: { orderBy: { createdAt: 'desc' } } }
    });

    paymentEventBus.emitPaymentEvent({
      type: EVENT_PAYMENT_REJECTED,
      paymentId: payment.id,
      message: reason
    });

    return payment;
  }

  async getPaymentSlip(id: string) {
    return prisma.payment.findUnique({
      where: { id },
      select: {
        slipData: true,
        slipMimeType: true,
        slipFilename: true
      }
    });
  }
}

export const paymentService = new PaymentService();
