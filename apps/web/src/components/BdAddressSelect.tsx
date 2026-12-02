'use client';

import React, { useMemo } from 'react';
import {
  getBdDivisions,
  getBdDistrictsByDivision,
  getBdUpazilasByDistrict,
  getBdUnionsByUpazila,
  getBdVillagesByUnion
} from '@kormi/database';

export interface BdWebAddressValue {
  division: string;
  district: string;
  upazila: string;
  union: string;
  village: string;
}

interface BdAddressSelectProps {
  value: BdWebAddressValue;
  onChange: (next: BdWebAddressValue) => void;
  showVillage?: boolean;
  compact?: boolean;
}

export const BdAddressSelect: React.FC<BdAddressSelectProps> = ({
  value,
  onChange,
  showVillage = true,
  compact = false
}) => {
  const divisions = useMemo(() => getBdDivisions(), []);
  const districts = useMemo(
    () => getBdDistrictsByDivision(value.division || 'ঢাকা'),
    [value.division]
  );
  const upazilas = useMemo(
    () => getBdUpazilasByDistrict(value.district || districts[0] || 'ঢাকা'),
    [value.district, districts]
  );
  const unions = useMemo(
    () => getBdUnionsByUpazila(value.district || districts[0] || 'ঢাকা', value.upazila || upazilas[0] || ''),
    [value.district, value.upazila, districts, upazilas]
  );
  const villages = useMemo(
    () => getBdVillagesByUnion(value.union || unions[0] || ''),
    [value.union, unions]
  );

  const handleDivChange = (div: string) => {
    const dList = getBdDistrictsByDivision(div);
    const d0 = dList[0] || '';
    const uList = getBdUpazilasByDistrict(d0);
    const u0 = uList[0] || '';
    const unList = getBdUnionsByUpazila(d0, u0);
    const un0 = unList[0] || '';
    const vList = getBdVillagesByUnion(un0);
    onChange({ division: div, district: d0, upazila: u0, union: un0, village: vList[0] || '' });
  };

  const handleDistChange = (dist: string) => {
    const uList = getBdUpazilasByDistrict(dist);
    const u0 = uList[0] || '';
    const unList = getBdUnionsByUpazila(dist, u0);
    const un0 = unList[0] || '';
    const vList = getBdVillagesByUnion(un0);
    onChange({ ...value, district: dist, upazila: u0, union: un0, village: vList[0] || '' });
  };

  const handleUpzChange = (upz: string) => {
    const unList = getBdUnionsByUpazila(value.district, upz);
    const un0 = unList[0] || '';
    const vList = getBdVillagesByUnion(un0);
    onChange({ ...value, upazila: upz, union: un0, village: vList[0] || '' });
  };

  const handleUnionChange = (un: string) => {
    const vList = getBdVillagesByUnion(un);
    onChange({ ...value, union: un, village: vList[0] || '' });
  };

  const selClass =
    'w-full bg-obsidian-950 border border-slate-700 focus:border-emerald-500 rounded-xl px-2.5 py-2 text-xs text-white outline-none';

  return (
    <div className={`grid grid-cols-1 sm:grid-cols-2 ${compact ? 'gap-2' : 'gap-3'}`}>
      <div>
        <label className="block text-[10px] font-bold text-slate-400 mb-1">
          বিভাগ ({divisions.length})
        </label>
        <select
          value={value.division}
          onChange={(e) => handleDivChange(e.target.value)}
          className={selClass}
        >
          {divisions.map((d) => (
            <option key={d} value={d}>
              {d}
            </option>
          ))}
        </select>
      </div>

      <div>
        <label className="block text-[10px] font-bold text-slate-400 mb-1">
          জেলা ({districts.length})
        </label>
        <select
          value={value.district}
          onChange={(e) => handleDistChange(e.target.value)}
          className={selClass}
        >
          {districts.map((d) => (
            <option key={d} value={d}>
              {d}
            </option>
          ))}
        </select>
      </div>

      <div>
        <label className="block text-[10px] font-bold text-slate-400 mb-1">
          উপজেলা / থানা ({upazilas.length})
        </label>
        <select
          value={value.upazila}
          onChange={(e) => handleUpzChange(e.target.value)}
          className={selClass}
        >
          {!upazilas.includes(value.upazila) && value.upazila && (
            <option value={value.upazila}>{value.upazila}</option>
          )}
          {upazilas.map((u) => (
            <option key={u} value={u}>
              {u}
            </option>
          ))}
        </select>
      </div>

      <div>
        <label className="block text-[10px] font-bold text-slate-400 mb-1">
          ইউনিয়ন / ওয়ার্ড ({unions.length})
        </label>
        <select
          value={value.union}
          onChange={(e) => handleUnionChange(e.target.value)}
          className={selClass}
        >
          {!unions.includes(value.union) && value.union && (
            <option value={value.union}>{value.union}</option>
          )}
          {unions.map((u) => (
            <option key={u} value={u}>
              {u}
            </option>
          ))}
        </select>
      </div>

      {showVillage && (
        <div className="sm:col-span-2 grid grid-cols-1 sm:grid-cols-2 gap-2">
          <div>
            <label className="block text-[10px] font-bold text-slate-400 mb-1">
              গ্রাম / মহল্লা বাছাই ({villages.length})
            </label>
            <select
              value={villages.includes(value.village) ? value.village : ''}
              onChange={(e) => onChange({ ...value, village: e.target.value })}
              className={selClass}
            >
              <option value="">-- গ্রাম/ওয়ার্ড বাছাই করুন --</option>
              {villages.map((v) => (
                <option key={v} value={v}>
                  {v}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-[10px] font-bold text-slate-400 mb-1">
              অথবা নির্দিষ্ট গ্রামের নাম লিখুন
            </label>
            <input
              type="text"
              value={value.village}
              onChange={(e) => onChange({ ...value, village: e.target.value })}
              placeholder="গ্রামের নাম..."
              className={selClass}
            />
          </div>
        </div>
      )}
    </div>
  );
};
