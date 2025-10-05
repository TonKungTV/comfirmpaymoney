import fs from 'fs';
import path from 'path';
import { describe, it, expect, beforeAll, afterAll } from '@jest/globals';

process.env.DATABASE_URL = 'file:./test.db';
process.env.ENABLE_SLIP_OCR = 'false';

import { prisma } from '../src/utils/prisma';
import { paymentService } from '../src/services/payment.service';

const tmpUploads = path.resolve(__dirname, 'tmp-uploads');

beforeAll(async () => {
  if (!fs.existsSync(tmpUploads)) {
    fs.mkdirSync(tmpUploads, { recursive: true });
  }
  await prisma.$executeRawUnsafe('PRAGMA foreign_keys = ON');
});

afterAll(async () => {
  await prisma.paymentEvent.deleteMany();
  await prisma.payment.deleteMany();
  await prisma.account.deleteMany();
  await prisma.$disconnect();
  if (fs.existsSync(tmpUploads)) {
    fs.rmSync(tmpUploads, { recursive: true, force: true });
  }
  const dbPath = path.resolve('./test.db');
  if (fs.existsSync(dbPath)) {
    fs.rmSync(dbPath);
  }
});

describe('Payment service', () => {
  it('creates and confirms a payment', async () => {
    const account = await prisma.account.create({
      data: {
        bankName: 'Kasikorn Bank',
        accountName: 'บริษัท คอนเฟิร์มเพย์ มันนี่',
        accountNo: '123-456-7890'
      }
    });

    const payment = await paymentService.createPayment({
      accountId: account.id,
      amount: '1500.00',
      currency: 'THB',
      payerName: 'สมชาย ใจดี',
      referenceCode: 'REF12345',
      slipFilename: 'dummy-slip.jpg',
      slipBuffer: Buffer.from('dummy-slip'),
      slipMimeType: 'image/jpeg',
      slipSize: Buffer.from('dummy-slip').length
    });

    expect(payment.status).toBe('PENDING');
    expect(payment.amountSatang).toBe(150000);
    expect(payment.autoVerified).toBe(false);

    const confirmed = await paymentService.confirmPayment(payment.id, 'เงินเข้าบัญชีเรียบร้อย');
    expect(confirmed.status).toBe('CONFIRMED');
    expect(confirmed.confirmedAt).toBeTruthy();
  });

  it('rejects duplicate reference codes', async () => {
    const account = await prisma.account.findFirst();
    if (!account) {
      throw new Error('Account not prepared');
    }

    await expect(
      paymentService.createPayment({
        accountId: account.id,
        amount: '200.00',
        currency: 'THB',
        payerName: 'นาย ก',
        referenceCode: 'REF12345',
        slipFilename: 'dummy-slip-2.jpg',
        slipBuffer: Buffer.from('dummy-slip-2'),
        slipMimeType: 'image/jpeg',
        slipSize: Buffer.from('dummy-slip-2').length
      })
    ).rejects.toThrow();
  });
});
