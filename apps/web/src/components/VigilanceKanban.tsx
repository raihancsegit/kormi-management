'use client';

import React, { useState } from 'react';
import {
  ShieldAlert,
  AlertTriangle,
  FileText,
  Volume2,
  ImageIcon,
  Eye,
  CheckCircle2,
  XCircle,
  Clock,
  Play,
  Pause,
  Lock,
  UserX,
  FileCheck,
  ChevronRight,
  X,
  Send,
  Download
} from 'lucide-react';
import { AdverseDossier, CaseStatus } from '@kormi/shared-types';

interface VigilanceKanbanProps {
  dossiers: AdverseDossier[];
  selectedDossierId?: string | null;
  onUpdateStatus: (id: string, status: CaseStatus, notes?: string) => void;
}

const COLUMNS: { id: CaseStatus; title: string; color: string; badgeColor: string }[] = [
  { id: 'NEW', title: '১. নতুন অভিযোগ', color: 'border-cyan-500/30', badgeColor: 'bg-cyan-500/20 text-cyan-400' },
  { id: 'UNDER_INVESTIGATION', title: '২. তদন্তাধীন', color: 'border-amber-500/30', badgeColor: 'bg-amber-500/20 text-amber-400' },
  { id: 'SHOW_CAUSE_ISSUED', title: '৩. শোকজ নোটিশ জারি', color: 'border-purple-500/30', badgeColor: 'bg-purple-500/20 text-purple-400' },
  { id: 'ACTION_TAKEN', title: '৪. শাস্তিমূলক ব্যবস্থা / বহিষ্কার', color: 'border-rose-500/30', badgeColor: 'bg-rose-500/20 text-rose-400' },
];

export const VigilanceKanban: React.FC<VigilanceKanbanProps> = ({
  dossiers,
  selectedDossierId,
  onUpdateStatus,
}) => {
  const [activeInspectorDossier, setActiveInspectorDossier] = useState<AdverseDossier | null>(() => {
    if (selectedDossierId) {
      return dossiers.find((d) => d.id === selectedDossierId || d.case_number === selectedDossierId) || null;
    }
    return null;
  });

  const [isPlayingAudio, setIsPlayingAudio] = useState(false);
  const [newNoteText, setNewNoteText] = useState('');
  const [filterSeverity, setFilterSeverity] = useState<string>('ALL');

  const filteredDossiers = dossiers.filter((d) => {
    if (filterSeverity !== 'ALL' && d.severity !== filterSeverity) return false;
    return true;
  });

  const handleExportDossiersCsv = () => {
    const headers = [
      'কেস নম্বর',
      'অভিযুক্তের নাম',
      'অভিযুক্তের পদবী',
      'সাংগঠনিক ইউনিট',
      'ঘটনার তারিখ',
      'ঘটনার স্থান',
      'ঝুঁকির মাত্রা',
      'বর্তমান অবস্থা',
      'বর্ণনা',
      'দাখিলের তারিখ'
    ];

    const rows = filteredDossiers.map((d) => [
      `"${d.case_number}"`,
      `"${d.accused_person_name}"`,
      `"${d.accused_person_role || ''}"`,
      `"${d.unit_name_bn || ''}"`,
      `"${d.incident_date}"`,
      `"${d.incident_location}"`,
      `"${d.severity}"`,
      `"${d.status}"`,
      `"${(d.description || '').replace(/"/g, '""')}"`,
      `"${d.created_at}"`
    ]);

    const csvContent = '\uFEFF' + [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', `kormishakti-dossiers-${new Date().toISOString().split('T')[0]}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const handleStatusChange = (dossierId: string, newStatus: CaseStatus) => {
    onUpdateStatus(dossierId, newStatus, newNoteText || undefined);
    if (activeInspectorDossier && activeInspectorDossier.id === dossierId) {
      setActiveInspectorDossier({ ...activeInspectorDossier, status: newStatus });
    }
    setNewNoteText('');
  };

  return (
    <div className="space-y-6">
      {/* Top Header & Filter Controls */}
      <div className="glass-card p-5 rounded-2xl flex flex-col md:flex-row items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <ShieldAlert className="w-5 h-5 text-rose-400" />
            <h2 className="text-base font-extrabold text-white">
              বিপক্ষের অন্তর্ঘাত ও শৃঙ্খলাভঙ্গ তদন্ত কানবান
            </h2>
            <span className="text-[10px] bg-rose-500/20 text-rose-300 border border-rose-500/30 px-2 py-0.5 rounded-full font-bold">
              ক্লিয়ারেন্স: টপ-সিক্রেট
            </span>
          </div>
          <p className="text-xs text-slate-400 mt-0.5">
            তৃণমূল থেকে এনক্রিপ্টেড বাইপাস প্রোটোকলে সরাসরি কেন্দ্রীয় কমান্ড ট্রাইব্যুনালে দাখিলকৃত কেস ফাইলসমূহ
          </p>
        </div>

        {/* Severity Filter and Export */}
        <div className="flex items-center gap-2">
          <button
            onClick={handleExportDossiersCsv}
            className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-bold border border-slate-700 transition-all"
            title="ডসিয়ার তদন্ত কেস রিপোর্ট CSV ডাউনলোড করুন"
          >
            <Download className="w-3.5 h-3.5 text-rose-400" />
            <span>কেস রিপোর্ট ডাউনলোড</span>
          </button>

          <span className="text-xs text-slate-400 font-medium hidden sm:inline">ঝুঁকির মাত্রা:</span>
          <select
            value={filterSeverity}
            onChange={(e) => setFilterSeverity(e.target.value)}
            className="bg-obsidian-950 border border-slate-800 text-slate-200 text-xs rounded-xl px-3 py-2 focus:outline-none focus:border-rose-500"
          >
            <option value="ALL">সকল কেস ({dossiers.length})</option>
            <option value="CRITICAL_EMERGENCY">🚨 ক্রিটিক্যাল রেড অ্যালার্ট</option>
            <option value="HIGH">উচ্চ ঝুঁকি (High)</option>
            <option value="MEDIUM">মাঝারি (Medium)</option>
          </select>
        </div>
      </div>

      {/* 4-Column Kanban Board */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        {COLUMNS.map((col) => {
          const colDossiers = filteredDossiers.filter((d) => d.status === col.id);
          return (
            <div
              key={col.id}
              className={`glass-card rounded-2xl p-4 flex flex-col border-t-2 ${col.color} bg-obsidian-950/60`}
            >
              {/* Column Header */}
              <div className="flex items-center justify-between pb-3 border-b border-slate-800/80 mb-3">
                <span className="text-xs font-extrabold text-white">{col.title}</span>
                <span className={`text-[10px] font-mono font-bold px-2 py-0.5 rounded-full ${col.badgeColor}`}>
                  {colDossiers.length}
                </span>
              </div>

              {/* Cards list */}
              <div className="space-y-3 flex-1 min-h-[350px]">
                {colDossiers.length === 0 ? (
                  <div className="h-full flex items-center justify-center text-xs text-slate-600 font-medium py-10">
                    কোনো কেস নেই
                  </div>
                ) : (
                  colDossiers.map((dossier) => {
                    const isCrit = dossier.severity === 'CRITICAL_EMERGENCY';
                    return (
                      <div
                        key={dossier.id}
                        onClick={() => setActiveInspectorDossier(dossier)}
                        className={`p-3.5 rounded-xl bg-obsidian-900 border transition-all cursor-pointer group hover:shadow-lg ${
                          isCrit
                            ? 'border-rose-500/40 hover:border-rose-500 shadow-rose-950/20'
                            : 'border-slate-800 hover:border-slate-700'
                        }`}
                      >
                        <div className="flex items-center justify-between">
                          <span className="text-xs font-mono font-bold text-rose-400">
                            {dossier.case_number}
                          </span>
                          <span
                            className={`text-[9px] font-bold px-2 py-0.5 rounded-full ${
                              isCrit
                                ? 'bg-rose-500 text-white animate-pulse'
                                : 'bg-amber-500/20 text-amber-300'
                            }`}
                          >
                            {isCrit ? 'CRITICAL' : dossier.severity}
                          </span>
                        </div>

                        <div className="mt-2">
                          <h4 className="text-xs font-bold text-white group-hover:text-rose-300 transition-colors">
                            {dossier.accused_person_name}
                          </h4>
                          <div className="text-[11px] text-slate-400 mt-0.5 line-clamp-1">
                            {dossier.accused_person_role}
                          </div>
                        </div>

                        <p className="text-[11px] text-slate-300 mt-2 line-clamp-2 bg-slate-950/60 p-2 rounded-lg border border-slate-800/80">
                          {dossier.incident_type}
                        </p>

                        <div className="mt-3 pt-2 border-t border-slate-800/80 flex items-center justify-between text-[10px] text-slate-400">
                          <div className="flex items-center gap-1.5">
                            {dossier.evidence_types?.includes('audio') && (
                              <span title="অডিও রেকর্ড">
                                <Volume2 className="w-3.5 h-3.5 text-cyan-400" />
                              </span>
                            )}
                            {dossier.evidence_types?.includes('image') && (
                              <span title="ফটো/চ্যাট">
                                <ImageIcon className="w-3.5 h-3.5 text-emerald-400" />
                              </span>
                            )}
                            {dossier.evidence_types?.includes('document') && (
                              <span title="নথিপত্র">
                                <FileText className="w-3.5 h-3.5 text-amber-400" />
                              </span>
                            )}
                          </div>

                          <span className="text-emerald-400 font-bold group-hover:underline flex items-center gap-0.5">
                            তদন্ত <ChevronRight className="w-3 h-3" />
                          </span>
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
            </div>
          );
        })}
      </div>

      {/* Evidence Inspector Side Drawer / Modal */}
      {activeInspectorDossier && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-md flex items-center justify-center p-4">
          <div className="bg-obsidian-900 border border-slate-700 w-full max-w-2xl rounded-3xl p-6 shadow-2xl relative space-y-5 max-h-[90vh] overflow-y-auto">
            {/* Modal Header */}
            <div className="flex items-center justify-between pb-3 border-b border-slate-800">
              <div className="flex items-center gap-3">
                <span className="text-sm font-mono font-bold text-rose-400 bg-rose-500/15 border border-rose-500/30 px-2.5 py-1 rounded-xl">
                  {activeInspectorDossier.case_number}
                </span>
                <div>
                  <h3 className="text-sm font-black text-white">
                    ফরেনসিক এভিডেন্স ও ইনভেস্টিগেশন ডসিয়ার
                  </h3>
                  <div className="text-[11px] text-slate-400">
                    এলাকা: <strong className="text-slate-200">{activeInspectorDossier.unit_name_bn}</strong>
                  </div>
                </div>
              </div>
              <button
                onClick={() => setActiveInspectorDossier(null)}
                className="text-slate-400 hover:text-white p-1 rounded-xl bg-slate-800"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Whistleblower Security Banner */}
            <div className="p-3.5 rounded-2xl bg-obsidian-950 border border-slate-800 flex items-center justify-between text-xs">
              <div className="flex items-center gap-2.5">
                <Lock className="w-4 h-4 text-emerald-400" />
                <div>
                  <span className="font-bold text-slate-200">হুইসেলব্লোয়ার পরিচয়:</span>
                  <span className="text-emerald-400 ml-2 font-mono">
                    {activeInspectorDossier.is_anonymous
                      ? `[এনক্রিপ্টেড হ্যাশ: ${activeInspectorDossier.reporter_hash || 'SHA256-ANON'}]`
                      : 'প্রকাশ্য রিপোর্ট'}
                  </span>
                </div>
              </div>
              <span className="text-[10px] bg-emerald-500/20 text-emerald-400 px-2 py-0.5 rounded-full font-bold">
                E2EE সুরক্ষিত
              </span>
            </div>

            {/* Accused & Incident Information */}
            <div className="grid grid-cols-2 gap-3 text-xs bg-slate-950/70 p-4 rounded-2xl border border-slate-800">
              <div>
                <span className="text-slate-500 block">অভিযুক্ত ব্যক্তির নাম:</span>
                <span className="font-bold text-white text-sm">{activeInspectorDossier.accused_person_name}</span>
              </div>
              <div>
                <span className="text-slate-500 block">দলে বর্তমান পদবী:</span>
                <span className="font-bold text-rose-300">{activeInspectorDossier.accused_person_role}</span>
              </div>
              <div className="mt-2">
                <span className="text-slate-500 block">অভিযোগের বিষয়:</span>
                <span className="font-semibold text-slate-200">{activeInspectorDossier.incident_type}</span>
              </div>
              <div className="mt-2">
                <span className="text-slate-500 block">তারিখ ও স্থান:</span>
                <span className="font-semibold text-slate-300">
                  {activeInspectorDossier.incident_date} • {activeInspectorDossier.incident_location}
                </span>
              </div>
            </div>

            {/* Full Description */}
            <div className="space-y-1.5">
              <span className="text-xs font-bold text-slate-400">ঘটনার বিস্তারিত বিবরণ:</span>
              <p className="text-xs text-slate-200 bg-obsidian-950 p-4 rounded-2xl border border-slate-800/80 leading-relaxed whitespace-pre-wrap">
                {activeInspectorDossier.description}
              </p>
            </div>

            {/* Multimedia Evidence Items */}
            <div className="space-y-2">
              <span className="text-xs font-bold text-slate-400">সংযুক্ত ফরেনসিক প্রমাণাদি ({activeInspectorDossier.evidence_urls.length}টি):</span>
              <div className="space-y-2">
                {/* Audio Evidence Mock */}
                {activeInspectorDossier.evidence_types?.includes('audio') && (
                  <div className="p-3.5 rounded-xl bg-slate-950 border border-cyan-500/30 flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <button
                        onClick={() => setIsPlayingAudio(!isPlayingAudio)}
                        className="w-8 h-8 rounded-full bg-cyan-500 text-slate-950 flex items-center justify-center font-bold"
                      >
                        {isPlayingAudio ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4 ml-0.5" />}
                      </button>
                      <div>
                        <div className="text-xs font-bold text-white">গোপন বৈঠকের অডিও রেকর্ডিং (ফরেনসিক অডিট)</div>
                        <div className="text-[10px] text-cyan-400 font-mono">০৩ মিনিট ৪২ সেকেন্ড • ১২৮ kbps MP3</div>
                      </div>
                    </div>
                    <span className="text-[10px] bg-cyan-500/20 text-cyan-300 px-2 py-0.5 rounded-full font-bold">
                      {isPlayingAudio ? 'চলছে...' : 'প্লে করুন'}
                    </span>
                  </div>
                )}

                {/* Screenshot & Documents */}
                <div className="grid grid-cols-2 gap-2 text-xs">
                  <div className="p-3 rounded-xl bg-slate-950 border border-slate-800 flex items-center gap-2">
                    <ImageIcon className="w-4 h-4 text-emerald-400" />
                    <span className="text-slate-300 truncate">রেস্তোরাঁ সিসিটিভি ও চ্যাট স্ক্রিনশট</span>
                  </div>
                  <div className="p-3 rounded-xl bg-slate-950 border border-slate-800 flex items-center gap-2">
                    <FileText className="w-4 h-4 text-amber-400" />
                    <span className="text-slate-300 truncate">বিকাশ ও ব্যাংক স্টেটমেন্ট প্রুফ</span>
                  </div>
                </div>
              </div>
            </div>

            {/* Internal Notes / Tribunal Orders */}
            <div className="space-y-1.5">
              <span className="text-xs font-bold text-slate-400">কেন্দ্রীয় ট্রাইব্যুনালের তদন্ত নোট:</span>
              <div className="text-xs text-amber-300 bg-amber-500/10 p-3 rounded-xl border border-amber-500/20">
                {activeInspectorDossier.internal_notes || 'কোনো নোট দেওয়া হয়নি।'}
              </div>
            </div>

            {/* Action Buttons to Transition Status */}
            <div className="pt-2 border-t border-slate-800 space-y-2">
              <div className="text-[11px] font-bold text-slate-400">তদন্তের পরবর্তী পদক্ষেপ নির্ধারণ:</div>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                <button
                  onClick={() => handleStatusChange(activeInspectorDossier.id, 'UNDER_INVESTIGATION')}
                  className="py-2 px-3 rounded-xl bg-amber-500/15 hover:bg-amber-500/25 border border-amber-500/30 text-amber-300 text-xs font-bold transition-all text-center"
                >
                  তদন্ত শুরু করুন
                </button>
                <button
                  onClick={() => handleStatusChange(activeInspectorDossier.id, 'SHOW_CAUSE_ISSUED')}
                  className="py-2 px-3 rounded-xl bg-purple-500/15 hover:bg-purple-500/25 border border-purple-500/30 text-purple-300 text-xs font-bold transition-all text-center"
                >
                  শোকজ নোটিশ জারি
                </button>
                <button
                  onClick={() => handleStatusChange(activeInspectorDossier.id, 'ACTION_TAKEN')}
                  className="py-2 px-3 rounded-xl bg-rose-600 hover:bg-rose-500 text-white text-xs font-bold transition-all text-center shadow-md shadow-rose-600/30"
                >
                  স্থায়ী বহিষ্কার আদেশ
                </button>
                <button
                  onClick={() => handleStatusChange(activeInspectorDossier.id, 'DISMISSED')}
                  className="py-2 px-3 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-bold transition-all text-center"
                >
                  অভিযোগ খারিজ
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
