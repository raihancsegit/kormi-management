// Clean Bengali-safe 1-Click PDF / Print Report Exporter (Zero garbled Bengali glyphs!)

function escapeHtml(raw: string | number | undefined): string {
  return String(raw ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

export function exportBengaliPdfReport(options: {
  titleBn: string;
  subtitleBn: string;
  summaryPills?: { label: string; value: string | number }[];
  headers: string[];
  rows: (string | number | undefined)[][];
}) {
  if (typeof window === 'undefined') return;
  const win = window.open('', '_blank', 'width=1024,height=760');
  if (!win) {
    alert('পপ-আপ ব্লক করা আছে — অনুগ্রহ করে ব্রাউজারে পপ-আপ অনুমতি দিয়ে পুনরায় চেষ্টা করুন।');
    return;
  }

  const nowStr = new Date().toLocaleString('bn-BD');
  const pillsHtml = (options.summaryPills || [])
    .map(
      (p) =>
        `<div class="pill"><div class="pill-label">${escapeHtml(p.label)}</div><div class="pill-val">${escapeHtml(p.value)}</div></div>`
    )
    .join('');

  const thHtml = options.headers.map((h) => `<th>${escapeHtml(h)}</th>`).join('');
  const trHtml = options.rows
    .map(
      (r) =>
        `<tr>${r.map((cell) => `<td>${escapeHtml(cell)}</td>`).join('')}</tr>`
    )
    .join('');

  const html = `<!DOCTYPE html>
<html lang="bn">
<head>
  <meta charset="UTF-8" />
  <title>${escapeHtml(options.titleBn)}</title>
  <style>
    @page { size: A4 landscape; margin: 14mm; }
    body {
      font-family: 'Noto Sans Bengali', 'Hind Siliguri', 'SolaimanLipi', 'Segoe UI', Arial, sans-serif;
      color: #0f172a;
      background: #ffffff;
      margin: 0;
      padding: 20px;
      line-height: 1.5;
    }
    .header {
      border-bottom: 3px solid #006A4E;
      padding-bottom: 12px;
      margin-bottom: 16px;
      display: flex;
      justify-content: space-between;
      align-items: flex-end;
    }
    .brand { font-size: 12px; font-weight: 700; color: #006A4E; letter-spacing: 0.4px; }
    h1 { font-size: 20px; margin: 4px 0 2px; color: #0f172a; }
    .sub { font-size: 12px; color: #475569; margin: 0; }
    .meta { text-align: right; font-size: 11px; color: #64748b; }
    .pills {
      display: flex;
      flex-wrap: wrap;
      gap: 10px;
      margin-bottom: 16px;
    }
    .pill {
      border: 1px solid #cbd5e1;
      background: #f8fafc;
      border-radius: 8px;
      padding: 8px 14px;
      min-width: 120px;
    }
    .pill-label { font-size: 11px; color: #475569; font-weight: 600; }
    .pill-val { font-size: 16px; font-weight: 800; color: #0f172a; margin-top: 2px; }
    table {
      width: 100%;
      border-collapse: collapse;
      font-size: 11.5px;
    }
    th {
      background: #006A4E;
      color: #ffffff;
      text-align: left;
      padding: 8px 10px;
      font-weight: 700;
      border: 1px solid #047857;
    }
    td {
      padding: 7px 10px;
      border: 1px solid #cbd5e1;
      vertical-align: top;
      word-break: break-word;
    }
    tr:nth-child(even) td { background: #f8fafc; }
    .footer {
      margin-top: 18px;
      padding-top: 10px;
      border-top: 1px solid #cbd5e1;
      display: flex;
      justify-content: space-between;
      font-size: 10.5px;
      color: #64748b;
    }
    .no-print {
      margin-bottom: 14px;
      display: flex;
      gap: 8px;
    }
    .print-btn {
      background: #006A4E;
      color: #fff;
      border: none;
      border-radius: 8px;
      padding: 9px 18px;
      font-size: 13px;
      font-weight: 700;
      cursor: pointer;
    }
    @media print { .no-print { display: none; } body { padding: 0; } }
  </style>
</head>
<body>
  <div class="no-print">
    <button class="print-btn" onclick="window.print()">🖨️ PDF সেভ / প্রিন্ট করুন</button>
  </div>
  <div class="header">
    <div>
      <div class="brand">বাংলাদেশ আওয়ামী লীগ — কেন্দ্রীয় অ্যাডমিন কমান্ড</div>
      <h1>${escapeHtml(options.titleBn)}</h1>
      <p class="sub">${escapeHtml(options.subtitleBn)}</p>
    </div>
    <div class="meta">
      প্রস্তুতের সময়: ${escapeHtml(nowStr)}<br/>
      মোট রেকর্ড: ${options.rows.length}টি
    </div>
  </div>
  ${pillsHtml ? `<div class="pills">${pillsHtml}</div>` : ''}
  <table>
    <thead><tr>${thHtml}</tr></thead>
    <tbody>${trHtml || `<tr><td colspan="${options.headers.length}" style="text-align:center;padding:20px;">কোনো রেকর্ড পাওয়া যায়নি</td></tr>`}</tbody>
  </table>
  <div class="footer">
    <span>গোপনীয় সাংগঠনিক নথি — অনুমোদিত ব্যবহারের জন্য</span>
    <span>Awami League Kormi OS v1.0.0</span>
  </div>
  <script>setTimeout(() => { window.print(); }, 350);</script>
</body>
</html>`;

  win.document.open();
  win.document.write(html);
  win.document.close();
}

import { PARTY_WING_LABELS_BN, PartyWing } from '@kormi/shared-types';

export function exportSmartIdCardPdf(cadre: {
  full_name: string;
  designation_bn?: string;
  role: string;
  wing?: PartyWing;
  unit_name_bn?: string;
  phone?: string;
  nid_number?: string;
  blood_group?: string;
  loyalty_points?: number;
  qr_code_token?: string;
  avatar_url?: string;
  approved_by_name?: string;
  joined_at?: string;
}) {
  if (typeof window === 'undefined') return;
  const win = window.open('', '_blank', 'width=640,height=720');
  if (!win) return;
  const wingLabel = PARTY_WING_LABELS_BN[cadre.wing || 'AWAMI_LEAGUE'] || 'বাংলাদেশ আওয়ামী লীগ (মূল দল)';
  const originUrl = window.location.origin;
  const html = `<!DOCTYPE html>
<html lang="bn">
<head>
  <meta charset="UTF-8" />
  <title>স্মার্ট আইডি কার্ড — ${escapeHtml(cadre.full_name)}</title>
  <style>
    body { font-family: 'Noto Sans Bengali', 'Segoe UI', Arial, sans-serif; display: flex; flex-direction: column; align-items: center; justify-content: center; min-height: 100vh; background: #f2f7f4; margin: 0; padding: 20px; }
    .card { width: 350px; border-radius: 20px; overflow: hidden; border: 2px solid #006A4E; background: #fff; box-shadow: 0 12px 30px rgba(0,106,78,0.16); }
    .top { background: linear-gradient(135deg, #006A4E, #004D38); color: #fff; padding: 16px; text-align: center; border-bottom: 4px solid #F42A41; }
    .logo { width: 54px; height: 54px; border-radius: 50%; background: #fff; padding: 3px; border: 2px solid #F42A41; object-fit: contain; margin-bottom: 6px; }
    .top h2 { margin: 0; font-size: 16px; }
    .top p { margin: 3px 0 0; font-size: 11px; color: #d1fae5; }
    .wing-pill { display: inline-block; margin-top: 6px; padding: 3px 10px; border-radius: 99px; background: #F42A41; color: #fff; font-size: 10.5px; font-weight: 800; }
    .body { padding: 18px; text-align: center; }
    .avatar { width: 84px; height: 84px; border-radius: 50%; object-fit: cover; border: 3px solid #006A4E; margin-bottom: 10px; }
    .name { font-size: 18px; font-weight: 800; color: #0f172a; margin: 0; }
    .desig { font-size: 12px; font-weight: 700; color: #006A4E; margin: 4px 0 12px; }
    .rows { text-align: left; font-size: 11.5px; border-top: 1px solid #e2e8f0; padding-top: 10px; }
    .row { display: flex; justify-content: space-between; padding: 4px 0; border-bottom: 1px dashed #e2e8f0; }
    .lbl { color: #64748b; font-weight: 600; }
    .val { color: #0f172a; font-weight: 700; text-align: right; max-width: 210px; }
    .qr { margin-top: 14px; padding: 8px; background: #e8f5ef; border: 1px solid #93d3b6; border-radius: 10px; font-family: monospace; font-size: 11px; color: #004D38; font-weight: 700; }
    .foot { background: #03140f; color: #c6e8d8; font-size: 10px; padding: 9px; text-align: center; }
    .btn { margin-bottom: 16px; background: #006A4E; color: #fff; border: none; padding: 10px 20px; border-radius: 10px; font-weight: 700; cursor: pointer; }
    @media print { .btn { display: none; } body { background: #fff; } .card { box-shadow: none; } }
  </style>
</head>
<body>
  <button class="btn" onclick="window.print()">🖨️ স্মার্ট আইডি PDF সেভ / প্রিন্ট করুন</button>
  <div class="card">
    <div class="top">
      <img class="logo" src="${originUrl}/al-logo.png" alt="আওয়ামী লীগ" />
      <h2>বাংলাদেশ আওয়ামী লীগ</h2>
      <p>অফিসিয়াল ভেরিফায়েড কর্মী স্মার্ট পরিচয়পত্র</p>
      <div class="wing-pill">${escapeHtml(wingLabel)}</div>
    </div>
    <div class="body">
      ${cadre.avatar_url ? `<img class="avatar" src="${escapeHtml(cadre.avatar_url)}" />` : ''}
      <h3 class="name">${escapeHtml(cadre.full_name)}</h3>
      <div class="desig">${escapeHtml(cadre.designation_bn)}</div>
      <div class="rows">
        <div class="row"><span class="lbl">সংগঠন / উইং</span><span class="val">${escapeHtml(wingLabel)}</span></div>
        <div class="row"><span class="lbl">ইউনিট / এলাকা</span><span class="val">${escapeHtml(cadre.unit_name_bn)}</span></div>
        <div class="row"><span class="lbl">মোবাইল</span><span class="val">${escapeHtml(cadre.phone)}</span></div>
        <div class="row"><span class="lbl">রক্তের গ্রুপ</span><span class="val">${escapeHtml(cadre.blood_group || 'O+')}</span></div>
        <div class="row"><span class="lbl">NID নং</span><span class="val">${escapeHtml(cadre.nid_number || '—')}</span></div>
        <div class="row"><span class="lbl">দলীয় পয়েন্ট</span><span class="val">${escapeHtml(cadre.loyalty_points ?? 0)} পয়েন্ট</span></div>
        <div class="row"><span class="lbl">অনুমোদনকারী</span><span class="val">${escapeHtml(cadre.approved_by_name || 'কেন্দ্রীয় অ্যাডমিন')}</span></div>
      </div>
      <div class="qr">QR TOKEN: ${escapeHtml(cadre.qr_code_token || 'AL-VERIFIED')}</div>
    </div>
    <div class="foot">জয় বাংলা • জয় বঙ্গবন্ধু • বাংলাদেশ আওয়ামী লীগ কর্মী অ্যাপ</div>
  </div>
  <script>setTimeout(() => { window.print(); }, 350);</script>
</body>
</html>`;
  win.document.open();
  win.document.write(html);
  win.document.close();
}
