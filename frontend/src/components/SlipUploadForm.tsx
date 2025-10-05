import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { zodResolver } from '@hookform/resolvers/zod';
import type { Account, Payment } from '../types/api';
import { api } from '../api';

const MAX_FILE_SIZE = 5 * 1024 * 1024; // 5MB
const ACCEPTED_FILE_TYPES = ['image/png', 'image/jpeg', 'image/jpg', 'application/pdf'];

const paymentFormSchema = z.object({
  accountId: z.string().uuid({ message: 'โปรดเลือกบัญชีปลายทาง' }),
  amount: z
    .string()
    .min(1, 'กรุณากรอกจำนวนเงิน')
    .refine(value => /^\d+(\.\d{1,2})?$/.test(value), 'รูปแบบจำนวนเงินไม่ถูกต้อง'),
  currency: z.string().default('THB'),
  payerName: z.string().min(1, 'กรุณากรอกชื่อผู้โอน'),
  payerPhone: z.string().optional(),
  referenceCode: z.string().min(4, 'กรุณากรอกรหัสอ้างอิงอย่างน้อย 4 ตัวอักษร'),
  notes: z.string().max(200).optional(),
  slip: z
    .custom<FileList>()
    .refine(files => files && files.length === 1, 'โปรดอัปโหลดสลิป')
    .refine(files => {
      if (!files) return false;
      const file = files.item(0);
      return !!file && ACCEPTED_FILE_TYPES.includes(file.type);
    }, 'รองรับเฉพาะไฟล์ PNG, JPG หรือ PDF')
    .refine(files => {
      if (!files) return false;
      const file = files.item(0);
      return !!file && file.size <= MAX_FILE_SIZE;
    }, 'ไฟล์ต้องมีขนาดไม่เกิน 5MB')
});

export type SlipUploadFormValues = z.infer<typeof paymentFormSchema>;

interface Props {
  accounts: Account[];
  onUploaded: (payment: Payment) => void;
}

export const SlipUploadForm = ({ accounts, onUploaded }: Props) => {
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
    reset
  } = useForm<SlipUploadFormValues>({
    resolver: zodResolver(paymentFormSchema),
    defaultValues: { currency: 'THB' }
  });

  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [serverError, setServerError] = useState<string | null>(null);

  const onSubmit = async (values: SlipUploadFormValues) => {
    try {
      setServerError(null);
      const formData = new FormData();
      formData.set('accountId', values.accountId);
      formData.set('amount', values.amount);
      formData.set('currency', values.currency ?? 'THB');
      formData.set('payerName', values.payerName);
      if (values.payerPhone) formData.set('payerPhone', values.payerPhone);
      formData.set('referenceCode', values.referenceCode);
      if (values.notes) formData.set('notes', values.notes);
      const slipFile = values.slip.item(0);
      if (!slipFile) {
        throw new Error('ไม่พบไฟล์สลิป');
      }
      formData.append('slip', slipFile);

      const payment = await api.uploadSlip(formData);
      onUploaded(payment);
      reset();
      setPreviewUrl(null);
    } catch (error) {
      console.error(error);
      setServerError('อัปโหลดสลิปไม่สำเร็จ โปรดลองอีกครั้งหรือเช็คว่าไฟล์ถูกต้อง');
    }
  };

  return (
    <div className="rounded-3xl border border-white/10 bg-white/5 p-6 text-slate-100 shadow-card">
      <h2 className="text-xl font-semibold">อัปโหลดสลิปเพื่อยืนยัน</h2>
      <p className="mt-1 text-sm text-slate-300">
        เลือกบัญชีปลายทาง ใส่รายละเอียด และอัปโหลดสลิปเพื่อรอตรวจสอบ
      </p>

      <form onSubmit={handleSubmit(onSubmit)} className="mt-6 grid gap-4 md:grid-cols-2">
        <label className="flex flex-col gap-2">
          <span className="text-sm font-medium">บัญชีปลายทาง</span>
          <select
            className="rounded-xl border border-white/10 bg-slate-900/70 p-3 text-slate-100"
            {...register('accountId')}
          >
            <option value="">-- เลือกบัญชี --</option>
            {accounts.map(account => (
              <option key={account.id} value={account.id}>
                {account.bankName} • {account.accountName} ({account.accountNo})
              </option>
            ))}
          </select>
          {errors.accountId && <span className="text-sm text-rose-300">{errors.accountId.message}</span>}
        </label>

        <label className="flex flex-col gap-2">
          <span className="text-sm font-medium">จำนวนเงิน (THB)</span>
          <input
            type="text"
            className="rounded-xl border border-white/10 bg-slate-900/70 p-3 text-slate-100"
            placeholder="เช่น 1500.00"
            {...register('amount')}
          />
          {errors.amount && <span className="text-sm text-rose-300">{errors.amount.message}</span>}
        </label>

        <label className="flex flex-col gap-2">
          <span className="text-sm font-medium">ชื่อผู้โอน</span>
          <input
            type="text"
            className="rounded-xl border border-white/10 bg-slate-900/70 p-3 text-slate-100"
            {...register('payerName')}
          />
          {errors.payerName && <span className="text-sm text-rose-300">{errors.payerName.message}</span>}
        </label>

        <label className="flex flex-col gap-2">
          <span className="text-sm font-medium">เบอร์โทรผู้โอน (ถ้ามี)</span>
          <input
            type="tel"
            className="rounded-xl border border-white/10 bg-slate-900/70 p-3 text-slate-100"
            placeholder="080-123-4567"
            {...register('payerPhone')}
          />
          {errors.payerPhone && <span className="text-sm text-rose-300">{errors.payerPhone.message}</span>}
        </label>

        <label className="flex flex-col gap-2">
          <span className="text-sm font-medium">รหัสอ้างอิง (Reference)</span>
          <input
            type="text"
            className="rounded-xl border border-white/10 bg-slate-900/70 p-3 text-slate-100"
            placeholder="เช่น REF1234"
            {...register('referenceCode')}
          />
          {errors.referenceCode && (
            <span className="text-sm text-rose-300">{errors.referenceCode.message}</span>
          )}
        </label>

        <label className="flex flex-col gap-2 md:col-span-2">
          <span className="text-sm font-medium">หมายเหตุเพิ่มเติม</span>
          <textarea
            rows={3}
            className="rounded-xl border border-white/10 bg-slate-900/70 p-3 text-slate-100"
            placeholder="รายละเอียดเพิ่มเติม"
            {...register('notes')}
          />
          {errors.notes && <span className="text-sm text-rose-300">{errors.notes.message}</span>}
        </label>

        <div className="md:col-span-2">
          <label className="flex flex-col gap-2">
            <span className="text-sm font-medium">อัปโหลดสลิป (PNG, JPG, PDF)</span>
            <input
              type="file"
              accept={ACCEPTED_FILE_TYPES.join(',')}
              className="rounded-xl border border-dashed border-slate-500/60 bg-slate-900/70 p-3 text-slate-100"
              {...register('slip')}
              onChange={event => {
                const file = event.target.files?.item(0) ?? null;
                if (!file) {
                  setPreviewUrl(null);
                  return;
                }
                if (file.type.startsWith('image/')) {
                  setPreviewUrl(URL.createObjectURL(file));
                } else {
                  setPreviewUrl(null);
                }
              }}
            />
            {errors.slip && <span className="text-sm text-rose-300">{errors.slip.message as string}</span>}
          </label>

          {previewUrl && (
            <div className="mt-4 overflow-hidden rounded-2xl border border-white/10 bg-slate-900/80 p-4">
              <p className="text-sm text-slate-300">ตัวอย่างสลิป</p>
              <img src={previewUrl} alt="Slip preview" className="mt-2 max-h-80 w-full rounded-xl object-contain" />
            </div>
          )}
        </div>

        {serverError && (
          <div className="md:col-span-2 rounded-xl border border-rose-500/40 bg-rose-500/10 p-3 text-sm text-rose-200">
            {serverError}
          </div>
        )}

        <div className="md:col-span-2 flex justify-end gap-3">
          <button
            type="button"
            onClick={() => {
              reset();
              setPreviewUrl(null);
              setServerError(null);
            }}
            className="rounded-xl border border-white/20 bg-white/10 px-4 py-2 text-sm text-slate-100 transition hover:bg-white/20"
          >
            ล้างฟอร์ม
          </button>
          <button
            type="submit"
            disabled={isSubmitting}
            className="flex items-center gap-2 rounded-xl bg-gradient-to-r from-brand-500 via-brand-600 to-indigo-600 px-6 py-2 text-sm font-semibold text-white shadow-card transition hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-70"
          >
            {isSubmitting ? 'กำลังอัปโหลด...' : 'อัปโหลดสลิป'}
          </button>
        </div>
      </form>
    </div>
  );
};
