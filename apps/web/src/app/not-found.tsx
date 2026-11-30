export const dynamic = 'force-dynamic';

export default function NotFound() {
  return (
    <div className="min-h-screen flex flex-col items-center justify-center bg-obsidian-950 text-white p-6">
      <h1 className="text-4xl font-extrabold text-emerald-400 font-mono">৪০৪</h1>
      <p className="text-sm text-slate-400 mt-2">পৃষ্ঠাটি পাওয়া যায়নি (Page Not Found)</p>
      <a
        href="/"
        className="mt-4 px-4 py-2 bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold rounded-xl transition-all"
      >
        কমান্ড সেন্টারে ফিরে যান
      </a>
    </div>
  );
}
