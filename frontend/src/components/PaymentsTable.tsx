import { useMemo } from 'react';
import type { Payment, PaymentStatus } from '../types/api';

const statusBadgeStyles: Record<PaymentStatus, string> = {
  PENDING: 'bg-amber-500/10 text-amber-300 border border-amber-500/40',
  CONFIRMED: 'bg-emerald-500/10 text-emerald-300 border border-emerald-500/40',
  REJECTED: 'bg-rose-500/10 text-rose-300 border border-rose-500/40'
};

interface Props {
  payments: Payment[];
  onConfirm: (payment: Payment) => void;
  onReject: (payment: Payment) => void;
  isProcessing: boolean;
}

const currencyFormatter = new Intl.NumberFormat('th-TH', {
  style: 'currency',
  currency: 'THB'
});

export const PaymentsTable = ({ payments, onConfirm, onReject, isProcessing }: Props) => {
  const sortedPayments = useMemo(
    () =>
      [...payments].sort((a, b) =>
        new Date(b.slipUploadedAt).getTime() - new Date(a.slipUploadedAt).getTime()
      ),
    [payments]
  );

  if (sortedPayments.length === 0) {
    return (
      <div className="rounded-3xl border border-white/10 bg-white/5 p-6 text-center text-slate-300 shadow-card">
        ยังไม่มีสลิปที่อัปโหลดเข้ามา
      </div>
    );
  }

  return (
    <div className="overflow-hidden rounded-3xl border border-white/10 bg-white/5 shadow-card">
      <table className="min-w-full divide-y divide-white/10">
        <thead className="bg-white/5 text-sm uppercase tracking-wide text-slate-300">
          <tr>
            <th className="px-6 py-3 text-left">ข้อมูลผู้โอน</th>
            <th className="px-6 py-3 text-left">จำนวนเงิน</th>
            <th className="px-6 py-3 text-left">บัญชีปลายทาง</th>
            <th className="px-6 py-3 text-left">สถานะ</th>
            <th className="px-6 py-3 text-left">สลิป</th>
            <th className="px-6 py-3 text-right">จัดการ</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-white/5 text-sm text-slate-200">
          {sortedPayments.map(payment => (
            <tr key={payment.id} className="bg-white/0 transition hover:bg-white/5">
              <td className="px-6 py-4">
                <div className="font-semibold text-white">{payment.payerName}</div>
                <div className="text-xs text-slate-400">Ref: {payment.referenceCode}</div>
                {payment.payerPhone && (
                  <div className="text-xs text-slate-400">โทร: {payment.payerPhone}</div>
                )}
              </td>
              <td className="px-6 py-4">
                <div className="font-semibold text-white">
                  {currencyFormatter.format(payment.amountSatang / 100)}
                </div>
                <div className="text-xs text-slate-400">
                  ส่งเมื่อ {new Date(payment.slipUploadedAt).toLocaleString('th-TH')}
                </div>
              </td>
              <td className="px-6 py-4">
                <div className="font-semibold text-white">{payment.account.bankName}</div>
                <div className="text-xs text-slate-400">
                  {payment.account.accountName} ({payment.account.accountNo})
                </div>
              </td>
              <td className="px-6 py-4">
                <span className={`inline-flex rounded-full px-3 py-1 text-xs font-semibold ${statusBadgeStyles[payment.status]}`}>
                  {payment.status === 'PENDING' && 'รอตรวจสอบ'}
                  {payment.status === 'CONFIRMED' && 'ยืนยันแล้ว'}
                  {payment.status === 'REJECTED' && 'ถูกปฏิเสธ'}
                </span>
                {payment.autoVerified && (
                  <div className="mt-1 text-xs text-emerald-200">ตรวจสอบอัตโนมัติสำเร็จ</div>
                )}
                {!payment.autoVerified && payment.autoVerifyScore != null && (
                  <div className="mt-1 text-xs text-amber-200">ระบบอัตโนมัติไม่มั่นใจ ({Math.round(payment.autoVerifyScore * 100)}%)</div>
                )}
              </td>
              <td className="px-6 py-4">
                <a
                  href={payment.slipUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="rounded-full bg-white/10 px-3 py-1 text-xs text-sky-200 transition hover:bg-white/20"
                >
                  ดูสลิป
                </a>
              </td>
              <td className="px-6 py-4 text-right">
                <div className="flex justify-end gap-2">
                  <button
                    type="button"
                    className="rounded-full border border-emerald-400/40 bg-emerald-500/10 px-4 py-1 text-xs font-semibold text-emerald-200 transition hover:bg-emerald-500/20 disabled:opacity-60"
                    disabled={payment.status !== 'PENDING' || isProcessing}
                    onClick={() => onConfirm(payment)}
                  >
                    ยืนยันแล้ว
                  </button>
                  <button
                    type="button"
                    className="rounded-full border border-rose-400/40 bg-rose-500/10 px-4 py-1 text-xs font-semibold text-rose-200 transition hover:bg-rose-500/20 disabled:opacity-60"
                    disabled={payment.status !== 'PENDING' || isProcessing}
                    onClick={() => onReject(payment)}
                  >
                    ปฏิเสธสลิป
                  </button>
                </div>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
};
