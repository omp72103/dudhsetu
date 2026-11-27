# DudhSetu (दूधसेतू) – Milk Union (Dudh Sangh) Software – Build Spec

Brand: **DudhSetu** – tagline "गाव ते संघ, एक सेतू" (Village to Sangh, one bridge).
Do NOT use any real union's name, logo or brand (no Walwa, Krushna, Rajarambapu). Demo union name in sample data: "Demo Sahakari Dudh Sangh".
Look: clean, friendly, milk-white background, deep teal primary (#0F766E), warm amber accent (#F59E0B) for alerts. Simple milk-drop + bridge logo mark.

## Who uses it (taluka-level union, ~150-200 village societies, ~2-3 lakh litres/day)
1. **Sangh Admin / Head Office** – full access, dashboard, rates, billing, reports.
2. **Procurement Supervisor / Route in-charge** – records milk received from societies on their route, tanker/can dispatch, quality tests.
3. **Society Secretary (village dairy)** – sees own society's daily milk, quality, bills, deductions, cattle-feed account, notices; read-only passbook.
4. **Accountant** – bills, payments, deductions, loans, cattle-feed recovery.

## User-friendliness (most important)
- Marathi first, one-tap switch to English. Large text, big buttons, number keypad for figures.
- Mobile first (Android phone/tablet) and works on desktop for head office.
- Every daily task reachable in 2 taps from the home screen: "आजचे दूध संकलन", "गुणवत्ता तपासणी", "बिल", "पशुखाद्य", "अहवाल".
- Morning / Evening shift auto-selected by time. Cow / Buffalo toggle as two big colored buttons.
- Minimal typing: pick society by code or name search; FAT/SNF/qty auto-fill from analyzer & scale when connected; manual entry fallback.
- Clear colour signals: green = normal, amber = below quality norm, red = rejected.
- Every edit after save keeps an audit trail (old value, new value, who, when).
- Printable / PDF / WhatsApp-share slips and bills.

## Modules (adapted from the existing Dudh Dairy app's features, lifted to union level)
1. **Society master (संस्था)** – society code (unique), name, village, route, secretary name & phone, registration no., bank account + IFSC, cow/buffalo split, active flag, number of farmer members.
2. **Routes & vehicles (मार्ग व वाहन)** – route code, villages/societies in order, vehicle no., driver, supervisor; BMC/chilling centre master with capacity.
3. **Milk receipt / collection (दूध स्वीकृती)** – per society, per shift (morning/evening), per animal (cow/buffalo): cans, quantity (litre/kg), FAT, SNF (or degree/CLR → SNF), temperature, rate, amount. Reject/sour/adulterated with reason. Optional RS-232/Bluetooth auto-fetch from weighing scale & milk analyzer (as in Dudh Dairy), with default SNF per animal and buffalo-priority settings.
4. **Quality (गुणवत्ता)** – FDA/state minimum FAT/SNF per animal (cow 3.5/8.5 standard, configurable), MBRT/alcohol test result, society-wise quality trend, flags for repeat low quality.
5. **Rate charts (दर पत्रक)** – FAT-wise and FAT+SNF lookup grids, formula/slab mode (e.g. ±30 paise per 0.1 point from 3.5/8.5), separate cow & buffalo, effective date, versioning, society-specific override, bulk upload from Excel (as in Dudh Dairy RateSheet / RateSheetCell).
6. **Dispatch & reconciliation (तफावत)** – route/tanker dispatch to plant, plant receipt & test; gain/loss in litres, FAT kg, SNF kg per route and per supervisor (from Dudh Dairy "Tafavat").
7. **Society billing (संस्था बिल)** – 10-day cycle (configurable 7/10/15/monthly): total litres, avg FAT/SNF, gross amount, bonus/incentive per litre, deductions, net payable; bank payment file; bill PDF; regenerate safely (reverse deductions) as in Dudh Dairy Bill logic.
8. **Deductions & recovery (कपात)** – standing rules per society: cattle-feed recovery (पशुखाद्य कपात) and loan/advance recovery (कर्ज कपात) in modes full / percentage / fixed amount, auto-applied each bill until cleared (Dudh Dairy KapatRule). One-off fixed/variable deductions.
9. **Cattle feed (पशुखाद्य)** – feed items & stock (sangh's own feed plants), sales to societies on credit (उधार) or cash (रोख), part-recovery through bills.
10. **Loans & advances (कर्ज)** – loan amount, instalment, paid, status.
11. **Subsidy report (अनुदान अहवाल)** – Maharashtra cow-milk subsidy (₹/litre, DBT): society-wise and farmer-wise litres meeting 3.5/8.5 base, minimum base rate paid, bank details, ear-tag numbers; export to Excel.
12. **Notices (सूचना)** – broadcast to all societies or one society; shown on society portal.
13. **Staff (कर्मचारी)** – supervisors/workers with allowed shift time windows, section visibility, optional live location for route vehicles (Dudh Dairy Employee / WorkerLocation).
14. **Dashboard (डॅशबोर्ड)** – today's litres (morning/evening, cow/buffalo), avg FAT/SNF, number of societies reported vs pending, top 10 and falling societies, rejections, route gain/loss, payments due, feed outstanding. Simple charts.
15. **Reports (अहवाल)** – daily shift sheet, society ledger, route summary, 10-day bill register, quality report, feed & loan outstanding, subsidy statement; filter by date, route, society; export PDF/Excel.
16. **Society portal / passbook** – society secretary logs in (phone + PIN), sees own daily receipts, quality, bills, deductions, feed account and notices.

## Data entities (start from these)
Society, Route, Vehicle, ChillingCentre, MilkReceipt, QualityTest, RateSheet, RateSheetCell, Dispatch, Reconciliation (Tafavat), SocietyBill, KapatRule, Deduction, Feed, FeedSale, Loan, SubsidyEntry, Notice, Employee, WorkerLocation, SanghSetting, AuditLog.

## Sample data
Seed with "Demo Sahakari Dudh Sangh", 3 routes, 12 demo societies with invented names (e.g. "श्री गणेश दूध संस्था – गाव 1"), 7 days of morning/evening receipts, one active cow and one buffalo rate chart, one 10-day bill cycle.
