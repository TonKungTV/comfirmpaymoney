import type { Account } from '../types/api';

interface Props {
  accounts: Account[];
}

export const AccountsGrid = ({ accounts }: Props) => {
  if (!accounts.length) {
    return (
      <div className="rounded-2xl border border-white/10 bg-white/5 p-4 text-sm text-slate-300">
        ยังไม่มีบัญชีปลายทางในระบบ โปรดเพิ่มผ่าน API หรือฐานข้อมูล
      </div>
    );
  }

  return (
    <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
      {accounts.map(account => (
        <div
          key={account.id}
          className="rounded-2xl border border-white/10 bg-slate-900/70 p-5 text-slate-100 shadow-card"
        >
          <p className="text-xs uppercase tracking-widest text-slate-400">บัญชีปลายทาง</p>
          <h3 className="mt-2 text-lg font-semibold text-white">{account.bankName}</h3>
          <p className="text-sm text-slate-300">{account.accountName}</p>
          <p className="mt-2 text-sm font-mono text-sky-200">{account.accountNo}</p>
        </div>
      ))}
    </div>
  );
};
