import { useCallback, useEffect, useMemo, useState } from 'react';
import { api } from './api';
import type { Account, Payment, PaymentEventMessage } from './types/api';
import { SlipUploadForm } from './components/SlipUploadForm';
import { PaymentsTable } from './components/PaymentsTable';
import { AccountsGrid } from './components/AccountsGrid';
import { Header } from './components/Header';
import { EventTimeline } from './components/EventTimeline';
import { usePaymentEvents } from './hooks/usePaymentEvents';

const speakThai = (text: string) => {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
    return;
  }
  const utterance = new SpeechSynthesisUtterance(text);
  utterance.lang = 'th-TH';
  utterance.rate = 1;
  window.speechSynthesis.cancel();
  window.speechSynthesis.speak(utterance);
};

const upsertPayment = (payments: Payment[], updated: Payment) => {
  const index = payments.findIndex(payment => payment.id === updated.id);
  if (index === -1) {
    return [updated, ...payments];
  }
  const clone = [...payments];
  clone[index] = updated;
  return clone;
};

export default function App() {
  const [accounts, setAccounts] = useState<Account[]>([]);
  const [payments, setPayments] = useState<Payment[]>([]);
  const [events, setEvents] = useState<PaymentEventMessage[]>([]);
  const [isInitialLoading, setIsInitialLoading] = useState(true);
  const [isProcessing, setIsProcessing] = useState(false);

  const loadInitialData = useCallback(async () => {
    try {
      const [accountsData, paymentsData] = await Promise.all([
        api.listAccounts(),
        api.listPayments()
      ]);
      setAccounts(accountsData);
      setPayments(paymentsData);
    } finally {
      setIsInitialLoading(false);
    }
  }, []);

  useEffect(() => {
    loadInitialData();
  }, [loadInitialData]);

  const handleRealtimeEvent = useCallback(
    async (event: PaymentEventMessage) => {
  setEvents((prev: PaymentEventMessage[]) => [event, ...prev].slice(0, 20));

      if (event.event === 'PAYMENT_CONFIRMED' || event.event === 'AUTO_VERIFIED') {
        speakThai(event.message);
      }

      try {
        const payment = await api.fetchPaymentById(event.paymentId);
  setPayments((prev: Payment[]) => upsertPayment(prev, payment));
      } catch (error) {
        console.error('ไม่สามารถอัปเดตข้อมูลการชำระเงินจากอีเวนต์ได้', error);
      }
    },
    []
  );

  usePaymentEvents(handleRealtimeEvent);

  const handleSlipUploaded = useCallback((payment: Payment) => {
  setPayments((prev: Payment[]) => upsertPayment(prev, payment));
  setEvents((prev: PaymentEventMessage[]) => [
      {
        event: 'SLIP_UPLOADED',
        paymentId: payment.id,
        message: `มีสลิปใหม่จาก ${payment.payerName} จำนวน ${payment.amount} ${payment.currency}`
      },
      ...prev
    ]);
  }, []);

  const handleConfirm = useCallback(
    async (payment: Payment) => {
      try {
        setIsProcessing(true);
        const updated = await api.confirmPayment(payment.id);
  setPayments((prev: Payment[]) => upsertPayment(prev, updated));
  setEvents((prev: PaymentEventMessage[]) => [
          {
            event: 'PAYMENT_CONFIRMED',
            paymentId: updated.id,
            message: `เงินเข้าเรียบร้อย ${updated.payerName} โอน ${updated.amount} ${updated.currency}`
          },
          ...prev
        ]);
        speakThai(`เงินเข้าเรียบร้อยจาก ${updated.payerName} จำนวน ${updated.amount} บาท`);
      } finally {
        setIsProcessing(false);
      }
    },
    []
  );

  const handleReject = useCallback(
    async (payment: Payment) => {
      const reason = window.prompt('ระบุเหตุผลการปฏิเสธสลิป', 'ข้อมูลไม่ครบถ้วน');
      if (!reason) {
        return;
      }
      try {
        setIsProcessing(true);
        const updated = await api.rejectPayment(payment.id, reason);
  setPayments((prev: Payment[]) => upsertPayment(prev, updated));
  setEvents((prev: PaymentEventMessage[]) => [
          {
            event: 'PAYMENT_REJECTED',
            paymentId: updated.id,
            message: `ปฏิเสธสลิปของ ${updated.payerName}: ${reason}`
          },
          ...prev
        ]);
      } finally {
        setIsProcessing(false);
      }
    },
    []
  );

  const pendingCount = useMemo(
    () => payments.filter((p: Payment) => p.status === 'PENDING').length,
    [payments]
  );
  const confirmedCount = useMemo(
    () => payments.filter((p: Payment) => p.status === 'CONFIRMED').length,
    [payments]
  );

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-950 via-slate-900 to-slate-950 pb-16 text-slate-100">
      <div className="mx-auto flex w-full max-w-7xl flex-col gap-8 px-6 py-10">
        <Header />

        <section className="grid gap-8 lg:grid-cols-3">
          <div className="lg:col-span-2 space-y-6">
            <div className="grid gap-4 md:grid-cols-3">
              <div className="rounded-2xl border border-white/10 bg-white/5 p-4 shadow-card">
                <p className="text-xs uppercase tracking-widest text-slate-400">Slip รอตรวจสอบ</p>
                <p className="mt-2 text-3xl font-semibold text-white">{pendingCount}</p>
              </div>
              <div className="rounded-2xl border border-white/10 bg-white/5 p-4 shadow-card">
                <p className="text-xs uppercase tracking-widest text-slate-400">ยืนยันแล้ว</p>
                <p className="mt-2 text-3xl font-semibold text-emerald-300">{confirmedCount}</p>
              </div>
              <div className="rounded-2xl border border-white/10 bg-white/5 p-4 shadow-card">
                <p className="text-xs uppercase tracking-widest text-slate-400">บัญชีในระบบ</p>
                <p className="mt-2 text-3xl font-semibold text-sky-300">{accounts.length}</p>
              </div>
            </div>

            <SlipUploadForm accounts={accounts} onUploaded={handleSlipUploaded} />
            <PaymentsTable
              payments={payments}
              onConfirm={handleConfirm}
              onReject={handleReject}
              isProcessing={isProcessing}
            />
          </div>

          <div className="space-y-6">
            <div className="rounded-3xl border border-white/10 bg-white/5 p-6 shadow-card">
              <h2 className="text-lg font-semibold text-white">บัญชีปลายทางทั้งหมด</h2>
              <p className="text-sm text-slate-300">ข้อมูลบัญชีที่รองรับการโอนเงิน</p>
              <div className="mt-4">
                <AccountsGrid accounts={accounts} />
              </div>
            </div>

            <div className="rounded-3xl border border-white/10 bg-white/5 p-6 shadow-card">
              <h2 className="text-lg font-semibold text-white">แจ้งเตือนเรียลไทม์</h2>
              <p className="text-sm text-slate-300">จะแจ้งเตือนพร้อมเสียงเมื่อเงินเข้าบัญชี</p>
              <div className="mt-4">
                <EventTimeline events={events} />
              </div>
            </div>
          </div>
        </section>

        {isInitialLoading && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 backdrop-blur">
            <div className="rounded-3xl border border-white/10 bg-slate-900 px-10 py-8 text-center shadow-card">
              <p className="text-lg font-semibold text-white">กำลังโหลดข้อมูล...</p>
              <p className="mt-2 text-sm text-slate-300">
                โปรดรอสักครู่ ระบบกำลังเชื่อมต่อฐานข้อมูลและ WebSocket
              </p>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
