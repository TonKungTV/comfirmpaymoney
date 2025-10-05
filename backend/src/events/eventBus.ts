import { EventEmitter } from 'events';
import type { PaymentEventType } from '../types/payment';

export type PaymentEventPayload = {
  type: PaymentEventType;
  paymentId: string;
  message: string;
};

class PaymentEventBus extends EventEmitter {
  emitPaymentEvent(payload: PaymentEventPayload) {
    this.emit('payment-event', payload);
  }

  onPaymentEvent(listener: (payload: PaymentEventPayload) => void) {
    this.on('payment-event', listener);
  }

  offPaymentEvent(listener: (payload: PaymentEventPayload) => void) {
    this.off('payment-event', listener);
  }
}

export const paymentEventBus = new PaymentEventBus();
