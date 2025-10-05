# ConfirmPay Money API

Base URL: `http://localhost:4000/api`

## Accounts

### GET /accounts
- Response: `Account[]`

### POST /accounts
- Body (JSON)
```json
{
  "bankName": "string",
  "accountName": "string",
  "accountNo": "string"
}
```
- Returns: `Account`
- Errors: 400 (validation)

## Payments

### GET /payments
- Returnsรายการ Payment ทั้งหมดพร้อมข้อมูลบัญชีปลายทาง

### GET /payments/:id
- Returns รายการ Payment พร้อม events
- 404 หากไม่พบ

### GET /payments/:id/slip
- Response: Binary ของไฟล์สลิป (Content-Type ตามต้นฉบับ)
- 404 หากไม่พบ หรือสลิปถูกลบ

### POST /payments
- `multipart/form-data`
  - `accountId` (uuid)
  - `amount` (string, decimal)
  - `currency` (optional, default THB)
  - `payerName`
  - `payerPhone` (optional)
  - `referenceCode`
  - `notes` (optional)
  - `slip` (file PNG/JPG/PDF ≤ 5MB)
- Returns: `Payment`
- หากเปิด `ENABLE_SLIP_OCR=true` ผลลัพธ์จะระบุ `autoVerified`, `autoVerifyScore`, `autoVerifiedAt` และ `ocrText`
- Errors: 400 (validation), 409 (reference duplication)

### POST /payments/:id/confirm
- Body `{ "message?": "string" }`
- Returns Payment ที่อัปเดตสถานะเป็น CONFIRMED

### POST /payments/:id/reject
- Body `{ "reason": "string" }`
- Returns Payment ที่สถานะเป็น REJECTED

## WebSocket Events
- Endpoint: `ws://localhost:4001`
- Message schema
```json
{
  "event": "SLIP_UPLOADED" | "AUTO_VERIFIED" | "AUTO_VERIFY_FAILED" | "PAYMENT_CONFIRMED" | "PAYMENT_REJECTED",
  "paymentId": "uuid",
  "message": "string"
}
```
