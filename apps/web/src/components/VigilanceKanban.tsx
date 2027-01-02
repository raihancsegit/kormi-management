'use client';

import React, { useState, useRef, useMemo } from 'react';
import { PaginationBar } from './PaginationBar';
import { BdAddressSelect } from './BdAddressSelect';
import {
  ShieldAlert,
  FileText,
  Volume2,
  ImageIcon,
  Play,
  Pause,
  Lock,
  ChevronRight,
  X,
  Download,
  Plus,
  Upload,
  MapPin,
  Search,
  Scale,
  UserX,
  CheckCircle2,
  Eye,
  Trash2,
  Camera
} from 'lucide-react';
import {
  AdverseDossier,
  AdverseSeverity,
  CadreUser,
  CaseStatus,
  ComplaintCategory,
  EvidenceFile,
  GeoUnit
} from '@kormi/shared-types';

interface VigilanceKanbanProps {
  dossiers: AdverseDossier[];
  currentUser: CadreUser;
  divisions: GeoUnit[];
  districts: GeoUnit[];
  selectedDossierId?: string | null;
  onUpdateStatus: (id: string, status: CaseStatus, notes?: string) => void;
  onCreateDossier: (
    data: Omit<AdverseDossier, 'id' | 'case_number' | 'status' | 'created_at'>
  ) => Promise<void> | void;
}

const COLUMNS: { id: CaseStatus; title: string; color: string; badgeColor: string }[] = [
  { id: 'NEW', title: '১. নতুন অভিযোগ', color: 'border-cyan-500/30', badgeColor: 'bg-cyan-500/20 text-cyan-400' },
  { id: 'UNDER_INVESTIGATION', title: '২. তদন্ত ও যাচাই', color: 'border-amber-500/30', badgeColor: 'bg-amber-500/20 text-amber-400' },
  { id: 'SHOW_CAUSE_ISSUED', title: '৩. শোকজ / আইনি নোটিশ', color: 'border-purple-500/30', badgeColor: 'bg-purple-500/20 text-purple-400' },
  { id: 'ACTION_TAKEN', title: '৪. চূড়ান্ত ব্যবস্থা / মামলা লড়াই', color: 'border-rose-500/30', badgeColor: 'bg-rose-500/20 text-rose-400' },
];

export const VigilanceKanban: React.FC<VigilanceKanbanProps> = ({
  dossiers,
  currentUser,
  divisions,
  districts,
  selectedDossierId,
  onUpdateStatus,
  onCreateDossier,
}) => {
  const [activeInspectorDossier, setActiveInspectorDossier] = useState<AdverseDossier | null>(() => {
    if (selectedDossierId) {
      return dossiers.find((d) => d.id === selectedDossierId || d.case_number === selectedDossierId) || null;
    }
    return null;
  });

  const [lightboxImage, setLightboxImage] = useState<{ url: string; name: string } | null>(null);
  const [isPlayingAudio, setIsPlayingAudio] = useState(false);
  const [newNoteText, setNewNoteText] = useState('');
  const [filterSeverity, setFilterSeverity] = useState<string>('ALL');
  const [filterCategory, setFilterCategory] = useState<'ALL' | ComplaintCategory>('ALL');
  const [locationQuery, setLocationQuery] = useState('');
  const [viewMode, setViewMode] = useState<'KANBAN' | 'PERSON_TIMELINE'>('KANBAN');

  // New Complaint Modal State
  const [showSubmitModal, setShowSubmitModal] = useState(false);
  const [showOptionalPersonDetails, setShowOptionalPersonDetails] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitSuccessToast, setSubmitSuccessToast] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const [formCategory, setFormCategory] = useState<ComplaintCategory>('FALSE_CASE_OPPRESSION');
  const [formDivisionId, setFormDivisionId] = useState<string>(divisions[0]?.id || 'div-dhaka');
  const [formDistrictId, setFormDistrictId] = useState<string>('dist-dhaka');
  const [formUpazila, setFormUpazila] = useState<string>(currentUser.upazila_name_bn || 'সাভার');
  const [formUnion, setFormUnion] = useState<string>(currentUser.union_name_bn || '');
  const [formVillage, setFormVillage] = useState<string>(currentUser.village_name_bn || '');
  const [formVictimName, setFormVictimName] = useState<string>('');
  const [formFirNumber, setFormFirNumber] = useState<string>('');
  const [formAccusedName, setFormAccusedName] = useState<string>('');
  const [formAccusedRole, setFormAccusedRole] = useState<string>('');
  const [formAccusedIdentifier, setFormAccusedIdentifier] = useState<string>('');
  const [formAccusedHomeAddress, setFormAccusedHomeAddress] = useState<string>('');
  const [formAccusedUnionWard, setFormAccusedUnionWard] = useState<string>('');
  const [formAccusedPhone, setFormAccusedPhone] = useState<string>('');
  const [formSocialLink, setFormSocialLink] = useState<string>('');
  const [formExactStatementOrAction, setFormExactStatementOrAction] = useState<string>('');
  const [formWhoKnows, setFormWhoKnows] = useState<string>('');
  const [formIncidentType, setFormIncidentType] = useState<string>('মিথ্যা মামলা ও পুলিশি হয়রানি');
  const [formIncidentDate, setFormIncidentDate] = useState<string>(new Date().toISOString().split('T')[0]);
  const [formIncidentLocation, setFormIncidentLocation] = useState<string>('');
  const [formDescription, setFormDescription] = useState<string>('');
  const [formWitness, setFormWitness] = useState<string>('');
  const [formSeverity, setFormSeverity] = useState<AdverseSeverity>('HIGH');
  const [formIsAnonymous, setFormIsAnonymous] = useState<boolean>(false);
  const [uploadedFiles, setUploadedFiles] = useState<EvidenceFile[]>([]);

  const availableDistricts = districts.filter((d) => d.parent_id === formDivisionId);

  const handleDivisionChange = (divId: string) => {
    setFormDivisionId(divId);
    const firstDist = districts.find((d) => d.parent_id === divId);
    if (firstDist) setFormDistrictId(firstDist.id);
  };

  const handleCategorySwitch = (cat: ComplaintCategory) => {
    setFormCategory(cat);
    if (cat === 'FALSE_CASE_OPPRESSION') {
      setFormIncidentType('মিথ্যা মামলা, হামলা ও অত্যাচার');
      setFormIsAnonymous(false);
    } else if (cat === 'ANTI_PARTY_SPEECH') {
      setFormIncidentType('দলের বিপক্ষে বক্তব্য / অপপ্রচার');
      setFormIsAnonymous(false);
    } else if (cat === 'PERSON_ACTIVITY_LOG') {
      setFormIncidentType('ব্যক্তির কর্মকাণ্ড ও তথ্য রেকর্ড (কে কী করেছে)');
      setFormIsAnonymous(false);
    } else {
      setFormIncidentType('বিপক্ষের হয়ে কাজ ও দলবিরোধী অন্তর্ঘাত');
      setFormIsAnonymous(true);
    }
  };

  const openAddInfoForPerson = (person: {
    personName: string;
    role: string;
    identifier?: string;
    homeAddress?: string;
    unionWard?: string;
    phone?: string;
    socialLink?: string;
  }) => {
    setFormCategory('PERSON_ACTIVITY_LOG');
    setFormIncidentType('ব্যক্তির কর্মকাণ্ড ও তথ্য রেকর্ড (কে কী করেছে)');
    setFormIsAnonymous(false);
    setFormAccusedName(person.personName);
    setFormAccusedRole(person.role === 'অজ্ঞাত পরিচয়' ? '' : person.role);
    setFormAccusedIdentifier(person.identifier || '');
    setFormAccusedHomeAddress(person.homeAddress || '');
    setFormAccusedUnionWard(person.unionWard || '');
    setFormAccusedPhone(person.phone || '');
    setFormSocialLink(person.socialLink || '');
    setShowSubmitModal(true);
  };

  const handleEvidenceFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;

    Array.from(files).forEach((file) => {
      const reader = new FileReader();
      reader.onload = () => {
        const result = reader.result as string;
        if (!result) return;
        let fileType: EvidenceFile['type'] = 'document';
        if (file.type.startsWith('image/')) fileType = 'image';
        else if (file.type.startsWith('audio/')) fileType = 'audio';
        else if (file.type.startsWith('video/')) fileType = 'video';

        setUploadedFiles((prev) => [
          ...prev,
          {
            name: file.name,
            type: fileType,
            dataUrl: result,
          },
        ]);
      };
      reader.readAsDataURL(file);
    });

    // Reset input so same file can be re-selected if removed
    e.target.value = '';
  };

  const handleRemoveUploadedFile = (index: number) => {
    setUploadedFiles((prev) => prev.filter((_, i) => i !== index));
  };

  const handleSubmitComplaint = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formAccusedName.trim() || !formDescription.trim() || !formUnion.trim()) return;

    setIsSubmitting(true);
    try {
      const divObj = divisions.find((d) => d.id === formDivisionId);
      const distObj = districts.find((d) => d.id === formDistrictId);

      const divName = divObj?.bn_name || 'ঢাকা';
      const distName = distObj?.bn_name || 'ঢাকা';
      const upzName = formUpazila.trim() || 'সদর';
      const uniName = formUnion.trim();
      const vilName = formVillage.trim();

      const fullUnitLabel = [vilName, uniName, upzName, distName].filter(Boolean).join(' • ');
      const evidenceTypesSet = new Set<EvidenceFile['type']>();
      uploadedFiles.forEach((f) => evidenceTypesSet.add(f.type));
      if (evidenceTypesSet.size === 0) evidenceTypesSet.add('document');

      await onCreateDossier({
        complaint_category: formCategory,
        unit_id: formDistrictId || 'dist-dhaka',
        unit_name_bn: fullUnitLabel,
        division_name_bn: divName,
        district_name_bn: distName,
        upazila_name_bn: upzName,
        union_name_bn: uniName,
        village_name_bn: vilName || undefined,
        victim_name: formCategory === 'FALSE_CASE_OPPRESSION' ? formVictimName.trim() || undefined : undefined,
        fir_or_gd_number: formCategory === 'FALSE_CASE_OPPRESSION' ? formFirNumber.trim() || undefined : undefined,
        accused_person_name: formAccusedName.trim(),
        accused_person_role:
          formAccusedRole.trim() ||
          (formCategory === 'FALSE_CASE_OPPRESSION'
            ? 'অত্যাচারকারী / মামলার বাদী বা মদদদাতা'
            : formCategory === 'PERSON_ACTIVITY_LOG'
              ? 'তথ্যকৃত ব্যক্তি'
              : 'সন্দেহভাজন দলবিরোধী ব্যক্তি'),
        accused_identifier: formAccusedIdentifier.trim() || undefined,
        accused_home_address: formAccusedHomeAddress.trim() || undefined,
        accused_union_ward: formAccusedUnionWard.trim() || uniName || undefined,
        accused_phone: formAccusedPhone.trim() || undefined,
        social_profile_or_link: formSocialLink.trim() || undefined,
        exact_statement_or_action: formExactStatementOrAction.trim() || undefined,
        who_knows_about_this: formWhoKnows.trim() || undefined,
        perpetrator_identity: formAccusedRole.trim() || undefined,
        incident_type: formIncidentType,
        incident_location: formIncidentLocation.trim() || `${vilName ? vilName + ', ' : ''}${uniName}, ${upzName}`,
        incident_date: formIncidentDate,
        description: formDescription.trim(),
        evidence_urls: uploadedFiles.map((f) => f.dataUrl),
        evidence_types: Array.from(evidenceTypesSet),
        evidence_files: uploadedFiles,
        witness_info: formWitness.trim() || undefined,
        severity: formSeverity,
        is_anonymous: formIsAnonymous,
        reporter_id: formIsAnonymous ? undefined : currentUser.id,
        reporter_name: formIsAnonymous ? undefined : `${currentUser.full_name} (${currentUser.designation_bn || currentUser.role})`,
        reporter_hash: formIsAnonymous ? `HASH-SHA256-${Date.now().toString(16).toUpperCase()}` : undefined,
        internal_notes:
          formCategory === 'FALSE_CASE_OPPRESSION'
            ? 'গ্রাম/ইউনিয়ন পর্যায় থেকে মিথ্যা মামলা ও নির্যাতনের অভিযোগ ছবিসহ প্রমাণসহ জমা হয়েছে। লিগ্যাল সেলে ফরোয়ার্ডের জন্য প্রস্তুত।'
            : 'গ্রাম/ইউনিয়ন পর্যায় থেকে দলবিরোধী কর্মকাণ্ডের প্রমাণসহ অভিযোগ কেন্দ্রীয় ট্রাইব্যুনালে দাখিল হয়েছে।',
      });

      // Reset form
      setFormVictimName('');
      setFormFirNumber('');
      setFormAccusedName('');
      setFormAccusedRole('');
      setFormAccusedIdentifier('');
      setFormAccusedHomeAddress('');
      setFormAccusedUnionWard('');
      setFormAccusedPhone('');
      setFormSocialLink('');
      setFormExactStatementOrAction('');
      setFormWhoKnows('');
      setFormIncidentLocation('');
      setFormDescription('');
      setFormWitness('');
      setUploadedFiles([]);
      setShowSubmitModal(false);
      setSubmitSuccessToast(
        formCategory === 'FALSE_CASE_OPPRESSION'
          ? 'মিথ্যা মামলা ও অত্যাচারের অভিযোগ প্রমাণসহ সফলভাবে দাখিল হয়েছে!'
          : 'দলবিরোধী কর্মকাণ্ডের অভিযোগ প্রমাণসহ সফলভাবে গোপন ট্রাইব্যুনালে জমা হয়েছে!'
      );
      setTimeout(() => setSubmitSuccessToast(null), 5000);
    } finally {
      setIsSubmitting(false);
    }
  };

  const [dossierPage, setDossierPage] = useState(1);
  const [dossierPageSize, setDossierPageSize] = useState(12);

  const filteredDossiers = useMemo(
    () =>
      dossiers.filter((d) => {
        if (filterSeverity !== 'ALL' && d.severity !== filterSeverity) return false;
        const cat: ComplaintCategory = d.complaint_category || 'ANTI_PARTY_SABOTAGE';
        if (filterCategory !== 'ALL' && cat !== filterCategory) return false;
        const q = locationQuery.trim().toLowerCase();
        if (q) {
          const hay = [
            d.case_number,
            d.unit_name_bn,
            d.division_name_bn,
            d.district_name_bn,
            d.upazila_name_bn,
            d.union_name_bn,
            d.village_name_bn,
            d.accused_person_name,
            d.accused_identifier,
            d.accused_home_address,
            d.accused_union_ward,
            d.accused_phone,
            d.exact_statement_or_action,
            d.who_knows_about_this,
            d.witness_info,
            d.victim_name,
            d.incident_location,
            d.incident_type,
            d.description,
          ]
            .filter(Boolean)
            .join(' ')
            .toLowerCase();
          if (!hay.includes(q)) return false;
        }
        return true;
      }),
    [dossiers, filterSeverity, filterCategory, locationQuery]
  );

  // Single-pass O(N) grouping by column after pagination (eliminates 4x nested .filter())
  const pagedDossiers = useMemo(
    () => filteredDossiers.slice((dossierPage - 1) * dossierPageSize, dossierPage * dossierPageSize),
    [filteredDossiers, dossierPage, dossierPageSize]
  );
  const dossiersByStatus = useMemo(() => {
    const map: Record<string, AdverseDossier[]> = {};
    for (const d of pagedDossiers) {
      if (!map[d.status]) map[d.status] = [];
      map[d.status].push(d);
    }
    return map;
  }, [pagedDossiers]);

  const oppressionCount = dossiers.filter((d) => d.complaint_category === 'FALSE_CASE_OPPRESSION').length;
  const sabotageCount = dossiers.filter((d) => (d.complaint_category || 'ANTI_PARTY_SABOTAGE') === 'ANTI_PARTY_SABOTAGE').length;
  const speechCount = dossiers.filter((d) => d.complaint_category === 'ANTI_PARTY_SPEECH').length;
  const activityLogCount = dossiers.filter((d) => d.complaint_category === 'PERSON_ACTIVITY_LOG').length;

  const getCategoryMeta = (cat?: ComplaintCategory) => {
    switch (cat) {
      case 'ANTI_PARTY_SPEECH':
        return {
          label: '🗣️ বিপক্ষে কথা বলছে',
          badgeClass: 'bg-amber-500/20 text-amber-300 border-amber-500/30',
        };
      case 'PERSON_ACTIVITY_LOG':
        return {
          label: '📋 কে কী করেছে',
          badgeClass: 'bg-sky-500/20 text-sky-300 border-sky-500/30',
        };
      case 'FALSE_CASE_OPPRESSION':
        return {
          label: '⚖️ মিথ্যা মামলা / অত্যাচার',
          badgeClass: 'bg-orange-500/20 text-orange-300 border-orange-500/30',
        };
      case 'ANTI_PARTY_SABOTAGE':
      default:
        return {
          label: '🕵️ বিপক্ষে কাজ ও অন্তর্ঘাত',
          badgeClass: 'bg-rose-500/20 text-rose-300 border-rose-500/30',
        };
    }
  };

  const dossiersByPerson = useMemo(() => {
    const groups = new Map<
      string,
      {
        key: string;
        personName: string;
        role: string;
        identifier?: string;
        homeAddress?: string;
        unionWard?: string;
        whoKnowsList: string[];
        phone?: string;
        socialLink?: string;
        locationSummary: string;
        items: AdverseDossier[];
        counts: Record<ComplaintCategory, number>;
      }
    >();

    for (const d of filteredDossiers) {
      const rawName = (d.accused_person_name || 'অজ্ঞাত ব্যক্তি').trim();
      const key = rawName.toLowerCase();
      const cat: ComplaintCategory = d.complaint_category || 'ANTI_PARTY_SABOTAGE';
      const defaultUnion = d.accused_union_ward || [d.union_name_bn, d.upazila_name_bn].filter(Boolean).join(', ');
      const existing = groups.get(key);
      if (!existing) {
        groups.set(key, {
          key,
          personName: rawName,
          role: d.accused_person_role || 'অজ্ঞাত পরিচয়',
          identifier: d.accused_identifier,
          homeAddress: d.accused_home_address || d.village_name_bn,
          unionWard: defaultUnion || undefined,
          whoKnowsList: d.who_knows_about_this ? [d.who_knows_about_this] : [],
          phone: d.accused_phone,
          socialLink: d.social_profile_or_link,
          locationSummary: d.unit_name_bn || d.incident_location || '',
          items: [d],
          counts: {
            ANTI_PARTY_SPEECH: cat === 'ANTI_PARTY_SPEECH' ? 1 : 0,
            ANTI_PARTY_SABOTAGE: cat === 'ANTI_PARTY_SABOTAGE' ? 1 : 0,
            PERSON_ACTIVITY_LOG: cat === 'PERSON_ACTIVITY_LOG' ? 1 : 0,
            FALSE_CASE_OPPRESSION: cat === 'FALSE_CASE_OPPRESSION' ? 1 : 0,
          },
        });
      } else {
        existing.items.push(d);
        existing.counts[cat] += 1;
        if (!existing.identifier && d.accused_identifier) existing.identifier = d.accused_identifier;
        if (!existing.homeAddress && (d.accused_home_address || d.village_name_bn)) {
          existing.homeAddress = d.accused_home_address || d.village_name_bn;
        }
        if (!existing.unionWard && defaultUnion) existing.unionWard = defaultUnion;
        if (d.who_knows_about_this && !existing.whoKnowsList.includes(d.who_knows_about_this)) {
          existing.whoKnowsList.push(d.who_knows_about_this);
        }
        if (!existing.phone && d.accused_phone) existing.phone = d.accused_phone;
        if (!existing.socialLink && d.social_profile_or_link) existing.socialLink = d.social_profile_or_link;
      }
    }

    return Array.from(groups.values())
      .map((g) => ({
        ...g,
        items: [...g.items].sort(
          (a, b) => new Date(b.created_at || b.incident_date).getTime() - new Date(a.created_at || a.incident_date).getTime()
        ),
      }))
      .sort((a, b) => b.items.length - a.items.length);
  }, [filteredDossiers]);

  const handleExportDossiersCsv = () => {
    const headers = [
      'কেস নম্বর',
      'অভিযোগের ধরন',
      'গ্রাম',
      'ইউনিয়ন',
      'উপজেলা ও জেলা',
      'ভুক্তভোগী কর্মী',
      'অভিযুক্ত (কে করেছে)',
      'অভিযুক্তের পরিচয়/পদবি',
      'মামলা/জিডি নম্বর',
      'ঘটনার তারিখ',
      'ঘটনার স্থান',
      'ঝুঁকির মাত্রা',
      'বর্তমান অবস্থা',
      'বর্ণনা',
    ];

    const rows = filteredDossiers.map((d) => [
      `"${d.case_number}"`,
      `"${d.complaint_category === 'FALSE_CASE_OPPRESSION' ? 'মিথ্যা মামলা ও অত্যাচার' : 'দলের বিপক্ষে কাজ ও অন্তর্ঘাত'}"`,
      `"${d.village_name_bn || ''}"`,
      `"${d.union_name_bn || ''}"`,
      `"${d.unit_name_bn || ''}"`,
      `"${d.victim_name || ''}"`,
      `"${d.accused_person_name}"`,
      `"${d.accused_person_role || ''}"`,
      `"${d.fir_or_gd_number || ''}"`,
      `"${d.incident_date}"`,
      `"${d.incident_location}"`,
      `"${d.severity}"`,
      `"${d.status}"`,
      `"${(d.description || '').replace(/"/g, '""')}"`,
    ]);

    const csvContent = '\uFEFF' + [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', `kormishakti-complaints-${new Date().toISOString().split('T')[0]}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const handlePrintPersonCardsPdf = () => {
    const win = window.open('', '_blank', 'width=960,height=720');
    if (!win) return;
    const esc = (s: string) =>
      String(s || '')
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;');
    const cardsHtml = dossiersByPerson
      .map(
        (p) => `
        <div style="border:1px solid #cbd5e1;border-radius:10px;padding:12px;margin-bottom:14px;page-break-inside:avoid;">
          <div style="display:flex;justify-content:space-between;align-items:center;border-bottom:1px solid #e2e8f0;padding-bottom:6px;margin-bottom:8px;">
            <div>
              <strong style="font-size:15px;">${esc(p.personName)}</strong>
              <span style="font-size:12px;color:#475569;"> (${esc(p.role)})</span>
              ${p.identifier ? `<div style="font-size:11px;color:#334155;">পরিচিতি: ${esc(p.identifier)}</div>` : ''}
            </div>
            <div style="font-size:12px;font-weight:700;color:#b91c1c;">মোট রিপোর্ট: ${p.items.length}</div>
          </div>
          <div style="font-size:12px;margin-bottom:8px;">
            <strong>বাসা:</strong> ${esc(p.homeAddress || p.locationSummary || 'উল্লেখ নেই')} |
            <strong>ইউনিয়ন/ওয়ার্ড:</strong> ${esc(p.unionWard || 'উল্লেখ নেই')} |
            <strong>কে জানে:</strong> ${esc(p.whoKnowsList.join(', ') || 'উল্লেখ নেই')}
            ${p.phone ? ` | <strong>মোবাইল:</strong> ${esc(p.phone)}` : ''}
          </div>
          ${p.items
            .map(
              (d) => `<div style="background:#f8fafc;border-left:3px solid #dc2626;padding:6px 10px;margin-top:6px;font-size:12px;">
                <div><strong>${esc(getCategoryMeta(d.complaint_category).label)}</strong> • ${esc(d.incident_date)} (#${esc(d.case_number)})</div>
                ${d.exact_statement_or_action ? `<div style="color:#92400e;margin-top:2px;">“${esc(d.exact_statement_or_action)}”</div>` : ''}
                <div style="margin-top:2px;">${esc(d.description)}</div>
              </div>`
            )
            .join('')}
        </div>`
      )
      .join('');
    win.document.write(`<!DOCTYPE html><html><head><meta charset="utf-8"><title>কে কী করেছে — ব্যক্তি-ভিত্তিক রিপোর্ট</title></head><body style="font-family:sans-serif;padding:24px;color:#0f172a;">
      <h2 style="margin:0 0 4px;">বাংলাদেশ আওয়ামী লীগ — ব্যক্তি-ভিত্তিক রিপোর্ট (কে কী করেছে)</h2>
      <p style="margin:0 0 16px;font-size:12px;color:#475569;">রিপোর্ট প্রিন্টকারী: ${esc(currentUser.full_name)} • তারিখ: ${new Date().toLocaleDateString('bn-BD')} • মোট ব্যক্তি: ${dossiersByPerson.length} জন</p>
      ${cardsHtml || '<p>কোনো তথ্য পাওয়া যায়নি।</p>'}
      <script>window.onload=function(){window.print();}</script>
    </body></html>`);
    win.document.close();
  };

  const handleStatusChange = (dossierId: string, newStatus: CaseStatus) => {
    onUpdateStatus(dossierId, newStatus, newNoteText || undefined);
    if (activeInspectorDossier && activeInspectorDossier.id === dossierId) {
      setActiveInspectorDossier({
        ...activeInspectorDossier,
        status: newStatus,
        internal_notes: newNoteText || activeInspectorDossier.internal_notes,
      });
    }
    setNewNoteText('');
  };

  return (
    <div className="space-y-5">
      {/* Success Toast */}
      {submitSuccessToast && (
        <div className="p-4 rounded-2xl bg-emerald-500/15 border border-emerald-500/40 text-emerald-300 text-xs font-bold flex items-center justify-between shadow-lg">
          <div className="flex items-center gap-2.5">
            <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0" />
            <span>{submitSuccessToast}</span>
          </div>
          <button onClick={() => setSubmitSuccessToast(null)} className="text-emerald-400 hover:text-white">
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Top Header & Prominent Submit CTA */}
      <div className="p-5 rounded-3xl bg-gradient-to-r from-obsidian-900 via-obsidian-900 to-rose-950/35 border border-rose-500/25 shadow-xl flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="flex items-start gap-3.5">
          <div className="w-12 h-12 rounded-2xl bg-rose-500/15 border border-rose-500/30 flex items-center justify-center text-rose-400 shrink-0">
            <ShieldAlert className="w-6 h-6" />
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-lg font-black text-white">
                গ্রাম/ইউনিয়ন অভিযোগ, মিথ্যা মামলা ও দলবিরোধী ট্রাইব্যুনাল
              </h2>
              <span className="text-[10px] bg-rose-500/20 text-rose-300 border border-rose-500/30 px-2.5 py-0.5 rounded-full font-bold">
                ছবি ও প্রমাণসহ অভিযোগ পোর্টাল
              </span>
            </div>
            <p className="text-xs text-slate-400 mt-1">
              গ্রাম বা ইউনিয়ন পর্যায়ে আমাদের কর্মীদের ওপর মিথ্যা মামলা/অত্যাচার কে করেছে এবং কে দলের বিপক্ষে কাজ করছে — ছবিসহ প্রমাণ আপলোড করে সরাসরি অভিযোগ করুন
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <button
            onClick={() => {
              handleCategorySwitch('FALSE_CASE_OPPRESSION');
              setShowSubmitModal(true);
            }}
            className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-gradient-to-r from-rose-600 to-orange-600 hover:from-rose-500 hover:to-orange-500 text-white text-xs font-black shadow-lg shadow-rose-600/25 transition-all"
          >
            <Plus className="w-4 h-4" />
            <span>নতুন অভিযোগ ও প্রমাণ জমা দিন</span>
          </button>

          <button
            onClick={handleExportDossiersCsv}
            className="flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-bold border border-slate-700 transition-all"
            title="অভিযোগ রিপোর্ট CSV ডাউনলোড করুন"
          >
            <Download className="w-3.5 h-3.5 text-rose-400" />
            <span>CSV রিপোর্ট</span>
          </button>
        </div>
      </div>

      {/* Category Filter Tabs + Village/Union Search + Severity Filter */}
      <div className="p-4 rounded-2xl bg-obsidian-900/80 border border-slate-800/80 flex flex-col gap-3">
        {/* Category Switcher */}
        <div className="flex flex-wrap items-center gap-1.5 p-1.5 rounded-xl bg-obsidian-950 border border-slate-800">
          <button
            onClick={() => setFilterCategory('ALL')}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold whitespace-nowrap transition-all ${
              filterCategory === 'ALL'
                ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/30'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            সব অভিযোগ ({dossiers.length})
          </button>
          <button
            onClick={() => setFilterCategory('ANTI_PARTY_SPEECH')}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold whitespace-nowrap transition-all flex items-center gap-1.5 ${
              filterCategory === 'ANTI_PARTY_SPEECH'
                ? 'bg-amber-500/20 text-amber-300 border border-amber-500/30'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            <span>🗣️ বিপক্ষে কথা ({speechCount})</span>
          </button>
          <button
            onClick={() => setFilterCategory('ANTI_PARTY_SABOTAGE')}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold whitespace-nowrap transition-all flex items-center gap-1.5 ${
              filterCategory === 'ANTI_PARTY_SABOTAGE'
                ? 'bg-rose-500/20 text-rose-300 border border-rose-500/30'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            <UserX className="w-3.5 h-3.5 shrink-0" />
            <span>বিপক্ষে কাজ ({sabotageCount})</span>
          </button>
          <button
            onClick={() => setFilterCategory('PERSON_ACTIVITY_LOG')}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold whitespace-nowrap transition-all flex items-center gap-1.5 ${
              filterCategory === 'PERSON_ACTIVITY_LOG'
                ? 'bg-sky-500/20 text-sky-300 border border-sky-500/30'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            <span>📋 কে কী করেছে ({activityLogCount})</span>
          </button>
          <button
            onClick={() => setFilterCategory('FALSE_CASE_OPPRESSION')}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold whitespace-nowrap transition-all flex items-center gap-1.5 ${
              filterCategory === 'FALSE_CASE_OPPRESSION'
                ? 'bg-orange-500/20 text-orange-300 border border-orange-500/30'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            <Scale className="w-3.5 h-3.5 shrink-0" />
            <span>মিথ্যা মামলা ({oppressionCount})</span>
          </button>
        </div>

        {/* Row 2: View Mode + Search + Severity */}
        <div className="flex flex-wrap items-center justify-between gap-2.5">
          {/* View Mode Switcher: Kanban vs Person Timeline */}
          <div className="flex flex-wrap items-center gap-1.5 bg-obsidian-950 p-1 rounded-xl border border-slate-800 shrink-0">
            <button
              onClick={() => setViewMode('KANBAN')}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold whitespace-nowrap transition-all ${
                viewMode === 'KANBAN'
                  ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              📋 ক্যানবান বোর্ড
            </button>
            <button
              onClick={() => setViewMode('PERSON_TIMELINE')}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold whitespace-nowrap transition-all ${
                viewMode === 'PERSON_TIMELINE'
                  ? 'bg-amber-500/20 text-amber-300 border border-amber-500/30'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              🔍 ব্যক্তি-ভিত্তিক ({dossiersByPerson.length} জন)
            </button>
            {viewMode === 'PERSON_TIMELINE' && dossiersByPerson.length > 0 && (
              <button
                type="button"
                onClick={handlePrintPersonCardsPdf}
                className="px-2.5 py-1.5 rounded-lg text-xs font-bold whitespace-nowrap bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 transition-colors"
                title="কে কী করেছে — ব্যক্তি তালিকা প্রিন্ট বা PDF সেভ করুন"
              >
                🖨️ PDF প্রিন্ট
              </button>
            )}
          </div>

          {/* Village/Union Search + Severity */}
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 flex-1 min-w-[260px]">
            <div className="relative flex-1 min-w-[200px]">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
              <input
                type="text"
                value={locationQuery}
                onChange={(e) => setLocationQuery(e.target.value)}
                placeholder="গ্রাম, ইউনিয়ন, উপজেলা, অভিযুক্ত বা ভুক্তভোগীর নাম খুঁজুন..."
                className="w-full pl-9 pr-3 py-2 rounded-xl bg-obsidian-950 border border-slate-800 text-xs text-slate-100 placeholder-slate-500 focus:outline-none focus:border-rose-500/50"
              />
            </div>
            <select
              value={filterSeverity}
              onChange={(e) => setFilterSeverity(e.target.value)}
              className="bg-obsidian-950 border border-slate-800 text-slate-200 text-xs rounded-xl px-3 py-2 shrink-0 focus:outline-none focus:border-rose-500"
            >
              <option value="ALL">সকল ঝুঁকি</option>
              <option value="CRITICAL_EMERGENCY">🚨 জরুরি রেড অ্যালার্ট</option>
              <option value="HIGH">উচ্চ ঝুঁকি</option>
              <option value="MEDIUM">মাঝারি</option>
            </select>
          </div>
        </div>
      </div>

      {viewMode === 'PERSON_TIMELINE' ? (
        <div className="grid grid-cols-1 xl:grid-cols-2 gap-5">
          {dossiersByPerson.length === 0 ? (
            <div className="xl:col-span-2 rounded-2xl bg-obsidian-900 border border-slate-800 p-10 text-center text-slate-400 text-sm">
              কোনো ব্যক্তির তথ্য বা রিপোর্ট পাওয়া যায়নি।
            </div>
          ) : (
            dossiersByPerson.map((person) => (
              <div
                key={person.key}
                className="rounded-3xl bg-gradient-to-b from-obsidian-900 to-obsidian-950 border border-slate-700/80 shadow-xl overflow-hidden flex flex-col"
              >
                {/* Card Header: Person Identity */}
                <div className="p-4 sm:p-5 bg-slate-900/70 border-b border-slate-800 space-y-3">
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-start gap-3">
                      <div className="w-11 h-11 rounded-2xl bg-gradient-to-br from-amber-500/30 to-rose-500/30 border border-amber-400/40 flex items-center justify-center text-base font-black text-amber-200 shrink-0">
                        {person.personName.slice(0, 2)}
                      </div>
                      <div>
                        <div className="flex flex-wrap items-center gap-2">
                          <h3 className="text-base font-black text-white">{person.personName}</h3>
                          <span className="text-[11px] px-2 py-0.5 rounded-full bg-slate-800 text-slate-300 font-semibold">
                            {person.role}
                          </span>
                          {(person.counts.ANTI_PARTY_SPEECH + person.counts.ANTI_PARTY_SABOTAGE + person.counts.FALSE_CASE_OPPRESSION >= 3) && (
                            <span className="text-[10.5px] px-2 py-0.5 rounded-full bg-rose-600/30 text-rose-200 border border-rose-500/50 font-black animate-pulse">
                              ⚠️ উচ্চ ঝুঁকি / শোকজ প্রাপ্য
                            </span>
                          )}
                        </div>
                        {person.identifier && (
                          <p className="text-xs text-amber-300/90 font-semibold mt-0.5">
                            🪪 {person.identifier}
                          </p>
                        )}
                        <div className="flex flex-wrap items-center gap-2 mt-1.5">
                          {person.phone && (
                            <span className="text-[11px] px-2 py-0.5 rounded-full bg-emerald-500/15 text-emerald-300 border border-emerald-500/30 font-mono">
                              📞 {person.phone}
                            </span>
                          )}
                          {person.socialLink && (
                            <span className="text-[11px] px-2 py-0.5 rounded-full bg-sky-500/15 text-sky-300 border border-sky-500/30 truncate max-w-[210px]">
                              🔗 {person.socialLink}
                            </span>
                          )}
                        </div>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => openAddInfoForPerson(person)}
                      className="px-3 py-1.5 rounded-xl bg-emerald-600/20 hover:bg-emerald-600/35 text-emerald-300 border border-emerald-500/35 text-[11px] font-bold shrink-0 transition-colors"
                    >
                      + নতুন তথ্য যোগ
                    </button>
                  </div>

                  {/* Structured Profile Details: বাসা কোথায়, কোন ইউনিয়ন, কে জানে */}
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 pt-1">
                    <div className="rounded-xl bg-obsidian-950/80 border border-slate-800 px-3 py-2">
                      <div className="text-[10px] text-slate-400 font-bold">🏠 বাসা কোথায়</div>
                      <div className="text-xs text-slate-200 font-semibold mt-0.5">
                        {person.homeAddress || person.locationSummary || 'উল্লেখ নেই'}
                      </div>
                    </div>
                    <div className="rounded-xl bg-obsidian-950/80 border border-slate-800 px-3 py-2">
                      <div className="text-[10px] text-slate-400 font-bold">📍 কোন ইউনিয়ন / ওয়ার্ড</div>
                      <div className="text-xs text-cyan-300 font-semibold mt-0.5">
                        {person.unionWard || 'উল্লেখ নেই'}
                      </div>
                    </div>
                    <div className="rounded-xl bg-obsidian-950/80 border border-slate-800 px-3 py-2">
                      <div className="text-[10px] text-slate-400 font-bold">🗣️ এই বিষয়ে কে জানে</div>
                      <div className="text-xs text-amber-200 font-semibold mt-0.5">
                        {person.whoKnowsList.length > 0 ? person.whoKnowsList.join(' • ') : 'উল্লেখ নেই'}
                      </div>
                    </div>
                  </div>

                  {/* Conduct Breakdown Pills */}
                  <div className="flex flex-wrap items-center gap-1.5 text-[11px] font-bold">
                    <span className="px-2.5 py-1 rounded-lg bg-slate-800 text-white">
                      মোট রেকর্ড: {person.items.length}
                    </span>
                    {person.counts.ANTI_PARTY_SPEECH > 0 && (
                      <span className="px-2 py-1 rounded-lg bg-amber-500/20 text-amber-300 border border-amber-500/30">
                        🗣️ বিপক্ষে কথা ({person.counts.ANTI_PARTY_SPEECH})
                      </span>
                    )}
                    {person.counts.ANTI_PARTY_SABOTAGE > 0 && (
                      <span className="px-2 py-1 rounded-lg bg-rose-500/20 text-rose-300 border border-rose-500/30">
                        🕵️ বিপক্ষে কাজ ({person.counts.ANTI_PARTY_SABOTAGE})
                      </span>
                    )}
                    {person.counts.PERSON_ACTIVITY_LOG > 0 && (
                      <span className="px-2 py-1 rounded-lg bg-sky-500/20 text-sky-300 border border-sky-500/30">
                        📋 কাজ রেকর্ড ({person.counts.PERSON_ACTIVITY_LOG})
                      </span>
                    )}
                    {person.counts.FALSE_CASE_OPPRESSION > 0 && (
                      <span className="px-2 py-1 rounded-lg bg-orange-500/20 text-orange-300 border border-orange-500/30">
                        ⚖️ মামলা/অত্যাচার ({person.counts.FALSE_CASE_OPPRESSION})
                      </span>
                    )}
                  </div>
                </div>

                {/* Card Body: Chronological "কে কী করেছে" Timeline */}
                <div className="p-4 sm:p-5 space-y-2.5 flex-1">
                  <div className="text-[11px] font-extrabold text-slate-400 uppercase tracking-wider mb-1">
                    📜 কে কী করেছে — সংরক্ষিত কার্যবিবরণী
                  </div>
                  <div className="space-y-2.5 pl-3 border-l-2 border-slate-700/80">
                    {person.items.map((dossier) => {
                      const meta = getCategoryMeta(dossier.complaint_category);
                      return (
                        <div
                          key={dossier.id}
                          className="rounded-xl bg-obsidian-950 border border-slate-800 p-3 hover:border-slate-600 transition-colors"
                        >
                          <div className="flex flex-wrap items-center justify-between gap-2 mb-1.5">
                            <div className="flex flex-wrap items-center gap-2">
                              <span className={`text-[10.5px] px-2 py-0.5 rounded-md border font-bold ${meta.badgeClass}`}>
                                {meta.label}
                              </span>
                              <span className="text-[11px] text-slate-400 font-mono">
                                #{dossier.case_number} • 📅 {dossier.incident_date}
                              </span>
                            </div>
                            <button
                              onClick={() => setActiveInspectorDossier(dossier)}
                              className="text-[11px] text-emerald-400 hover:underline font-bold flex items-center gap-0.5"
                            >
                              প্রমাণ ({dossier.evidence_files?.length || dossier.evidence_urls.length}) <ChevronRight className="w-3 h-3" />
                            </button>
                          </div>

                          {dossier.exact_statement_or_action && (
                            <div className="mb-1.5 px-2.5 py-1.5 rounded-lg bg-amber-500/10 border border-amber-500/25 text-xs text-amber-200 font-semibold">
                              💬 “{dossier.exact_statement_or_action}”
                            </div>
                          )}

                          <p className="text-xs text-slate-200 leading-relaxed">{dossier.description}</p>

                          {/* Inline Photo Evidence Thumbnails */}
                          {(() => {
                            const imgs = [
                              ...(dossier.evidence_files?.filter((f) => f.type === 'image').map((f) => ({ url: f.dataUrl, name: f.name })) || []),
                              ...(dossier.evidence_urls || [])
                                .filter((u) => u.startsWith('data:image') || u.startsWith('http'))
                                .map((u, idx) => ({ url: u, name: `প্রমাণ-${idx + 1}` })),
                            ].slice(0, 4);
                            if (imgs.length === 0) return null;
                            return (
                              <div className="flex flex-wrap gap-2 mt-2">
                                {imgs.map((img, i) => (
                                  <button
                                    key={i}
                                    type="button"
                                    onClick={() => setLightboxImage(img)}
                                    className="w-14 h-12 rounded-lg overflow-hidden border border-slate-700 hover:border-emerald-400 transition-colors"
                                  >
                                    <img src={img.url} alt={img.name} className="w-full h-full object-cover" />
                                  </button>
                                ))}
                              </div>
                            );
                          })()}

                          <div className="flex flex-wrap items-center justify-between gap-2 mt-2 pt-2 border-t border-slate-800/70">
                            <div className="flex flex-wrap items-center gap-3 text-[11px] text-slate-400">
                              <span>
                                তথ্যদাতা: {dossier.is_anonymous ? 'গোপন কর্মী' : dossier.reporter_name || 'মাঠ কর্মী'}
                              </span>
                              {dossier.who_knows_about_this && (
                                <span className="text-amber-300/90">🗣️ জানেন: {dossier.who_knows_about_this}</span>
                              )}
                              {dossier.witness_info && <span>👁️ সাক্ষী: {dossier.witness_info}</span>}
                            </div>

                            <select
                              value={dossier.status}
                              onChange={(e) => handleStatusChange(dossier.id, e.target.value as CaseStatus)}
                              className="bg-slate-900 border border-slate-700 text-[10.5px] text-slate-200 font-bold rounded-lg px-2 py-1 focus:outline-none focus:border-emerald-500"
                            >
                              <option value="NEW">নতুন</option>
                              <option value="UNDER_INVESTIGATION">তদন্তাধীন</option>
                              <option value="SHOW_CAUSE_ISSUED">শোকজ জারি</option>
                              <option value="ACTION_TAKEN">ব্যবস্থা নেওয়া হয়েছে</option>
                              <option value="DISMISSED">নিষ্পত্তি</option>
                            </select>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>
            ))
          )}
        </div>
      ) : (
        <>
          {/* 4-Column Kanban Board */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        {COLUMNS.map((col) => {
          const colDossiers = dossiersByStatus[col.id] || [];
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
                    কোনো অভিযোগ নেই
                  </div>
                ) : (
                  colDossiers.map((dossier) => {
                    const isCrit = dossier.severity === 'CRITICAL_EMERGENCY';
                    const isOppression = dossier.complaint_category === 'FALSE_CASE_OPPRESSION';
                    const previewPhoto =
                      dossier.evidence_files?.find((f) => f.type === 'image')?.dataUrl ||
                      dossier.evidence_urls.find((u) => u.startsWith('data:image') || u.includes('unsplash.com'));

                    return (
                      <div
                        key={dossier.id}
                        onClick={() => setActiveInspectorDossier(dossier)}
                        className={`p-3.5 rounded-xl bg-obsidian-900 border transition-all cursor-pointer group hover:shadow-lg space-y-2 ${
                          isCrit
                            ? 'border-rose-500/40 hover:border-rose-500 shadow-rose-950/20'
                            : 'border-slate-800 hover:border-slate-700'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-1">
                          <span className="text-[11px] font-mono font-bold text-rose-400">
                            {dossier.case_number}
                          </span>
                          <span
                            className={`text-[9px] font-bold px-2 py-0.5 rounded-full ${
                              isOppression
                                ? 'bg-orange-500/20 text-orange-300 border border-orange-500/30'
                                : 'bg-rose-500/20 text-rose-300 border border-rose-500/30'
                            }`}
                          >
                            {isOppression ? 'মিথ্যা মামলা/অত্যাচার' : 'দলের বিপক্ষে কাজ'}
                          </span>
                        </div>

                        {/* Village / Union Badge */}
                        <div className="flex items-center gap-1 text-[10px] text-cyan-400 font-semibold">
                          <MapPin className="w-3 h-3 shrink-0" />
                          <span className="truncate">
                            {dossier.village_name_bn ? `${dossier.village_name_bn}, ` : ''}
                            {dossier.union_name_bn || dossier.unit_name_bn}
                          </span>
                        </div>

                        <div>
                          <div className="text-[10px] text-slate-500">অভিযুক্ত (কে করেছে):</div>
                          <h4 className="text-xs font-bold text-white group-hover:text-rose-300 transition-colors line-clamp-1">
                            {dossier.accused_person_name}
                          </h4>
                          {dossier.victim_name && (
                            <div className="text-[10px] text-amber-300 mt-0.5 line-clamp-1">
                              ভুক্তভোগী: {dossier.victim_name}
                            </div>
                          )}
                        </div>

                        {/* Photo Evidence Thumbnail Preview on Card */}
                        {previewPhoto && (
                          <div className="relative rounded-lg overflow-hidden border border-slate-800 h-24 bg-slate-950">
                            <img
                              src={previewPhoto}
                              alt="প্রমাণের ছবি"
                              className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                            />
                            <span className="absolute bottom-1 right-1 text-[9px] font-bold bg-black/75 text-emerald-300 px-1.5 py-0.5 rounded flex items-center gap-1">
                              <Camera className="w-2.5 h-2.5" />
                              ছবিসহ প্রমাণ
                            </span>
                          </div>
                        )}

                        <p className="text-[11px] text-slate-300 line-clamp-2 bg-slate-950/60 p-2 rounded-lg border border-slate-800/80">
                          {dossier.incident_type}
                        </p>

                        <div className="pt-2 border-t border-slate-800/80 flex items-center justify-between text-[10px] text-slate-400">
                          <div className="flex items-center gap-1.5">
                            {dossier.evidence_types?.includes('audio') && (
                              <span title="অডিও রেকর্ড">
                                <Volume2 className="w-3.5 h-3.5 text-cyan-400" />
                              </span>
                            )}
                            {dossier.evidence_types?.includes('image') && (
                              <span title="ফটো/স্ক্রিনশট প্রমাণ">
                                <ImageIcon className="w-3.5 h-3.5 text-emerald-400" />
                              </span>
                            )}
                            {dossier.evidence_types?.includes('document') && (
                              <span title="এজাহার / নথিপত্র">
                                <FileText className="w-3.5 h-3.5 text-amber-400" />
                              </span>
                            )}
                            <span className="text-[10px] text-slate-500">
                              ({dossier.evidence_files?.length || dossier.evidence_urls.length} প্রমাণ)
                            </span>
                          </div>

                          <span className="text-emerald-400 font-bold group-hover:underline flex items-center gap-0.5">
                            বিস্তারিত <ChevronRight className="w-3 h-3" />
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

      {/* Pagination Bar for Complaints & Dossiers */}
      <div className="rounded-2xl overflow-hidden border border-slate-800">
        <PaginationBar
          currentPage={dossierPage}
          totalItems={filteredDossiers.length}
          pageSize={dossierPageSize}
          onPageChange={setDossierPage}
          onPageSizeChange={setDossierPageSize}
          pageSizeOptions={[12, 24, 48]}
          itemLabelBn="টি অভিযোগ / ডসিয়ার"
        />
      </div>
        </>
      )}

      {/* ==================================================================== */}
      {/* MODAL 1: SUBMIT NEW VILLAGE / UNION COMPLAINT WITH REAL PHOTO UPLOAD */}
      {/* ==================================================================== */}
      {showSubmitModal && (
        <div className="fixed inset-0 z-50 bg-black/85 backdrop-blur-md flex items-center justify-center p-4">
          <div className="bg-obsidian-900 border border-slate-700 w-full max-w-2xl rounded-3xl p-6 shadow-2xl max-h-[92vh] overflow-y-auto space-y-5">
            <div className="flex items-center justify-between pb-3 border-b border-slate-800">
              <div>
                <h3 className="text-base font-black text-white flex items-center gap-2">
                  <ShieldAlert className="w-5 h-5 text-rose-400" />
                  <span>গ্রাম/ইউনিয়ন ভিত্তিক অভিযোগ ও প্রমাণ দাখিল ফর্ম</span>
                </h3>
                <p className="text-[11px] text-slate-400 mt-0.5">
                  মিথ্যা মামলা/নির্যাতনকারী অথবা দলের বিপক্ষে কাজকারীর বিরুদ্ধে ছবি, স্ক্রিনশট বা অডিও প্রমাণসহ অভিযোগ করুন
                </p>
              </div>
              <button
                onClick={() => setShowSubmitModal(false)}
                className="p-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-400 hover:text-white"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSubmitComplaint} className="space-y-4 text-xs">
              {/* Step 1: Complaint Category Cards */}
              <div>
                <label className="block text-slate-300 font-bold mb-2">
                  ১. অভিযোগের ধরন নির্বাচন করুন *
                </label>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <button
                    type="button"
                    onClick={() => handleCategorySwitch('ANTI_PARTY_SPEECH')}
                    className={`p-3 rounded-2xl border text-left transition-all ${
                      formCategory === 'ANTI_PARTY_SPEECH'
                        ? 'bg-amber-500/15 border-amber-500 text-white shadow-lg shadow-amber-500/10'
                        : 'bg-obsidian-950 border-slate-800 text-slate-400 hover:border-slate-700'
                    }`}
                  >
                    <div className="font-black text-xs text-amber-300">🗣️ বিপক্ষে কথা বলছে</div>
                    <p className="text-[11px] text-slate-400 mt-1">
                      দলের বিপক্ষে অপপ্রচার, গুজব বা বক্তব্য ছড়াচ্ছে
                    </p>
                  </button>

                  <button
                    type="button"
                    onClick={() => handleCategorySwitch('ANTI_PARTY_SABOTAGE')}
                    className={`p-3 rounded-2xl border text-left transition-all ${
                      formCategory === 'ANTI_PARTY_SABOTAGE'
                        ? 'bg-rose-500/15 border-rose-500 text-white shadow-lg shadow-rose-500/10'
                        : 'bg-obsidian-950 border-slate-800 text-slate-400 hover:border-slate-700'
                    }`}
                  >
                    <div className="flex items-center gap-2 font-black text-xs text-rose-300">
                      <UserX className="w-4 h-4" />
                      <span>দলের বিপক্ষে কাজ ও অন্তর্ঘাত</span>
                    </div>
                    <p className="text-[11px] text-slate-400 mt-1">
                      গোপনে বিপক্ষের হয়ে কাজ বা আঁতাত করছে — ছবি ও অডিও প্রমাণ
                    </p>
                  </button>

                  <button
                    type="button"
                    onClick={() => handleCategorySwitch('PERSON_ACTIVITY_LOG')}
                    className={`p-3 rounded-2xl border text-left transition-all ${
                      formCategory === 'PERSON_ACTIVITY_LOG'
                        ? 'bg-sky-500/15 border-sky-500 text-white shadow-lg shadow-sky-500/10'
                        : 'bg-obsidian-950 border-slate-800 text-slate-400 hover:border-slate-700'
                    }`}
                  >
                    <div className="font-black text-xs text-sky-300">📋 কে কী করেছে (ব্যক্তিগত রেকর্ড)</div>
                    <p className="text-[11px] text-slate-400 mt-1">
                      ব্যক্তির কাজ, ঠিকানা, বাসা কোথায়, কে জানে — পূর্ণ কার্ড সংরক্ষণ
                    </p>
                  </button>

                  <button
                    type="button"
                    onClick={() => handleCategorySwitch('FALSE_CASE_OPPRESSION')}
                    className={`p-3 rounded-2xl border text-left transition-all ${
                      formCategory === 'FALSE_CASE_OPPRESSION'
                        ? 'bg-orange-500/15 border-orange-500 text-white shadow-lg shadow-orange-500/10'
                        : 'bg-obsidian-950 border-slate-800 text-slate-400 hover:border-slate-700'
                    }`}
                  >
                    <div className="flex items-center gap-2 font-black text-xs text-orange-300">
                      <Scale className="w-4 h-4" />
                      <span>মিথ্যা মামলা, হামলা বা অত্যাচার</span>
                    </div>
                    <p className="text-[11px] text-slate-400 mt-1">
                      আমাদের কর্মীদের ওপর কে মিথ্যা মামলা, হামলা বা নির্যাতন করেছে
                    </p>
                  </button>
                </div>
              </div>

              {/* Step 2: Full Cascading 5-Tier Bangladesh Location */}
              <div className="p-4 rounded-2xl bg-obsidian-950 border border-slate-800 space-y-3">
                <div className="flex items-center gap-1.5 font-bold text-cyan-400 text-xs">
                  <MapPin className="w-4 h-4" />
                  <span>২. গ্রাম ও ইউনিয়ন ভিত্তিক এলাকা (বিভাগ → জেলা → উপজেলা → ইউনিয়ন → গ্রাম) *</span>
                </div>
                <BdAddressSelect
                  value={{
                    division: divisions.find((d) => d.id === formDivisionId)?.bn_name || 'ঢাকা',
                    district: districts.find((d) => d.id === formDistrictId)?.bn_name || 'ঢাকা',
                    upazila: formUpazila,
                    union: formUnion,
                    village: formVillage
                  }}
                  onChange={(next) => {
                    const matchedDiv = divisions.find((d) => d.bn_name === next.division);
                    if (matchedDiv) setFormDivisionId(matchedDiv.id);
                    const matchedDist = districts.find((d) => d.bn_name === next.district);
                    if (matchedDist) setFormDistrictId(matchedDist.id);
                    setFormUpazila(next.upazila);
                    setFormUnion(next.union);
                    setFormVillage(next.village);
                  }}
                />
              </div>

              {/* Step 3: Victim (if Oppression) & Perpetrator ("কে করেছে") */}
              <div className="space-y-3">
                {formCategory === 'FALSE_CASE_OPPRESSION' && (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 p-3.5 rounded-2xl bg-orange-950/20 border border-orange-500/25">
                    <div>
                      <label className="block text-[11px] text-orange-300 font-bold mb-1">
                        নির্যাতিত / ভুক্তভোগী কর্মীর নাম *
                      </label>
                      <input
                        type="text"
                        required
                        value={formVictimName}
                        onChange={(e) => setFormVictimName(e.target.value)}
                        placeholder="যার ওপর মিথ্যা মামলা বা হামলা হয়েছে"
                        className="w-full px-3 py-2 rounded-xl bg-obsidian-950 border border-slate-800 text-slate-100 focus:outline-none focus:border-orange-500"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] text-orange-300 font-bold mb-1">
                        মিথ্যা মামলা / জিডি নম্বর (যদি থাকে)
                      </label>
                      <input
                        type="text"
                        value={formFirNumber}
                        onChange={(e) => setFormFirNumber(e.target.value)}
                        placeholder="যেমন: সাভার থানা মামলা নং- ১০৪/২৬"
                        className="w-full px-3 py-2 rounded-xl bg-obsidian-950 border border-slate-800 text-slate-100 focus:outline-none focus:border-orange-500"
                      />
                    </div>
                  </div>
                )}

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-slate-300 font-bold mb-1">
                      {formCategory === 'FALSE_CASE_OPPRESSION'
                        ? 'অভিযুক্ত ব্যক্তির নাম (কে অত্যাচার/মামলা করেছে) *'
                        : 'অভিযুক্তের নাম (কে আমাদের বিপক্ষে কাজ করছে) *'}
                    </label>
                    <input
                      type="text"
                      required
                      value={formAccusedName}
                      onChange={(e) => setFormAccusedName(e.target.value)}
                      placeholder="অভিযুক্ত ব্যক্তি বা চক্রের নাম লিখুন"
                      className="w-full px-3 py-2 rounded-xl bg-obsidian-950 border border-slate-800 text-slate-100 focus:outline-none focus:border-rose-500"
                    />
                  </div>
                  <div>
                    <label className="block text-slate-300 font-bold mb-1">
                      অভিযুক্তের পরিচয় / পদবি
                    </label>
                    <input
                      type="text"
                      value={formAccusedRole}
                      onChange={(e) => setFormAccusedRole(e.target.value)}
                      placeholder={
                        formCategory === 'FALSE_CASE_OPPRESSION'
                          ? 'যেমন: প্রতিপক্ষ নেতা / পুলিশ কর্মকর্তা / সন্ত্রাসী'
                          : 'যেমন: ইউনিয়ন সহ-সভাপতি / ওয়ার্ড সদস্য'
                      }
                      className="w-full px-3 py-2 rounded-xl bg-obsidian-950 border border-slate-800 text-slate-100 focus:outline-none focus:border-rose-500"
                    />
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => setShowOptionalPersonDetails((v) => !v)}
                  className="w-full py-2 px-3 rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-700 text-slate-300 text-xs font-bold transition-colors"
                >
                  {showOptionalPersonDetails
                    ? '▲ অতিরিক্ত তথ্য লুকান'
                    : '+ আরও বিস্তারিত তথ্য যোগ করুন (বাসা কোথায়, মোবাইল, লিংক, কে জানে)'}
                </button>

                {showOptionalPersonDetails && (
                  <div className="space-y-3 p-3 rounded-2xl bg-slate-900/50 border border-slate-800">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div>
                        <label className="block text-slate-300 font-bold mb-1">
                          পিতা / স্বামীর নাম বা চেনার উপায়
                        </label>
                        <input
                          type="text"
                          value={formAccusedIdentifier}
                          onChange={(e) => setFormAccusedIdentifier(e.target.value)}
                          placeholder="যেমন: পিতা: আঃ রহিম / বাজারপাড়া মোড়"
                          className="w-full px-3 py-2 rounded-xl bg-obsidian-950 border border-slate-800 text-slate-100 focus:outline-none focus:border-emerald-500"
                        />
                      </div>
                      <div>
                        <label className="block text-slate-300 font-bold mb-1">
                          মোবাইল নম্বর ও ফেসবুক/প্রমাণ লিংক
                        </label>
                        <div className="grid grid-cols-2 gap-2">
                          <input
                            type="text"
                            value={formAccusedPhone}
                            onChange={(e) => setFormAccusedPhone(e.target.value)}
                            placeholder="017xxxxxxxx"
                            className="w-full px-3 py-2 rounded-xl bg-obsidian-950 border border-slate-800 text-slate-100 focus:outline-none focus:border-emerald-500"
                          />
                          <input
                            type="text"
                            value={formSocialLink}
                            onChange={(e) => setFormSocialLink(e.target.value)}
                            placeholder="fb.com/..."
                            className="w-full px-3 py-2 rounded-xl bg-obsidian-950 border border-slate-800 text-slate-100 focus:outline-none focus:border-emerald-500"
                          />
                        </div>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                      <div>
                        <label className="block text-slate-300 font-bold mb-1">
                          🏠 বাসা কোথায় (গ্রাম/পাড়া/বাড়ি)
                        </label>
                        <input
                          type="text"
                          value={formAccusedHomeAddress}
                          onChange={(e) => setFormAccusedHomeAddress(e.target.value)}
                          placeholder="যেমন: পূর্বপাড়া, মণ্ডল বাড়ি"
                          className="w-full px-3 py-2 rounded-xl bg-obsidian-950 border border-slate-800 text-slate-100 focus:outline-none focus:border-cyan-500"
                        />
                      </div>
                      <div>
                        <label className="block text-slate-300 font-bold mb-1">
                          📍 কোন ইউনিয়ন / ওয়ার্ডে থাকে
                        </label>
                        <input
                          type="text"
                          value={formAccusedUnionWard}
                          onChange={(e) => setFormAccusedUnionWard(e.target.value)}
                          placeholder="যেমন: হুজুরীপাড়া ইউনিয়ন, ৫নং ওয়ার্ড"
                          className="w-full px-3 py-2 rounded-xl bg-obsidian-950 border border-slate-800 text-slate-100 focus:outline-none focus:border-cyan-500"
                        />
                      </div>
                      <div>
                        <label className="block text-slate-300 font-bold mb-1">
                          🗣️ এই বিষয়ে আর কে জানে?
                        </label>
                        <input
                          type="text"
                          value={formWhoKnows}
                          onChange={(e) => setFormWhoKnows(e.target.value)}
                          placeholder="নেতা/কর্মীর নাম ও মোবাইল"
                          className="w-full px-3 py-2 rounded-xl bg-obsidian-950 border border-slate-800 text-slate-100 focus:outline-none focus:border-amber-500"
                        />
                      </div>
                    </div>
                  </div>
                )}

                <div>
                  <label className="block text-amber-300 font-bold mb-1">
                    💬 ঠিক কী কথা বলেছে বা কী করেছে (মূল সারসংক্ষেপ)
                  </label>
                  <input
                    type="text"
                    value={formExactStatementOrAction}
                    onChange={(e) => setFormExactStatementOrAction(e.target.value)}
                    placeholder="যেমন: চায়ের দোকানে দলের বিপক্ষে কথা বলেছে / প্রতিপক্ষের মিটিংয়ে গেছে..."
                    className="w-full px-3 py-2 rounded-xl bg-obsidian-950 border border-slate-800 text-slate-100 focus:outline-none focus:border-amber-500"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div className="sm:col-span-1">
                    <label className="block text-slate-400 font-bold mb-1">ঘটনার তারিখ</label>
                    <input
                      type="date"
                      value={formIncidentDate}
                      onChange={(e) => setFormIncidentDate(e.target.value)}
                      className="w-full px-3 py-2 rounded-xl bg-obsidian-950 border border-slate-800 text-slate-100 focus:outline-none focus:border-rose-500"
                    />
                  </div>
                  <div className="sm:col-span-1">
                    <label className="block text-slate-400 font-bold mb-1">অভিযোগের শিরোনাম</label>
                    <input
                      type="text"
                      value={formIncidentType}
                      onChange={(e) => setFormIncidentType(e.target.value)}
                      className="w-full px-3 py-2 rounded-xl bg-obsidian-950 border border-slate-800 text-slate-100 focus:outline-none focus:border-rose-500"
                    />
                  </div>
                  <div className="sm:col-span-1">
                    <label className="block text-slate-400 font-bold mb-1">ঝুঁকির মাত্রা</label>
                    <select
                      value={formSeverity}
                      onChange={(e) => setFormSeverity(e.target.value as AdverseSeverity)}
                      className="w-full px-3 py-2 rounded-xl bg-obsidian-950 border border-slate-800 text-slate-100 focus:outline-none focus:border-rose-500"
                    >
                      <option value="CRITICAL_EMERGENCY">🚨 ক্রিটিক্যাল (জরুরি)</option>
                      <option value="HIGH">উচ্চ ঝুঁকি</option>
                      <option value="MEDIUM">মাঝারি</option>
                      <option value="LOW">সাধারণ</option>
                    </select>
                  </div>
                </div>

                <div>
                  <label className="block text-slate-300 font-bold mb-1">
                    ঘটনার বিস্তারিত বিবরণ *
                  </label>
                  <textarea
                    rows={3}
                    required
                    value={formDescription}
                    onChange={(e) => setFormDescription(e.target.value)}
                    placeholder="কখন, কোথায়, কীভাবে মিথ্যা মামলা/হামলা হয়েছে বা কীভাবে বিপক্ষের হয়ে কাজ করছে — বিস্তারিত লিখুন..."
                    className="w-full px-3.5 py-2.5 rounded-xl bg-obsidian-950 border border-slate-800 text-slate-100 focus:outline-none focus:border-rose-500 resize-none leading-relaxed"
                  />
                </div>
              </div>

              {/* Step 4: REAL Photo / Document / Audio Evidence Upload */}
              <div className="p-4 rounded-2xl bg-obsidian-950 border-2 border-dashed border-emerald-500/35 space-y-3">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <div>
                    <div className="font-bold text-emerald-400 flex items-center gap-1.5">
                      <Upload className="w-4 h-4" />
                      <span>৩. ছবিসহ প্রমাণ, এজাহার কপি বা অডিও আপলোড করুন</span>
                    </div>
                    <p className="text-[11px] text-slate-400 mt-0.5">
                      হামলার ছবি, মিথ্যা মামলার এজাহার, বিপক্ষের সাথে বৈঠকের ছবি, চ্যাট স্ক্রিনশট বা কল রেকর্ড যুক্ত করুন
                    </p>
                  </div>
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/*,audio/*,.pdf"
                    multiple
                    onChange={handleEvidenceFileUpload}
                    className="hidden"
                  />
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs flex items-center gap-1.5 shrink-0 shadow-md"
                  >
                    <Camera className="w-4 h-4" />
                    <span>ছবি / ফাইল নির্বাচন</span>
                  </button>
                </div>

                {/* Preview of Uploaded Files */}
                {uploadedFiles.length > 0 && (
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 pt-2">
                    {uploadedFiles.map((file, idx) => (
                      <div
                        key={idx}
                        className="relative rounded-xl overflow-hidden border border-slate-700 bg-slate-900 p-1.5"
                      >
                        {file.type === 'image' ? (
                          <img
                            src={file.dataUrl}
                            alt={file.name}
                            className="w-full h-24 object-cover rounded-lg"
                          />
                        ) : (
                          <div className="w-full h-24 rounded-lg bg-slate-950 flex flex-col items-center justify-center text-cyan-400 p-2 text-center">
                            {file.type === 'audio' ? (
                              <Volume2 className="w-6 h-6 mb-1" />
                            ) : (
                              <FileText className="w-6 h-6 mb-1 text-amber-400" />
                            )}
                            <span className="text-[10px] text-slate-300 truncate w-full">{file.name}</span>
                          </div>
                        )}
                        <div className="text-[10px] text-slate-400 truncate mt-1 px-1">{file.name}</div>
                        <button
                          type="button"
                          onClick={() => handleRemoveUploadedFile(idx)}
                          className="absolute top-2.5 right-2.5 w-6 h-6 rounded-full bg-rose-600 text-white flex items-center justify-center shadow"
                          title="মুছুন"
                        >
                          <Trash2 className="w-3 h-3" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Witness & Anonymous Protection */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 items-center">
                <div>
                  <label className="block text-slate-400 font-bold mb-1">প্রত্যক্ষদর্শী / সাক্ষীর তথ্য (ঐচ্ছিক)</label>
                  <input
                    type="text"
                    value={formWitness}
                    onChange={(e) => setFormWitness(e.target.value)}
                    placeholder="যেমন: গ্রামের ২ জন ওয়ার্ড কর্মী"
                    className="w-full px-3 py-2 rounded-xl bg-obsidian-950 border border-slate-800 text-slate-100 focus:outline-none focus:border-emerald-500"
                  />
                </div>
                <label className="flex items-center gap-2.5 p-3 rounded-xl bg-obsidian-950 border border-slate-800 cursor-pointer mt-4 sm:mt-5">
                  <input
                    type="checkbox"
                    checked={formIsAnonymous}
                    onChange={(e) => setFormIsAnonymous(e.target.checked)}
                    className="w-4 h-4 accent-emerald-500"
                  />
                  <div>
                    <div className="font-bold text-emerald-400 flex items-center gap-1">
                      <Lock className="w-3.5 h-3.5" />
                      <span>আমার নাম গোপন রাখুন (হুইসেলব্লোয়ার সুরক্ষা)</span>
                    </div>
                    <div className="text-[10px] text-slate-400">
                      নিরাপত্তার স্বার্থে আপনার নাম SHA-256 এনক্রিপ্টেড থাকবে
                    </div>
                  </div>
                </label>
              </div>

              {/* Submit Buttons */}
              <div className="flex justify-end gap-3 pt-3 border-t border-slate-800">
                <button
                  type="button"
                  onClick={() => setShowSubmitModal(false)}
                  className="px-4 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 font-bold"
                >
                  বাতিল
                </button>
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="px-6 py-2.5 rounded-xl bg-gradient-to-r from-rose-600 to-orange-600 hover:from-rose-500 hover:to-orange-500 text-white font-black shadow-lg disabled:opacity-50"
                >
                  {isSubmitting ? 'দাখিল হচ্ছে...' : 'অভিযোগ ও প্রমাণ জমা দিন'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ==================================================================== */}
      {/* MODAL 2: EVIDENCE INSPECTOR WITH REAL PHOTO GALLERY & TRIBUNAL ACTIONS */}
      {/* ==================================================================== */}
      {activeInspectorDossier && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-md flex items-center justify-center p-4">
          <div className="bg-obsidian-900 border border-slate-700 w-full max-w-2xl rounded-3xl p-6 shadow-2xl relative space-y-5 max-h-[92vh] overflow-y-auto">
            {/* Modal Header */}
            <div className="flex items-center justify-between pb-3 border-b border-slate-800">
              <div className="flex items-center gap-3">
                <span className="text-sm font-mono font-bold text-rose-400 bg-rose-500/15 border border-rose-500/30 px-2.5 py-1 rounded-xl">
                  {activeInspectorDossier.case_number}
                </span>
                <div>
                  <div className="flex items-center gap-2">
                    <h3 className="text-sm font-black text-white">
                      {activeInspectorDossier.complaint_category === 'FALSE_CASE_OPPRESSION'
                        ? 'মিথ্যা মামলা ও নির্যাতন ডসিয়ার'
                        : 'দলবিরোধী অন্তর্ঘাত ফরেনসিক ডসিয়ার'}
                    </h3>
                  </div>
                  <div className="text-[11px] text-cyan-400 font-semibold flex items-center gap-1 mt-0.5">
                    <MapPin className="w-3 h-3" />
                    <span>
                      {[
                        activeInspectorDossier.village_name_bn && `গ্রাম: ${activeInspectorDossier.village_name_bn}`,
                        activeInspectorDossier.union_name_bn && `ইউনিয়ন: ${activeInspectorDossier.union_name_bn}`,
                        activeInspectorDossier.upazila_name_bn,
                        activeInspectorDossier.district_name_bn,
                      ]
                        .filter(Boolean)
                        .join(' • ') || activeInspectorDossier.unit_name_bn}
                    </span>
                  </div>
                </div>
              </div>
              <button
                onClick={() => setActiveInspectorDossier(null)}
                className="text-slate-400 hover:text-white p-1.5 rounded-xl bg-slate-800"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Reporter Identity Banner */}
            <div className="p-3.5 rounded-2xl bg-obsidian-950 border border-slate-800 flex items-center justify-between text-xs">
              <div className="flex items-center gap-2.5">
                <Lock className="w-4 h-4 text-emerald-400" />
                <div>
                  <span className="font-bold text-slate-200">অভিযোগকারীর পরিচয়:</span>
                  <span className="text-emerald-400 ml-2 font-mono">
                    {activeInspectorDossier.is_anonymous
                      ? `[গোপন এনক্রিপ্টেড হ্যাশ: ${activeInspectorDossier.reporter_hash || 'SHA256-ANON'}]`
                      : activeInspectorDossier.reporter_name || 'নিবন্ধিত দলীয় কর্মী'}
                  </span>
                </div>
              </div>
              <span className="text-[10px] bg-emerald-500/20 text-emerald-400 px-2 py-0.5 rounded-full font-bold">
                E2EE সুরক্ষিত
              </span>
            </div>

            {/* Victim + Accused & Incident Info */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs bg-slate-950/70 p-4 rounded-2xl border border-slate-800">
              {activeInspectorDossier.victim_name && (
                <div className="sm:col-span-2 pb-2.5 border-b border-slate-800 flex flex-wrap justify-between gap-2">
                  <div>
                    <span className="text-orange-400 text-[11px] font-bold block">নির্যাতিত / ভুক্তভোগী কর্মী:</span>
                    <span className="font-black text-white text-sm">{activeInspectorDossier.victim_name}</span>
                  </div>
                  {activeInspectorDossier.fir_or_gd_number && (
                    <div className="text-right">
                      <span className="text-slate-500 text-[11px] block">মিথ্যা মামলা / জিডি নং:</span>
                      <span className="font-mono font-bold text-amber-300">{activeInspectorDossier.fir_or_gd_number}</span>
                    </div>
                  )}
                </div>
              )}

              <div>
                <span className="text-slate-500 block">অভিযুক্ত (কে করেছে):</span>
                <span className="font-bold text-white text-sm">{activeInspectorDossier.accused_person_name}</span>
              </div>
              <div>
                <span className="text-slate-500 block">অভিযুক্তের পরিচয় / পদবী:</span>
                <span className="font-bold text-rose-300">{activeInspectorDossier.accused_person_role}</span>
              </div>
              <div className="mt-1">
                <span className="text-slate-500 block">অভিযোগের বিষয়:</span>
                <span className="font-semibold text-slate-200">{activeInspectorDossier.incident_type}</span>
              </div>
              <div className="mt-1">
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

            {/* REAL Multimedia Evidence Gallery */}
            <div className="space-y-2.5">
              <span className="text-xs font-bold text-slate-400">
                সংযুক্ত ছবি ও ফরেনসিক প্রমাণাদি ({activeInspectorDossier.evidence_files?.length || activeInspectorDossier.evidence_urls.length}টি):
              </span>

              {/* Uploaded Real Images Grid */}
              {activeInspectorDossier.evidence_files && activeInspectorDossier.evidence_files.filter((f) => f.type === 'image').length > 0 && (
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                  {activeInspectorDossier.evidence_files
                    .filter((f) => f.type === 'image')
                    .map((img, idx) => (
                      <div
                        key={idx}
                        onClick={() => setLightboxImage({ url: img.dataUrl, name: img.name })}
                        className="group relative rounded-xl overflow-hidden border border-slate-700 cursor-pointer bg-slate-950"
                      >
                        <img src={img.dataUrl} alt={img.name} className="w-full h-32 object-cover group-hover:scale-105 transition-transform" />
                        <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 flex items-center justify-center transition-opacity">
                          <span className="px-2.5 py-1 rounded-lg bg-black/80 text-white text-[10px] font-bold flex items-center gap-1">
                            <Eye className="w-3 h-3" /> বড় করে দেখুন
                          </span>
                        </div>
                        <div className="p-1.5 text-[10px] text-slate-300 truncate bg-slate-950/90">{img.name}</div>
                      </div>
                    ))}
                </div>
              )}

              {/* Direct Mobile Voice Complaint Audio Note */}
              {activeInspectorDossier.voice_note_data_url && (
                <div className="p-3 rounded-xl bg-emerald-950/40 border border-emerald-500/40 space-y-1.5">
                  <div className="text-xs font-black text-emerald-300 flex items-center gap-2">
                    <Volume2 className="w-4 h-4" />
                    <span>
                      🎙️ কর্মীর সরাসরি ভয়েস অভিযোগ{' '}
                      {activeInspectorDossier.voice_note_duration_sec
                        ? `(${activeInspectorDossier.voice_note_duration_sec} সেকেন্ড)`
                        : ''}
                    </span>
                  </div>
                  <audio controls src={activeInspectorDossier.voice_note_data_url} className="w-full h-9" />
                </div>
              )}

              {/* Real Uploaded Audio Clips */}
              {activeInspectorDossier.evidence_files
                ?.filter((f) => f.type === 'audio')
                .map((aud, idx) => (
                  <div key={idx} className="p-3 rounded-xl bg-slate-950 border border-cyan-500/30 space-y-1.5">
                    <div className="text-xs font-bold text-cyan-300 flex items-center gap-2">
                      <Volume2 className="w-4 h-4" />
                      <span>{aud.name}</span>
                    </div>
                    <audio controls src={aud.dataUrl} className="w-full h-8" />
                  </div>
                ))}

              {/* Legacy Audio Mock (for seed dossiers without dataUrl audio) */}
              {activeInspectorDossier.evidence_types?.includes('audio') &&
                !activeInspectorDossier.evidence_files?.some((f) => f.type === 'audio') && (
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
            </div>

            {/* Internal Notes & New Note Input */}
            <div className="space-y-2">
              <span className="text-xs font-bold text-slate-400">কেন্দ্রীয় ট্রাইব্যুনালের তদন্ত নোট:</span>
              <div className="text-xs text-amber-300 bg-amber-500/10 p-3 rounded-xl border border-amber-500/20">
                {activeInspectorDossier.internal_notes || 'কোনো নোট দেওয়া হয়নি।'}
              </div>
              <input
                type="text"
                value={newNoteText}
                onChange={(e) => setNewNoteText(e.target.value)}
                placeholder="নতুন নির্দেশনা বা তদন্ত নোট লিখে নিচের যেকোনো পদক্ষেপে ক্লিক করুন..."
                className="w-full px-3.5 py-2 rounded-xl bg-obsidian-950 border border-slate-800 text-xs text-slate-100 focus:outline-none focus:border-amber-500/50"
              />
            </div>

            {/* Action Buttons to Transition Status */}
            <div className="pt-2 border-t border-slate-800 space-y-2">
              <div className="text-[11px] font-bold text-slate-400">তদন্ত ও আইনি পদক্ষেপ নির্ধারণ:</div>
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
                  শোকজ / লিগ্যাল নোটিশ
                </button>
                <button
                  onClick={() => handleStatusChange(activeInspectorDossier.id, 'ACTION_TAKEN')}
                  className="py-2 px-3 rounded-xl bg-rose-600 hover:bg-rose-500 text-white text-xs font-bold transition-all text-center shadow-md shadow-rose-600/30"
                >
                  {activeInspectorDossier.complaint_category === 'FALSE_CASE_OPPRESSION'
                    ? 'লিগ্যাল অ্যাকশন অনুমোদন'
                    : 'স্থায়ী বহিষ্কার আদেশ'}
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

      {/* Fullscreen Lightbox for Photo Evidence */}
      {lightboxImage && (
        <div
          onClick={() => setLightboxImage(null)}
          className="fixed inset-0 z-[60] bg-black/95 flex flex-col items-center justify-center p-6"
        >
          <button
            onClick={() => setLightboxImage(null)}
            className="absolute top-5 right-5 p-2 rounded-full bg-slate-800 text-white hover:bg-slate-700"
          >
            <X className="w-5 h-5" />
          </button>
          <img
            src={lightboxImage.url}
            alt={lightboxImage.name}
            className="max-w-full max-h-[82vh] rounded-2xl border border-slate-700 shadow-2xl object-contain"
          />
          <p className="text-xs text-slate-300 font-bold mt-3">{lightboxImage.name}</p>
        </div>
      )}
    </div>
  );
};
