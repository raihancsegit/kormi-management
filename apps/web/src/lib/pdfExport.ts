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
