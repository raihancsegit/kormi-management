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
} from 'react-native';
import { CadreUser, DetentionDocument, DetentionRecord, DetentionStatus } from '../types';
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
};

export const DetentionRegistryScreen: React.FC<DetentionRegistryScreenProps> = ({
  currentUser,
}) => {
  const theme = useTheme();
  const isLight = theme.isLight;
  const styles = useMemo(() => adaptStylesForTheme(baseStyles, isLight), [isLight]);

  const myRank = ROLE_RANK[currentUser.role] ?? 1;
  const [records, setRecords] = useState<DetentionRecord[]>([]);
  const [summary, setSummary] = useState({
    total_records: 0,
    my_submissions: 0,
    currently_in_jail: 0,
    on_remand: 0,
    repeat_detainees: 0,
    upcoming_hearings_7d: 0,
    total_legal_fund_bdt: 0,
  });
  const [filterMode, setFilterMode] = useState<'ALL' | 'MINE' | 'REPEAT' | 'REMAND' | 'JAIL' | 'BAIL'>('ALL');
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
        filterMode === 'REMAND'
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
    setRecords(res.items);
    setSummary(res.summary);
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

  const handleShareLawyerBrief = async (rec: DetentionRecord) => {
    const latest = rec.episodes[rec.episodes.length - 1];
    await Share.share({
      message: `⚖️ আইনি সহায়তা সংক্ষিপ্তসার\nনাম: ${rec.full_name} (${rec.designation_bn})\nইউনিট: ${rec.unit_name_bn}\nমোট গ্রেপ্তার: ${rec.arrest_count} বার\nবর্তমান অবস্থা: ${STATUS_LABEL[rec.current_status].text}\nকারাগার/থানা: ${rec.current_jail_bn || latest?.thana_or_agency_bn || ''}\nমামলা: ${latest?.case_fir_no || ''}\nপরবর্তী হাজিরা: ${rec.next_hearing_date || 'নির্ধারিত হয়নি'}`,
    });
  };

  return (
    <View style={styles.container}>
      {/* Strict Privacy Scope Header */}
      <View style={styles.securityStrip}>
        <Text style={styles.securityStripText}>
          🔐 গোপনীয় কারাবন্দি ও পুনঃগ্রেপ্তার রেজিস্ট্রি —{' '}
          {myRank >= 7
            ? 'সারাদেশ (কেন্দ্রীয় লিগ্যাল সেল)'
            : myRank >= 3
            ? 'শুধুমাত্র আপনার অনুমোদিত এলাকার তালিকা'
            : 'শুধুমাত্র আপনার নিজের রিপোর্টকৃত তালিকা'}
        </Text>
      </View>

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
                    onPress={() => rec.lawyer_phone && Linking.openURL(`tel:${rec.lawyer_phone}`).catch(() => {})}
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
