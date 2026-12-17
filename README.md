# Fam — บอทวิเคราะห์เปอร์เซ็นต์ทองคำจริง XAU/USD เรียลไทม์

เว็บไซต์วิเคราะห์และแจ้งเตือนราคาทองคำแบบเรียลไทม์ ชื่อเว็บไซต์: **Fam**

🔗 **เว็บไซต์:** https://famoh01.github.io/-/ (เครื่องมือวิเคราะห์)
🔗 **หน้าแนะนำเว็บไซต์:** https://famoh01.github.io/-/landing/

## ฟีเจอร์

- ราคาทองคำจริงเรียลไทม์: XAU/USD Spot (Gold-API), PAXG/USDT (Binance WebSocket), ทองคำแท่ง 96.5% สมาคมค้าทองคำไทย, DXY
- วิเคราะห์ความน่าจะเป็น ขึ้น-ลง รายไทม์เฟรม (M5–D1) จาก EMA, RSI, MACD, ADX, Bollinger และแรงซื้อ-ขาย
- ระบบแจ้งเตือน: Telegram Bot, Webhook, การแจ้งเตือนบนเบราว์เซอร์ พร้อมราคาเป้าหมาย (Price Alerts)
- Backtest ผลสัญญาณย้อนหลังบนแท่งเทียนจริง + คำนวณขนาด Lot ตามความเสี่ยง
- โหมดราคาอ้างอิง: XAU/USD Spot / PAXG / ทองแท่ง 96.5% พร้อมปรับฐานราคา (Basis) อัตโนมัติ

## รันบนเครื่อง (Development)

```bash
# เครื่องมือวิเคราะห์ (หน้าหลัก)
npm install
npm run dev        # เปิดที่ http://localhost:5173

# หน้าแนะนำเว็บไซต์ (Landing)
cd landing && npm install && npm run dev   # เปิดที่ http://localhost:4174
```

## Build ไฟล์เดียว (Production)

```bash
npm run build                # หน้าหลัก: dist/index.html (ไฟล์เดียวจบ)
cd landing && npm run build  # หน้าแนะนำ: landing/dist/index.html
```

## โครงสร้างโปรเจกต์

- `src/` — เครื่องมือวิเคราะห์ทองคำเรียลไทม์ (หน้าหลัก)
  - `src/components/` — UI ทั้งหมด (HeroTerminal, LiveMatrixSection, LiveWorkbench, AlertCenterModal ฯลฯ)
  - `src/hooks/useLiveGold.ts` — สถานะรวมของราคาจริง + การวิเคราะห์
  - `src/lib/marketApi.ts` — ดึงข้อมูลตลาดสาธารณะ (Gold-API, Binance, OKX, Kraken, สมาคมค้าทองคำ, Frankfurter ECB)
  - `src/lib/goldEngine.ts` — เอ็นจินคำนวณสัญญาณ, Basis, Consensus และ Backtest
  - `src/lib/alertService.ts` — แจ้งเตือน Telegram / Webhook / Browser + เก็บประวัติ
- `landing/` — หน้าแนะนำเว็บไซต์ (Landing Page) พร้อมกราฟราคาทองสด
- `.github/workflows/deploy.yml` — Build ทั้งสองหน้าและ deploy ขึ้น GitHub Pages อัตโนมัติเมื่อ push ไป main

ข้อมูลตลาดทั้งหมดเป็นข้อมูลสาธารณะแบบ Read-Only ไม่มีการรับฝากเงินหรือส่งคำสั่งซื้อขายแทนผู้ใช้
