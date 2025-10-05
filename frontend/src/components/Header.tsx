import { SparklesIcon } from '@heroicons/react/24/outline';

export const Header = () => (
  <header className="relative overflow-hidden rounded-3xl bg-gradient-to-r from-brand-500 via-brand-600 to-indigo-700 p-8 shadow-card">
    <div className="absolute inset-0 bg-[radial-gradient(circle_at_top,_rgba(255,255,255,0.2),_transparent)]" aria-hidden />
    <div className="relative flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
      <div>
        <div className="flex items-center gap-3 text-sm uppercase tracking-wide text-sky-100">
          <SparklesIcon className="h-6 w-6" />
          ระบบตรวจสอบและยืนยันการโอนเงิน
        </div>
        <h1 className="mt-3 text-3xl font-semibold text-white md:text-4xl">
          ConfirmPay Money Dashboard
        </h1>
        <p className="mt-3 max-w-2xl text-slate-100">
          อัปโหลดสลิป ตรวจสอบสถานะ และรับการแจ้งเตือนเสียงทันทีเมื่อเงินเข้าบัญชี เพื่อประสบการณ์
          การทำงานของแอดมินที่ลื่นไหลและมืออาชีพ
        </p>
      </div>
      <div className="rounded-2xl border border-white/20 bg-white/10 p-6 text-slate-100 backdrop-blur">
        <p className="text-xs uppercase tracking-widest text-slate-100/80">สถานะระบบ</p>
        <p className="mt-2 text-2xl font-semibold">ออนไลน์</p>
        <p className="text-sm text-slate-100/80">รองรับการยืนยัน slip และการแจ้งเตือนเรียลไทม์</p>
      </div>
    </div>
  </header>
);
