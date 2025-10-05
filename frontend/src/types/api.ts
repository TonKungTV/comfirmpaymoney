export type PaymentStatus = 'PENDING' | 'CONFIRMED' | 'REJECTED';

export type PaymentEventType =
  | 'SLIP_UPLOADED'
  | 'PAYMENT_CONFIRMED'
  | 'PAYMENT_REJECTED'
  | 'AUTO_VERIFIED'
  | 'AUTO_VERIFY_FAILED';

export interface Account {
  id: string;
  bankName: string;
  accountName: string;
  accountNo: string;
  createdAt: string;
  updatedAt: string;
}

export interface PaymentEvent {
  id: string;
  paymentId: string;
  type: PaymentEventType;
  message: string;
  createdAt: string;
}

export interface Payment {
  id: string;
  accountId: string;
  account: Account;
  amount: string;
  amountSatang: number;
  currency: string;
  payerName: string;
  payerPhone?: string | null;
  referenceCode: string;
  status: PaymentStatus;
  slipFilename: string;
  slipUrl: string;
  slipMimeType: string;
  slipSize: number;
  slipUploadedAt: string;
  confirmedAt?: string | null;
  notes?: string | null;
  autoVerified: boolean;
  autoVerifiedAt?: string | null;
  autoVerifyScore?: number | null;
  ocrText?: string | null;
  events?: PaymentEvent[];
}

export interface PaymentEventMessage {
  event: PaymentEventType;
  paymentId: string;
  message: string;
}
