# ConfirmPay Money Platform

ระบบสำหรับจัดการการยืนยันการโอนเงินเข้าบัญชี ภายในประกอบไปด้วย

- **Backend (Node.js + Express + Prisma)** สำหรับรับสลิป (เก็บเป็น Binary ในฐานข้อมูล SQLite), ให้ REST API, กระจายอีเวนต์ผ่าน WebSocket และมีม็อดูล OCR สำหรับยืนยันสลิปอัตโนมัติ
- **Frontend (React + Vite + Tailwind CSS)** สำหรับแดชบอร์ดอัปโหลดสลิป ตรวจสอบสถานะ และรับการแจ้งเตือนเสียงเมื่อเงินเข้าบัญชี

## สถาปัตยกรรม

```
┌───────────┐      POST /api/payments       ┌────────────────┐
│  Frontend │ ─────────────────────────────▶│  Express API   │
│  React    │◀──────────────────────────────│                │
│  Vite     │   GET /api/payments/accounts  │  Prisma ORM    │
└────▲──────┘                               └──────┬─────────┘
     │                 WebSocket events                │
     │  SLIP_UPLOADED / AUTO_VERIFIED / PAYMENT_CONFIRMED / REJECTED   │
     ▼                                                 ▼
┌────────────────┐                               ┌───────────────┐
│ Real-time UI   │◀────────────── ws ───────────▶│ Event Bus     │
│ Speech notify  │                               │ Prisma Events │
└────────────────┘                               └───────────────┘
```

## คุณสมบัติหลัก

- อัปโหลดสลิป (รองรับ PNG/JPG/PDF สูงสุด 5MB) พร้อมข้อมูลบัญชี
- เก็บไฟล์สลิปและข้อมูลเมทาดาทาไว้ในฐานข้อมูลผ่าน Prisma (SQLite)
- รองรับการยืนยันสลิปอัตโนมัติด้วย OCR (เปิดผ่านตัวแปร `ENABLE_SLIP_OCR`)
- บันทึกไทม์ไลน์ PaymentEvent สำหรับการตรวจสอบย้อนหลัง
- ยืนยัน/ปฏิเสธการชำระเงินในแดชบอร์ดพร้อมอีเวนต์เรียลไทม์และเสียงแจ้งเตือน
- REST API สำหรับบัญชีและการชำระเงิน + WebSocket broadcast

## การติดตั้ง

### 1. เตรียมค่าแวดล้อม

```powershell
cd backend
cp .env.example .env   # แก้ไขหากต้องการ path หรือพอร์ตอื่น
npm install
npx prisma generate
npx prisma db push
```

> **Tip:** หากต้องการเปิดการยืนยันสลิปอัตโนมัติ ให้ตั้งค่า `ENABLE_SLIP_OCR=true` ในไฟล์ `.env` (ครั้งแรกระบบจะดาวน์โหลดโมเดลภาษา eng+tha ของ Tesseract อัตโนมัติ)

### 2. รัน Backend

```powershell
npm run dev
```

### 3. รัน Frontend

```powershell
cd ..\frontend
npm install
npm run dev
```

เปิด http://localhost:5173 เพื่อใช้งานแดชบอร์ด (Proxy ไปยัง API ที่ 4000 และ WebSocket 4001)

## การทดสอบ

ฝั่ง backend มีชุดทดสอบของบริการการชำระเงิน สามารถรันได้ด้วย:

```powershell
cd backend
npm test
```

## โครงสร้างฐานข้อมูล (Prisma)

- `Account`: ข้อมูลบัญชีปลายทาง
- `Payment`: รายการอัปโหลดสลิป พร้อมสถานะและความสัมพันธ์ไปยัง `Account`
- `PaymentEvent`: ไทม์ไลน์เหตุการณ์ของแต่ละ `Payment`

## API หลัก

- `POST /api/accounts` - เพิ่มบัญชีปลายทาง
- `GET /api/accounts` - ดึงรายการบัญชี
- `POST /api/payments` (multipart/form-data) - อัปโหลดสลิป
- `GET /api/payments` - ดึงรายการสลิปทั้งหมด
- `GET /api/payments/:id` - ดูรายละเอียดพร้อมเหตุการณ์
- `GET /api/payments/:id/slip` - ดาวน์โหลดไฟล์สลิปจากฐานข้อมูล
- `POST /api/payments/:id/confirm` - ยืนยันการชำระเงิน
- `POST /api/payments/:id/reject` - ปฏิเสธการชำระเงิน

## เสียงแจ้งเตือน

เมื่อมีเหตุการณ์ `PAYMENT_CONFIRMED` ผ่าน WebSocket หรือกดยืนยันในแดชบอร์ด ระบบจะใช้ Web Speech API (`SpeechSynthesisUtterance`) เพื่ออ่านข้อความภาษาไทยให้ผู้ใช้งานทราบทันที

## หมายเหตุ

- ค่าเริ่มต้นใช้ SQLite (ไฟล์ `dev.db`) สำหรับความง่ายในการเริ่มต้น สามารถเปลี่ยน `DATABASE_URL` เป็น PostgreSQL/MySQL ได้ตามต้องการ
- หากเปิดใช้งาน OCR ระบบจำเป็นต้องดาวน์โหลดโมเดลของ Tesseract ครั้งแรก (ต้องมีอินเทอร์เน็ต) และอาจใช้เวลาเพิ่มขึ้นในการบันทึกสลิป
- ระบบนี้เป็นจุดเริ่มต้นที่สามารถต่อยอดเชื่อมต่อ Core Banking หรือการแจ้งเตือนผ่าน LINE/Email ได้ในอนาคต
