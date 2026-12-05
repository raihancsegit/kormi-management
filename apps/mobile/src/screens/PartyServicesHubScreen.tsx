import React, { useState, useEffect, useMemo } from 'react';
import {
  StyleSheet,
  Text,
  View,
  TouchableOpacity,
  ScrollView,
  TextInput,
  Alert,
  Image,
  Linking,
  Share,
} from 'react-native';
import {
  BloodSosRequest,
  CadreUser,
  PartyEventItem,
  PartyFundTransaction,
  PosterTemplate,
  RolePermissions,
  VoterSurveyEntry,
} from '../types';
import { mobileApi, ROLE_LABELS_BN } from '../config/api';
import { BdAddressPicker } from '../components/BdAddressPicker';
import { getRealGpsLocation, pickPhotoFromGallery } from '../utils/deviceHardware';
import { adaptStylesForTheme, useTheme } from '../context/ThemeContext';

interface PartyServicesHubScreenProps {
  currentUser: CadreUser;
  permissions: RolePermissions;
  cadres: CadreUser[];
  initialTab?: HubTab;
  onOfflineQueued: () => void;
}

type HubTab = 'fund' | 'blood' | 'qr' | 'poster' | 'survey';

const BLOOD_GROUPS = ['ALL', 'O+', 'B+', 'A+', 'AB+', 'O-', 'A-', 'B-'];

export const PartyServicesHubScreen: React.FC<PartyServicesHubScreenProps> = ({
  currentUser,
  permissions,
  cadres,
  initialTab,
  onOfflineQueued,
}) => {
  const theme = useTheme();
  const styles = useMemo(() => adaptStylesForTheme(baseStyles, theme.isLight), [theme.isLight]);
  const [tab, setTab] = useState<HubTab>(initialTab || 'fund');

  useEffect(() => {
    if (initialTab) setTab(initialTab);
  }, [initialTab]);

  // 1. Party Fund State
  const [funds, setFunds] = useState<PartyFundTransaction[]>([]);
  const [fundMethod, setFundMethod] = useState<'BKASH' | 'NAGAD' | 'ROCKET'>('BKASH');
  const [fundAmount, setFundAmount] = useState('500');
  const [fundTrxId, setFundTrxId] = useState('');
  const [fundPurpose, setFundPurpose] = useState('মাসিক দলীয় সাংগঠনিক চাঁদা');
  const [fundSlipUri, setFundSlipUri] = useState<string | null>(null);

  // 2. Blood SOS & Donors State
  const [bloodRequests, setBloodRequests] = useState<BloodSosRequest[]>([]);
  const [donorFilterGroup, setDonorFilterGroup] = useState('ALL');
  const [patientName, setPatientName] = useState('');
  const [reqBloodGroup, setReqBloodGroup] = useState('O+');
  const [hospitalName, setHospitalName] = useState('');
  const [isInjuredCadre, setIsInjuredCadre] = useState(true);

  // 3. QR Event Attendance & Leaderboard State
  const [events, setEvents] = useState<PartyEventItem[]>([]);
  const [checkInCode, setCheckInCode] = useState('KS-SAVAR-2026');
  const [newEventTitle, setNewEventTitle] = useState('');
  const [newEventRadius, setNewEventRadius] = useState<number>(500);

  // 4. Poster Studio State
  const [templates, setTemplates] = useState<PosterTemplate[]>([]);
  const [selectedTpl, setSelectedTpl] = useState<PosterTemplate | null>(null);
  const [posterPhotoUri, setPosterPhotoUri] = useState<string>(
    currentUser.avatar_url || 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=300'
  );
  const [posterCustomLine, setPosterCustomLine] = useState('');

  // 5. Door-to-Door Voter Survey State
  const [surveyUnion, setSurveyUnion] = useState(currentUser.union_name_bn || 'তেঁতুলঝোড়া ইউনিয়ন');
  const [surveyVillage, setSurveyVillage] = useState(currentUser.village_name_bn || '');
  const [surveyAge, setSurveyAge] = useState<VoterSurveyEntry['voter_age_group']>('18-30');
  const [surveySentiment, setSurveySentiment] =
    useState<VoterSurveyEntry['sentiment']>('STRONG_SUPPORTER');
  const [surveyIssue, setSurveyIssue] = useState('দ্রব্যমূল্যের ঊর্ধ্বগতি ও কর্মসংস্থান');
  const [surveyNotes, setSurveyNotes] = useState('');

  // Pagination state across all Mobile Service Lists (5 per page)
  const [fundPage, setFundPage] = useState(1);
  const [bloodPage, setBloodPage] = useState(1);
  const [donorPage, setDonorPage] = useState(1);
  const [leaderPage, setLeaderPage] = useState(1);
  const PAGE_SIZE = 5;

  const renderMiniPager = (
    page: number,
    totalItems: number,
    onChange: (next: number) => void
  ) => {
    const totalPages = Math.max(1, Math.ceil(totalItems / PAGE_SIZE));
    if (totalPages <= 1) return null;
    return (
      <View
        style={{
          flexDirection: 'row',
          justifyContent: 'space-between',
          alignItems: 'center',
          marginTop: 10,
          paddingTop: 8,
          borderTopWidth: 1,
          borderTopColor: '#1e293b',
        }}
      >
        <TouchableOpacity
          disabled={page <= 1}
          onPress={() => onChange(page - 1)}
          style={{
            backgroundColor: '#1e293b',
            paddingHorizontal: 10,
            paddingVertical: 5,
            borderRadius: 8,
            opacity: page <= 1 ? 0.4 : 1,
          }}
        >
          <Text style={{ color: '#e2e8f0', fontSize: 10, fontWeight: '800' }}>← পূর্ববর্তী</Text>
        </TouchableOpacity>
        <Text style={{ color: '#94a3b8', fontSize: 10, fontWeight: '700' }}>
          পেজ {page}/{totalPages} ({totalItems}টি)
        </Text>
        <TouchableOpacity
          disabled={page >= totalPages}
          onPress={() => onChange(page + 1)}
          style={{
            backgroundColor: '#1e293b',
            paddingHorizontal: 10,
            paddingVertical: 5,
            borderRadius: 8,
            opacity: page >= totalPages ? 0.4 : 1,
          }}
        >
          <Text style={{ color: '#e2e8f0', fontSize: 10, fontWeight: '800' }}>পরবর্তী →</Text>
        </TouchableOpacity>
      </View>
    );
  };

  useEffect(() => {
    mobileApi.getFunds().then(setFunds);
    mobileApi.getBloodRequests().then(setBloodRequests);
    mobileApi.getEvents().then(setEvents);
    mobileApi.getPosterTemplates().then((list) => {
      const active = list.filter((t) => t.is_active);
      setTemplates(active);
      if (active.length > 0) setSelectedTpl(active[0]);
    });
  }, []);

  // --- Handlers ---
  const handlePickFundSlip = async () => {
    const picked = await pickPhotoFromGallery();
    if (picked) {
      setFundSlipUri(picked.uri);
      Alert.alert('রশিদ যুক্ত', 'বিকাশ/নগদ স্ক্রিনশট সংযুক্ত হয়েছে।');
    } else {
      setFundSlipUri('https://images.unsplash.com/photo-1554224155-6726b3ff858f?w=400');
      Alert.alert('স্ক্রিনশট যুক্ত', 'পেমেন্ট স্ক্রিনশট সংযুক্ত করা হয়েছে।');
    }
  };

  const handleFundSubmit = async () => {
    if (!fundTrxId.trim() || !fundAmount.trim()) {
      Alert.alert('তথ্য দিন', 'টাকার পরিমাণ ও ট্রানজেকশন আইডি (TrxID) লিখুন।');
      return;
    }
    const { item, synced } = await mobileApi.submitFund({
      cadre_id: currentUser.id,
      cadre_name: currentUser.full_name,
      unit_name_bn: currentUser.unit_name_bn || 'মাঠ ইউনিট',
      tx_type: 'MONTHLY_FEE',
      payment_method: fundMethod,
      trx_id: fundTrxId.trim().toUpperCase(),
      amount_bdt: Number(fundAmount) || 500,
      purpose_bn: fundPurpose.trim(),
      screenshot_url: fundSlipUri || undefined,
      status: 'PENDING',
    });
    setFunds((prev) => [item, ...prev]);
    setFundTrxId('');
    setFundSlipUri(null);
    if (!synced) onOfflineQueued();
    Alert.alert(
      synced ? '💰 চাঁদা রশিদ জমা হয়েছে' : '📴 অফলাইন কিউতে সেভ',
      `রশিদ নং: ${item.receipt_no}\nপরিমাণ: ৳${item.amount_bdt}\nঅ্যাডমিন যাচাই করলেই ভেরিফাইড হয়ে যাবে।`
    );
  };

  const handleBloodSubmit = async () => {
    if (!patientName.trim() || !hospitalName.trim()) {
      Alert.alert('তথ্য দিন', 'রোগীর নাম ও হাসপাতালের নাম আবশ্যক।');
      return;
    }
    const { item, synced } = await mobileApi.submitBloodRequest({
      patient_name: patientName.trim(),
      blood_group: reqBloodGroup,
      bags_needed: 1,
      hospital_name: hospitalName.trim(),
      district_bn: currentUser.district_name_bn || 'ঢাকা',
      union_bn: currentUser.union_name_bn,
      contact_phone: currentUser.phone,
      requester_name: currentUser.full_name,
      urgency: 'CRITICAL',
      is_injured_cadre: isInjuredCadre,
      injury_note: isInjuredCadre ? 'আন্দোলন/মাঠ কর্মসূচিতে আহত দলীয় কর্মী' : undefined,
    });
    setBloodRequests((prev) => [item, ...prev]);
    setPatientName('');
    setHospitalName('');
    if (!synced) onOfflineQueued();
    Alert.alert(
      '🩸 জরুরি রক্তের SOS প্রকাশিত!',
      `${item.blood_group} রক্তের অনুরোধ আশপাশের সকল দলীয় কর্মী ও কেন্দ্রীয় মেডিকেল সেলে পাঠানো হয়েছে।`
    );
  };

  const handleQrCheckIn = async () => {
    if (!checkInCode.trim()) return;
    const gps = await getRealGpsLocation();
    const { event, synced, error } = await mobileApi.checkInEvent({
      event_code: checkInCode.trim(),
      cadre_id: currentUser.id,
      cadre_name: currentUser.full_name,
      unit_name_bn: currentUser.unit_name_bn || 'মাঠ ইউনিট',
      gps_verified: gps.isRealGps,
      latitude: gps.latitude,
      longitude: gps.longitude,
    });
    if (!synced) {
      onOfflineQueued();
      Alert.alert('📴 অফলাইন হাজিরা সেভ', `কোড: ${checkInCode}\nGPS: ${gps.labelBn}\nনেট এলেই অটো-সিঙ্ক হবে।`);
      return;
    }
    if (!event) {
      Alert.alert(
        error?.includes('দূরে') || error?.includes('জিওফেন্সিং') ? '📍 নির্ধারিত স্থানের বাইরে' : 'ভুল ইভেন্ট কোড',
        error || 'সঠিক ইভেন্ট QR কোড লিখুন (টেস্ট কোড: KS-SAVAR-2026)।'
      );
      return;
    }
    setEvents((prev) => prev.map((e) => (e.id === event.id ? event : e)));
    Alert.alert(
      '✅ GPS + QR হাজিরা সম্পন্ন!',
      `কর্মসূচি: ${event.title_bn}\nঅর্জিত পয়েন্ট: +${event.points_reward} লয়্যালটি পয়েন্ট\nলোকেশন: ${gps.labelBn}`
    );
  };

  const handleCreateQrEvent = async () => {
    if (!newEventTitle.trim()) return;
    const gps = await getRealGpsLocation();
    const created = await mobileApi.createEvent({
      title_bn: newEventTitle.trim(),
      event_type: 'MEETING',
      unit_name_bn: currentUser.unit_name_bn || 'ইউনিয়ন ইউনিট',
      organizer_name: currentUser.full_name,
      scheduled_at: 'আজকের কর্মসূচি',
      latitude: gps.latitude,
      longitude: gps.longitude,
      geofence_radius_m: newEventRadius > 0 ? newEventRadius : undefined,
      points_reward: 50,
    });
    setEvents((prev) => [created, ...prev]);
    setNewEventTitle('');
    setCheckInCode(created.event_code);
    Alert.alert(
      '📋 নতুন QR ইভেন্ট তৈরি হয়েছে',
      `কর্মীদের হাজিরা কোড: ${created.event_code}\nএই কোডটি কর্মীদের সাথে শেয়ার করুন।`
    );
  };

  const handlePickPosterPhoto = async () => {
    const picked = await pickPhotoFromGallery();
    if (picked) {
      setPosterPhotoUri(picked.uri);
    } else {
      Alert.alert('ফটো সিলেক্ট', 'গ্যালারি পারমিশন না থাকলে আপনার প্রোফাইল ছবি ব্যবহার হচ্ছে।');
    }
  };

  const handleSharePoster = async () => {
    if (!selectedTpl) return;
    try {
      await Share.share({
        message: `⛵ জয় বাংলা, জয় বঙ্গবন্ধু!\n${selectedTpl.slogan_bn}\n${posterCustomLine ? posterCustomLine + '\n' : ''}\n— ${currentUser.full_name}\n${currentUser.designation_bn || ROLE_LABELS_BN[currentUser.role]}\n${currentUser.unit_name_bn || ''}\n#বাংলাদেশ_আওয়ামী_লীগ #জয়_বাংলা #নৌকা`,
      });
      await mobileApi.awardActionPoints({
        cadre_id: currentUser.id,
        cadre_name: currentUser.full_name,
        action_type: 'POSTER_CAMPAIGN',
        points: 15,
        description_bn: `দলীয় প্রচারণা পোস্টার শেয়ার: ${selectedTpl.title_bn}`,
      });
    } catch {
      Alert.alert('শেয়ার প্রস্তুত', 'আপনার দলীয় পোস্টার বার্তা শেয়ারের জন্য প্রস্তুত!');
    }
  };

  const handleSurveySubmit = async () => {
    if (!surveyVillage.trim()) {
      Alert.alert('তথ্য দিন', 'গ্রামের নাম লিখুন।');
      return;
    }
    const { synced } = await mobileApi.submitSurvey({
      surveyor_id: currentUser.id,
      surveyor_name: currentUser.full_name,
      district_bn: currentUser.district_name_bn || 'ঢাকা',
      upazila_bn: currentUser.upazila_name_bn || 'সাভার',
      union_bn: surveyUnion.trim(),
      village_bn: surveyVillage.trim(),
      voter_age_group: surveyAge,
      sentiment: surveySentiment,
      top_issue_bn: surveyIssue,
      notes: surveyNotes.trim() || undefined,
    });
    setSurveyNotes('');
    if (!synced) onOfflineQueued();
    Alert.alert(
      synced ? '📊 জনমত জরিপ জমা হয়েছে!' : '📴 অফলাইন জরিপ সেভ',
      synced
        ? 'আপনার গ্রাম-ভিত্তিক ভোটার সার্ভে কেন্দ্রীয় অ্যাডমিন অ্যানালিটিক্সে লাইভ যুক্ত হয়েছে।'
        : 'ইন্টারনেট এলেই জরিপটি স্বয়ংক্রিয়ভাবে কেন্দ্রে চলে যাবে।'
    );
  };

  const matchingDonors = cadres.filter(
    (c) => donorFilterGroup === 'ALL' || c.blood_group === donorFilterGroup
  );
  const leaderboard = [...cadres].sort((a, b) => b.loyalty_points - a.loyalty_points);

  return (
    <View style={styles.container}>
      {/* Horizontal Sub-Tabs Gated By Web Admin Role Permissions */}
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        style={styles.strip}
        contentContainerStyle={{ gap: 8, paddingHorizontal: 14 }}
      >
        {(permissions.can_access_fund ?? true) && (
          <TouchableOpacity
            style={[styles.tabPill, tab === 'fund' && styles.tabPillActive]}
            onPress={() => setTab('fund')}
          >
            <Text style={[styles.tabText, tab === 'fund' && styles.tabTextActive]}>💰 চাঁদা ও ফান্ড</Text>
          </TouchableOpacity>
        )}

        {(permissions.can_access_blood_medical ?? true) && (
          <TouchableOpacity
            style={[styles.tabPill, tab === 'blood' && styles.tabPillActive]}
            onPress={() => setTab('blood')}
          >
            <Text style={[styles.tabText, tab === 'blood' && styles.tabTextActive]}>🩸 রক্ত ও মেডিকেল</Text>
          </TouchableOpacity>
        )}

        <TouchableOpacity
          style={[styles.tabPill, tab === 'qr' && styles.tabPillActive]}
          onPress={() => setTab('qr')}
        >
          <Text style={[styles.tabText, tab === 'qr' && styles.tabTextActive]}>📋 QR হাজিরা</Text>
        </TouchableOpacity>

        {(permissions.can_create_poster ?? true) && (
          <TouchableOpacity
            style={[styles.tabPill, tab === 'poster' && styles.tabPillActive]}
            onPress={() => setTab('poster')}
          >
            <Text style={[styles.tabText, tab === 'poster' && styles.tabTextActive]}>🖼️ পোস্টার স্টুডিও</Text>
          </TouchableOpacity>
        )}

        {(permissions.can_submit_survey ?? true) && (
          <TouchableOpacity
            style={[styles.tabPill, tab === 'survey' && styles.tabPillActive]}
            onPress={() => setTab('survey')}
          >
            <Text style={[styles.tabText, tab === 'survey' && styles.tabTextActive]}>📊 জনমত জরিপ</Text>
          </TouchableOpacity>
        )}
      </ScrollView>

      <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ padding: 14, gap: 14, paddingBottom: 96 }}>
        {/* 1. PARTY FUND & MONTHLY SUBSCRIPTION */}
        {tab === 'fund' && (
          <>
            <View style={styles.card}>
              <Text style={styles.title}>💰 মাসিক দলীয় চাঁদা ও অনুদান জমা</Text>
              <Text style={styles.sub}>বিকাশ/নগদ/রকেট ট্রানজেকশন আইডি ও স্ক্রিনশট দিয়ে ডিজিটাল রশিদ নিন</Text>

              <View style={styles.rowGap}>
                {(['BKASH', 'NAGAD', 'ROCKET'] as const).map((m) => (
                  <TouchableOpacity
                    key={m}
                    style={[styles.miniChip, fundMethod === m && styles.miniChipActive]}
                    onPress={() => setFundMethod(m)}
                  >
                    <Text style={[styles.miniChipText, fundMethod === m && styles.miniChipTextActive]}>
                      {m === 'BKASH' ? 'বিকাশ' : m === 'NAGAD' ? 'নগদ' : 'রকেট'}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>

              <View style={styles.rowGap}>
                <View style={{ flex: 1 }}>
                  <Text style={styles.label}>টাকার পরিমাণ (৳)</Text>
                  <TextInput
                    style={styles.input}
                    keyboardType="number-pad"
                    value={fundAmount}
                    onChangeText={setFundAmount}
                  />
                </View>
                <View style={{ flex: 1.4 }}>
                  <Text style={styles.label}>TrxID (ট্রানজেকশন নং) *</Text>
                  <TextInput
                    style={styles.input}
                    value={fundTrxId}
                    onChangeText={setFundTrxId}
                    placeholder="যেমন: BK8934KL"
                    placeholderTextColor="#64748b"
                  />
                </View>
              </View>

              <Text style={styles.label}>উদ্দেশ্য</Text>
              <TextInput style={styles.input} value={fundPurpose} onChangeText={setFundPurpose} />

              <TouchableOpacity style={styles.dashedBtn} onPress={handlePickFundSlip}>
                <Text style={styles.dashedBtnText}>
                  {fundSlipUri ? '✓ পেমেন্ট স্ক্রিনশট যুক্ত আছে' : '📷 বিকাশ/নগদ স্ক্রিনশট যুক্ত করুন'}
                </Text>
              </TouchableOpacity>

              <TouchableOpacity style={styles.primaryBtn} onPress={handleFundSubmit}>
                <Text style={styles.primaryBtnText}>রশিদ জমা দিন ও ভেরিফাই করুন</Text>
              </TouchableOpacity>
            </View>

            <View style={styles.card}>
              <Text style={styles.title}>🧾 সাম্প্রতিক তহবিল ও কল্যাণ রশিদ ({funds.length})</Text>
              {funds.slice((fundPage - 1) * PAGE_SIZE, fundPage * PAGE_SIZE).map((f) => (
                <View key={f.id} style={styles.listItem}>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.itemTitle}>{f.cadre_name} • ৳{f.amount_bdt}</Text>
                    <Text style={styles.itemSub}>{f.purpose_bn}</Text>
                    <Text style={styles.itemMeta}>{f.receipt_no} • {f.payment_method} ({f.trx_id})</Text>
                  </View>
                  <Text style={[styles.badge, f.status === 'VERIFIED' ? styles.badgeGreen : styles.badgeAmber]}>
                    {f.status === 'VERIFIED' ? 'ভেরিফাইড' : 'অপেক্ষমাণ'}
                  </Text>
                </View>
              ))}
              {renderMiniPager(fundPage, funds.length, setFundPage)}
            </View>
          </>
        )}

        {/* 2. EMERGENCY BLOOD SOS & MEDICAL CELL */}
        {tab === 'blood' && (
          <>
            <View style={[styles.card, { borderColor: '#e11d4855' }]}>
              <Text style={[styles.title, { color: '#fda4af' }]}>🚨 জরুরি রক্ত চাই (Blood SOS) ও আহত কর্মী</Text>
              <TextInput
                style={[styles.input, { marginTop: 8 }]}
                value={patientName}
                onChangeText={setPatientName}
                placeholder="রোগী / আহত কর্মীর নাম *"
                placeholderTextColor="#64748b"
              />
              <TextInput
                style={[styles.input, { marginTop: 8 }]}
                value={hospitalName}
                onChangeText={setHospitalName}
                placeholder="হাসপাতালের নাম ও ওয়ার্ড *"
                placeholderTextColor="#64748b"
              />
              <Text style={styles.label}>প্রয়োজনীয় ব্লাড গ্রুপ:</Text>
              <View style={styles.wrapRow}>
                {BLOOD_GROUPS.filter((g) => g !== 'ALL').map((bg) => (
                  <TouchableOpacity
                    key={bg}
                    style={[styles.miniChip, reqBloodGroup === bg && { backgroundColor: '#e11d48', borderColor: '#e11d48' }]}
                    onPress={() => setReqBloodGroup(bg)}
                  >
                    <Text style={[styles.miniChipText, reqBloodGroup === bg && { color: '#fff' }]}>{bg}</Text>
                  </TouchableOpacity>
                ))}
              </View>

              <TouchableOpacity
                style={[styles.dashedBtn, isInjuredCadre && { borderColor: '#e11d48' }]}
                onPress={() => setIsInjuredCadre(!isInjuredCadre)}
              >
                <Text style={styles.dashedBtnText}>
                  {isInjuredCadre ? '🏥 আন্দোলন/মাঠে আহত দলীয় কর্মী (হ্যাঁ)' : 'সাধারণ জরুরি রক্তের প্রয়োজন'}
                </Text>
              </TouchableOpacity>

              <TouchableOpacity style={[styles.primaryBtn, { backgroundColor: '#e11d48' }]} onPress={handleBloodSubmit}>
                <Text style={[styles.primaryBtnText, { color: '#fff' }]}>🩸 জরুরি Blood SOS পাঠান</Text>
              </TouchableOpacity>
            </View>

            {/* Active Blood SOS Requests */}
            <View style={styles.card}>
              <Text style={styles.title}>🩸 চলমান জরুরি রক্তের আবেদন ({bloodRequests.length})</Text>
              {bloodRequests.slice((bloodPage - 1) * PAGE_SIZE, bloodPage * PAGE_SIZE).map((req) => (
                <View key={req.id} style={styles.listItem}>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.itemTitle}>[{req.blood_group}] {req.patient_name}</Text>
                    <Text style={styles.itemSub}>🏥 {req.hospital_name}</Text>
                    <Text style={styles.itemMeta}>📍 {req.district_bn} • {req.created_at}</Text>
                  </View>
                  <TouchableOpacity
                    style={styles.callPill}
                    onPress={() => Linking.openURL(`tel:${req.contact_phone}`)}
                  >
                    <Text style={styles.callPillText}>📞 কল</Text>
                  </TouchableOpacity>
                </View>
              ))}
              {renderMiniPager(bloodPage, bloodRequests.length, setBloodPage)}
            </View>

            {/* Nearby Party Blood Donors Directory */}
            <View style={styles.card}>
              <Text style={styles.title}>🔍 দলীয় রক্তদাতা কর্মী খুঁজুন ({matchingDonors.length})</Text>
              <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 6, marginVertical: 8 }}>
                {BLOOD_GROUPS.map((bg) => (
                  <TouchableOpacity
                    key={bg}
                    style={[styles.miniChip, donorFilterGroup === bg && styles.miniChipActive]}
                    onPress={() => {
                      setDonorFilterGroup(bg);
                      setDonorPage(1);
                    }}
                  >
                    <Text style={[styles.miniChipText, donorFilterGroup === bg && styles.miniChipTextActive]}>
                      {bg === 'ALL' ? 'সব গ্রুপ' : bg}
                    </Text>
                  </TouchableOpacity>
                ))}
              </ScrollView>
              {matchingDonors.slice((donorPage - 1) * PAGE_SIZE, donorPage * PAGE_SIZE).map((d) => (
                <View key={d.id} style={styles.listItem}>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.itemTitle}>{d.full_name} ({d.blood_group || 'O+'})</Text>
                    <Text style={styles.itemSub}>{d.unit_name_bn} • {d.phone}</Text>
                  </View>
                  <TouchableOpacity
                    style={styles.callPill}
                    onPress={() => Linking.openURL(`tel:${d.phone}`)}
                  >
                    <Text style={styles.callPillText}>📞 কল</Text>
                  </TouchableOpacity>
                </View>
              ))}
              {renderMiniPager(donorPage, matchingDonors.length, setDonorPage)}
            </View>
          </>
        )}

        {/* 3. QR EVENT ATTENDANCE & MERIT LEADERBOARD */}
        {tab === 'qr' && (
          <>
            <View style={styles.card}>
              <Text style={styles.title}>📍 QR + GPS মিটিং/মিছিল হাজিরা চেক-ইন</Text>
              <Text style={styles.sub}>নেতার দেওয়া ইভেন্ট কোড লিখুন — GPS ভেরিফাই হয়ে লয়্যালটি পয়েন্ট যোগ হবে</Text>
              <TextInput
                style={[styles.input, { marginTop: 10, fontWeight: '800', letterSpacing: 2 }]}
                value={checkInCode}
                onChangeText={setCheckInCode}
                placeholder="যেমন: KS-SAVAR-2026"
                placeholderTextColor="#64748b"
              />
              <TouchableOpacity style={styles.primaryBtn} onPress={handleQrCheckIn}>
                <Text style={styles.primaryBtnText}>✓ GPS-সহ হাজিরা নিশ্চিত করুন (+৫০ পয়েন্ট)</Text>
              </TouchableOpacity>
            </View>

            {permissions.can_manage_events_qr && (
              <View style={styles.card}>
                <Text style={styles.title}>➕ নতুন QR ইভেন্ট কোড তৈরি করুন (নেতাদের জন্য)</Text>
                <TextInput
                  style={[styles.input, { marginTop: 8 }]}
                  value={newEventTitle}
                  onChangeText={setNewEventTitle}
                  placeholder="কর্মসূচির নাম (যেমন: তেঁতুলঝোড়া উঠান বৈঠক)"
                  placeholderTextColor="#64748b"
                />
                <Text style={{ color: '#94a3b8', fontSize: 11, fontWeight: '700', marginTop: 8, marginBottom: 4 }}>
                  📍 জিপিএস জিওফেন্সিং সীমা (ভুয়া হাজিরা রোধে):
                </Text>
                <View style={{ flexDirection: 'row', gap: 6, marginBottom: 4 }}>
                  {[
                    { r: 0, lbl: 'যেকোনো স্থান' },
                    { r: 200, lbl: '২০০ মি.' },
                    { r: 500, lbl: '৫০০ মি.' },
                    { r: 1000, lbl: '১ কি.মি.' },
                  ].map((opt) => (
                    <TouchableOpacity
                      key={opt.r}
                      onPress={() => setNewEventRadius(opt.r)}
                      style={[styles.miniChip, { flex: 1, alignItems: 'center' }, newEventRadius === opt.r && styles.miniChipActive]}
                    >
                      <Text style={[styles.miniChipText, newEventRadius === opt.r && styles.miniChipTextActive]}>
                        {opt.lbl}
                      </Text>
                    </TouchableOpacity>
                  ))}
                </View>
                <TouchableOpacity
                  style={[styles.primaryBtn, { backgroundColor: '#0e7490' }]}
                  onPress={handleCreateQrEvent}
                >
                  <Text style={[styles.primaryBtnText, { color: '#fff' }]}>ইভেন্ট QR কোড জেনারেট করুন</Text>
                </TouchableOpacity>
              </View>
            )}

            <View style={styles.card}>
              <Text style={styles.title}>🏆 সক্রিয় কর্মী মূল্যায়ন লিডারবোর্ড ({leaderboard.length} জন)</Text>
              {leaderboard.slice((leaderPage - 1) * PAGE_SIZE, leaderPage * PAGE_SIZE).map((c, idx) => (
                <View key={c.id} style={styles.listItem}>
                  <Text style={styles.rankNum}>#{(leaderPage - 1) * PAGE_SIZE + idx + 1}</Text>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.itemTitle}>{c.full_name}</Text>
                    <Text style={styles.itemSub}>{c.designation_bn} • {c.unit_name_bn}</Text>
                  </View>
                  <Text style={styles.pointsBadge}>{c.loyalty_points} pts</Text>
                </View>
              ))}
              {renderMiniPager(leaderPage, leaderboard.length, setLeaderPage)}
            </View>
          </>
        )}

        {/* 4. 1-CLICK CAMPAIGN POSTER & FRAME STUDIO */}
        {tab === 'poster' && (
          <View style={styles.card}>
            <Text style={styles.title}>🖼️ ১-ক্লিকে দলীয় পোস্টার ও ফেসবুক ব্যানার স্টুডিও</Text>
            <Text style={styles.sub}>কেন্দ্রীয় অ্যাডমিন অনুমোদিত ডিজাইন বেছে নিয়ে নিজের ছবি বসিয়ে শেয়ার করুন</Text>

            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8, marginVertical: 10 }}>
              {templates.map((t) => (
                <TouchableOpacity
                  key={t.id}
                  style={[styles.miniChip, selectedTpl?.id === t.id && styles.miniChipActive]}
                  onPress={() => setSelectedTpl(t)}
                >
                  <Text style={[styles.miniChipText, selectedTpl?.id === t.id && styles.miniChipTextActive]}>
                    {t.title_bn}
                  </Text>
                </TouchableOpacity>
              ))}
            </ScrollView>

            {/* Live Poster Preview Canvas */}
            {selectedTpl && (
              <View
                style={[
                  styles.posterCanvas,
                  { backgroundColor: selectedTpl.bg_color, borderColor: selectedTpl.accent_color },
                ]}
              >
                <Text style={[styles.posterTopLine, { color: selectedTpl.accent_color }]}>
                  ★ {selectedTpl.leader_line_bn} ★
                </Text>
                <Text style={styles.posterSlogan}>{selectedTpl.slogan_bn}</Text>
                {Boolean(posterCustomLine.trim()) && (
                  <Text style={styles.posterCustom}>{posterCustomLine}</Text>
                )}

                <View style={styles.posterFooter}>
                  <Image source={{ uri: posterPhotoUri }} style={[styles.posterAvatar, { borderColor: selectedTpl.accent_color }]} />
                  <View style={{ flex: 1 }}>
                    <Text style={styles.posterCadreName}>{currentUser.full_name}</Text>
                    <Text style={styles.posterCadreRole}>
                      {currentUser.designation_bn || ROLE_LABELS_BN[currentUser.role]}
                    </Text>
                    <Text style={styles.posterCadreUnit}>
                      {currentUser.union_name_bn || currentUser.unit_name_bn}
                    </Text>
                  </View>
                </View>
              </View>
            )}

            <TextInput
              style={[styles.input, { marginTop: 10 }]}
              value={posterCustomLine}
              onChangeText={setPosterCustomLine}
              placeholder="নিজের অতিরিক্ত শুভেচ্ছা বা স্লোগান লিখুন (ঐচ্ছিক)..."
              placeholderTextColor="#64748b"
            />

            <View style={[styles.rowGap, { marginTop: 10 }]}>
              <TouchableOpacity style={[styles.dashedBtn, { flex: 1, marginTop: 0 }]} onPress={handlePickPosterPhoto}>
                <Text style={styles.dashedBtnText}>📷 নিজের ছবি বদলান</Text>
              </TouchableOpacity>
              <TouchableOpacity style={[styles.primaryBtn, { flex: 1, marginTop: 0 }]} onPress={handleSharePoster}>
                <Text style={styles.primaryBtnText}>📤 ফেসবুক/হোয়াটসঅ্যাপে শেয়ার</Text>
              </TouchableOpacity>
            </View>
          </View>
        )}

        {/* 5. DOOR-TO-DOOR VOTER OPINION & SWING POLL */}
        {tab === 'survey' && (
          <View style={styles.card}>
            <Text style={styles.title}>📊 ডোর-টু-ডোর জনমত জরিপ ও সুইং ভোটার সার্ভে</Text>
            <Text style={styles.sub}>বাড়ি বাড়ি গিয়ে ভোটারদের মনোভাব ও স্থানীয় সমস্যা কেন্দ্রীয় ওয়ার-রুমে পাঠান</Text>

            <View style={{ marginTop: 8 }}>
              <BdAddressPicker
                value={{
                  division: currentUser.division_name_bn || 'ঢাকা',
                  district: currentUser.district_name_bn || 'ঢাকা',
                  upazila: currentUser.upazila_name_bn || 'সাভার',
                  union: surveyUnion,
                  village: surveyVillage,
                }}
                onChange={(next) => {
                  setSurveyUnion(next.union);
                  setSurveyVillage(next.village);
                }}
              />
            </View>

            <Text style={styles.label}>ভোটারের মনোভাব (Sentiment):</Text>
            <View style={styles.wrapRow}>
              {[
                { id: 'STRONG_SUPPORTER' as const, label: '🟢 আমাদের সমর্থক' },
                { id: 'SWING_UNDECIDED' as const, label: '🟡 সুইং / দোদুল্যমান' },
                { id: 'OPPONENT' as const, label: '🔴 প্রতিপক্ষ সমর্থক' },
              ].map((s) => (
                <TouchableOpacity
                  key={s.id}
                  style={[styles.miniChip, surveySentiment === s.id && styles.miniChipActive]}
                  onPress={() => setSurveySentiment(s.id)}
                >
                  <Text style={[styles.miniChipText, surveySentiment === s.id && styles.miniChipTextActive]}>
                    {s.label}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>

            <Text style={styles.label}>ভোটারের বয়স:</Text>
            <View style={styles.wrapRow}>
              {(['18-30', '31-45', '46-60', '60+'] as const).map((ag) => (
                <TouchableOpacity
                  key={ag}
                  style={[styles.miniChip, surveyAge === ag && styles.miniChipActive]}
                  onPress={() => setSurveyAge(ag)}
                >
                  <Text style={[styles.miniChipText, surveyAge === ag && styles.miniChipTextActive]}>{ag} বছর</Text>
                </TouchableOpacity>
              ))}
            </View>

            <Text style={styles.label}>এলাকার প্রধান সমস্যা / দাবি:</Text>
            <View style={styles.wrapRow}>
              {[
                'দ্রব্যমূল্যের ঊর্ধ্বগতি ও কর্মসংস্থান',
                'স্থানীয় রাস্তাঘাট ও জলাবদ্ধতা',
                'কৃষি ও সারের ন্যায্যমূল্য',
                'নিরাপত্তা ও চাঁদাবাজি বন্ধ',
              ].map((iss) => (
                <TouchableOpacity
                  key={iss}
                  style={[styles.miniChip, surveyIssue === iss && styles.miniChipActive]}
                  onPress={() => setSurveyIssue(iss)}
                >
                  <Text style={[styles.miniChipText, surveyIssue === iss && styles.miniChipTextActive]}>{iss}</Text>
                </TouchableOpacity>
              ))}
            </View>

            <Text style={styles.label}>অতিরিক্ত মন্তব্য</Text>
            <TextInput
              style={[styles.input, { minHeight: 60 }]}
              multiline
              value={surveyNotes}
              onChangeText={setSurveyNotes}
              placeholder="ভোটারের বিশেষ কোনো প্রত্যাশা থাকলে লিখুন..."
              placeholderTextColor="#64748b"
            />

            <TouchableOpacity style={styles.primaryBtn} onPress={handleSurveySubmit}>
              <Text style={styles.primaryBtnText}>📊 জরিপ জমা দিন</Text>
            </TouchableOpacity>
          </View>
        )}
      </ScrollView>
    </View>
  );
};

const baseStyles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#080d1a' },
  strip: {
    maxHeight: 54,
    paddingVertical: 8,
    backgroundColor: '#0f172a',
    borderBottomWidth: 1,
    borderBottomColor: '#1e293b',
  },
  tabPill: {
    paddingHorizontal: 13,
    paddingVertical: 7,
    borderRadius: 12,
    backgroundColor: '#080d1a',
    borderWidth: 1,
    borderColor: '#1e293b',
  },
  tabPillActive: { backgroundColor: '#10b98125', borderColor: '#10b981' },
  tabText: { color: '#94a3b8', fontSize: 12, fontWeight: '700' },
  tabTextActive: { color: '#34d399', fontWeight: '900' },
  card: {
    backgroundColor: '#0f172a',
    borderRadius: 20,
    padding: 15,
    borderWidth: 1,
    borderColor: '#1e293b',
  },
  title: { color: '#fff', fontSize: 14, fontWeight: '900' },
  sub: { color: '#94a3b8', fontSize: 11, marginTop: 3, lineHeight: 16 },
  label: { color: '#94a3b8', fontSize: 11, fontWeight: '700', marginTop: 10, marginBottom: 4 },
  input: {
    backgroundColor: '#080d1a',
    borderWidth: 1,
    borderColor: '#1e293b',
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 10,
    color: '#fff',
    fontSize: 13,
  },
  rowGap: { flexDirection: 'row', gap: 8, marginTop: 8 },
  wrapRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginTop: 4 },
  miniChip: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 10,
    backgroundColor: '#080d1a',
    borderWidth: 1,
    borderColor: '#334155',
  },
  miniChipActive: { backgroundColor: '#10b98125', borderColor: '#10b981' },
  miniChipText: { color: '#94a3b8', fontSize: 11, fontWeight: '700' },
  miniChipTextActive: { color: '#34d399', fontWeight: '900' },
  dashedBtn: {
    marginTop: 12,
    paddingVertical: 11,
    borderRadius: 12,
    borderWidth: 1,
    borderStyle: 'dashed',
    borderColor: '#10b98166',
    backgroundColor: '#080d1a',
    alignItems: 'center',
  },
  dashedBtnText: { color: '#e2e8f0', fontSize: 11, fontWeight: '800' },
  primaryBtn: {
    marginTop: 12,
    backgroundColor: '#10b981',
    paddingVertical: 13,
    borderRadius: 13,
    alignItems: 'center',
  },
  primaryBtnText: { color: '#03150e', fontWeight: '900', fontSize: 13 },
  listItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: '#1e293b',
  },
  itemTitle: { color: '#fff', fontSize: 12, fontWeight: '800' },
  itemSub: { color: '#cbd5e1', fontSize: 11, marginTop: 2 },
  itemMeta: { color: '#64748b', fontSize: 10, marginTop: 2 },
  badge: { fontSize: 10, fontWeight: '800', paddingHorizontal: 8, paddingVertical: 3, borderRadius: 8 },
  badgeGreen: { backgroundColor: '#10b98122', color: '#34d399' },
  badgeAmber: { backgroundColor: '#f59e0b22', color: '#fbbf24' },
  callPill: { backgroundColor: '#10b981', paddingHorizontal: 12, paddingVertical: 7, borderRadius: 10 },
  callPillText: { color: '#03150e', fontWeight: '900', fontSize: 11 },
  rankNum: { color: '#fbbf24', fontSize: 15, fontWeight: '900', width: 28 },
  pointsBadge: { color: '#34d399', fontSize: 12, fontWeight: '900', backgroundColor: '#10b98118', paddingHorizontal: 8, paddingVertical: 4, borderRadius: 8 },
  posterCanvas: {
    borderRadius: 20,
    borderWidth: 2,
    padding: 18,
    marginTop: 6,
  },
  posterTopLine: { fontSize: 10, fontWeight: '900', textAlign: 'center', letterSpacing: 0.5 },
  posterSlogan: { color: '#fff', fontSize: 17, fontWeight: '900', textAlign: 'center', marginTop: 10, lineHeight: 24 },
  posterCustom: { color: '#fde68a', fontSize: 12, fontWeight: '700', textAlign: 'center', marginTop: 6 },
  posterFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginTop: 16,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: 'rgba(255,255,255,0.2)',
  },
  posterAvatar: { width: 58, height: 58, borderRadius: 16, borderWidth: 2 },
  posterCadreName: { color: '#fff', fontSize: 15, fontWeight: '900' },
  posterCadreRole: { color: '#e2e8f0', fontSize: 11, fontWeight: '700', marginTop: 2 },
  posterCadreUnit: { color: '#a7f3d0', fontSize: 10, marginTop: 2 },
});
