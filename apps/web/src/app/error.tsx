'use client';

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <div className="min-h-screen flex flex-col items-center justify-center bg-obsidian-950 text-white p-6">
      <h2 className="text-xl font-bold text-rose-400">ত্রুটি ঘটেছে</h2>
      <p className="text-xs text-slate-400 mt-2">{error.message || 'একটি অপ্রত্যাশিত সমস্যা হয়েছে।'}</p>
      <button
        onClick={() => reset()}
        className="mt-4 px-4 py-2 bg-slate-800 hover:bg-slate-700 text-white text-xs font-bold rounded-xl transition-all"
      >
        পুনরায় চেষ্টা করুন
      </button>
    </div>
  );
}
