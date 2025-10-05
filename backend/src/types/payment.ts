export type PaymentStatus = 'PENDING' | 'CONFIRMED' | 'REJECTED';
export type PaymentEventType =
	| 'SLIP_UPLOADED'
	| 'PAYMENT_CONFIRMED'
	| 'PAYMENT_REJECTED'
	| 'AUTO_VERIFIED'
	| 'AUTO_VERIFY_FAILED';
