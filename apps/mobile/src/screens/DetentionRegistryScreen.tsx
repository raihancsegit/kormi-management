import React, { useState, useEffect, useCallback, useMemo } from 'react';
import {
  StyleSheet,
  Text,
  View,
  TouchableOpacity,
  ScrollView,
  TextInput,
  Modal,
  Alert,
  Linking,
  Share,
  KeyboardAvoidingView,
  Platform,
  SafeAreaView,
  Image,
} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import {
  CadreUser,
  DetentionDocument,
  DetentionRecord,
  DetentionStatus,
  DossierSectorCategory,
  KormiSubmissionStat,
  MobileMediaDossierEntry,
} from '../types';
import { mobileApi, ROLE_RANK } from '../config/api';
import { BdAddressPicker } from '../components/BdAddressPicker';
import { PaginationControls } from '../components/PaginationControls';
import { pickPhotoFromGalleryDetailed, takePhotoWithCameraDetailed } from '../utils/deviceHardware';
import { adaptStylesForTheme, useTheme } from '../context/ThemeContext';

interface DetentionRegistryScreenProps {
  currentUser: CadreUser;
}

const STATUS_LABEL: Record<DetentionStatus, { text: string; color: string }> = {
  ON_REMAND: { text: '🚨 রিমান্ডে (জরুরি)', color: '#e11d48' },
  RE_ARRESTED_AT_GATE: { text: '🔴 জেলগেট পুনঃগ্রেপ্তার', color: '#dc2626' },
  IN_JAIL: { text: '🏛️ কারাগারে বন্দি', color: '#d97706' },
  IN_CUSTODY_THANA: { text: '🚔 থানা/ডিবি হেফাজতে', color: '#ea580c' },
  MISSING_UNTRACED: { text: '⚠️ নিখোঁজ / সন্ধানহীন', color: '#9333ea' },
  BAIL_GRANTED_RELEASED: { text: '✅ জামিনে মুক্ত', color: '#059669' },
  INJURED_MOVEMENT: { text: '🩹 আন্দোলনে আহত', color: '#ea580c' },
  MARTYR_DECEASED: { text: '🕊️ শহীদ / নিহত', color: '#be123c' },
};

export const DetentionRegistryScreen: React.FC<DetentionRegistryScreenProps> = ({
  currentUser,
}) => {
  const theme = useTheme();
  const isLight = theme.isLight;
  const styles = useMemo(() => adaptStylesForTheme(baseStyles, isLight), [isLight]);

  const myRank = ROLE_RANK[currentUser.role] ?? 1;
  const isLeaderOrAdmin = myRank >= 2;
  const [activeTab, setActiveTab] = useState<'detentions' | 'martyrs' | 'media' | 'stats'>('detentions');
  const [records, setRecords] = useState<DetentionRecord[]>([]);
  const [martyrRecords, setMartyrRecords] = useState<DetentionRecord[]>([]);
  const [martyrDistrict, setMartyrDistrict] = useState<string>('ALL');
  const [martyrUpazila, setMartyrUpazila] = useState<string>('ALL');
  const [martyrSearchQ, setMartyrSearchQ] = useState<string>('');
  const [mediaDossiers, setMediaDossiers] = useState<MobileMediaDossierEntry[]>([]);
  const [kormiLeaderboard, setKormiLeaderboard] = useState<KormiSubmissionStat[]>([]);

  // Media Dossier Modal State
  const [showMediaModal, setShowMediaModal] = useState(false);
  const [mediaPlatform, setMediaPlatform] = useState<'FACEBOOK' | 'INSTAGRAM' | 'YOUTUBE' | 'TIKTOK'>('FACEBOOK');
  const [mediaSector, setMediaSector] = useState<DossierSectorCategory>('CIVILIAN_POLITICAL');
  const [mediaPostingUnit, setMediaPostingUnit] = useState('');
  const [mediaSourceName, setMediaSourceName] = useState('');
  const [mediaSpeakerName, setMediaSpeakerName] = useState('');
  const [mediaIdentity, setMediaIdentity] = useState('');
  const [mediaUnion, setMediaUnion] = useState(currentUser.union_name_bn || '');
  const [mediaVillage, setMediaVillage] = useState(currentUser.village_name_bn || '');
  const [mediaPostUrl, setMediaPostUrl] = useState('');
  const [mediaExcerpt, setMediaExcerpt] = useState('');
  const [mediaScreenshot, setMediaScreenshot] = useState('');
  const [submittingMedia, setSubmittingMedia] = useState(false);

  // Append Evidence & Profile View Modal (Mobile)
  const [appendTarget, setAppendTarget] = useState<MobileMediaDossierEntry | null>(null);
  const [appendExcerpt, setAppendExcerpt] = useState('');
  const [appendUrl, setAppendUrl] = useState('');
  const [appendScreenshot, setAppendScreenshot] = useState('');
  const [appendingEv, setAppendingEv] = useState(false);
  const [viewProfileItem, setViewProfileItem] = useState<MobileMediaDossierEntry | null>(null);
  const [panicDisguise, setPanicDisguise] = useState(false);
  const [summary, setSummary] = useState({
    total_records: 0,
    my_submissions: 0,
    currently_in_jail: 0,
    on_remand: 0,
    repeat_detainees: 0,
    upcoming_hearings_7d: 0,
    total_legal_fund_bdt: 0,
    martyrs_count: 0,
  });
  const [filterMode, setFilterMode] = useState<'ALL' | 'MARTYR' | 'MINE' | 'REPEAT' | 'REMAND' | 'JAIL' | 'BAIL'>('ALL');
  const [searchQ, setSearchQ] = useState('');
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [page, setPage] = useState(1);
  const PAGE_SIZE = 6;

  useEffect(() => {
    setPage(1);
  }, [filterMode, searchQ]);

  // Report New Arrest Modal (2-Step Easy Wizard for Grassroots Kormis)
  const [showCreate, setShowCreate] = useState(false);
  const [createStep, setCreateStep] = useState<1 | 2>(1);
  const [showGeoPicker, setShowGeoPicker] = useState(false);
  const [fullName, setFullName] = useState('');
  const [designation, setDesignation] = useState('তৃণমূল কর্মী');
  const [geo, setGeo] = useState({
    division: currentUser.division_name_bn || 'ঢাকা',
    district: currentUser.district_name_bn || 'ঢাকা',
    upazila: currentUser.upazila_name_bn || 'সাভার',
    union: currentUser.union_name_bn || '',
    village: currentUser.village_name_bn || '',
  });
  const [status, setStatus] = useState<DetentionStatus>('IN_JAIL');
  const [thana, setThana] = useState('');
  const [firNo, setFirNo] = useState('');
  const [jailName, setJailName] = useState('');
  const [hearingDate, setHearingDate] = useState('');
  const [lawyerName, setLawyerName] = useState('');
  const [familyPhone, setFamilyPhone] = useState('');
  const [notes, setNotes] = useState('');

  // Repeat-Arrest Episode Modal
  const [reArrestTarget, setReArrestTarget] = useState<DetentionRecord | null>(null);
  const [epThana, setEpThana] = useState('');
  const [epLocation, setEpLocation] = useState('');
  const [epFir, setEpFir] = useState('');
  const [epJail, setEpJail] = useState('');
  const [epStatus, setEpStatus] = useState<DetentionStatus>('RE_ARRESTED_AT_GATE');
  const [epNotes, setEpNotes] = useState('');
  const [uploadingDocFor, setUploadingDocFor] = useState<string | null>(null);
  const [selectedDocType, setSelectedDocType] = useState<DetentionDocument['doc_type']>('FIR');

  const handleUploadVaultDoc = async (rec: DetentionRecord, useCamera: boolean) => {
    setUploadingDocFor(rec.id);
    try {
      const outcome = useCamera
        ? await takePhotoWithCameraDetailed()
        : await pickPhotoFromGalleryDetailed();
      if (outcome.status !== 'ok') return;
      const docLabels: Record<DetentionDocument['doc_type'], string> = {
        FIR: 'FIR / এজাহার কপি',
        BAIL_ORDER: 'জামিন আদেশনামা',
        CHARGESHEET: 'চার্জশিট কপি',
        MEDICAL: 'মেডিকেল রিপোর্ট',
        OTHER: 'অন্যান্য আইনি নথি',
      };
      const res = await mobileApi.uploadDetentionDocument(rec.id, {
        doc_type: selectedDocType,
        title_bn: `${docLabels[selectedDocType]} (${new Date().toLocaleDateString('bn-BD')})`,
        mime_type: 'image/jpeg',
        file_data_url: outcome.photo.uri,
        uploaded_by_id: currentUser.id,
        uploaded_by_name: currentUser.full_name,
      });
      if (res.doc) {
        Alert.alert('🔐 এনক্রিপ্টেড ভল্টে সংরক্ষিত', `${docLabels[selectedDocType]} সফলভাবে আপলোড হয়েছে।`);
        loadData();
      } else {
        Alert.alert('আপলোড ব্যর্থ', res.error || 'নথি আপলোড করা যায়নি।');
      }
    } finally {
      setUploadingDocFor(null);
    }
  };

  const loadData = useCallback(async () => {
    const res = await mobileApi.getDetentions({
      requesterId: currentUser.id,
      status:
        filterMode === 'MARTYR'
          ? 'MARTYR_DECEASED'
          : filterMode === 'REMAND'
            ? 'ON_REMAND'
            : filterMode === 'JAIL'
              ? 'IN_JAIL'
              : filterMode === 'BAIL'
                ? 'BAIL_GRANTED_RELEASED'
                : 'ALL',
      repeatOnly: filterMode === 'REPEAT',
      mineOnly: filterMode === 'MINE',
      query: searchQ,
    });
    if (res.items.length > 0) {
      setRecords(res.items);
      setSummary({ ...res.summary, martyrs_count: res.summary.martyrs_count ?? 0 });
      AsyncStorage.setItem(`detention_cache_${currentUser.id}`, JSON.stringify(res.items)).catch(() => {});
    } else {
      try {
        const cached = await AsyncStorage.getItem(`detention_cache_${currentUser.id}`);
        if (cached && filterMode === 'ALL' && !searchQ) setRecords(JSON.parse(cached));
      } catch {}
    }
    if (res.kormi_leaderboard) setKormiLeaderboard(res.kormi_leaderboard);

    const martyrRes = await mobileApi.getDetentions({
      requesterId: currentUser.id,
      status: 'MARTYR_DECEASED',
    });
    if (martyrRes.items && martyrRes.items.length > 0) {
      setMartyrRecords(martyrRes.items);
      AsyncStorage.setItem(`martyr_cache_${currentUser.id}`, JSON.stringify(martyrRes.items)).catch(() => {});
    } else {
      try {
        const cachedM = await AsyncStorage.getItem(`martyr_cache_${currentUser.id}`);
        if (cachedM) setMartyrRecords(JSON.parse(cachedM));
      } catch {}
    }

    const mRes = await mobileApi.getMediaDossiers(currentUser.id);
    setMediaDossiers(mRes.items);
    if (mRes.kormi_leaderboard && mRes.kormi_leaderboard.length > 0) {
      setKormiLeaderboard(mRes.kormi_leaderboard);
    }
  }, [currentUser.id, filterMode, searchQ]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleCreate = async () => {
    if (!fullName.trim() || !thana.trim()) {
      Alert.alert('তথ্য দিন', 'ভুক্তভোগী কর্মীর নাম ও থানা/সংস্থার নাম আবশ্যক।');
      return;
    }
    const res = await mobileApi.createDetention({
      full_name: fullName.trim(),
      designation_bn: designation.trim() || 'দলীয় কর্মী',
      wing: currentUser.wing || 'AWAMI_LEAGUE',
      division_name_bn: geo.division,
      district_name_bn: geo.district,
      upazila_name_bn: geo.upazila,
      union_name_bn: geo.union,
      village_name_bn: geo.village,
      current_status: status,
      thana_or_agency_bn: thana.trim(),
      case_fir_no: firNo.trim() || 'মামলা নং অপেক্ষমাণ',
      jail_name_bn: jailName.trim(),
      next_hearing_date: hearingDate.trim() || undefined,
      assigned_lawyer_bn: lawyerName.trim(),
      family_contact_phone: familyPhone.trim(),
      notes_bn: notes.trim(),
      reported_by_id: currentUser.id,
      reported_by_name: currentUser.full_name,
    });
    if (res.item) {
      setShowCreate(false);
      setFullName('');
      setThana('');
      setFirNo('');
      setJailName('');
      setHearingDate('');
      setLawyerName('');
      setFamilyPhone('');
      setNotes('');
      setExpandedId(res.item.id);
      setFilterMode('MINE');
      setCreateStep(1);
      setShowGeoPicker(false);
      Alert.alert(
        '✅ সুরক্ষিত রেকর্ডে যুক্ত হয়েছে',
        `${res.item.full_name}-এর গ্রেপ্তার তথ্য আপনার "আমার জমা দেওয়া" তালিকায় যুক্ত হয়েছে এবং উর্ধ্বতন নেতা ও কেন্দ্রীয় লিগ্যাল সেলে পাঠানো হয়েছে।`
      );
      loadData();
    } else {
      Alert.alert('ব্যর্থ', res.error || 'তথ্য পাঠানো যায়নি।');
    }
  };

  const handleAddReArrest = async () => {
    if (!reArrestTarget || !epThana.trim()) {
      Alert.alert('তথ্য দিন', 'পুনঃগ্রেপ্তারকারী থানা/সংস্থার নাম লিখুন।');
      return;
    }
    const res = await mobileApi.addDetentionEpisode(reArrestTarget.id, {
      arrested_at: new Date().toISOString().split('T')[0],
      arrest_location_bn: epLocation.trim() || 'জেলগেট / পুনঃগ্রেপ্তার',
      thana_or_agency_bn: epThana.trim(),
      case_fir_no: epFir.trim() || 'নতুন মামলা / শ্যোন অ্যারেস্ট',
      jail_name_bn: epJail.trim() || reArrestTarget.current_jail_bn,
      bail_status: 'LOWER_COURT_PENDING',
      was_jailgate_rearrest: epStatus === 'RE_ARRESTED_AT_GATE',
      notes_bn: epNotes.trim(),
      current_status: epStatus,
      actor_id: currentUser.id,
    });
    if (res.item) {
      setReArrestTarget(null);
      setEpThana('');
      setEpLocation('');
      setEpFir('');
      setEpNotes('');
      Alert.alert(
        `🔴 ${res.item.arrest_count}ম বার পুনঃগ্রেপ্তার যুক্ত!`,
        `${res.item.full_name}-এর পুনঃগ্রেপ্তার টাইমলাইনে যুক্ত হয়েছে এবং কেন্দ্রীয় লিগ্যাল সেলে জরুরি লাল অ্যালার্ট পাঠানো হয়েছে।`
      );
      loadData();
    } else {
      Alert.alert('ব্যর্থ', res.error || 'যোগ করা যায়নি।');
    }
  };

  const handlePickMediaScreenshot = async () => {
    const outcome = await pickPhotoFromGalleryDetailed();
    if (outcome.status === 'ok') {
      setMediaScreenshot(outcome.photo.uri);
    } else {
      Alert.alert('ছবি নির্বাচন', 'গ্যালারি থেকে স্ক্রিনশট নির্বাচন করা যায়নি।');
    }
  };

  const handleSubmitMediaDossier = async () => {
    if (!mediaSourceName.trim() || !mediaExcerpt.trim()) {
      Alert.alert('তথ্য দিন', 'পেজ/আইডির নাম এবং কী বলেছেন তার বিবরণ লিখুন।');
      return;
    }
    setSubmittingMedia(true);
    try {
      const res = await mobileApi.submitMediaDossier({
        logged_by_id: currentUser.id,
        logged_by_name: currentUser.full_name,
        platform: mediaPlatform,
        source_name: mediaSourceName.trim(),
        speaker_name: mediaSpeakerName.trim() || undefined,
        speaker_identity_bn: mediaIdentity.trim() || undefined,
        sector_category: mediaSector,
        posting_unit_bn: mediaPostingUnit.trim() || undefined,
        post_url: mediaPostUrl.trim(),
        title_or_excerpt: mediaExcerpt.trim(),
        screenshot_data_url: mediaScreenshot || undefined,
        division_name_bn: currentUser.division_name_bn,
        district_name_bn: currentUser.district_name_bn,
        upazila_name_bn: currentUser.upazila_name_bn,
        union_name_bn: mediaUnion.trim() || undefined,
        village_name_bn: mediaVillage.trim() || undefined,
      });
      if (res.item) {
        setShowMediaModal(false);
        setMediaSourceName('');
        setMediaSpeakerName('');
        setMediaIdentity('');
        setMediaSector('CIVILIAN_POLITICAL');
        setMediaPostingUnit('');
        setMediaPostUrl('');
        setMediaExcerpt('');
        setMediaScreenshot('');
        Alert.alert('✅ সংরক্ষিত হয়েছে', 'অপপ্রচার ও স্ক্রিনশট প্রমাণ আর্কাইভে জমা হয়েছে।');
        loadData();
      } else {
        Alert.alert('ব্যর্থ', res.error || 'জমা দেওয়া যায়নি।');
      }
    } finally {
      setSubmittingMedia(false);
    }
  };

  const handlePickAppendScreenshot = async () => {
    const outcome = await pickPhotoFromGalleryDetailed();
    if (outcome.status === 'ok') {
      setAppendScreenshot(outcome.photo.uri);
    } else {
      Alert.alert('ছবি নির্বাচন', 'গ্যালারি থেকে স্ক্রিনশট নির্বাচন করা যায়নি।');
    }
  };

  const handleAppendEvidenceMobile = async () => {
    if (!appendTarget || (!appendExcerpt.trim() && !appendScreenshot)) {
      Alert.alert('তথ্য দিন', 'অতিরিক্ত বিবরণ অথবা স্ক্রিনশট দিন।');
      return;
    }
    setAppendingEv(true);
    try {
      const res = await mobileApi.addMediaDossierEvidence(appendTarget.id, {
        platform: appendTarget.platform,
        post_url: appendUrl.trim() || undefined,
        excerpt: appendExcerpt.trim() || 'অতিরিক্ত স্ক্রিনশট প্রমাণ',
        screenshot_data_url: appendScreenshot || undefined,
        added_by_id: currentUser.id,
        added_by_name: currentUser.full_name,
      });
      if (res.item) {
        setAppendTarget(null);
        setAppendExcerpt('');
        setAppendUrl('');
        setAppendScreenshot('');
        Alert.alert('✅ যুক্ত হয়েছে', 'নতুন প্রমাণ ও স্ক্রিনশট প্রোফাইলে সংযুক্ত হয়েছে।');
        loadData();
      } else {
        Alert.alert('ব্যর্থ', res.error || 'যোগ করা যায়নি।');
      }
    } finally {
      setAppendingEv(false);
    }
  };

  const handleShareLawyerBrief = async (rec: DetentionRecord) => {
    const latest = rec.episodes[rec.episodes.length - 1];
    await Share.share({
      message: `⚖️ আইনি সহায়তা সংক্ষিপ্তসার\nনাম: ${rec.full_name} (${rec.designation_bn})\nইউনিট: ${rec.unit_name_bn}\nমোট গ্রেপ্তার: ${rec.arrest_count} বার\nবর্তমান অবস্থা: ${STATUS_LABEL[rec.current_status].text}\nকারাগার/থানা: ${rec.current_jail_bn || latest?.thana_or_agency_bn || ''}\nমামলা: ${latest?.case_fir_no || ''}\nপরবর্তী হাজিরা: ${rec.next_hearing_date || 'নির্ধারিত হয়নি'}`,
    });
  };

  if (panicDisguise) {
    return (
      <SafeAreaView style={{ flex: 1, backgroundColor: '#ffffff', padding: 20, justifyContent: 'space-between' }}>
        <View style={{ gap: 12 }}>
          <Text style={{ fontSize: 20, fontWeight: '800', color: '#0f172a' }}>📝 দৈনিক বাজার ও হিসাব নোট</Text>
          <View style={{ padding: 14, borderRadius: 12, backgroundColor: '#f1f5f9', gap: 6 }}>
            <Text style={{ fontSize: 14, color: '#334155' }}>• চাল ৫ কেজি — ৩৫০ টাকা</Text>
            <Text style={{ fontSize: 14, color: '#334155' }}>• তেল ২ লিটার — ৩৪০ টাকা</Text>
            <Text style={{ fontSize: 14, color: '#334155' }}>• সবজি ও মসলা — ২৬০ টাকা</Text>
            <Text style={{ fontSize: 14, fontWeight: '800', color: '#0f172a', marginTop: 6 }}>মোট: ৯৫০ টাকা</Text>
          </View>
        </View>
        <TouchableOpacity
          onLongPress={() => setPanicDisguise(false)}
          onPress={() => setPanicDisguise(false)}
          style={{ padding: 14, borderRadius: 12, backgroundColor: '#e2e8f0', alignItems: 'center' }}
        >
          <Text style={{ fontSize: 12, fontWeight: '700', color: '#475569' }}>নোট রিফ্রেশ করুন</Text>
        </TouchableOpacity>
      </SafeAreaView>
    );
  }

  return (
    <View style={styles.container}>
      {/* Strict Privacy Scope Header + 1-Tap Panic Disguise Lock */}
      <View style={[styles.securityStrip, { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 8 }]}>
        <Text style={[styles.securityStripText, { flex: 1 }]}>
          🔐 গোপনীয় রেজিস্ট্রি —{' '}
          {myRank >= 7
            ? 'সারাদেশ (কেন্দ্রীয় সেল)'
            : myRank >= 2
              ? 'আপনার অনুমোদিত এলাকা'
              : 'শুধু আপনার নিজের রিপোর্ট'}
        </Text>
        <TouchableOpacity
          onPress={() => setPanicDisguise(true)}
          style={{ backgroundColor: '#f59e0b', paddingHorizontal: 10, paddingVertical: 5, borderRadius: 8 }}
        >
          <Text style={{ color: '#0f172a', fontSize: 10, fontWeight: '900' }}>🛡️ সেফ লক</Text>
        </TouchableOpacity>
      </View>

      {/* Top Sub-Tabs: Prisoners | Martyrs | Social Media Dossier | Leader Stats */}
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={{ gap: 6, paddingHorizontal: 14, paddingTop: 10, paddingBottom: 2 }}
      >
        <TouchableOpacity
          onPress={() => setActiveTab('detentions')}
          style={{
            paddingHorizontal: 12,
            paddingVertical: 9,
            borderRadius: 10,
            backgroundColor: activeTab === 'detentions' ? '#e11d48' : '#1e293b',
            alignItems: 'center',
          }}
        >
          <Text style={{ color: '#fff', fontSize: 11, fontWeight: '800' }}>🏛️ কারাবন্দি</Text>
        </TouchableOpacity>
        <TouchableOpacity
          onPress={() => setActiveTab('martyrs')}
          style={{
            paddingHorizontal: 12,
            paddingVertical: 9,
            borderRadius: 10,
            backgroundColor: activeTab === 'martyrs' ? '#be123c' : '#1e293b',
            alignItems: 'center',
          }}
        >
          <Text style={{ color: '#fff', fontSize: 11, fontWeight: '800' }}>
            🕊️ শহীদ তালিকা ({martyrRecords.length})
          </Text>
        </TouchableOpacity>
        <TouchableOpacity
          onPress={() => setActiveTab('media')}
          style={{
            paddingHorizontal: 12,
            paddingVertical: 9,
            borderRadius: 10,
            backgroundColor: activeTab === 'media' ? '#e11d48' : '#1e293b',
            alignItems: 'center',
          }}
        >
          <Text style={{ color: '#fff', fontSize: 11, fontWeight: '800' }}>📸 অপপ্রচার ডসিয়ার</Text>
        </TouchableOpacity>
        {isLeaderOrAdmin && (
          <TouchableOpacity
            onPress={() => setActiveTab('stats')}
            style={{
              paddingHorizontal: 12,
              paddingVertical: 9,
              borderRadius: 10,
              backgroundColor: activeTab === 'stats' ? '#f59e0b' : '#1e293b',
              alignItems: 'center',
            }}
          >
            <Text style={{ color: activeTab === 'stats' ? '#0f172a' : '#fff', fontSize: 11, fontWeight: '800' }}>
              📊 কর্মী হিসাব
            </Text>
          </TouchableOpacity>
        )}
      </ScrollView>

      {activeTab === 'martyrs' && (() => {
        const districtMap = new Map<string, number>();
        for (const r of martyrRecords) {
          const d = (r.district_name_bn || 'অন্যান্য').trim();
          districtMap.set(d, (districtMap.get(d) || 0) + 1);
        }
        const districtList = Array.from(districtMap.entries())
          .map(([district, count]) => ({ district, count }))
          .sort((a, b) => b.count - a.count);

        const upazilaSet = new Set<string>();
        for (const r of martyrRecords) {
          if (martyrDistrict !== 'ALL' && (r.district_name_bn || '').trim() !== martyrDistrict) continue;
          if (r.upazila_name_bn && r.upazila_name_bn.trim()) upazilaSet.add(r.upazila_name_bn.trim());
        }
        const upazilaList = Array.from(upazilaSet).sort();

        const q = martyrSearchQ.trim().toLowerCase();
        const filteredMartyrs = martyrRecords.filter((r) => {
          if (martyrDistrict !== 'ALL' && (r.district_name_bn || '').trim() !== martyrDistrict) return false;
          if (martyrUpazila !== 'ALL' && (r.upazila_name_bn || '').trim() !== martyrUpazila) return false;
          if (q) {
            const hay = [
              r.full_name,
              r.designation_bn,
              r.district_name_bn,
              r.upazila_name_bn,
              r.unit_name_bn,
              r.current_jail_bn,
              ...(r.episodes || []).map((e) => `${e.arrest_location_bn} ${e.notes_bn || ''}`),
            ]
              .filter(Boolean)
              .join(' ')
              .toLowerCase();
            if (!hay.includes(q)) return false;
          }
          return true;
        });

        return (
          <ScrollView contentContainerStyle={{ padding: 14, paddingBottom: 42, gap: 10 }}>
            <TouchableOpacity
              onPress={() => {
                setStatus('MARTYR_DECEASED');
                setShowCreate(true);
              }}
              style={[styles.reportCtaBtn, { backgroundColor: '#be123c' }]}
            >
              <Text style={styles.reportCtaBtnText}>
                ➕ নতুন শহীদ / নিহত কর্মীর তথ্য জমা দিন
              </Text>
            </TouchableOpacity>

            <View style={{ flexDirection: 'row', gap: 8 }}>
              <View style={[styles.kpiBox, { borderColor: 'rgba(244, 63, 94, 0.4)' }]}>
                <Text style={[styles.kpiNum, { color: '#fb7185' }]}>{martyrRecords.length}</Text>
                <Text style={styles.kpiLbl}>🕊️ মোট শহীদ/নিহত</Text>
              </View>
              <View style={[styles.kpiBox, { borderColor: 'rgba(245, 158, 11, 0.4)' }]}>
                <Text style={[styles.kpiNum, { color: '#fbbf24' }]}>{districtList.length}</Text>
                <Text style={styles.kpiLbl}>📍 জেলা-বিস্তৃতি</Text>
              </View>
              <View style={[styles.kpiBox, { borderColor: 'rgba(16, 185, 129, 0.4)' }]}>
                <Text style={[styles.kpiNum, { color: '#34d399' }]}>{filteredMartyrs.length}</Text>
                <Text style={styles.kpiLbl}>🔎 ফিল্টারকৃত</Text>
              </View>
            </View>

            <Text style={{ color: '#fda4af', fontSize: 11, fontWeight: '800', marginTop: 2 }}>
              জেলা অনুযায়ী ফিল্টার করুন:
            </Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 7 }}>
              <TouchableOpacity
                style={[styles.chip, martyrDistrict === 'ALL' && styles.chipActive]}
                onPress={() => {
                  setMartyrDistrict('ALL');
                  setMartyrUpazila('ALL');
                }}
              >
                <Text style={[styles.chipText, martyrDistrict === 'ALL' && styles.chipTextActive]}>
                  সব জেলা ({martyrRecords.length})
                </Text>
              </TouchableOpacity>
              {districtList.map((d) => (
                <TouchableOpacity
                  key={d.district}
                  style={[styles.chip, martyrDistrict === d.district && styles.chipActive]}
                  onPress={() => {
                    setMartyrDistrict(martyrDistrict === d.district ? 'ALL' : d.district);
                    setMartyrUpazila('ALL');
                  }}
                >
                  <Text style={[styles.chipText, martyrDistrict === d.district && styles.chipTextActive]}>
                    {d.district} ({d.count})
                  </Text>
                </TouchableOpacity>
              ))}
            </ScrollView>

            {upazilaList.length > 0 && (
              <>
                <Text style={{ color: '#94a3b8', fontSize: 11, fontWeight: '800' }}>
                  উপজেলা / থানা অনুযায়ী ফিল্টার:
                </Text>
                <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 7 }}>
                  <TouchableOpacity
                    style={[styles.chip, martyrUpazila === 'ALL' && styles.chipActive]}
                    onPress={() => setMartyrUpazila('ALL')}
                  >
                    <Text style={[styles.chipText, martyrUpazila === 'ALL' && styles.chipTextActive]}>
                      সব উপজেলা
                    </Text>
                  </TouchableOpacity>
                  {upazilaList.map((u) => (
                    <TouchableOpacity
                      key={u}
                      style={[styles.chip, martyrUpazila === u && styles.chipActive]}
                      onPress={() => setMartyrUpazila(martyrUpazila === u ? 'ALL' : u)}
                    >
                      <Text style={[styles.chipText, martyrUpazila === u && styles.chipTextActive]}>
                        {u}
                      </Text>
                    </TouchableOpacity>
                  ))}
                </ScrollView>
              </>
            )}

            <TextInput
              style={styles.input}
              placeholder="শহীদ/নিহতের নাম, পদবি, গ্রাম বা সূত্র খুঁজুন..."
              placeholderTextColor="#64748b"
              value={martyrSearchQ}
              onChangeText={setMartyrSearchQ}
            />

            {filteredMartyrs.length === 0 ? (
              <View style={[styles.card, { alignItems: 'center', paddingVertical: 20 }]}>
                <Text style={{ color: '#94a3b8', fontSize: 12 }}>নির্বাচিত জেলা/উপজেলায় কোনো রেকর্ড পাওয়া যায়নি।</Text>
              </View>
            ) : (
              filteredMartyrs.map((rec) => {
                const ep = rec.episodes?.[0];
                return (
                  <View key={rec.id} style={[styles.card, { borderColor: 'rgba(244, 63, 94, 0.35)' }]}>
                    <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', gap: 10 }}>
                      {rec.photo_url ? (
                        <Image
                          source={{ uri: rec.photo_url }}
                          style={{ width: 46, height: 46, borderRadius: 10, borderWidth: 1, borderColor: '#f43f5e' }}
                        />
                      ) : (
                        <View
                          style={{
                            width: 46,
                            height: 46,
                            borderRadius: 10,
                            backgroundColor: 'rgba(190, 18, 60, 0.25)',
                            borderWidth: 1,
                            borderColor: 'rgba(244, 63, 94, 0.45)',
                            alignItems: 'center',
                            justifyContent: 'center',
                          }}
                        >
                          <Text style={{ fontSize: 20 }}>🕊️</Text>
                        </View>
                      )}
                      <View style={{ flex: 1 }}>
                        <Text style={{ color: isLight ? '#0f172a' : '#f8fafc', fontSize: 14, fontWeight: '900' }}>
                          {rec.full_name}
                        </Text>
                        <Text style={{ color: isLight ? '#475569' : '#94a3b8', fontSize: 11, marginTop: 2 }}>
                          {rec.designation_bn || 'দলীয় কর্মী'}
                          {rec.father_name_bn ? ` • পিতা: ${rec.father_name_bn}` : ''} • {rec.unit_name_bn || rec.district_name_bn}
                        </Text>
                      </View>
                      <View style={{ backgroundColor: '#be123c', paddingHorizontal: 8, paddingVertical: 3, borderRadius: 999 }}>
                        <Text style={{ color: '#fff', fontSize: 10, fontWeight: '900' }}>🕊️ শহীদ / নিহত</Text>
                      </View>
                    </View>
                    {ep?.arrested_at && (
                      <Text style={{ color: '#fbbf24', fontSize: 11, fontWeight: '700', marginTop: 6 }}>
                        📅 তারিখ: {ep.arrested_at}
                      </Text>
                    )}
                    {(rec.current_jail_bn || ep?.arrest_location_bn) && (
                      <Text style={{ color: '#38bdf8', fontSize: 11, marginTop: 3 }}>
                        📍 স্থান/হাসপাতাল: {rec.current_jail_bn || ep?.arrest_location_bn}
                      </Text>
                    )}
                    {ep?.notes_bn ? (
                      <Text style={{ color: isLight ? '#334155' : '#cbd5e1', fontSize: 11, marginTop: 6, lineHeight: 17 }}>
                        {ep.notes_bn}
                      </Text>
                    ) : null}
                    <View style={{ flexDirection: 'row', gap: 8, marginTop: 8 }}>
                      {rec.news_url ? (
                        <TouchableOpacity
                          onPress={() => Linking.openURL(rec.news_url!)}
                          style={{
                            paddingHorizontal: 10,
                            paddingVertical: 6,
                            borderRadius: 8,
                            backgroundColor: '#0e7490',
                          }}
                        >
                          <Text style={{ color: '#fff', fontSize: 11, fontWeight: '800' }}>📰 সংবাদ সূত্র</Text>
                        </TouchableOpacity>
                      ) : null}
                      <TouchableOpacity
                        onPress={() => {
                          const msg = [
                            `🕊️ বিনম্র শ্রদ্ধাঞ্জলি — শহীদ / নিহত নেতা-কর্মী`,
                            `নাম: ${rec.full_name}`,
                            `পদবি: ${rec.designation_bn || 'দলীয় কর্মী'}`,
                            `এলাকা: ${rec.unit_name_bn || rec.district_name_bn}`,
                            ep?.arrested_at ? `তারিখ: ${ep.arrested_at}` : '',
                            rec.current_jail_bn || ep?.arrest_location_bn
                              ? `স্থান/হাসপাতাল: ${rec.current_jail_bn || ep?.arrest_location_bn}`
                              : '',
                            ep?.notes_bn ? `বিবরণ: ${ep.notes_bn}` : '',
                          ]
                            .filter(Boolean)
                            .join('\n');
                          Share.share({ message: msg });
                        }}
                        style={{
                          paddingHorizontal: 10,
                          paddingVertical: 6,
                          borderRadius: 8,
                          backgroundColor: '#1e293b',
                        }}
                      >
                        <Text style={{ color: '#f8fafc', fontSize: 11, fontWeight: '800' }}>📤 শেয়ার করুন</Text>
                      </TouchableOpacity>
                    </View>
                  </View>
                );
              })
            )}
          </ScrollView>
        );
      })()}

      {activeTab === 'media' && (
        <ScrollView contentContainerStyle={{ padding: 14, paddingBottom: 42, gap: 12 }}>
          <TouchableOpacity
            onPress={() => setShowMediaModal(true)}
            style={{
              backgroundColor: '#e11d48',
              paddingVertical: 13,
              borderRadius: 12,
              alignItems: 'center',
            }}
          >
            <Text style={{ color: '#fff', fontSize: 13, fontWeight: '900' }}>
              + Facebook / Instagram অপপ্রচার ও স্ক্রিনশট জমা দিন
            </Text>
          </TouchableOpacity>

          {mediaDossiers.length === 0 ? (
            <View style={{ padding: 24, alignItems: 'center' }}>
              <Text style={{ color: '#94a3b8', fontSize: 12, fontWeight: '700' }}>
                এখনও কোনো সোশ্যাল মিডিয়া ডসিয়ার জমা হয়নি।
              </Text>
            </View>
          ) : (
            mediaDossiers.map((m) => (
              <View
                key={m.id}
                style={{
                  backgroundColor: '#0f172a',
                  borderColor: '#1e293b',
                  borderWidth: 1,
                  borderRadius: 14,
                  padding: 12,
                  gap: 6,
                }}
              >
                <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
                  <Text style={{ color: '#38bdf8', fontSize: 11, fontWeight: '800' }}>
                    {m.platform} • {m.source_name}
                  </Text>
                  <Text style={{ color: '#94a3b8', fontSize: 10 }}>{m.date_iso}</Text>
                </View>
                {m.speaker_name ? (
                  <Text style={{ color: '#fda4af', fontSize: 12, fontWeight: '800' }}>
                    👤 বক্তা: {m.speaker_name} {m.speaker_identity_bn ? `(${m.speaker_identity_bn})` : ''}
                  </Text>
                ) : null}
                {m.sector_category && m.sector_category !== 'CIVILIAN_POLITICAL' ? (
                  <Text style={{ color: '#fbbf24', fontSize: 11, fontWeight: '800' }}>
                    🛡️ সেক্টর: {m.sector_category} {m.posting_unit_bn ? `• ${m.posting_unit_bn}` : ''}
                  </Text>
                ) : null}
                {(m.village_name_bn || m.union_name_bn || m.upazila_name_bn || m.district_name_bn) ? (
                  <Text style={{ color: '#94a3b8', fontSize: 10.5 }}>
                    📍 {[m.village_name_bn, m.union_name_bn, m.upazila_name_bn, m.district_name_bn].filter(Boolean).join(', ')}
                  </Text>
                ) : null}
                <Text style={{ color: '#f8fafc', fontSize: 12, lineHeight: 18 }}>{m.title_or_excerpt}</Text>
                {m.screenshot_data_url ? (
                  <Image
                    source={{ uri: m.screenshot_data_url }}
                    style={{ width: '100%', height: 160, borderRadius: 10, marginTop: 4 }}
                    resizeMode="cover"
                  />
                ) : null}
                <View style={{ flexDirection: 'row', gap: 8, marginTop: 6 }}>
                  <TouchableOpacity
                    onPress={() => setViewProfileItem(m)}
                    style={{ flex: 1, backgroundColor: '#1e293b', paddingVertical: 8, borderRadius: 8, alignItems: 'center' }}
                  >
                    <Text style={{ color: '#38bdf8', fontSize: 11, fontWeight: '800' }}>
                      👤 প্রোফাইল ({m.evidences?.length || 1} প্রমাণ)
                    </Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    onPress={() => setAppendTarget(m)}
                    style={{ flex: 1, backgroundColor: '#be123c', paddingVertical: 8, borderRadius: 8, alignItems: 'center' }}
                  >
                    <Text style={{ color: '#fff', fontSize: 11, fontWeight: '800' }}>
                      + আরও স্ক্রিনশট/তথ্য
                    </Text>
                  </TouchableOpacity>
                </View>
                {m.post_url ? (
                  <TouchableOpacity onPress={() => Linking.openURL(m.post_url)}>
                    <Text style={{ color: '#fbbf24', fontSize: 11, fontWeight: '700' }}>🔗 পোস্ট লিংক দেখুন</Text>
                  </TouchableOpacity>
                ) : null}
              </View>
            ))
          )}
        </ScrollView>
      )}

      {activeTab === 'stats' && isLeaderOrAdmin && (
        <ScrollView contentContainerStyle={{ padding: 14, paddingBottom: 42, gap: 10 }}>
          <View style={{ padding: 12, borderRadius: 12, backgroundColor: '#1e293b' }}>
            <Text style={{ color: '#fbbf24', fontSize: 13, fontWeight: '900' }}>
              📊 কোন কর্মী কতটি জমা দিয়েছেন (শুধু নেতা ও অ্যাডমিন)
            </Text>
            <Text style={{ color: '#cbd5e1', fontSize: 11, marginTop: 2 }}>
              সাধারণ কর্মীরা এই তালিকা দেখতে পারবেন না।
            </Text>
          </View>
          {kormiLeaderboard.map((k, idx) => (
            <View
              key={k.user_id}
              style={{
                backgroundColor: '#0f172a',
                borderColor: '#334155',
                borderWidth: 1,
                borderRadius: 12,
                padding: 12,
                flexDirection: 'row',
                justifyContent: 'space-between',
                alignItems: 'center',
              }}
            >
              <View style={{ flex: 1 }}>
                <Text style={{ color: '#fff', fontSize: 13, fontWeight: '800' }}>
                  #{idx + 1} {k.full_name}
                </Text>
                <Text style={{ color: '#94a3b8', fontSize: 11 }}>
                  {k.upazila_name_bn || k.district_name_bn}
                </Text>
              </View>
              <View style={{ alignItems: 'flex-end' }}>
                <Text style={{ color: '#fbbf24', fontSize: 14, fontWeight: '900' }}>{k.total_count} টি</Text>
                <Text style={{ color: '#94a3b8', fontSize: 10 }}>
                  বন্দি/শহীদ: {k.detention_count} • মিডিয়া: {k.media_dossier_count}
                </Text>
              </View>
            </View>
          ))}
        </ScrollView>
      )}

      {activeTab === 'detentions' && (
        <ScrollView contentContainerStyle={{ padding: 14, paddingBottom: 42, gap: 12 }}>
          {/* KPI Summary Row */}
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
            <View style={[styles.kpiBox, { borderColor: '#f59e0b66' }]}>
              <Text style={styles.kpiNum}>{summary.currently_in_jail}</Text>
              <Text style={styles.kpiLbl}>🏛️ কারাগারে</Text>
            </View>
            <View style={[styles.kpiBox, { borderColor: '#e11d4866' }]}>
              <Text style={[styles.kpiNum, { color: '#e11d48' }]}>{summary.on_remand}</Text>
              <Text style={styles.kpiLbl}>🚨 রিমান্ডে</Text>
            </View>
            <View style={[styles.kpiBox, { borderColor: '#dc262666' }]}>
              <Text style={[styles.kpiNum, { color: '#dc2626' }]}>{summary.repeat_detainees}</Text>
              <Text style={styles.kpiLbl}>🔴 ২+ বার গ্রেপ্তার</Text>
            </View>
            <View style={[styles.kpiBox, { borderColor: '#0284c766' }]}>
              <Text style={[styles.kpiNum, { color: '#0284c7' }]}>{summary.upcoming_hearings_7d}</Text>
              <Text style={styles.kpiLbl}>📅 আসন্ন হাজিরা</Text>
            </View>
          </View>

          {/* Report New Arrest CTA */}
          <TouchableOpacity
            style={styles.reportCtaBtn}
            onPress={() => {
              setCreateStep(1);
              setShowGeoPicker(false);
              setShowCreate(true);
            }}
          >
            <Text style={styles.reportCtaBtnText}>
              ➕ নতুন গ্রেপ্তার / রিমান্ড / কারাবন্দি রিপোর্ট করুন
            </Text>
          </TouchableOpacity>

          {/* Filter Chips */}
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 7 }}>
            {(
              [
                { id: 'ALL', label: `সব (${summary.total_records})` },
                { id: 'MARTYR', label: `🕊️ শহীদ / নিহত (${summary.martyrs_count ?? 0})` },
                { id: 'MINE', label: `📝 আমার জমা দেওয়া (${summary.my_submissions})` },
                { id: 'REPEAT', label: `🔴 ২+ বার পুনঃগ্রেপ্তার (${summary.repeat_detainees})` },
                { id: 'REMAND', label: `🚨 রিমান্ডে (${summary.on_remand})` },
                { id: 'JAIL', label: `🏛️ জেলে (${summary.currently_in_jail})` },
                { id: 'BAIL', label: '✅ জামিনে মুক্ত' },
              ] as const
            ).map((f) => (
              <TouchableOpacity
                key={f.id}
                style={[styles.chip, filterMode === f.id && styles.chipActive]}
                onPress={() => setFilterMode(f.id)}
              >
                <Text style={[styles.chipText, filterMode === f.id && styles.chipTextActive]}>
                  {f.label}
                </Text>
              </TouchableOpacity>
            ))}
          </ScrollView>

          <TextInput
            style={styles.input}
            placeholder="কর্মীর নাম, থানা, কারাগার বা মামলা নং খুঁজুন..."
            placeholderTextColor="#64748b"
            value={searchQ}
            onChangeText={setSearchQ}
          />

          {records.length === 0 ? (
            <View style={styles.card}>
              <Text style={styles.subText}>
                আপনার অনুমোদিত সীমানায় এই ফিল্টারে কোনো কারাবন্দি রেকর্ড পাওয়া যায়নি। নতুন কেউ গ্রেপ্তার হলে উপরের লাল বাটনে চাপ দিয়ে রিপোর্ট করুন।
              </Text>
            </View>
          ) : (
            <>
              {records.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE).map((rec) => {
                const st = STATUS_LABEL[rec.current_status] || STATUS_LABEL.IN_JAIL;
                const isOpen = expandedId === rec.id;
                const latest = rec.episodes[rec.episodes.length - 1];
                return (
                  <View
                    key={rec.id}
                    style={[
                      styles.card,
                      (rec.arrest_count >= 2 || rec.current_status === 'ON_REMAND') && {
                        borderColor: '#e11d4866',
                        borderWidth: 1.5,
                      },
                    ]}
                  >
                    <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', gap: 8 }}>
                      <View style={{ flex: 1 }}>
                        <Text style={styles.nameText}>{rec.full_name}</Text>
                        <Text style={styles.subText}>
                          {rec.designation_bn} • 📍 {rec.unit_name_bn}
                        </Text>
                        <Text style={{ color: '#94a3b8', fontSize: 10, marginTop: 2 }}>
                          রিপোর্টকারী: {rec.reported_by_name}
                          {rec.reported_by_id === currentUser.id ? ' • ✅ আপনার জমাকৃত' : ''}
                        </Text>
                      </View>
                      <View
                        style={{
                          backgroundColor: rec.arrest_count >= 2 ? '#dc2626' : '#0f766e',
                          paddingHorizontal: 9,
                          paddingVertical: 4,
                          borderRadius: 99,
                        }}
                      >
                        <Text style={{ color: '#fff', fontSize: 10, fontWeight: '900' }}>
                          🔁 {rec.arrest_count} বার গ্রেপ্তার
                        </Text>
                      </View>
                    </View>

                    <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginTop: 8 }}>
                      <View style={{ backgroundColor: st.color, paddingHorizontal: 9, paddingVertical: 3, borderRadius: 8 }}>
                        <Text style={{ color: '#fff', fontSize: 10, fontWeight: '900' }}>{st.text}</Text>
                      </View>
                      {Boolean(rec.next_hearing_date) && (
                        <View style={styles.infoBadge}>
                          <Text style={styles.infoBadgeText}>📅 হাজিরা: {rec.next_hearing_date}</Text>
                        </View>
                      )}
                    </View>

                    <Text style={[styles.subText, { marginTop: 8 }]}>
                      🏛️ {rec.current_jail_bn || latest?.thana_or_agency_bn || 'অবস্থান প্রক্রিয়াধীন'}
                      {latest?.case_fir_no ? ` • 📄 ${latest.case_fir_no}` : ''}
                    </Text>

                    {Boolean(rec.assigned_lawyer_bn) && (
                      <TouchableOpacity
                        onPress={() => rec.lawyer_phone && Linking.openURL(`tel:${rec.lawyer_phone}`).catch(() => { })}
                        style={{ marginTop: 4 }}
                      >
                        <Text style={{ color: isLight ? '#047857' : '#34d399', fontSize: 11, fontWeight: '800' }}>
                          ⚖️ আইনজীবী: {rec.assigned_lawyer_bn} {rec.lawyer_phone ? `(${rec.lawyer_phone} 📞)` : ''}
                        </Text>
                      </TouchableOpacity>
                    )}

                    {/* Action Row */}
                    <View style={{ flexDirection: 'row', gap: 6, marginTop: 10 }}>
                      <TouchableOpacity
                        style={[styles.smallBtn, { backgroundColor: '#dc2626', flex: 1 }]}
                        onPress={() => {
                          setReArrestTarget(rec);
                          setEpJail(rec.current_jail_bn || '');
                        }}
                      >
                        <Text style={styles.smallBtnText}>🔴 + পুনঃগ্রেপ্তার</Text>
                      </TouchableOpacity>
                      <TouchableOpacity
                        style={[styles.smallBtn, { backgroundColor: '#006A4E', flex: 1 }]}
                        onPress={() => setExpandedId(isOpen ? null : rec.id)}
                      >
                        <Text style={styles.smallBtnText}>
                          {isOpen ? '▲ বন্ধ করুন' : `📜 টাইমলাইন (${rec.episodes.length})`}
                        </Text>
                      </TouchableOpacity>
                      <TouchableOpacity
                        style={[styles.smallBtn, { backgroundColor: '#0284c7', paddingHorizontal: 10 }]}
                        onPress={() => handleShareLawyerBrief(rec)}
                      >
                        <Text style={styles.smallBtnText}>📤</Text>
                      </TouchableOpacity>
                    </View>

                    {/* Expanded Repeat-Arrest Timeline */}
                    {isOpen && (
                      <View style={{ marginTop: 12, gap: 8 }}>
                        {rec.episodes.map((ep) => (
                          <View key={ep.episode_no} style={styles.episodeBox}>
                            <Text style={styles.episodeTitle}>
                              #{ep.episode_no}ম বার গ্রেপ্তার • {ep.arrested_at}{' '}
                              {ep.released_at ? `→ মুক্তি: ${ep.released_at}` : '(চলমান)'}
                            </Text>
                            <Text style={styles.subText}>
                              🚔 {ep.thana_or_agency_bn} • 📍 {ep.arrest_location_bn}
                            </Text>
                            <Text style={styles.subText}>
                              📄 মামলা: {ep.case_fir_no} {ep.sections_bn ? `(${ep.sections_bn})` : ''}
                            </Text>
                            {ep.was_jailgate_rearrest && (
                              <Text style={{ color: '#dc2626', fontSize: 10.5, fontWeight: '900', marginTop: 2 }}>
                                🔴 জেলগেট থেকে পুনঃগ্রেপ্তার / শ্যোন অ্যারেস্ট
                              </Text>
                            )}
                            {Boolean(ep.notes_bn) && (
                              <Text style={[styles.subText, { marginTop: 3 }]}>📝 {ep.notes_bn}</Text>
                            )}
                          </View>
                        ))}

                        {/* AES-256 Encrypted Legal Document Vault */}
                        <View style={[styles.episodeBox, { borderColor: '#0284c766' }]}>
                          <Text style={styles.episodeTitle}>
                            🔐 এনক্রিপ্টেড ডকুমেন্ট ভল্ট ({(rec.documents || []).length}টি নথি)
                          </Text>
                          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 5, marginVertical: 6 }}>
                            {(
                              [
                                { id: 'FIR', label: 'FIR / এজাহার' },
                                { id: 'BAIL_ORDER', label: 'জামিননামা' },
                                { id: 'CHARGESHEET', label: 'চার্জশিট' },
                                { id: 'MEDICAL', label: 'মেডিকেল' },
                              ] as const
                            ).map((dt) => (
                              <TouchableOpacity
                                key={dt.id}
                                onPress={() => setSelectedDocType(dt.id)}
                                style={[
                                  styles.chip,
                                  { paddingHorizontal: 8, paddingVertical: 4 },
                                  selectedDocType === dt.id && styles.chipActive,
                                ]}
                              >
                                <Text style={[styles.chipText, { fontSize: 10 }, selectedDocType === dt.id && styles.chipTextActive]}>
                                  {dt.label}
                                </Text>
                              </TouchableOpacity>
                            ))}
                          </ScrollView>
                          <View style={{ flexDirection: 'row', gap: 6 }}>
                            <TouchableOpacity
                              style={[styles.smallBtn, { flex: 1, backgroundColor: '#0284c7', opacity: uploadingDocFor === rec.id ? 0.6 : 1 }]}
                              disabled={uploadingDocFor === rec.id}
                              onPress={() => handleUploadVaultDoc(rec, true)}
                            >
                              <Text style={styles.smallBtnText}>
                                {uploadingDocFor === rec.id ? '⏳ আপলোড...' : '📸 ক্যামেরা ছবি'}
                              </Text>
                            </TouchableOpacity>
                            <TouchableOpacity
                              style={[styles.smallBtn, { flex: 1, backgroundColor: '#0f766e', opacity: uploadingDocFor === rec.id ? 0.6 : 1 }]}
                              disabled={uploadingDocFor === rec.id}
                              onPress={() => handleUploadVaultDoc(rec, false)}
                            >
                              <Text style={styles.smallBtnText}>🖼️ গ্যালারি নথি</Text>
                            </TouchableOpacity>
                          </View>
                          {(rec.documents || []).length > 0 && (
                            <View style={{ marginTop: 8, gap: 4 }}>
                              {(rec.documents || []).map((doc) => (
                                <View
                                  key={doc.id}
                                  style={{
                                    flexDirection: 'row',
                                    justifyContent: 'space-between',
                                    alignItems: 'center',
                                    paddingVertical: 4,
                                    borderTopWidth: 1,
                                    borderTopColor: isLight ? '#e2e8f0' : '#1e293b',
                                  }}
                                >
                                  <Text style={[styles.subText, { flex: 1, fontWeight: '700' }]} numberOfLines={1}>
                                    📄 {doc.title_bn}
                                  </Text>
                                  <Text style={{ color: '#10b981', fontSize: 9.5, fontWeight: '900' }}>AES-256 ✓</Text>
                                </View>
                              ))}
                            </View>
                          )}
                        </View>
                      </View>
                    )}
                  </View>
                );
              })}
              <PaginationControls
                currentPage={page}
                totalItems={records.length}
                pageSize={PAGE_SIZE}
                onPageChange={setPage}
                itemLabelBn="জন কারাবন্দি"
              />
            </>
          )}
        </ScrollView>
      )}

      {/* Media Opposition Dossier & Screenshot Modal */}
      <Modal visible={showMediaModal} animationType="slide" onRequestClose={() => setShowMediaModal(false)}>
        <SafeAreaView style={styles.container}>
          <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
            <View style={styles.modalHeader}>
              <Text style={styles.nameText}>📸 অপপ্রচার ও স্ক্রিনশট জমা দিন</Text>
              <TouchableOpacity onPress={() => setShowMediaModal(false)}>
                <Text style={{ color: '#f43f5e', fontWeight: '800', fontSize: 13 }}>বন্ধ করুন</Text>
              </TouchableOpacity>
            </View>
            <ScrollView contentContainerStyle={{ padding: 16, gap: 10 }}>
              <View style={{ flexDirection: 'row', gap: 6 }}>
                {(['FACEBOOK', 'INSTAGRAM', 'YOUTUBE', 'TIKTOK'] as const).map((pl) => (
                  <TouchableOpacity
                    key={pl}
                    onPress={() => setMediaPlatform(pl)}
                    style={{
                      flex: 1,
                      paddingVertical: 8,
                      borderRadius: 8,
                      backgroundColor: mediaPlatform === pl ? '#e11d48' : '#1e293b',
                      alignItems: 'center',
                    }}
                  >
                    <Text style={{ color: '#fff', fontSize: 10, fontWeight: '800' }}>{pl}</Text>
                  </TouchableOpacity>
                ))}
              </View>
              <Text style={{ color: '#fbbf24', fontSize: 11, fontWeight: '800' }}>কোন সেক্টর / বাহিনী? (চিহ্নিত করুন)</Text>
              <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
                {(
                  [
                    { id: 'CIVILIAN_POLITICAL', label: '🧑 সাধারণ/রাজনৈতিক' },
                    { id: 'POLICE', label: '👮 পুলিশ' },
                    { id: 'BGB', label: '🛡️ বিজিবি' },
                    { id: 'ARMY', label: '🪖 সেনাবাহিনী' },
                    { id: 'RAB_DB_INTEL', label: '🕵️ র‍্যাব/ডিবি' },
                    { id: 'GOVT_ADMIN', label: '🏛️ সরকারি কর্মকর্তা' },
                  ] as const
                ).map((sec) => (
                  <TouchableOpacity
                    key={sec.id}
                    onPress={() => setMediaSector(sec.id)}
                    style={{
                      paddingHorizontal: 10,
                      paddingVertical: 6,
                      borderRadius: 8,
                      backgroundColor: mediaSector === sec.id ? '#f59e0b' : '#1e293b',
                    }}
                  >
                    <Text style={{ color: mediaSector === sec.id ? '#0f172a' : '#fff', fontSize: 10.5, fontWeight: '800' }}>
                      {sec.label}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>
              <TextInput
                style={styles.input}
                placeholder="কর্মস্থল / থানা / ব্যাটালিয়ন / দপ্তর (যেমন: মিরপুর থানা, বিজিবি)"
                placeholderTextColor="#64748b"
                value={mediaPostingUnit}
                onChangeText={setMediaPostingUnit}
              />
              <TextInput
                style={styles.input}
                placeholder="পেজ / প্রোফাইল / আইডির নাম *"
                placeholderTextColor="#64748b"
                value={mediaSourceName}
                onChangeText={setMediaSourceName}
              />
              <TextInput
                style={styles.input}
                placeholder="যিনি দলের বিপক্ষে বলেছেন তার নাম"
                placeholderTextColor="#64748b"
                value={mediaSpeakerName}
                onChangeText={setMediaSpeakerName}
              />
              <TextInput
                style={styles.input}
                placeholder="পরিচয় / পেশা (যেমন: স্থানীয় নেতা, ব্যবসায়ী)"
                placeholderTextColor="#64748b"
                value={mediaIdentity}
                onChangeText={setMediaIdentity}
              />
              <View style={{ flexDirection: 'row', gap: 6 }}>
                <TextInput
                  style={[styles.input, { flex: 1 }]}
                  placeholder="ইউনিয়ন / ওয়ার্ড"
                  placeholderTextColor="#64748b"
                  value={mediaUnion}
                  onChangeText={setMediaUnion}
                />
                <TextInput
                  style={[styles.input, { flex: 1 }]}
                  placeholder="গ্রাম / মহল্লা"
                  placeholderTextColor="#64748b"
                  value={mediaVillage}
                  onChangeText={setMediaVillage}
                />
              </View>
              <TextInput
                style={styles.input}
                placeholder="Facebook / Instagram পোস্টের লিংক (ঐচ্ছিক)"
                placeholderTextColor="#64748b"
                value={mediaPostUrl}
                onChangeText={setMediaPostUrl}
              />
              <TextInput
                style={[styles.input, { minHeight: 80, textAlignVertical: 'top' }]}
                multiline
                placeholder="কী বলেছেন বা লিখেছেন তার বিবরণ *"
                placeholderTextColor="#64748b"
                value={mediaExcerpt}
                onChangeText={setMediaExcerpt}
              />
              <TouchableOpacity
                onPress={handlePickMediaScreenshot}
                style={{
                  backgroundColor: '#1e293b',
                  borderColor: '#f59e0b',
                  borderWidth: 1,
                  paddingVertical: 12,
                  borderRadius: 10,
                  alignItems: 'center',
                }}
              >
                <Text style={{ color: '#fbbf24', fontSize: 12, fontWeight: '800' }}>
                  {mediaScreenshot ? '✅ স্ক্রিনশট যুক্ত হয়েছে (পরিবর্তন করতে ট্যাপ করুন)' : '🖼️ গ্যালারি থেকে স্ক্রিনশট যুক্ত করুন'}
                </Text>
              </TouchableOpacity>
              {mediaScreenshot ? (
                <Image
                  source={{ uri: mediaScreenshot }}
                  style={{ width: '100%', height: 150, borderRadius: 10 }}
                  resizeMode="cover"
                />
              ) : null}
              <TouchableOpacity
                disabled={submittingMedia}
                onPress={handleSubmitMediaDossier}
                style={{
                  backgroundColor: '#059669',
                  paddingVertical: 14,
                  borderRadius: 12,
                  alignItems: 'center',
                  marginTop: 6,
                }}
              >
                <Text style={{ color: '#fff', fontSize: 13, fontWeight: '900' }}>
                  {submittingMedia ? 'সংরক্ষণ হচ্ছে...' : '✅ প্রমাণসহ জমা দিন'}
                </Text>
              </TouchableOpacity>
            </ScrollView>
          </KeyboardAvoidingView>
        </SafeAreaView>
      </Modal>

      {/* Append More Evidence Modal (Mobile) */}
      <Modal visible={appendTarget !== null} animationType="slide" onRequestClose={() => setAppendTarget(null)}>
        <SafeAreaView style={styles.container}>
          <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
            <View style={styles.modalHeader}>
              <Text style={styles.nameText}>+ আরও প্রমাণ/স্ক্রিনশট যোগ করুন</Text>
              <TouchableOpacity onPress={() => setAppendTarget(null)}>
                <Text style={{ color: '#f43f5e', fontWeight: '800', fontSize: 13 }}>বন্ধ করুন</Text>
              </TouchableOpacity>
            </View>
            <ScrollView contentContainerStyle={{ padding: 16, gap: 10 }}>
              <Text style={{ color: '#fbbf24', fontSize: 12, fontWeight: '800' }}>
                বক্তা: {appendTarget?.speaker_name || appendTarget?.source_name}
              </Text>
              <TextInput
                style={[styles.input, { minHeight: 80, textAlignVertical: 'top' }]}
                multiline
                placeholder="নতুন কী বলেছেন বা করেছেন তার বিবরণ..."
                placeholderTextColor="#64748b"
                value={appendExcerpt}
                onChangeText={setAppendExcerpt}
              />
              <TextInput
                style={styles.input}
                placeholder="নতুন পোস্টের লিংক (ঐচ্ছিক)"
                placeholderTextColor="#64748b"
                value={appendUrl}
                onChangeText={setAppendUrl}
              />
              <TouchableOpacity
                onPress={handlePickAppendScreenshot}
                style={{
                  backgroundColor: '#1e293b',
                  borderColor: '#f59e0b',
                  borderWidth: 1,
                  paddingVertical: 12,
                  borderRadius: 10,
                  alignItems: 'center',
                }}
              >
                <Text style={{ color: '#fbbf24', fontSize: 12, fontWeight: '800' }}>
                  {appendScreenshot ? '✅ নতুন স্ক্রিনশট যুক্ত হয়েছে' : '🖼️ গ্যালারি থেকে নতুন স্ক্রিনশট দিন'}
                </Text>
              </TouchableOpacity>
              {appendScreenshot ? (
                <Image source={{ uri: appendScreenshot }} style={{ width: '100%', height: 150, borderRadius: 10 }} resizeMode="cover" />
              ) : null}
              <TouchableOpacity
                disabled={appendingEv}
                onPress={handleAppendEvidenceMobile}
                style={{ backgroundColor: '#059669', paddingVertical: 14, borderRadius: 12, alignItems: 'center' }}
              >
                <Text style={{ color: '#fff', fontSize: 13, fontWeight: '900' }}>
                  {appendingEv ? 'সংযুক্ত হচ্ছে...' : '✅ অতিরিক্ত প্রমাণ সেভ করুন'}
                </Text>
              </TouchableOpacity>
            </ScrollView>
          </KeyboardAvoidingView>
        </SafeAreaView>
      </Modal>

      {/* Person Profile Dossier Modal (Mobile) */}
      <Modal visible={viewProfileItem !== null} animationType="slide" onRequestClose={() => setViewProfileItem(null)}>
        <SafeAreaView style={styles.container}>
          <View style={styles.modalHeader}>
            <Text style={styles.nameText}>👤 ব্যক্তি প্রোফাইল ও প্রমাণসমূহ</Text>
            <TouchableOpacity onPress={() => setViewProfileItem(null)}>
              <Text style={{ color: '#f43f5e', fontWeight: '800', fontSize: 13 }}>বন্ধ করুন</Text>
            </TouchableOpacity>
          </View>
          {viewProfileItem && (
            <ScrollView contentContainerStyle={{ padding: 16, gap: 12 }}>
              <View style={styles.card}>
                <Text style={styles.nameText}>{viewProfileItem.speaker_name || viewProfileItem.source_name}</Text>
                {viewProfileItem.speaker_identity_bn ? (
                  <Text style={{ color: '#fbbf24', fontSize: 12, fontWeight: '700', marginTop: 2 }}>
                    পরিচয়: {viewProfileItem.speaker_identity_bn}
                  </Text>
                ) : null}
                <Text style={styles.subText}>
                  📍 {[viewProfileItem.village_name_bn, viewProfileItem.union_name_bn, viewProfileItem.upazila_name_bn, viewProfileItem.district_name_bn, viewProfileItem.division_name_bn].filter(Boolean).join(', ') || 'অনির্ধারিত এলাকা'}
                </Text>
                <Text style={{ color: '#38bdf8', fontSize: 11, fontWeight: '800', marginTop: 4 }}>
                  মোট প্রমাণ: {viewProfileItem.evidences?.length || 1}টি
                </Text>
              </View>
              {(viewProfileItem.evidences && viewProfileItem.evidences.length > 0
                ? viewProfileItem.evidences
                : [
                  {
                    id: 'init',
                    date_iso: viewProfileItem.date_iso,
                    platform: viewProfileItem.platform,
                    post_url: viewProfileItem.post_url,
                    excerpt: viewProfileItem.title_or_excerpt,
                    screenshot_data_url: viewProfileItem.screenshot_data_url,
                    added_by_name: viewProfileItem.logged_by_name,
                    added_at: viewProfileItem.created_at,
                  },
                ]
              ).map((ev, idx) => (
                <View key={ev.id} style={styles.card}>
                  <Text style={{ color: '#fbbf24', fontSize: 11, fontWeight: '800' }}>
                    প্রমাণ #{idx + 1} • {ev.platform} • {ev.date_iso}
                  </Text>
                  <Text style={{ color: '#f8fafc', fontSize: 12, marginTop: 4, lineHeight: 18 }}>{ev.excerpt}</Text>
                  {ev.screenshot_data_url ? (
                    <Image
                      source={{ uri: ev.screenshot_data_url }}
                      style={{ width: '100%', height: 180, borderRadius: 10, marginTop: 8 }}
                      resizeMode="cover"
                    />
                  ) : null}
                </View>
              ))}
            </ScrollView>
          )}
        </SafeAreaView>
      </Modal>

      {/* Report New Arrest Modal (Easy 2-Step Wizard + Sticky Footer) */}
      <Modal visible={showCreate} animationType="slide" onRequestClose={() => setShowCreate(false)}>
        <SafeAreaView style={styles.container}>
          <KeyboardAvoidingView
            style={{ flex: 1 }}
            behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
            keyboardVerticalOffset={Platform.OS === 'ios' ? 12 : 0}
          >
            <View style={styles.modalHeader}>
              <View style={{ flex: 1 }}>
                <Text style={styles.nameText}>🏛️ নতুন গ্রেপ্তার / কারাবন্দি রিপোর্ট</Text>
                <Text style={{ color: '#94a3b8', fontSize: 10.5, marginTop: 2 }}>
                  {createStep === 1
                    ? 'ধাপ ১/২: শুধু কর্মীর নাম, থানা ও অবস্থা দিলেই হবে'
                    : 'ধাপ ২/২: মামলা, কারাগার ও আইনজীবীর তথ্য (জানা থাকলে)'}
                </Text>
              </View>
              <TouchableOpacity onPress={() => setShowCreate(false)}>
                <Text style={{ color: '#e11d48', fontWeight: '900', fontSize: 13 }}>✕ বন্ধ</Text>
              </TouchableOpacity>
            </View>

            {/* Step Tabs */}
            <View style={{ flexDirection: 'row', gap: 8, paddingHorizontal: 14, paddingTop: 10 }}>
              <TouchableOpacity
                onPress={() => setCreateStep(1)}
                style={[styles.chip, { flex: 1, alignItems: 'center' }, createStep === 1 && styles.chipActive]}
              >
                <Text style={[styles.chipText, createStep === 1 && styles.chipTextActive]}>
                  ১. মূল তথ্য *
                </Text>
              </TouchableOpacity>
              <TouchableOpacity
                onPress={() => {
                  if (!fullName.trim() || !thana.trim()) {
                    Alert.alert('তথ্য দিন', 'প্রথমে কর্মীর নাম ও থানার নাম লিখুন।');
                    return;
                  }
                  setCreateStep(2);
                }}
                style={[styles.chip, { flex: 1, alignItems: 'center' }, createStep === 2 && styles.chipActive]}
              >
                <Text style={[styles.chipText, createStep === 2 && styles.chipTextActive]}>
                  ২. মামলা ও বিস্তারিত (ঐচ্ছিক)
                </Text>
              </TouchableOpacity>
            </View>

            <ScrollView
              style={{ flex: 1 }}
              keyboardShouldPersistTaps="handled"
              showsVerticalScrollIndicator={true}
              nestedScrollEnabled={true}
              contentContainerStyle={{ padding: 14, gap: 10, paddingBottom: 32 }}
            >
              {createStep === 1 ? (
                <>
                  <Text style={styles.subText}>১. কে গ্রেপ্তার হয়েছে? (কর্মীর পূর্ণ নাম) *</Text>
                  <TextInput
                    style={styles.input}
                    placeholder="যেমন: মো. রফিকুল ইসলাম *"
                    placeholderTextColor="#64748b"
                    value={fullName}
                    onChangeText={setFullName}
                  />

                  <Text style={styles.subText}>২. কোন থানা বা সংস্থা গ্রেপ্তার করেছে? *</Text>
                  <TextInput
                    style={styles.input}
                    placeholder="যেমন: সাভার থানা / ডিবি পুলিশ *"
                    placeholderTextColor="#64748b"
                    value={thana}
                    onChangeText={setThana}
                  />

                  <Text style={styles.subText}>৩. এখন কোথায় / কী অবস্থায় আছে?</Text>
                  <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
                    {(
                      [
                        { id: 'IN_JAIL', label: '🏛️ কারাগারে' },
                        { id: 'ON_REMAND', label: '🚨 রিমান্ডে' },
                        { id: 'IN_CUSTODY_THANA', label: '🚔 থানা হেফাজতে' },
                        { id: 'RE_ARRESTED_AT_GATE', label: '🔴 জেলগেট পুনঃগ্রেপ্তার' },
                      ] as const
                    ).map((s) => (
                      <TouchableOpacity
                        key={s.id}
                        style={[styles.chip, status === s.id && styles.chipActive]}
                        onPress={() => setStatus(s.id)}
                      >
                        <Text style={[styles.chipText, status === s.id && styles.chipTextActive]}>{s.label}</Text>
                      </TouchableOpacity>
                    ))}
                  </View>

                  {/* Auto-filled Area Pill (Tap to change only if needed) */}
                  <View style={[styles.card, { padding: 12, marginTop: 4 }]}>
                    <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
                      <Text style={{ color: '#34d399', fontSize: 11.5, fontWeight: '800', flex: 1 }}>
                        📍 এলাকা: {[geo.union, geo.upazila, geo.district, geo.division].filter(Boolean).join(', ')}
                      </Text>
                      <TouchableOpacity
                        onPress={() => setShowGeoPicker((v) => !v)}
                        style={{ backgroundColor: '#1e293b', paddingHorizontal: 10, paddingVertical: 5, borderRadius: 8 }}
                      >
                        <Text style={{ color: '#e2e8f0', fontSize: 11, fontWeight: '800' }}>
                          {showGeoPicker ? 'বন্ধ করুন' : 'এলাকা বদলান'}
                        </Text>
                      </TouchableOpacity>
                    </View>
                    {showGeoPicker && (
                      <View style={{ marginTop: 10 }}>
                        <BdAddressPicker value={geo} onChange={setGeo} />
                      </View>
                    )}
                  </View>
                </>
              ) : (
                <>
                  <Text style={styles.subText}>পদবি (জানা থাকলে)</Text>
                  <TextInput style={styles.input} placeholder="যেমন: ওয়ার্ড যুবলীগ সম্পাদক" placeholderTextColor="#64748b" value={designation} onChangeText={setDesignation} />
                  <Text style={styles.subText}>বর্তমান কারাগারের নাম</Text>
                  <TextInput style={styles.input} placeholder="যেমন: কেরানীগঞ্জ / কাশিমপুর" placeholderTextColor="#64748b" value={jailName} onChangeText={setJailName} />
                  <Text style={styles.subText}>মামলা / জিআর / এফআইআর নম্বর</Text>
                  <TextInput style={styles.input} placeholder="যদি জানা থাকে লিখুন" placeholderTextColor="#64748b" value={firNo} onChangeText={setFirNo} />
                  <Text style={styles.subText}>পরবর্তী কোর্ট হাজিরা (তারিখ)</Text>
                  <TextInput style={styles.input} placeholder="YYYY-MM-DD (যেমন: 2026-12-15)" placeholderTextColor="#64748b" value={hearingDate} onChangeText={setHearingDate} />
                  <Text style={styles.subText}>আইনজীবীর নাম ও পরিবারের নম্বর</Text>
                  <TextInput style={styles.input} placeholder="আইনজীবীর নাম (জানা থাকলে)" placeholderTextColor="#64748b" value={lawyerName} onChangeText={setLawyerName} />
                  <TextInput style={styles.input} placeholder="পরিবারের যোগাযোগ নম্বর" placeholderTextColor="#64748b" keyboardType="phone-pad" value={familyPhone} onChangeText={setFamilyPhone} />
                  <Text style={styles.subText}>সংক্ষিপ্ত বিবরণ / চিকিৎসার প্রয়োজন</Text>
                  <TextInput style={[styles.input, { minHeight: 75, textAlignVertical: 'top' }]} multiline placeholder="সংক্ষেপে লিখুন..." placeholderTextColor="#64748b" value={notes} onChangeText={setNotes} />
                </>
              )}
            </ScrollView>

            {/* Sticky Bottom Bar — Always Visible */}
            <View
              style={{
                flexDirection: 'row',
                gap: 8,
                padding: 12,
                borderTopWidth: 1,
                borderTopColor: '#1e293b',
                backgroundColor: isLight ? '#ffffff' : '#0b1222',
              }}
            >
              {createStep === 1 ? (
                <>
                  <TouchableOpacity
                    style={[styles.smallBtn, { flex: 1, backgroundColor: '#059669', paddingVertical: 12 }]}
                    onPress={handleCreate}
                  >
                    <Text style={styles.smallBtnText}>⚡ দ্রুত জমা দিন</Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    style={[styles.smallBtn, { flex: 1.2, backgroundColor: '#dc2626', paddingVertical: 12 }]}
                    onPress={() => {
                      if (!fullName.trim() || !thana.trim()) {
                        Alert.alert('তথ্য দিন', 'আগে কর্মীর নাম ও থানার নাম লিখুন।');
                        return;
                      }
                      setCreateStep(2);
                    }}
                  >
                    <Text style={styles.smallBtnText}>পরবর্তী (বিস্তারিত) →</Text>
                  </TouchableOpacity>
                </>
              ) : (
                <>
                  <TouchableOpacity
                    style={[styles.smallBtn, { flex: 0.8, backgroundColor: '#475569', paddingVertical: 12 }]}
                    onPress={() => setCreateStep(1)}
                  >
                    <Text style={styles.smallBtnText}>← পেছনে</Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    style={[styles.smallBtn, { flex: 1.5, backgroundColor: '#059669', paddingVertical: 12 }]}
                    onPress={handleCreate}
                  >
                    <Text style={styles.smallBtnText}>✅ রিপোর্ট জমা দিন</Text>
                  </TouchableOpacity>
                </>
              )}
            </View>
          </KeyboardAvoidingView>
        </SafeAreaView>
      </Modal>

      {/* 1-Click Repeat Arrest Modal */}
      <Modal visible={reArrestTarget !== null} transparent animationType="fade" onRequestClose={() => setReArrestTarget(null)}>
        <KeyboardAvoidingView
          style={{ flex: 1, backgroundColor: 'rgba(2,6,23,0.75)', justifyContent: 'center', padding: 16 }}
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        >
          <View style={[styles.card, { maxHeight: '88%' }]}>
            <Text style={styles.nameText}>
              🔴 পুনঃগ্রেপ্তার (#{(reArrestTarget?.arrest_count || 1) + 1}ম বার) — {reArrestTarget?.full_name}
            </Text>
            <ScrollView
              style={{ marginTop: 10 }}
              keyboardShouldPersistTaps="handled"
              showsVerticalScrollIndicator={true}
              contentContainerStyle={{ gap: 8, paddingBottom: 16 }}
            >
              <TextInput style={styles.input} placeholder="পুনঃগ্রেপ্তারকারী থানা / সংস্থা *" placeholderTextColor="#64748b" value={epThana} onChangeText={setEpThana} />
              <TextInput style={styles.input} placeholder="স্থান (যেমন: কাশিমপুর জেলগেট)" placeholderTextColor="#64748b" value={epLocation} onChangeText={setEpLocation} />
              <TextInput style={styles.input} placeholder="নতুন মামলা / শ্যোন অ্যারেস্ট নং" placeholderTextColor="#64748b" value={epFir} onChangeText={setEpFir} />
              <TextInput style={styles.input} placeholder="নতুন কারাগার / হেফাজত" placeholderTextColor="#64748b" value={epJail} onChangeText={setEpJail} />
              <View style={{ flexDirection: 'row', gap: 6 }}>
                {(
                  [
                    { id: 'RE_ARRESTED_AT_GATE', label: '🔴 জেলগেট' },
                    { id: 'ON_REMAND', label: '🚨 রিমান্ড' },
                    { id: 'IN_JAIL', label: '🏛️ কারাগার' },
                  ] as const
                ).map((opt) => (
                  <TouchableOpacity
                    key={opt.id}
                    style={[styles.chip, { flex: 1, alignItems: 'center' }, epStatus === opt.id && styles.chipActive]}
                    onPress={() => setEpStatus(opt.id)}
                  >
                    <Text style={[styles.chipText, epStatus === opt.id && styles.chipTextActive]}>{opt.label}</Text>
                  </TouchableOpacity>
                ))}
              </View>
              <TextInput style={[styles.input, { minHeight: 60, textAlignVertical: 'top' }]} multiline placeholder="সংক্ষিপ্ত বিবরণ..." placeholderTextColor="#64748b" value={epNotes} onChangeText={setEpNotes} />
              <View style={{ flexDirection: 'row', gap: 8, marginTop: 4 }}>
                <TouchableOpacity style={[styles.smallBtn, { flex: 1, backgroundColor: '#475569' }]} onPress={() => setReArrestTarget(null)}>
                  <Text style={styles.smallBtnText}>বাতিল</Text>
                </TouchableOpacity>
                <TouchableOpacity style={[styles.smallBtn, { flex: 1, backgroundColor: '#dc2626' }]} onPress={handleAddReArrest}>
                  <Text style={styles.smallBtnText}>🔴 সংরক্ষণ করুন</Text>
                </TouchableOpacity>
              </View>
            </ScrollView>
          </View>
        </KeyboardAvoidingView>
      </Modal>
    </View>
  );
};

const baseStyles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#080d1a' },
  securityStrip: {
    backgroundColor: '#052e16',
    borderBottomWidth: 1,
    borderBottomColor: '#065f46',
    paddingHorizontal: 14,
    paddingVertical: 8,
  },
  securityStripText: { color: '#6ee7b7', fontSize: 10.5, fontWeight: '800' },
  kpiBox: {
    width: '48%',
    backgroundColor: '#0f172a',
    borderRadius: 14,
    padding: 12,
    borderWidth: 1,
    borderColor: '#1e293b',
    alignItems: 'center',
  },
  kpiNum: { color: '#f8fafc', fontSize: 22, fontWeight: '900' },
  kpiLbl: { color: '#94a3b8', fontSize: 11, fontWeight: '800', marginTop: 2 },
  reportCtaBtn: {
    backgroundColor: '#e11d48',
    borderRadius: 14,
    paddingVertical: 13,
    alignItems: 'center',
  },
  reportCtaBtnText: { color: '#fff', fontWeight: '900', fontSize: 13 },
  chip: {
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 12,
    backgroundColor: '#0f172a',
    borderWidth: 1,
    borderColor: '#1e293b',
  },
  chipActive: { backgroundColor: '#10b98122', borderColor: '#10b981' },
  chipText: { color: '#94a3b8', fontSize: 11, fontWeight: '800' },
  chipTextActive: { color: '#34d399', fontWeight: '900' },
  input: {
    backgroundColor: '#0f172a',
    borderWidth: 1,
    borderColor: '#1e293b',
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 10,
    color: '#fff',
    fontSize: 12.5,
  },
  card: {
    backgroundColor: '#0f172a',
    borderRadius: 18,
    padding: 14,
    borderWidth: 1,
    borderColor: '#1e293b',
  },
  nameText: { color: '#fff', fontSize: 14.5, fontWeight: '900' },
  subText: { color: '#94a3b8', fontSize: 11.5, lineHeight: 17, marginTop: 2 },
  infoBadge: {
    backgroundColor: '#080d1a',
    borderWidth: 1,
    borderColor: '#1e293b',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 8,
  },
  infoBadgeText: { color: '#38bdf8', fontSize: 10, fontWeight: '800' },
  smallBtn: {
    paddingVertical: 9,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  smallBtnText: { color: '#fff', fontSize: 11, fontWeight: '900' },
  episodeBox: {
    backgroundColor: '#080d1a',
    borderRadius: 12,
    padding: 10,
    borderWidth: 1,
    borderColor: '#1e293b',
  },
  episodeTitle: { color: '#fda4af', fontSize: 11.5, fontWeight: '900', marginBottom: 3 },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 14,
    backgroundColor: '#0f172a',
    borderBottomWidth: 1,
    borderBottomColor: '#1e293b',
  },
});
