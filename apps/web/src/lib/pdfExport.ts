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

export function exportAppointmentLetterPdf(cadre: {
  full_name: string;
  designation_bn?: string;
  role: string;
  wing?: PartyWing;
  unit_name_bn?: string;
  division_name_bn?: string;
  district_name_bn?: string;
  upazila_name_bn?: string;
  union_name_bn?: string;
  ward_name_bn?: string;
  city_corporation_bn?: string;
  village_name_bn?: string;
  phone?: string;
  blood_group?: string;
  loyalty_points?: number;
  qr_code_token?: string;
  approved_by_name?: string;
  approved_by_role?: string;
  approved_at?: string;
  joined_at?: string;
}) {
  if (typeof window === 'undefined') return;
  const win = window.open('', '_blank', 'width=820,height=900');
  if (!win) return;
  const wingLabel = PARTY_WING_LABELS_BN[cadre.wing || 'AWAMI_LEAGUE'] || 'বাংলাদেশ আওয়ামী লীগ (মূল দল)';
  const originUrl = window.location.origin;
  const fullLoc =
    [
      cadre.village_name_bn,
      cadre.ward_name_bn,
      cadre.union_name_bn,
      cadre.upazila_name_bn,
      cadre.city_corporation_bn || cadre.district_name_bn,
      cadre.division_name_bn,
    ]
      .filter(Boolean)
      .join(' • ') ||
    cadre.unit_name_bn ||
    'বাংলাদেশ';

  const html = `<!DOCTYPE html>
<html lang="bn"><head><meta charset="UTF-8" /><title>ডিজিটাল দায়িত্বপত্র — ${escapeHtml(cadre.full_name)}</title>
<style>
  body { font-family: 'Noto Sans Bengali', 'Segoe UI', Arial, sans-serif; background:#f1f5f9; margin:0; padding:24px; color:#0f172a; }
  .sheet { max-width:740px; margin:0 auto; background:#fff; border:2px solid #006A4E; border-radius:16px; padding:30px; box-shadow:0 10px 30px rgba(0,0,0,.08); }
  .hdr { text-align:center; border-bottom:3px solid #F42A41; padding-bottom:14px; margin-bottom:18px; }
  .logo { width:56px; height:56px; border-radius:50%; background:#fff; padding:2px; border:2px solid #F42A41; object-fit:contain; }
  .hdr h1 { margin:8px 0 0; font-size:20px; color:#006A4E; }
  .hdr p { margin:4px 0 0; font-size:12px; color:#475569; }
  .grid { display:grid; grid-template-columns:1fr 1fr; gap:12px; font-size:13px; margin:16px 0; }
  .box { background:#f8fafc; border:1px solid #e2e8f0; border-radius:10px; padding:10px; }
  .lbl { font-size:11px; color:#64748b; font-weight:700; }
  .val { font-size:13px; font-weight:700; margin-top:3px; }
  .note { background:#f0fdf4; border-left:4px solid #006A4E; padding:14px; font-size:13px; line-height:1.7; margin:18px 0; }
  .sig { display:flex; justify-content:space-between; margin-top:32px; padding-top:14px; border-top:1px dashed #cbd5e1; font-size:12px; }
  .btn { display:block; margin:0 auto 16px; background:#006A4E; color:#fff; border:none; padding:10px 22px; border-radius:10px; font-weight:700; cursor:pointer; }
  @media print { .btn { display:none; } body { background:#fff; padding:0; } .sheet { box-shadow:none; } }
</style></head><body>
  <button class="btn" onclick="window.print()">🖨️ দায়িত্বপত্র PDF সেভ / প্রিন্ট করুন</button>
  <div class="sheet">
    <div class="hdr">
      <img class="logo" src="${originUrl}/al-logo.png" alt="আওয়ামী লীগ" />
      <h1>বাংলাদেশ আওয়ামী লীগ — ডিজিটাল নিযুক্তি ও দায়িত্বপত্র</h1>
      <p>${escapeHtml(wingLabel)} • অফিশিয়াল সাংগঠনিক সনদ</p>
    </div>
    <div class="grid">
      <div class="box"><div class="lbl">কর্মী / নেতার নাম</div><div class="val">${escapeHtml(cadre.full_name)}</div></div>
      <div class="box"><div class="lbl">মোবাইল ও রক্তের গ্রুপ</div><div class="val">${escapeHtml(cadre.phone)} • ${escapeHtml(cadre.blood_group || 'O+')}</div></div>
      <div class="box"><div class="lbl">সাংগঠনিক পদবি ও রোল</div><div class="val">${escapeHtml(cadre.designation_bn || cadre.role)}</div></div>
      <div class="box"><div class="lbl">QR আইডি টোকেন</div><div class="val" style="font-family:monospace;color:#006A4E">${escapeHtml(cadre.qr_code_token || 'AL-VERIFIED')}</div></div>
      <div class="box" style="grid-column:1/-1"><div class="lbl">দায়িত্বপ্রাপ্ত এলাকা (৫-স্তর)</div><div class="val">${escapeHtml(fullLoc)}</div></div>
    </div>
    <div class="note">
      এতদ্বারা প্রত্যয়ন করা যাচ্ছে যে, <strong>${escapeHtml(cadre.full_name)}</strong>-কে বাংলাদেশ আওয়ামী লীগের সাংগঠনিক নিয়ম অনুযায়ী <strong>${escapeHtml(fullLoc)}</strong> এলাকায় <strong>${escapeHtml(cadre.designation_bn || cadre.role)}</strong> হিসেবে দায়িত্ব প্রদান করা হলো। এই ডিজিটাল দায়িত্বপত্রটি কেন্দ্রীয় ডাটাবেজ ও QR কোডের মাধ্যমে তাৎক্ষণিক যাচাইযোগ্য।
    </div>
    <div class="sig">
      <div><div><strong>অনুমোদনকারী:</strong> ${escapeHtml(cadre.approved_by_name || 'কেন্দ্রীয় অ্যাডমিনিস্ট্রেশন')}</div><div>${escapeHtml(cadre.approved_by_role || 'হাই-কমান্ড')}</div></div>
      <div style="text-align:right"><div><strong>অনুমোদনের তারিখ:</strong> ${escapeHtml(cadre.approved_at || cadre.joined_at || new Date().toISOString().split('T')[0])}</div><div>অবদান পয়েন্ট: ${cadre.loyalty_points ?? 0}</div></div>
    </div>
  </div>
  <script>setTimeout(() => { window.print(); }, 350);</script>
</body></html>`;
  win.document.open();
  win.document.write(html);
  win.document.close();
}

export function exportMediaDossierProfilePdf(entry: {
  speaker_name?: string;
  speaker_identity_bn?: string;
  speaker_photo_url?: string;
  sector_category?: string;
  posting_unit_bn?: string;
  source_name: string;
  platform: string;
  date_iso: string;
  post_url?: string;
  title_or_excerpt: string;
  screenshot_data_url?: string;
  thumbnail_url?: string;
  division_name_bn?: string;
  district_name_bn?: string;
  upazila_name_bn?: string;
  union_name_bn?: string;
  village_name_bn?: string;
  logged_by_name?: string;
  evidences?: Array<{
    date_iso: string;
    platform: string;
    post_url?: string;
    excerpt: string;
    screenshot_data_url?: string;
    added_by_name?: string;
  }>;
}) {
  if (typeof window === 'undefined') return;
  const win = window.open('', '_blank', 'width=1024,height=800');
  if (!win) {
    alert('পপ-আপ ব্লক করা আছে — অনুগ্রহ করে ব্রাউজারে পপ-আপ অনুমতি দিন।');
    return;
  }

  const locationParts = [
    entry.village_name_bn,
    entry.union_name_bn,
    entry.upazila_name_bn,
    entry.district_name_bn,
    entry.division_name_bn,
  ].filter(Boolean);
  const fullLocation = locationParts.length > 0 ? locationParts.join(', ') : 'অনির্ধারিত এলাকা';

  const evidencesList =
    entry.evidences && entry.evidences.length > 0
      ? entry.evidences
      : [
          {
            date_iso: entry.date_iso,
            platform: entry.platform,
            post_url: entry.post_url,
            excerpt: entry.title_or_excerpt,
            screenshot_data_url: entry.screenshot_data_url || entry.thumbnail_url,
            added_by_name: entry.logged_by_name,
          },
        ];

  const evidenceHtml = evidencesList
    .map(
      (ev, idx) => `
      <div class="ev-card">
        <div class="ev-head">
          <span>প্রমাণ #${idx + 1} • ${escapeHtml(ev.platform)}</span>
          <span>তারিখ: ${escapeHtml(ev.date_iso)} ${ev.added_by_name ? `• রিপোর্টার: ${escapeHtml(ev.added_by_name)}` : ''}</span>
        </div>
        <p class="ev-text">${escapeHtml(ev.excerpt)}</p>
        ${ev.post_url ? `<div class="ev-url">লিংক: ${escapeHtml(ev.post_url)}</div>` : ''}
        ${
          ev.screenshot_data_url
            ? `<div class="ev-img-wrap"><img src="${ev.screenshot_data_url}" alt="Screenshot ${idx + 1}" /></div>`
            : ''
        }
      </div>`
    )
    .join('');

  const html = `<!DOCTYPE html>
<html lang="bn">
<head>
<meta charset="UTF-8" />
<title>অপপ্রচার ও প্রমাণ ডসিয়ার — ${escapeHtml(entry.speaker_name || entry.source_name)}</title>
<style>
  @page { size: A4 portrait; margin: 14mm; }
  body { font-family: 'Noto Sans Bengali', 'Hind Siliguri', 'Segoe UI', Arial, sans-serif; color: #0f172a; margin: 0; padding: 18px; line-height: 1.55; }
  .top { border-bottom: 3px solid #be123c; padding-bottom: 12px; margin-bottom: 16px; display: flex; justify-content: space-between; align-items: flex-start; gap: 14px; }
  .badge { display: inline-block; background: #ffe4e6; color: #be123c; font-size: 11px; font-weight: 800; padding: 3px 10px; border-radius: 999px; }
  h1 { font-size: 20px; margin: 6px 0 4px; }
  .meta { font-size: 12px; color: #475569; }
  .photo { width: 84px; height: 84px; object-fit: cover; border-radius: 12px; border: 2px solid #cbd5e1; }
  .info-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 10px; margin-bottom: 16px; }
  .info-box { background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 10px; padding: 10px; font-size: 12px; }
  .lbl { font-size: 10.5px; font-weight: 700; color: #64748b; }
  .val { font-weight: 800; color: #0f172a; margin-top: 2px; }
  .ev-card { border: 1px solid #cbd5e1; border-radius: 12px; padding: 12px; margin-bottom: 14px; page-break-inside: avoid; }
  .ev-head { display: flex; justify-content: space-between; font-size: 11px; font-weight: 800; color: #0f172a; background: #f1f5f9; padding: 6px 10px; border-radius: 8px; margin-bottom: 8px; }
  .ev-text { font-size: 12.5px; margin: 0 0 6px; white-space: pre-line; }
  .ev-url { font-size: 10.5px; color: #2563eb; word-break: break-all; margin-bottom: 8px; }
  .ev-img-wrap img { max-width: 100%; max-height: 360px; border-radius: 8px; border: 1px solid #cbd5e1; display: block; margin-top: 6px; }
  .btn { display: block; margin: 0 auto 14px; background: #be123c; color: #fff; border: none; padding: 10px 20px; border-radius: 10px; font-weight: 800; cursor: pointer; }
  @media print { .btn { display: none; } body { padding: 0; } }
</style>
</head>
<body>
  <button class="btn" onclick="window.print()">🖨️ ছবি ও প্রমাণসহ PDF ডাউনলোড / প্রিন্ট করুন</button>
  <div class="top">
    <div>
      <span class="badge">দলীয় শৃঙ্খলা ও মিডিয়া প্রমাণ ডসিয়ার</span>
      <h1>${escapeHtml(entry.speaker_name || entry.source_name)}</h1>
      <div class="meta">
        ${entry.sector_category ? `সেক্টর/বাহিনী: <strong>${escapeHtml(entry.sector_category)}</strong> • ` : ''}
        ${entry.posting_unit_bn ? `কর্মস্থল/পোস্টিং: <strong>${escapeHtml(entry.posting_unit_bn)}</strong> • ` : ''}
        ${entry.speaker_identity_bn ? `পরিচয়/পেশা: <strong>${escapeHtml(entry.speaker_identity_bn)}</strong> • ` : ''}
        পেজ/আইডি: <strong>${escapeHtml(entry.source_name)}</strong> (${escapeHtml(entry.platform)})
      </div>
    </div>
    ${entry.speaker_photo_url ? `<img class="photo" src="${entry.speaker_photo_url}" alt="Photo" />` : ''}
  </div>

  <div class="info-grid">
    <div class="info-box">
      <div class="lbl">বিস্তারিত ঠিকানা / এলাকা</div>
      <div class="val">${escapeHtml(fullLocation)}</div>
    </div>
    <div class="info-box">
      <div class="lbl">মোট সংরক্ষিত প্রমাণ ও তারিখ</div>
      <div class="val">${evidencesList.length} টি প্রমাণ • রিপোর্ট: ${escapeHtml(entry.date_iso)}</div>
    </div>
  </div>

  <h2 style="font-size:15px;margin:0 0 10px;">সংরক্ষিত প্রমাণ ও স্ক্রিনশটসমূহ:</h2>
  ${evidenceHtml}

  <script>setTimeout(() => { window.print(); }, 400);</script>
</body>
</html>`;
  win.document.open();
  win.document.write(html);
  win.document.close();
}
