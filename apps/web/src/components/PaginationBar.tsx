'use client';

import React from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';

interface PaginationBarProps {
  currentPage: number;
  totalItems: number;
  pageSize: number;
  onPageChange: (page: number) => void;
  onPageSizeChange?: (size: number) => void;
  pageSizeOptions?: number[];
  itemLabelBn?: string;
  compact?: boolean;
}

export const PaginationBar: React.FC<PaginationBarProps> = ({
  currentPage,
  totalItems,
  pageSize,
  onPageChange,
  onPageSizeChange,
  pageSizeOptions = [8, 15, 30],
  itemLabelBn = 'টি রেকর্ড',
  compact = false
}) => {
  const totalPages = Math.max(1, Math.ceil(totalItems / pageSize));
  const safePage = Math.max(1, Math.min(totalPages, currentPage));
  const startIdx = totalItems === 0 ? 0 : (safePage - 1) * pageSize + 1;
  const endIdx = Math.min(totalItems, safePage * pageSize);

  const pageTokens = (() => {
    if (totalPages <= 5) {
      return Array.from({ length: totalPages }, (_, i) => i + 1);
    }
    const set = new Set<number>([1, totalPages, safePage]);
    if (safePage > 1) set.add(safePage - 1);
    if (safePage < totalPages) set.add(safePage + 1);
    const sorted = Array.from(set).sort((a, b) => a - b);
    const out: Array<number | '...'> = [];
    for (let i = 0; i < sorted.length; i++) {
      if (i > 0 && sorted[i] - sorted[i - 1] > 1) out.push('...');
      out.push(sorted[i]);
    }
    return out;
  })();

  return (
    <div
      className={`flex flex-wrap items-center justify-between gap-2.5 border-t border-slate-800/80 bg-obsidian-950/60 text-xs ${
        compact ? 'px-3 py-2.5 flex-col items-stretch' : 'px-4 py-3 flex-col sm:flex-row'
      }`}
    >
      <div className="flex flex-wrap items-center justify-between gap-2 text-slate-400">
        <span className="whitespace-nowrap">
          দেখানো হচ্ছে <strong className="text-white">{startIdx}–{endIdx}</strong> / মোট{' '}
          <strong className="text-emerald-400">{totalItems}</strong> {itemLabelBn}
        </span>
        {onPageSizeChange && (
          <select
            value={pageSize}
            onChange={(e) => {
              onPageSizeChange(Number(e.target.value));
              onPageChange(1);
            }}
            className="bg-obsidian-900 border border-slate-700 rounded-lg px-2 py-1 text-[11px] text-slate-200 focus:outline-none focus:border-emerald-500"
          >
            {pageSizeOptions.map((opt) => (
              <option key={opt} value={opt}>
                প্রতি পেজে {opt}টি
              </option>
            ))}
          </select>
        )}
      </div>

      <div className={`flex flex-wrap items-center gap-1.5 ${compact ? 'justify-center' : 'shrink-0'}`}>
        <button
          type="button"
          disabled={safePage <= 1}
          onClick={() => onPageChange(safePage - 1)}
          className="px-2.5 py-1.5 rounded-lg bg-obsidian-900 border border-slate-800 text-slate-300 hover:bg-slate-800 disabled:opacity-40 disabled:cursor-not-allowed flex items-center gap-1 font-bold whitespace-nowrap"
        >
          <ChevronLeft className="w-3.5 h-3.5 shrink-0" />
          <span>{compact ? 'আগে' : 'পূর্ববর্তী'}</span>
        </button>

        {pageTokens.map((tok, idx) =>
          tok === '...' ? (
            <span key={`e-${idx}`} className="px-1 text-slate-500 font-bold">
              …
            </span>
          ) : (
            <button
              key={tok}
              type="button"
              onClick={() => onPageChange(tok)}
              className={`w-7 h-7 sm:w-8 sm:h-8 rounded-lg text-xs font-black transition-colors shrink-0 ${
                tok === safePage
                  ? 'bg-emerald-600 text-white shadow-sm shadow-emerald-600/30'
                  : 'bg-obsidian-900 border border-slate-800 text-slate-400 hover:text-white hover:bg-slate-800'
              }`}
            >
              {tok}
            </button>
          )
        )}

        <button
          type="button"
          disabled={safePage >= totalPages}
          onClick={() => onPageChange(safePage + 1)}
          className="px-2.5 py-1.5 rounded-lg bg-obsidian-900 border border-slate-800 text-slate-300 hover:bg-slate-800 disabled:opacity-40 disabled:cursor-not-allowed flex items-center gap-1 font-bold whitespace-nowrap"
        >
          <span>{compact ? 'পরে' : 'পরবর্তী'}</span>
          <ChevronRight className="w-3.5 h-3.5 shrink-0" />
        </button>
      </div>
    </div>
  );
};
