'use client';

import React, { useState } from 'react';
import {
  Search,
  Filter,
  UserCheck,
  UserX,
  Award,
  QrCode,
  Printer,
  ChevronDown,
  X,
  Shield,
  Phone,
  CreditCard,
  MapPin,
  CheckCircle,
  AlertCircle
} from 'lucide-react';
import { CadreUser, GeoUnit, UserRole } from '@kormi/shared-types';

interface CadreDirectoryProps {
  cadres: CadreUser[];
  divisions: GeoUnit[];
  onUpdateStatus: (id: string, updates: Partial<CadreUser>) => void;
}

export const CadreDirectory: React.FC<CadreDirectoryProps> = ({
  cadres,
  divisions,
  onUpdateStatus,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedDivision, setSelectedDivision] = useState<string>('ALL');
  const [selectedRole, setSelectedRole] = useState<string>('ALL');
  const [activeCadreForModal, setActiveCadreForModal] = useState<CadreUser | null>(null);
  const [actionSuccessMsg, setActionSuccessMsg] = useState<string | null>(null);

  // Filtered List
  const filteredCadres = cadres.filter((c) => {
    if (selectedDivision !== 'ALL' && c.division_name_bn !== selectedDivision) return false;
    if (selectedRole !== 'ALL' && c.role !== selectedRole) return false;
    if (searchQuery) {
      const q = searchQuery.toLowerCase();
      const matchName = c.full_name.toLowerCase().includes(q);
      const matchPhone = c.phone.includes(q);
      const matchNid = c.nid_number ? c.nid_number.includes(q) : false;
      const matchUnit = c.unit_name_bn ? c.unit_name_bn.toLowerCase().includes(q) : false;
      return matchName || matchPhone || matchNid || matchUnit;
    }
    return true;
  });

  const handleToggleBlock = (cadre: CadreUser) => {
    const newActiveState = !cadre.is_active;
    onUpdateStatus(cadre.id, { is_active: newActiveState });
    setActionSuccessMsg(
      newActiveState
        ? `${cadre.full_name}-এর মেম্বারশিপ সক্রিয় করা হয়েছে।`
        : `${cadre.full_name}-কে স্থায়ীভাবে দল থেকে বহিষ্কার এবং স্মার্ট আইডি বাতিল করা হয়েছে।`
    );
    if (activeCadreForModal && activeCadreForModal.id === cadre.id) {
      setActiveCadreForModal({ ...activeCadreForModal, is_active: newActiveState });
    }
    setTimeout(() => setActionSuccessMsg(null), 4000);
  };

  const handlePromote = (cadre: CadreUser) => {
    onUpdateStatus(cadre.id, {
      loyalty_points: cadre.loyalty_points + 50,
      designation_bn: 'উপদেষ্টা ও সিনিয়র সমন্বয়ক'
    });
    setActionSuccessMsg(`${cadre.full_name}-কে পদোন্নতি ও ৫০ মেম্বারশিপ পয়েন্ট প্রদান করা হয়েছে।`);
    if (activeCadreForModal && activeCadreForModal.id === cadre.id) {
      setActiveCadreForModal({
        ...activeCadreForModal,
        loyalty_points: activeCadreForModal.loyalty_points + 50,
        designation_bn: 'উপদেষ্টা ও সিনিয়র সমন্বয়ক'
      });
    }
    setTimeout(() => setActionSuccessMsg(null), 4000);
  };

  return (
    <div className="space-y-6">
      {/* Top Banner & Alert Feedback */}
      {actionSuccessMsg && (
        <div className="p-3.5 rounded-xl bg-emerald-500/15 border border-emerald-500/30 text-emerald-300 text-xs font-bold flex items-center justify-between">
          <div className="flex items-center gap-2">
            <CheckCircle className="w-4 h-4 text-emerald-400" />
            <span>{actionSuccessMsg}</span>
          </div>
          <button onClick={() => setActionSuccessMsg(null)}>
            <X className="w-4 h-4 text-slate-400 hover:text-white" />
          </button>
        </div>
      )}

      {/* Filter and Search Bar */}
      <div className="glass-card p-5 rounded-2xl flex flex-col md:flex-row items-center justify-between gap-4">
        {/* Search Input */}
        <div className="relative w-full md:w-96">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            placeholder="নাম, ফোন নম্বর, NID বা এলাকা দিয়ে খুঁজুন..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full bg-obsidian-950 border border-slate-800 rounded-xl pl-10 pr-4 py-2.5 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-emerald-500 transition-colors"
          />
        </div>

        {/* Filters */}
        <div className="flex items-center gap-3 w-full md:w-auto">
          {/* Division Filter */}
          <select
            value={selectedDivision}
            onChange={(e) => setSelectedDivision(e.target.value)}
            className="bg-obsidian-950 border border-slate-800 text-slate-200 text-xs rounded-xl px-3 py-2.5 focus:outline-none focus:border-emerald-500"
          >
            <option value="ALL">সকল বিভাগ (৮টি)</option>
            {divisions.map((d) => (
              <option key={d.id} value={d.bn_name}>
                {d.bn_name} বিভাগ
              </option>
            ))}
          </select>

          {/* Role Filter */}
          <select
            value={selectedRole}
            onChange={(e) => setSelectedRole(e.target.value)}
            className="bg-obsidian-950 border border-slate-800 text-slate-200 text-xs rounded-xl px-3 py-2.5 focus:outline-none focus:border-emerald-500"
          >
            <option value="ALL">সকল পদমর্যাদা</option>
            <option value="HIGH_COMMAND_CENTRAL">কেন্দ্রীয় কমান্ড</option>
            <option value="LEADER_DIVISION">বিভাগীয় নেতৃত্ব</option>
            <option value="LEADER_DISTRICT">জেলা নেতৃত্ব</option>
            <option value="LEADER_UPAZILA">উপজেলা নেতৃত্ব</option>
            <option value="LEADER_UNION">ইউনিয়ন নেতৃত্ব</option>
            <option value="CADRE_VILLAGE">তৃণমূল মাঠ কর্মী</option>
          </select>

          <span className="text-xs text-slate-400 font-mono pl-2">
            ফলাফল: <strong className="text-white">{filteredCadres.length} জন</strong>
          </span>
        </div>
      </div>

      {/* Cadres Data Table */}
      <div className="glass-card rounded-2xl overflow-hidden border border-slate-800/80">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-obsidian-950 border-b border-slate-800/80 text-[11px] font-bold text-slate-400 uppercase tracking-wider">
                <th className="py-3.5 px-4">কর্মীর বিবরণ ও ছবি</th>
                <th className="py-3.5 px-4">পদবী ও স্তর</th>
                <th className="py-3.5 px-4">এলাকা ও ইউনিট</th>
                <th className="py-3.5 px-4">পয়েন্ট ও স্ট্যাটাস</th>
                <th className="py-3.5 px-4 text-right">স্মার্ট অ্যাকশন</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/60 text-xs">
              {filteredCadres.map((cadre) => (
                <tr
                  key={cadre.id}
                  className="hover:bg-slate-800/30 transition-colors group"
                >
                  {/* Photo & Name */}
                  <td className="py-3.5 px-4">
                    <div className="flex items-center gap-3">
                      <img
                        src={cadre.avatar_url || 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150'}
                        alt={cadre.full_name}
                        className="w-10 h-10 rounded-xl object-cover border border-slate-700 shrink-0"
                      />
                      <div>
                        <div className="font-extrabold text-white flex items-center gap-1.5">
                          <span>{cadre.full_name}</span>
                          {cadre.is_verified && (
                            <span title="ভেরিফাইড">
                              <UserCheck className="w-3.5 h-3.5 text-emerald-400" />
                            </span>
                          )}
                        </div>
                        <div className="text-[11px] text-slate-400 font-mono mt-0.5 flex items-center gap-2">
                          <span>{cadre.phone}</span>
                          {cadre.blood_group && (
                            <span className="text-[10px] bg-rose-500/10 text-rose-300 px-1.5 py-0.2 rounded font-bold">
                              🩸 {cadre.blood_group}
                            </span>
                          )}
                        </div>
                      </div>
                    </div>
                  </td>

                  {/* Role */}
                  <td className="py-3.5 px-4">
                    <div className="font-semibold text-slate-200">
                      {cadre.designation_bn || 'সক্রিয় কর্মী'}
                    </div>
                    <div className="text-[10px] text-emerald-400 font-mono font-medium mt-0.5">
                      {cadre.role}
                    </div>
                  </td>

                  {/* Unit */}
                  <td className="py-3.5 px-4">
                    <div className="text-slate-300 flex items-center gap-1">
                      <MapPin className="w-3 h-3 text-cyan-400 shrink-0" />
                      <span>{cadre.unit_name_bn || 'ইউনিট নির্ধারিত নয়'}</span>
                    </div>
                    <div className="text-[10px] text-slate-500 mt-0.5">
                      বিভাগ: {cadre.division_name_bn || 'ঢাকা'}
                    </div>
                  </td>

                  {/* Loyalty Points & Status */}
                  <td className="py-3.5 px-4">
                    <div className="flex items-center gap-2">
                      <span className="flex items-center gap-1 font-mono font-bold text-amber-400">
                        <Award className="w-3.5 h-3.5" />
                        {cadre.loyalty_points}
                      </span>
                      <span
                        className={`text-[10px] px-2 py-0.5 rounded-full font-bold ${
                          cadre.is_active
                            ? 'bg-emerald-500/20 text-emerald-400'
                            : 'bg-rose-500/20 text-rose-400'
                        }`}
                      >
                        {cadre.is_active ? 'সক্রিয় মেম্বার' : 'বহিষ্কৃত / ব্লকড'}
                      </span>
                    </div>
                  </td>

                  {/* Action Buttons */}
                  <td className="py-3.5 px-4 text-right">
                    <div className="flex items-center justify-end gap-2">
                      <button
                        onClick={() => setActiveCadreForModal(cadre)}
                        className="flex items-center gap-1 px-3 py-1.5 rounded-xl bg-cyan-500/15 hover:bg-cyan-500/25 border border-cyan-500/30 text-cyan-300 text-xs font-bold transition-all"
                      >
                        <QrCode className="w-3.5 h-3.5" />
                        <span>স্মার্ট আইডি</span>
                      </button>

                      <button
                        onClick={() => handleToggleBlock(cadre)}
                        className={`p-1.5 rounded-xl border transition-all ${
                          cadre.is_active
                            ? 'bg-rose-500/10 border-rose-500/30 text-rose-400 hover:bg-rose-500/20'
                            : 'bg-emerald-500/10 border-emerald-500/30 text-emerald-400 hover:bg-emerald-500/20'
                        }`}
                        title={cadre.is_active ? 'দল থেকে বহিষ্কার' : 'পুনর্বহাল'}
                      >
                        {cadre.is_active ? <UserX className="w-3.5 h-3.5" /> : <UserCheck className="w-3.5 h-3.5" />}
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Smart Digital ID Modal / Inspector */}
      {activeCadreForModal && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-md flex items-center justify-center p-4">
          <div className="bg-obsidian-900 border border-slate-700 w-full max-w-md rounded-3xl p-6 shadow-2xl relative space-y-6">
            <button
              onClick={() => setActiveCadreForModal(null)}
              className="absolute top-5 right-5 text-slate-400 hover:text-white p-1 rounded-xl bg-slate-800"
            >
              <X className="w-4 h-4" />
            </button>

            {/* Modal Title */}
            <div className="flex items-center gap-2">
              <Shield className="w-5 h-5 text-emerald-400" />
              <h3 className="text-sm font-extrabold text-white">
                ডিজিটাল মেম্বারশিপ স্মার্ট আইডি কার্ড
              </h3>
            </div>

            {/* Realistic Smart PVC Card Preview */}
            <div className="relative rounded-2xl overflow-hidden p-6 bg-gradient-to-br from-slate-900 via-obsidian-950 to-slate-900 border-2 border-emerald-500/50 shadow-2xl text-white">
              {/* Security Watermark Background */}
              <div className="absolute inset-0 opacity-5 flex items-center justify-center font-black text-6xl pointer-events-none uppercase">
                KORMISHAKTI
              </div>

              {/* Card Header */}
              <div className="flex items-center justify-between pb-3 border-b border-slate-800">
                <div className="flex items-center gap-2">
                  <div className="w-7 h-7 rounded-lg bg-emerald-500 flex items-center justify-center font-black text-xs">
                    ক
                  </div>
                  <div>
                    <div className="text-xs font-black tracking-wider uppercase">
                      কর্মী শক্তি কেন্দ্রীয় পরিষদ
                    </div>
                    <div className="text-[9px] text-emerald-400">
                      বাংলাদেশ গণতান্ত্রিক মুক্তি ফ্রন্ট
                    </div>
                  </div>
                </div>
                <span className="text-[9px] font-mono bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 px-2 py-0.5 rounded-full font-bold">
                  {activeCadreForModal.is_active ? 'VALID ID' : 'REVOKED'}
                </span>
              </div>

              {/* Card Body */}
              <div className="flex gap-4 items-center mt-4">
                <img
                  src={activeCadreForModal.avatar_url || 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150'}
                  alt={activeCadreForModal.full_name}
                  className="w-20 h-20 rounded-xl object-cover border-2 border-emerald-400/80 shadow-md shrink-0"
                />
                <div className="space-y-1 min-w-0">
                  <h4 className="text-sm font-black text-white truncate">
                    {activeCadreForModal.full_name}
                  </h4>
                  <p className="text-[11px] font-bold text-emerald-400 truncate">
                    {activeCadreForModal.designation_bn}
                  </p>
                  <p className="text-[10px] text-slate-300 flex items-center gap-1 truncate">
                    <MapPin className="w-3 h-3 text-cyan-400 shrink-0" />
                    {activeCadreForModal.unit_name_bn}
                  </p>
                  <div className="flex items-center gap-2 text-[10px] text-slate-400 font-mono pt-1">
                    <span>NID: {activeCadreForModal.nid_number || 'ভেরিফাইড'}</span>
                    <span>রক্ত: <strong className="text-rose-400">{activeCadreForModal.blood_group}</strong></span>
                  </div>
                </div>
              </div>

              {/* Dynamic QR & Chip Footer */}
              <div className="mt-4 pt-3 border-t border-slate-800 flex items-center justify-between">
                <div className="space-y-0.5">
                  <div className="text-[9px] text-slate-500 font-mono">আইডি টোকেন হ্যাশ:</div>
                  <div className="text-[10px] font-mono text-emerald-400 font-bold">
                    {activeCadreForModal.qr_code_token || 'KS-2026-NID-8849'}
                  </div>
                </div>
                <div className="w-12 h-12 bg-white p-1 rounded-lg flex items-center justify-center">
                  <QrCode className="w-10 h-10 text-slate-950" />
                </div>
              </div>
            </div>

            {/* Actions Inside Modal */}
            <div className="flex items-center justify-between gap-3 pt-2">
              <button
                onClick={() => handlePromote(activeCadreForModal)}
                className="flex-1 py-2.5 rounded-xl bg-amber-500/15 hover:bg-amber-500/25 border border-amber-500/30 text-amber-300 text-xs font-bold transition-all flex items-center justify-center gap-1.5"
              >
                <Award className="w-3.5 h-3.5" />
                <span>পদোন্নতি ও পয়েন্ট</span>
              </button>

              <button
                onClick={() => handleToggleBlock(activeCadreForModal)}
                className={`flex-1 py-2.5 rounded-xl border text-xs font-bold transition-all flex items-center justify-center gap-1.5 ${
                  activeCadreForModal.is_active
                    ? 'bg-rose-500/15 hover:bg-rose-500/25 border-rose-500/30 text-rose-300'
                    : 'bg-emerald-500/15 hover:bg-emerald-500/25 border-emerald-500/30 text-emerald-300'
                }`}
              >
                {activeCadreForModal.is_active ? (
                  <>
                    <UserX className="w-3.5 h-3.5" />
                    <span>স্থায়ী বহিষ্কার</span>
                  </>
                ) : (
                  <>
                    <UserCheck className="w-3.5 h-3.5" />
                    <span>মেম্বারশিপ চালু</span>
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
