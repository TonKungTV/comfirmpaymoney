import type { PaymentEventMessage } from '../types/api';

interface Props {
  events: PaymentEventMessage[];
}

const badgeColor: Record<PaymentEventMessage['event'], string> = {
  SLIP_UPLOADED: 'bg-sky-500/10 text-sky-200 border border-sky-500/40',
  PAYMENT_CONFIRMED: 'bg-emerald-500/10 text-emerald-200 border border-emerald-500/40',
  PAYMENT_REJECTED: 'bg-rose-500/10 text-rose-200 border border-rose-500/40',
  AUTO_VERIFIED: 'bg-emerald-500/10 text-emerald-200 border border-emerald-500/40',
  AUTO_VERIFY_FAILED: 'bg-amber-500/10 text-amber-200 border border-amber-500/40'
};

export const EventTimeline = ({ events }: Props) => {
  if (!events.length) {
    return (
      <div className="rounded-2xl border border-white/10 bg-slate-900/70 p-4 text-sm text-slate-300">
        ยังไม่มีอีเวนต์จากระบบ
      </div>
    );
  }

  return (
    <ul className="space-y-3 overflow-y-auto pr-2" style={{ maxHeight: '360px' }}>
      {events.map((event, index) => (
        <li
          key={`${event.paymentId}-${index}`}
          className="rounded-2xl border border-white/10 bg-white/5 p-4 text-slate-200 shadow-card"
        >
          <div className="flex items-center justify-between">
            <span className={`rounded-full px-3 py-1 text-xs font-semibold ${badgeColor[event.event]}`}>
              {event.event === 'SLIP_UPLOADED' && 'สลิปใหม่'}
              {event.event === 'PAYMENT_CONFIRMED' && 'เงินเข้าแล้ว'}
              {event.event === 'PAYMENT_REJECTED' && 'สลิปไม่ผ่าน'}
              {event.event === 'AUTO_VERIFIED' && 'ยืนยันอัตโนมัติ'}
              {event.event === 'AUTO_VERIFY_FAILED' && 'อัตโนมัติไม่ผ่าน'}
            </span>
            <span className="text-xs text-slate-400">
              {new Date().toLocaleTimeString('th-TH')}
            </span>
          </div>
          <p className="mt-3 text-sm text-slate-100">{event.message}</p>
        </li>
      ))}
    </ul>
  );
};
