import rawGeo from './bd-full-geo.json';

interface FullBdGeo {
  divisions: string[];
  districtsByDivision: Record<string, string[]>;
  upazilasByDistrict: Record<string, string[]>;
  unionsByUpazila: Record<string, string[]>;
}

const BD_GEO = rawGeo as FullBdGeo;

// Normalize Bengali Unicode (NFC + ড়/ড়, ঢ়/ঢ়, য়/য়) so fuzzy lookup always succeeds
function normBn(s?: string): string {
  return (s || '')
    .normalize('NFC')
    .replace(/\u09A1\u09BC/g, '\u09DC')
    .replace(/\u09A2\u09BC/g, '\u09DD')
    .replace(/\u09AF\u09BC/g, '\u09DF')
    .replace(/(ইউনিয়ন|ইউনিয়ন|উপজেলা|থানা|জেলা|বিভাগ)/g, '')
    .replace(/\s+/g, '')
    .trim();
}

const CURATED_VILLAGES_BY_UNION: Record<string, string[]> = {
  তেঁতুলঝোড়া: ['ঝাউচর পূর্বপাড়া', 'ঝাউচর পশ্চিমপাড়া', 'ঝাউচর মধ্যপাড়া', 'হেমায়েতপুর', 'শ্যামপুর', 'হরিণধরা', 'জয়নাবাড়ী', 'যাদুরচর', 'রাজফুলবাড়িয়া'],
  ধামসোনা: ['পল্লী বিদ্যুৎ', 'বাইপাইল', 'শ্রীপুর', 'ডেন্ডাবর', 'নবীনগর', 'গাজীরচট', 'কাইচাবাড়ী'],
  আশুলিয়া: ['আশুলিয়া বাজার', 'জামগড়া', 'জিরাবো', 'দোসাইদ', 'চারাবাগ', 'গৌরীপুর', 'ঘোষবাগ'],
  বিরুলিয়া: ['বিরুলিয়া বাজার', 'আকরান', 'কালিয়াকৈর', 'কমলাপুর', 'সাদুল্লাপুর', 'খাগান'],
  সাভার: ['সাভার বাজার বাসস্ট্যান্ড', 'রাজাশন', 'ব্যাংক টাউন', 'মজিদপুর', 'গেন্ডা', 'উলাইল', 'থানা স্ট্যান্ড'],
  দেউলি: ['দেউলি পূর্বপাড়া', 'দেউলি পশ্চিমপাড়া', 'দেউলি বাজার', 'চকদেউলি', 'আটমূল'],
  ফতেহপুর: ['ফতেহপুর বাজার', 'চট্টগ্রাম বিশ্ববিদ্যালয় গেট', 'নন্দীরহাট', 'মদনহাট', 'জোবরা'],
};

export function getBdDivisions(): string[] {
  return BD_GEO.divisions;
}

export function getBdDistrictsByDivision(divisionBn: string): string[] {
  if (BD_GEO.districtsByDivision[divisionBn]) return BD_GEO.districtsByDivision[divisionBn];
  const target = normBn(divisionBn);
  const foundKey = Object.keys(BD_GEO.districtsByDivision).find((k) => normBn(k) === target);
  return foundKey ? BD_GEO.districtsByDivision[foundKey] : BD_GEO.districtsByDivision['ঢাকা'] || [];
}

export function getBdUpazilasByDistrict(districtBn: string): string[] {
  if (BD_GEO.upazilasByDistrict[districtBn]) return BD_GEO.upazilasByDistrict[districtBn];
  const target = normBn(districtBn);
  const foundKey = Object.keys(BD_GEO.upazilasByDistrict).find((k) => normBn(k) === target);
  return foundKey ? BD_GEO.upazilasByDistrict[foundKey] : [];
}

export function getBdUnionsByUpazila(districtBn: string, upazilaBn: string): string[] {
  const exact = BD_GEO.unionsByUpazila[`${districtBn}|${upazilaBn}`];
  if (exact && exact.length > 0) return exact;
  const tDist = normBn(districtBn);
  const tUpz = normBn(upazilaBn);
  const foundKey = Object.keys(BD_GEO.unionsByUpazila).find((k) => {
    const [d, u] = k.split('|');
    return normBn(d) === tDist && normBn(u) === tUpz;
  });
  if (foundKey && BD_GEO.unionsByUpazila[foundKey].length > 0) {
    return BD_GEO.unionsByUpazila[foundKey];
  }
  if (!upazilaBn?.trim()) return [];
  // Fallback wards for Pouroshava / City / Thana if not in rural unions table
  return [
    `${upazilaBn} সদর ইউনিয়ন`,
    '১নং ওয়ার্ড',
    '২নং ওয়ার্ড',
    '৩নং ওয়ার্ড',
    '৪নং ওয়ার্ড',
    '৫নং ওয়ার্ড',
    '৬নং ওয়ার্ড',
    '৭নং ওয়ার্ড',
    '৮নং ওয়ার্ড',
    '৯নং ওয়ার্ড',
  ];
}

export function getBdVillagesByUnion(unionBn: string): string[] {
  if (!unionBn?.trim()) return [];
  const clean = unionBn.replace(/(ইউনিয়ন|ইউনিয়ন)/g, '').trim();
  const normU = normBn(unionBn);
  const curatedKey = Object.keys(CURATED_VILLAGES_BY_UNION).find((k) => normBn(k) === normU);
  const curated = curatedKey ? CURATED_VILLAGES_BY_UNION[curatedKey] : [];
  const generated = [
    `${clean} পূর্বপাড়া`,
    `${clean} পশ্চিমপাড়া`,
    `${clean} উত্তরপাড়া`,
    `${clean} দক্ষিণপাড়া`,
    `${clean} মধ্যপাড়া`,
    `${clean} বাজার এলাকা`,
    '১নং ওয়ার্ড',
    '২নং ওয়ার্ড',
    '৩নং ওয়ার্ড',
    '৪নং ওয়ার্ড',
    '৫নং ওয়ার্ড',
    '৬নং ওয়ার্ড',
    '৭নং ওয়ার্ড',
    '৮নং ওয়ার্ড',
    '৯নং ওয়ার্ড',
  ];
  return Array.from(new Set([...curated, ...generated]));
}

export function getAllBdGeoSummary() {
  return {
    divisionsCount: BD_GEO.divisions.length,
    districtsCount: Object.keys(BD_GEO.upazilasByDistrict).length,
    upazilasCount: Object.values(BD_GEO.upazilasByDistrict).reduce((a, b) => a + b.length, 0),
    unionsCount: Object.values(BD_GEO.unionsByUpazila).reduce((a, b) => a + b.length, 0),
  };
}
