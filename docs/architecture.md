# ConfirmPay Money - สถาปัตยกรรมระบบ

## ภาพรวมระบบ

ระบบประกอบด้วย 2 ส่วนหลัก

1. **Backend Service**
   - พัฒนาโดยใช้ Node.js + Express + TypeScript
   - ใช้ Prisma เป็น ORM เชื่อมต่อฐานข้อมูล (ค่าเริ่มต้น SQLite)
    - จัดเก็บไฟล์สลิปเป็น Binary และเมทาดาทาไว้ในฐานข้อมูลผ่าน Prisma
    - เปิด REST API + WebSocket เพื่อแจ้งอีเวนต์แบบเรียลไทม์ พร้อมโมดูล OCR สำหรับยืนยันสลิปอัตโนมัติ

2. **Frontend Dashboard**
   - พัฒนาโดย React + Vite + Tailwind CSS
   - มีหน้าแดชบอร์ดอัปโหลดสลิป ตรวจสอบสถานะ และ timeline ของเหตุการณ์
   - ใช้ Web Speech API เพื่อประกาศเสียงเมื่อมีการยืนยันการชำระเงินสำเร็จ

## ข้อมูลที่จัดเก็บ

### ตาราง Account
| Field | Type | Description |
|-------|------|-------------|
| id | uuid | รหัสบัญชี |
| bankName | string | ชื่อธนาคาร |
| accountName | string | ชื่อบัญชี |
| accountNo | string | เลขที่บัญชี |
| createdAt | datetime | วันเวลาที่สร้าง |
| updatedAt | datetime | วันเวลาที่แก้ไขล่าสุด |

### ตาราง Payment
| Field | Type | Description |
|-------|------|-------------|
| id | uuid | รหัสรายการ |
| accountId | uuid | FK ไปยัง Account |
| amountSatang | int | ยอดเงินในหน่วยสตางค์ (เลี่ยงปัญหา floating point) |
| currency | string | สกุลเงิน (ค่าเริ่มต้น THB) |
| payerName | string | ชื่อผู้โอน |
| payerPhone | string? | เบอร์โทรผู้โอน |
| referenceCode | string unique | หมายเลขอ้างอิง |
| status | enum | PENDING / CONFIRMED / REJECTED |
| slipFilename | string | ชื่อไฟล์ออริจินัล |
| slipMimeType | string | MIME type ของสลิป |
| slipSize | int | ขนาดไฟล์ (ไบต์) |
| slipData | blob | ข้อมูลไฟล์สลิป (Binary) |
| slipUploadedAt | datetime | เวลาอัปโหลด |
| confirmedAt | datetime? | เวลายืนยัน |
| ocrText | text? | ข้อความที่ OCR แปลงได้จากสลิป |
| autoVerified | boolean | ระบบอัตโนมัติยืนยันสำเร็จหรือไม่ |
| autoVerifiedAt | datetime? | เวลาที่ AI ยืนยันสำเร็จ |
| autoVerifyScore | float? | คะแนนความมั่นใจของการยืนยัน |
| notes | string? | หมายเหตุ |

### ตาราง PaymentEvent
| Field | Type | Description |
|-------|------|-------------|
| id | uuid | รหัสอีเวนต์ |
| paymentId | uuid | FK ไปยัง Payment |
| type | enum | SLIP_UPLOADED / AUTO_VERIFIED / AUTO_VERIFY_FAILED / PAYMENT_CONFIRMED / PAYMENT_REJECTED |
| message | string | ข้อความอธิบาย |
| createdAt | datetime | เวลาเกิดเหตุการณ์ |

## การไหลของข้อมูล

1. ผู้ใช้บนแดชบอร์ดอัปโหลดสลิปผ่าน `POST /api/payments`
    - Express รับไฟล์ผ่าน `multer` (memory storage)
    - Prisma บันทึกข้อมูลและ Binary ของสลิปลงตาราง `Payment`
    - หากเปิด `ENABLE_SLIP_OCR` ระบบจะเรียก Tesseract OCR เพื่อตรวจจับจำนวนเงินและ reference แล้วปรับสถานะอัตโนมัติ (สร้างอีเวนต์ `AUTO_VERIFIED` หรือ `AUTO_VERIFY_FAILED`)
    - Event bus สร้าง `PaymentEvent` และ broadcast ผ่าน WebSocket

2. แอดมินกดยืนยัน/ปฏิเสธในแดชบอร์ด
    - เรียก `POST /api/payments/:id/confirm` หรือ `/reject`
    - Prisma อัปเดตสถานะและสร้าง Event ใหม่
    - WebSocket แจ้งทุก clients พร้อมข้อความสำหรับเสียงแจ้งเตือน

3. Dashboard รับอีเวนต์แบบเรียลไทม์
    - Hook `usePaymentEvents` รับ message ผ่าน WebSocket
    - อัปเดต state ของตาราง + push เข้า timeline
    - ใช้ Web Speech API ประกาศข้อความภาษาไทยเมื่อ `PAYMENT_CONFIRMED`

## การขยายระบบ

- เปลี่ยนไปใช้ฐานข้อมูล Production (PostgreSQL / MySQL) เพียงแก้ `DATABASE_URL`
- ย้ายการเก็บสลิปไปยัง Object Storage เช่น AWS S3
- เพิ่ม Role-based Access และระบบ Login ก่อนใช้งานแดชบอร์ด
- เชื่อมต่อระบบแจ้งเตือนเสริม เช่น LINE Notify, Email, หรือ SMS Gateway
- ปรับปรุงโมเดล OCR หรือเชื่อม AI ภายนอกเพื่อเพิ่มความแม่นยำของการยืนยันอัตโนมัติ
