import React, { useState, useEffect, useCallback, useMemo } from 'react';
import {
  StyleSheet,
  Text,
  View,
  TouchableOpacity,
  ScrollView,
  TextInput,
  Alert,
  Image,
  Modal,
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  Linking,
} from 'react-native';
import { CadreUser, PartyWing, PointActivityEntry, RolePermissions } from '../types';
import {
  getApiBase,
  mobileApi,
  PARTY_WING_COLORS,
  PARTY_WING_LABELS_BN,
  PARTY_WING_LIST,
  PARTY_WING_SHORT_BN,
  PERMISSION_LABELS_BN,
  ROLE_LABELS_BN,
  setApiBase,
} from '../config/api';
import { BD_DIVISIONS_DISTRICTS } from '../config/bdGeoData';
import { BdAddressPicker } from '../components/BdAddressPicker';
import { pickPhotoFromGalleryDetailed, takePhotoWithCameraDetailed } from '../utils/deviceHardware';
import { clearLocalPrivacyCache, saveDisguisePin } from '../utils/offlineQueue';
import { adaptStylesForTheme, useTheme } from '../context/ThemeContext';

interface ProfileScreenProps {
  currentUser: CadreUser;
  permissions: RolePermissions;
  disguisePin?: string;
  passkeyEnabled?: boolean;
  onOpenPasskeySetup?: () => void;
  onLockAppNow?: () => void;
  onChangeDisguisePin?: (pin: string) => void;
  onActivateDisguise?: () => void;
  onRefreshPermissions: () => Promise<void>;
  onProfileUpdated?: (updated: CadreUser) => Promise<void> | void;
  onLogout: () => void;
}

const BLOOD_GROUPS = ['O+', 'O-', 'A+', 'A-', 'B+', 'B-', 'AB+', 'AB-'];

export const ProfileScreen: React.FC<ProfileScreenProps> = ({
  currentUser,
  permissions,
  disguisePin = '1971',
  passkeyEnabled = false,
  onOpenPasskeySetup,
  onLockAppNow,
  onChangeDisguisePin,
  onActivateDisguise,
  onRefreshPermissions,
  onProfileUpdated,
  onLogout,
}) => {
  const theme = useTheme();
  const styles = useMemo(() => adaptStylesForTheme(baseStyles, theme.isLight), [theme.isLight]);
  const [serverInput, setServerInput] = useState(getApiBase());
  const [pinDraft, setPinDraft] = useState(disguisePin);
  const [accountLoginPinDraft, setAccountLoginPinDraft] = useState('');
  const [savingLoginPin, setSavingLoginPin] = useState(false);
  const [syncing, setSyncing] = useState(false);

  // Paginated Party Work & Points Activity Ledger
  const [pointLogs, setPointLogs] = useState<PointActivityEntry[]>([]);
  const [ptsPage, setPtsPage] = useState(1);
  const [ptsTotal, setPtsTotal] = useState(0);
  const [ptsTotalPages, setPtsTotalPages] = useState(1);
  const [loadingPts, setLoadingPts] = useState(false);
  const [hierarchyStats, setHierarchyStats] = useState<Awaited<ReturnType<typeof mobileApi.getHierarchyStats>>>(null);
  const [dailyBriefing, setDailyBriefing] = useState<Awaited<ReturnType<typeof mobileApi.getDailyBriefing>>>(null);
  const [qrTokenInput, setQrTokenInput] = useState('');
  const [qrVerifyResult, setQrVerifyResult] = useState<Awaited<ReturnType<typeof mobileApi.verifyCadreQr>>>(null);
  const [verifyingQr, setVerifyingQr] = useState(false);
  const [activeHierarchyPanel, setActiveHierarchyPanel] = useState<'NONE' | 'PERF' | 'ONLINE' | 'PENDING'>('NONE');
  const [approvingId, setApprovingId] = useState<string | null>(null);
  const [leaderNoticeTitle, setLeaderNoticeTitle] = useState('');
  const [leaderNoticeBody, setLeaderNoticeBody] = useState('');
  const [sendingLeaderNotice, setSendingLeaderNotice] = useState(false);

  const reloadHierarchyStats = useCallback(() => {
    mobileApi.getHierarchyStats(currentUser.id).then((res) => {
      if (res) setHierarchyStats(res);
    });
    mobileApi.getDailyBriefing(currentUser.id).then((res) => {
      if (res) setDailyBriefing(res);
    });
  }, [currentUser.id]);

  useEffect(() => {
    reloadHierarchyStats();
  }, [reloadHierarchyStats]);

  const handleMobileApproval = async (applicantId: string, applicantName: string, status: 'APPROVED' | 'REJECTED') => {
    setApprovingId(applicantId);
    try {
      const updated = await mobileApi.approveOrRejectCadre(applicantId, {
        status,
        approver_id: currentUser.id,
        approver_name: currentUser.full_name,
        approver_role: currentUser.designation_bn || ROLE_LABELS_BN[currentUser.role],
        approver_unit: currentUser.unit_name_bn,
        approval_note: status === 'APPROVED' ? 'মোবাইল অ্যাপ থেকে নেতা কর্তৃক অনুমোদিত' : 'তথ্য অসঙ্গতির কারণে বাতিল',
      });
      if (updated) {
        Alert.alert(
          status === 'APPROVED' ? '✅ অনুমোদিত হয়েছে' : '✕ বাতিল হয়েছে',
          `${applicantName}-এর আবেদন ${status === 'APPROVED' ? 'অ্যাপ্রুভ' : 'বাতিল'} করা হয়েছে।`
        );
        reloadHierarchyStats();
      } else {
        Alert.alert('ব্যর্থ হয়েছে', 'সার্ভারে সংযোগ পাওয়া যায়নি বা আপনার অনুমোদনের অনুমতি নেই।');
      }
    } finally {
      setApprovingId(null);
    }
  };

  // Self-Service Edit Profile & Photo Modal State
  const [showEditModal, setShowEditModal] = useState(false);
  const [savingProfile, setSavingProfile] = useState(false);
  const [editName, setEditName] = useState(currentUser.full_name || '');
  const [editPhone, setEditPhone] = useState(currentUser.phone || '');
  const [editEmail, setEditEmail] = useState(currentUser.email || '');
  const [editNid, setEditNid] = useState(currentUser.nid_number || '');
  const [editBlood, setEditBlood] = useState(currentUser.blood_group || 'O+');
  const [editWing, setEditWing] = useState<PartyWing>(currentUser.wing || 'AWAMI_LEAGUE');
  const [editDesignation, setEditDesignation] = useState(currentUser.designation_bn || '');
  const [editBio, setEditBio] = useState(currentUser.bio_bn || '');
  const [editAvatar, setEditAvatar] = useState(currentUser.avatar_url || '');
  const [editDivision, setEditDivision] = useState(currentUser.division_name_bn || 'ঢাকা');
  const [editDistrict, setEditDistrict] = useState(currentUser.district_name_bn || 'ঢাকা');
  const [editUpazila, setEditUpazila] = useState(currentUser.upazila_name_bn || '');
  const [editUnion, setEditUnion] = useState(currentUser.union_name_bn || '');
  const [editVillage, setEditVillage] = useState(currentUser.village_name_bn || '');

  const loadPointsPage = useCallback(
    async (pageNum: number) => {
      setLoadingPts(true);
      try {
        const res = await mobileApi.getPointActivities(currentUser.id, pageNum, 5);
        setPointLogs(res.items);
        setPtsTotal(res.total);
        setPtsPage(res.page);
        setPtsTotalPages(res.totalPages);
      } finally {
        setLoadingPts(false);
      }
    },
    [currentUser.id]
  );

  useEffect(() => {
    loadPointsPage(1);
  }, [loadPointsPage, currentUser.loyalty_points]);

  const openEditProfile = () => {
    setEditName(currentUser.full_name || '');
    setEditPhone(currentUser.phone || '');
    setEditEmail(currentUser.email || '');
    setEditNid(currentUser.nid_number || '');
    setEditBlood(currentUser.blood_group || 'O+');
    setEditWing(currentUser.wing || 'AWAMI_LEAGUE');
    setEditDesignation(currentUser.designation_bn || '');
    setEditBio(currentUser.bio_bn || '');
    setEditAvatar(currentUser.avatar_url || '');
    setEditDivision(currentUser.division_name_bn || 'ঢাকা');
    setEditDistrict(currentUser.district_name_bn || 'ঢাকা');
    setEditUpazila(currentUser.upazila_name_bn || '');
    setEditUnion(currentUser.union_name_bn || '');
    setEditVillage(currentUser.village_name_bn || '');
    setShowEditModal(true);
  };

  const currentDivObj =
    BD_DIVISIONS_DISTRICTS.find((d) => d.bn === editDivision) || BD_DIVISIONS_DISTRICTS[0];

  const handleSelectEditDivision = (divBn: string) => {
    setEditDivision(divBn);
    const found = BD_DIVISIONS_DISTRICTS.find((d) => d.bn === divBn);
    if (found && found.districts.length > 0) setEditDistrict(found.districts[0]);
  };

  const handlePickAvatar = async (source: 'camera' | 'gallery') => {
    const outcome =
      source === 'camera'
        ? await takePhotoWithCameraDetailed()
        : await pickPhotoFromGalleryDetailed();
    if (outcome.status === 'ok') {
      setEditAvatar(outcome.photo.uri);
      Alert.alert(
        'ছবি নির্বাচিত ✓',
        'আপনার নতুন প্রোফাইল ছবি যুক্ত হয়েছে। নিচে "সংরক্ষণ করুন" ট্যাপ করুন।'
      );
    }
    // If canceled -> stay quiet cleanly! If denied -> deviceHardware already showed Settings prompt!
  };

  const handleSaveProfile = async () => {
    if (!editName.trim()) {
      Alert.alert('নাম আবশ্যক', 'আপনার পুরো নাম লিখুন।');
      return;
    }
    if (!/^01[3-9]\d{8}$/.test(editPhone.trim())) {
      Alert.alert('মোবাইল নম্বর সঠিক নয়', '১১-সংখ্যার সঠিক বাংলাদেশি মোবাইল নম্বর দিন।');
      return;
    }
    setSavingProfile(true);
    try {
      const payload = {
        full_name: editName.trim(),
        phone: editPhone.trim(),
        email: editEmail.trim() || undefined,
        nid_number: editNid.trim() || undefined,
        blood_group: editBlood,
        wing: editWing,
        designation_bn: editDesignation.trim() || currentUser.designation_bn,
        bio_bn: editBio.trim() || undefined,
        avatar_url: editAvatar || undefined,
        division_name_bn: editDivision,
        district_name_bn: editDistrict,
        upazila_name_bn: editUpazila.trim(),
        union_name_bn: editUnion.trim(),
        village_name_bn: editVillage.trim(),
      };
      const { user, synced, error } = await mobileApi.updateMyProfile(currentUser.id, payload);
      if (error) {
        Alert.alert('ত্রুটি', error);
        return;
      }
      const nextUser: CadreUser = user || {
        ...currentUser,
        ...payload,
        unit_name_bn:
          [editVillage.trim(), editUnion.trim(), editUpazila.trim(), editDistrict]
            .filter(Boolean)
            .join(' • ') || currentUser.unit_name_bn,
        profile_updated_at: 'এইমাত্র',
      };
      if (onProfileUpdated) await onProfileUpdated(nextUser);
      setShowEditModal(false);
      Alert.alert(
        synced ? '✅ প্রোফাইল ও ছবি আপডেট সম্পন্ন!' : '📴 অফলাইনে সেভ হয়েছে',
        synced
          ? 'আপনার নতুন তথ্য ও ছবি কেন্দ্রীয় ওয়েব অ্যাডমিন ড্যাশবোর্ডে সাথে সাথেই সিঙ্ক হয়ে গেছে!'
          : 'ইন্টারনেট পেলেই আপনার নতুন প্রোফাইল তথ্য ওয়েব ড্যাশবোর্ডে অটো-সিঙ্ক হয়ে যাবে।'
      );
    } finally {
      setSavingProfile(false);
    }
  };

  const handleSyncServer = async () => {
    setApiBase(serverInput);
    setSyncing(true);
    try {
      await onRefreshPermissions();
      await loadPointsPage(1);
      Alert.alert(
        'সিঙ্ক সম্পন্ন ✓',
        'অ্যাডমিন ড্যাশবোর্ড থেকে সর্বশেষ রোল পারমিশন, প্রোফাইল এবং দলীয় পয়েন্ট আপডেট করা হয়েছে!'
      );
    } finally {
      setSyncing(false);
    }
  };

  return (
    <ScrollView style={styles.container} contentContainerStyle={{ padding: 16, gap: 14, paddingBottom: 44 }}>
      {/* Digital Smart ID Card with Official Logo, Wing Badge & Edit Profile CTA */}
      <View style={styles.idCard}>
        <View style={styles.idTopRow}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 7 }}>
            <Image
              source={require('../../assets/al-logo.png')}
              style={{
                width: 26,
                height: 26,
                borderRadius: 13,
                backgroundColor: '#FFFFFF',
                borderWidth: 1,
                borderColor: '#F42A41',
              }}
              resizeMode="contain"
            />
            <Text style={styles.idBrand}>বাংলাদেশ আওয়ামী লীগ • স্মার্ট আইডি</Text>
          </View>
          <View style={styles.providerBadge}>
            <Text style={styles.providerText}>
              {currentUser.auth_provider === 'google'
                ? 'Google লগইন'
                : currentUser.auth_provider === 'facebook'
                ? 'Facebook লগইন'
                : 'OTP ভেরিফাইড'}
            </Text>
          </View>
        </View>

        <View
          style={{
            alignSelf: 'flex-start',
            backgroundColor: PARTY_WING_COLORS[currentUser.wing || 'AWAMI_LEAGUE'],
            paddingHorizontal: 10,
            paddingVertical: 4,
            borderRadius: 99,
            marginBottom: 10,
          }}
        >
          <Text style={{ color: '#FFFFFF', fontSize: 10.5, fontWeight: '900' }}>
            🏛️ {PARTY_WING_LABELS_BN[currentUser.wing || 'AWAMI_LEAGUE']}
          </Text>
        </View>

        <View style={styles.avatarRow}>
          {currentUser.avatar_url ? (
            <Image source={{ uri: currentUser.avatar_url }} style={styles.avatarImg} />
          ) : (
            <View style={styles.avatarFallback}>
              <Text style={styles.avatarFallbackText}>
                {(currentUser.full_name || 'ক').charAt(0)}
              </Text>
            </View>
          )}
          <View style={{ flex: 1 }}>
            <Text style={styles.name}>{currentUser.full_name}</Text>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginTop: 4 }}>
              <View style={{
                paddingHorizontal: 8,
                paddingVertical: 2,
                borderRadius: 999,
                backgroundColor: currentUser.role === 'MP_CONSTITUENCY'
                  ? 'rgba(245, 158, 11, 0.2)'
                  : currentUser.role.startsWith('LEADER')
                  ? 'rgba(6, 182, 212, 0.2)'
                  : 'rgba(16, 185, 129, 0.2)',
                borderWidth: 1,
                borderColor: currentUser.role === 'MP_CONSTITUENCY'
                  ? '#f59e0b'
                  : currentUser.role.startsWith('LEADER')
                  ? '#06b6d4'
                  : '#10b981',
              }}>
                <Text style={{ fontSize: 10, fontWeight: '800', color: '#f8fafc' }}>
                  {currentUser.role === 'MP_CONSTITUENCY'
                    ? '🏛️ এমপি'
                    : ['PRIME_MINISTER', 'CENTRAL_PRESIDIUM', 'HIGH_COMMAND_CENTRAL'].includes(currentUser.role)
                    ? '🛡️ কেন্দ্রীয়'
                    : currentUser.role.startsWith('LEADER')
                    ? '⭐ নেতা'
                    : '✊ কর্মী'}
                </Text>
              </View>
              {Boolean(currentUser.is_former_leader) && (
                <View style={{
                  paddingHorizontal: 8,
                  paddingVertical: 2,
                  borderRadius: 999,
                  backgroundColor: 'rgba(244, 63, 94, 0.2)',
                  borderWidth: 1,
                  borderColor: '#f43f5e',
                }}>
                  <Text style={{ fontSize: 10, fontWeight: '800', color: '#fda4af' }}>
                    🏅 প্রাক্তন নেতা
                  </Text>
                </View>
              )}
            </View>
            <Text style={styles.role}>
              {ROLE_LABELS_BN[currentUser.role]} • {currentUser.designation_bn}
            </Text>
            {Boolean(currentUser.former_designation_bn || currentUser.tenure_start_date) && (
              <Text style={{ color: '#fbbf24', fontSize: 10, marginTop: 2 }}>
                {currentUser.former_designation_bn ? `সাবেক: ${currentUser.former_designation_bn} • ` : ''}
                {currentUser.tenure_start_date
                  ? `মেয়াদ: ${currentUser.tenure_start_date} — ${currentUser.tenure_end_date || 'চলমান'}`
                  : ''}
              </Text>
            )}
            <Text style={styles.unit}>
              📍 {[currentUser.village_name_bn, currentUser.union_name_bn, currentUser.upazila_name_bn, currentUser.district_name_bn]
                .filter(Boolean)
                .join(', ') || currentUser.unit_name_bn}
            </Text>
          </View>
        </View>

        {Boolean(currentUser.bio_bn) && (
          <Text style={styles.bioText}>📝 {currentUser.bio_bn}</Text>
        )}

        <View style={styles.qrFooter}>
          <View style={{ flex: 1 }}>
            <Text style={styles.metaLabel}>
              📱 {currentUser.phone} • 🩸 {currentUser.blood_group || 'O+'}
            </Text>
            {Boolean(currentUser.email) && (
              <Text style={styles.metaLabel}>✉️ {currentUser.email}</Text>
            )}
            <Text style={styles.metaLabel}>🏅 দলীয় অবদান পয়েন্ট: {currentUser.loyalty_points}</Text>
            <Text style={styles.qrToken}>{currentUser.qr_code_token || 'QR-KS-VERIFIED'}</Text>
          </View>
          <View style={styles.qrBox}>
            <Text style={styles.qrBoxText}>QR{'\n'}ID</Text>
          </View>
        </View>

        <TouchableOpacity style={styles.editProfileBtn} onPress={openEditProfile}>
          <Text style={styles.editProfileBtnText}>✏️ প্রোফাইল তথ্য ও ছবি পরিবর্তন করুন</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.editProfileBtn, { marginTop: 8, backgroundColor: '#065f46', borderColor: '#10b981' }]}
          onPress={() => {
            const url = `${getApiBase()}/cadres/${encodeURIComponent(currentUser.id)}/appointment-letter`;
            Linking.openURL(url).catch(() => {
              Alert.alert('দায়িত্বপত্র', 'ব্রাউজার খোলা যায়নি। লিংক: ' + url);
            });
          }}
        >
          <Text style={styles.editProfileBtnText}>📜 ১-ট্যাপ ডিজিটাল দায়িত্বপত্র ও স্মার্ট আইডি PDF</Text>
        </TouchableOpacity>
      </View>

      {/* Role Badge & Live Subordinates Online + Performance Card */}
      <View style={[styles.card, { borderColor: '#10b98144' }]}>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
          <View style={{ flex: 1 }}>
            <Text style={[styles.cardTitle, { color: '#34d399' }]}>
              🛡️ আমার পদবি ও অধীনস্থ টিম
            </Text>
            <Text style={styles.cardSub}>
              রোল: {ROLE_LABELS_BN[currentUser.role] || currentUser.role}
              {currentUser.constituency_name_bn ? ` • ${currentUser.constituency_name_bn}` : ''}
            </Text>
          </View>
          {hierarchyStats && hierarchyStats.viewer.rank >= 3 && (
            <TouchableOpacity
              onPress={() => setActiveHierarchyPanel((v) => (v === 'PERF' ? 'NONE' : 'PERF'))}
              style={{ backgroundColor: '#052e16', borderWidth: 1, borderColor: '#10b98155', paddingHorizontal: 10, paddingVertical: 5, borderRadius: 10 }}
            >
              <Text style={{ color: '#6ee7b7', fontSize: 10.5, fontWeight: '800' }}>
                {activeHierarchyPanel === 'PERF' ? 'বন্ধ করুন' : 'পারফরম্যান্স দেখুন'}
              </Text>
            </TouchableOpacity>
          )}
        </View>

        <View style={{ flexDirection: 'row', gap: 8 }}>
          <View style={{ flex: 1, backgroundColor: '#080d1a', borderRadius: 12, padding: 10, borderWidth: 1, borderColor: '#1e293b', alignItems: 'center' }}>
            <Text style={{ color: '#fff', fontSize: 16, fontWeight: '900' }}>
              {hierarchyStats ? hierarchyStats.summary.subordinates_total : '—'}
            </Text>
            <Text style={{ color: '#94a3b8', fontSize: 10, fontWeight: '700', marginTop: 2 }}>👥 অধীনে মোট</Text>
          </View>
          <TouchableOpacity
            onPress={() => setActiveHierarchyPanel((v) => (v === 'ONLINE' ? 'NONE' : 'ONLINE'))}
            style={{ flex: 1, backgroundColor: '#052e16', borderRadius: 12, padding: 10, borderWidth: 1, borderColor: '#10b98155', alignItems: 'center' }}
          >
            <Text style={{ color: '#34d399', fontSize: 16, fontWeight: '900' }}>
              {hierarchyStats ? hierarchyStats.summary.subordinates_online : '—'}
            </Text>
            <Text style={{ color: '#6ee7b7', fontSize: 10, fontWeight: '700', marginTop: 2 }}>🟢 এখন অনলাইনে</Text>
          </TouchableOpacity>
          <TouchableOpacity
            onPress={() => setActiveHierarchyPanel((v) => (v === 'PENDING' ? 'NONE' : 'PENDING'))}
            style={{ flex: 1, backgroundColor: '#080d1a', borderRadius: 12, padding: 10, borderWidth: 1, borderColor: '#f59e0b44', alignItems: 'center' }}
          >
            <Text style={{ color: '#fbbf24', fontSize: 16, fontWeight: '900' }}>
              {hierarchyStats ? hierarchyStats.summary.pending_approvals : '—'}
            </Text>
            <Text style={{ color: '#fcd34d', fontSize: 10, fontWeight: '700', marginTop: 2 }}>⏳ অনুমোদন বাকি</Text>
          </TouchableOpacity>
        </View>

        {activeHierarchyPanel === 'ONLINE' && hierarchyStats && (
          <View style={{ marginTop: 12, gap: 6, borderTopWidth: 1, borderTopColor: '#1e293b', paddingTop: 10 }}>
            <Text style={{ color: '#34d399', fontSize: 11.5, fontWeight: '900' }}>
              🟢 এই মুহূর্তে অনলাইনে আছেন ({hierarchyStats.online_users_list?.length || 0} জন)
            </Text>
            {!hierarchyStats.online_users_list || hierarchyStats.online_users_list.length === 0 ? (
              <Text style={{ color: '#64748b', fontSize: 11 }}>গত ১০ মিনিটে কোনো অধীনস্থ কর্মী অনলাইনে পাওয়া যায়নি।</Text>
            ) : (
              hierarchyStats.online_users_list.slice(0, 10).map((ou) => (
                <View key={ou.id} style={{ backgroundColor: '#080d1a', borderRadius: 10, padding: 8, borderWidth: 1, borderColor: '#1e293b' }}>
                  <Text style={{ color: '#fff', fontSize: 11.5, fontWeight: '800' }}>🟢 {ou.full_name}</Text>
                  <Text style={{ color: '#34d399', fontSize: 10 }}>{ou.role_label_bn}</Text>
                  <Text style={{ color: '#94a3b8', fontSize: 10 }}>📍 {ou.location_label_bn}</Text>
                </View>
              ))
            )}
          </View>
        )}

        {activeHierarchyPanel === 'PENDING' && hierarchyStats && hierarchyStats.viewer.rank >= 3 && (
          <View style={{ marginTop: 12, gap: 8, borderTopWidth: 1, borderTopColor: '#1e293b', paddingTop: 10 }}>
            <Text style={{ color: '#fbbf24', fontSize: 11.5, fontWeight: '900' }}>
              ⏳ অনুমোদনের অপেক্ষায় ({hierarchyStats.pending_approvals_list?.length || 0} জন)
            </Text>
            {!hierarchyStats.pending_approvals_list || hierarchyStats.pending_approvals_list.length === 0 ? (
              <Text style={{ color: '#64748b', fontSize: 11 }}>আপনার এলাকায় কোনো পেন্ডিং আবেদন নেই।</Text>
            ) : (
              hierarchyStats.pending_approvals_list.map((pa) => (
                <View key={pa.id} style={{ backgroundColor: '#080d1a', borderRadius: 10, padding: 10, borderWidth: 1, borderColor: '#f59e0b44', gap: 6 }}>
                  <View>
                    <Text style={{ color: '#fff', fontSize: 12, fontWeight: '900' }}>{pa.full_name} ({pa.phone})</Text>
                    <Text style={{ color: '#fcd34d', fontSize: 10 }}>{pa.role_label_bn}</Text>
                    <Text style={{ color: '#94a3b8', fontSize: 10 }}>📍 {pa.location_label_bn}</Text>
                  </View>
                  <View style={{ flexDirection: 'row', gap: 8 }}>
                    <TouchableOpacity
                      disabled={approvingId === pa.id}
                      onPress={() => handleMobileApproval(pa.id, pa.full_name, 'APPROVED')}
                      style={{ flex: 1, backgroundColor: '#059669', paddingVertical: 7, borderRadius: 8, alignItems: 'center' }}
                    >
                      <Text style={{ color: '#fff', fontSize: 11, fontWeight: '900' }}>✓ অ্যাপ্রুভ করুন</Text>
                    </TouchableOpacity>
                    <TouchableOpacity
                      disabled={approvingId === pa.id}
                      onPress={() => handleMobileApproval(pa.id, pa.full_name, 'REJECTED')}
                      style={{ backgroundColor: '#4c0519', borderWidth: 1, borderColor: '#e11d4866', paddingHorizontal: 14, paddingVertical: 7, borderRadius: 8, alignItems: 'center' }}
                    >
                      <Text style={{ color: '#fda4af', fontSize: 11, fontWeight: '800' }}>✕ বাতিল</Text>
                    </TouchableOpacity>
                  </View>
                </View>
              ))
            )}
          </View>
        )}

        {activeHierarchyPanel === 'PERF' && hierarchyStats && (
          <View style={{ marginTop: 12, gap: 8, borderTopWidth: 1, borderTopColor: '#1e293b', paddingTop: 10 }}>
            <Text style={{ color: '#fbbf24', fontSize: 11.5, fontWeight: '900' }}>
              🏆 সেরা পারফর্মার ও কে কতজন যুক্ত করেছেন
            </Text>
            {hierarchyStats.top_performers.slice(0, 5).map((p, idx) => (
              <View
                key={p.id}
                style={{
                  backgroundColor: '#080d1a',
                  borderRadius: 10,
                  padding: 9,
                  borderWidth: 1,
                  borderColor: '#1e293b',
                  flexDirection: 'row',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                }}
              >
                <View style={{ flex: 1, paddingRight: 8 }}>
                  <Text style={{ color: '#fff', fontSize: 12, fontWeight: '800' }}>
                    {idx + 1}. {p.full_name} {p.is_online ? '🟢' : ''}
                  </Text>
                  <Text style={{ color: '#94a3b8', fontSize: 10 }}>
                    {p.role_label_bn} • {p.location_label_bn}
                  </Text>
                </View>
                <View style={{ alignItems: 'flex-end' }}>
                  <Text style={{ color: '#34d399', fontSize: 11, fontWeight: '900' }}>⭐ {p.performance_score}</Text>
                  <Text style={{ color: '#cbd5e1', fontSize: 9.5 }}>
                    যুক্ত: {p.added_cadres_count} | কাজ: {p.tasks_count}
                  </Text>
                </View>
              </View>
            ))}
          </View>
        )}
      </View>

      {/* Leader-Only Extra Options & Settings (hidden from normal Kormis!) */}
      {hierarchyStats && hierarchyStats.viewer.rank >= 2 && (
        <View style={[styles.card, { borderColor: '#f59e0b55' }]}>
          <Text style={[styles.cardTitle, { color: '#fbbf24' }]}>
            ⭐ নেতা কমান্ড ও বাড়তি সেটিংস (শুধুমাত্র নেতাদের জন্য)
          </Text>
          <Text style={styles.cardSub}>
            এখান থেকে আপনার অধীনস্থ কর্মীদের জন্য জরুরি নোটিশ পাঠান, অনুমোদন দিন এবং পারফরম্যান্স মনিটর করুন।
          </Text>
          <View style={{ marginTop: 10, gap: 8 }}>
            <TextInput
              style={styles.input}
              placeholder="জরুরি নোটিশের শিরোনাম..."
              placeholderTextColor="#64748b"
              value={leaderNoticeTitle}
              onChangeText={setLeaderNoticeTitle}
            />
            <TextInput
              style={[styles.input, { minHeight: 56 }]}
              placeholder="কর্মীদের উদ্দেশ্যে নির্দেশনা লিখুন..."
              placeholderTextColor="#64748b"
              multiline
              value={leaderNoticeBody}
              onChangeText={setLeaderNoticeBody}
            />
            <TouchableOpacity
              disabled={sendingLeaderNotice}
              onPress={async () => {
                if (!leaderNoticeTitle.trim() || !leaderNoticeBody.trim()) {
                  Alert.alert('তথ্য দিন', 'শিরোনাম ও নির্দেশনা লিখুন।');
                  return;
                }
                setSendingLeaderNotice(true);
                try {
                  const created = await mobileApi.createNoticeItem({
                    title_bn: leaderNoticeTitle.trim(),
                    full_body_bn: leaderNoticeBody.trim(),
                    category: 'URGENT_DIRECTIVE',
                    issued_by_bn: `${currentUser.full_name} (${currentUser.designation_bn || ROLE_LABELS_BN[currentUser.role]})`,
                  });
                  if (created) {
                    setLeaderNoticeTitle('');
                    setLeaderNoticeBody('');
                    Alert.alert('✅ নোটিশ পাঠানো হয়েছে', 'সকল কর্মীর নোটিশ বোর্ডে এবং পুশ অ্যালার্টে পৌঁছে গেছে!');
                  } else {
                    Alert.alert('ত্রুটি', 'নোটিশ পাঠানো যায়নি।');
                  }
                } finally {
                  setSendingLeaderNotice(false);
                }
              }}
              style={{
                backgroundColor: '#d97706',
                borderRadius: 10,
                paddingVertical: 10,
                alignItems: 'center',
              }}
            >
              <Text style={{ color: '#fff', fontWeight: '900', fontSize: 12 }}>
                {sendingLeaderNotice ? 'পাঠানো হচ্ছে...' : '📢 অধীনস্থ কর্মীদের জরুরি নোটিশ পাঠান'}
              </Text>
            </TouchableOpacity>
          </View>
        </View>
      )}

      {/* Leader Daily Morning Briefing Card (only for rank >= 3) */}
      {dailyBriefing && hierarchyStats && hierarchyStats.viewer.rank >= 3 && (
        <View style={[styles.card, { borderColor: '#38bdf844' }]}>
          <Text style={[styles.cardTitle, { color: '#38bdf8' }]}>
            ☀️ আজকের দৈনিক সারসংক্ষেপ
          </Text>
          <Text style={styles.cardSub}>📍 {dailyBriefing.area_label_bn}</Text>
          <View style={{ flexDirection: 'row', gap: 8, marginTop: 8 }}>
            <View style={{ flex: 1, backgroundColor: '#080d1a', borderRadius: 10, padding: 8, borderWidth: 1, borderColor: '#1e293b', alignItems: 'center' }}>
              <Text style={{ color: '#38bdf8', fontSize: 14, fontWeight: '900' }}>+{dailyBriefing.new_cadres_24h}</Text>
              <Text style={{ color: '#94a3b8', fontSize: 9.5 }}>🆕 ২৪ঘঃ নতুন</Text>
            </View>
            <View style={{ flex: 1, backgroundColor: '#080d1a', borderRadius: 10, padding: 8, borderWidth: 1, borderColor: '#1e293b', alignItems: 'center' }}>
              <Text style={{ color: '#fda4af', fontSize: 14, fontWeight: '900' }}>{dailyBriefing.new_dossiers_24h}</Text>
              <Text style={{ color: '#94a3b8', fontSize: 9.5 }}>🚨 নতুন রিপোর্ট</Text>
            </View>
            <View style={{ flex: 1, backgroundColor: '#080d1a', borderRadius: 10, padding: 8, borderWidth: 1, borderColor: '#1e293b', alignItems: 'center' }}>
              <Text style={{ color: '#34d399', fontSize: 14, fontWeight: '900' }}>{dailyBriefing.new_tasks_24h}</Text>
              <Text style={{ color: '#94a3b8', fontSize: 9.5 }}>📋 মাঠের কাজ</Text>
            </View>
          </View>
          {dailyBriefing.top_performer && (
            <Text style={{ color: '#fcd34d', fontSize: 10.5, fontWeight: '800', marginTop: 8 }}>
              🏆 শীর্ষ কর্মী: {dailyBriefing.top_performer.full_name} ({dailyBriefing.top_performer.loyalty_points} পয়েন্ট)
            </Text>
          )}
        </View>
      )}

      {/* Instant QR / Token / Phone Verification Card */}
      <View style={[styles.card, { borderColor: '#818cf844' }]}>
        <Text style={[styles.cardTitle, { color: '#a5b4fc' }]}>
          🔍 QR / আইডি টোকেন দিয়ে কর্মী যাচাই
        </Text>
        <Text style={styles.cardSub}>
          যেকোনো কর্মীর QR টোকেন (QR-AL-...) বা মোবাইল নম্বর দিয়ে আসল/বহিষ্কৃত যাচাই করুন
        </Text>
        <View style={{ flexDirection: 'row', gap: 8, marginTop: 8 }}>
          <TextInput
            style={[styles.input, { flex: 1, marginTop: 0 }]}
            value={qrTokenInput}
            onChangeText={setQrTokenInput}
            placeholder="QR-AL-... বা মোবাইল নম্বর"
            placeholderTextColor="#64748b"
            autoCapitalize="none"
          />
          <TouchableOpacity
            disabled={verifyingQr || !qrTokenInput.trim()}
            onPress={async () => {
              setVerifyingQr(true);
              try {
                const res = await mobileApi.verifyCadreQr(qrTokenInput.trim());
                setQrVerifyResult(res);
              } finally {
                setVerifyingQr(false);
              }
            }}
            style={{ backgroundColor: '#4f46e5', paddingHorizontal: 14, borderRadius: 10, justifyContent: 'center' }}
          >
            <Text style={{ color: '#fff', fontSize: 11.5, fontWeight: '900' }}>
              {verifyingQr ? '...' : 'যাচাই'}
            </Text>
          </TouchableOpacity>
        </View>
        {qrVerifyResult && (
          <View
            style={{
              marginTop: 8,
              padding: 10,
              borderRadius: 10,
              borderWidth: 1,
              borderColor: qrVerifyResult.valid ? '#10b98166' : '#e11d4866',
              backgroundColor: qrVerifyResult.valid ? '#052e16' : '#4c0519',
            }}
          >
            <Text style={{ color: qrVerifyResult.valid ? '#6ee7b7' : '#fda4af', fontSize: 12, fontWeight: '900' }}>
              {qrVerifyResult.status_bn}
            </Text>
            {qrVerifyResult.cadre && (
              <Text style={{ color: '#e2e8f0', fontSize: 11, marginTop: 4 }}>
                {qrVerifyResult.cadre.full_name} ({qrVerifyResult.cadre.phone}) • {qrVerifyResult.cadre.designation_bn || qrVerifyResult.cadre.role}{'\n'}
                📍 {qrVerifyResult.cadre.location_label_bn}
              </Text>
            )}
          </View>
        )}
      </View>

      {/* Party Contribution & Points Ledger (Paginated) */}
      <View style={[styles.card, { borderColor: '#f59e0b44' }]}>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
          <View style={{ flex: 1 }}>
            <Text style={[styles.cardTitle, { color: '#fbbf24' }]}>
              🏅 আমার দলীয় অবদান ও পয়েন্ট হিস্ট্রি
            </Text>
            <Text style={styles.cardSub}>
              দলের প্রতিটি কাজের জন্য স্বয়ংক্রিয় পয়েন্ট জমা হয় ({ptsTotal}টি রেকর্ড)
            </Text>
          </View>
          <View style={styles.totalPtsBadge}>
            <Text style={styles.totalPtsNum}>{currentUser.loyalty_points}</Text>
            <Text style={styles.totalPtsSub}>মোট পয়েন্ট</Text>
          </View>
        </View>

        {/* Point Guide Pills */}
        <View style={styles.pointGuideRow}>
          <Text style={styles.pointGuideChip}>📢 পোস্ট +২৫</Text>
          <Text style={styles.pointGuideChip}>🛡️ অভিযোগ +৪০</Text>
          <Text style={styles.pointGuideChip}>💰 চাঁদা +৩০</Text>
          <Text style={styles.pointGuideChip}>🩸 রক্তদান +৬০</Text>
          <Text style={styles.pointGuideChip}>📍 QR হাজিরা +৫০</Text>
          <Text style={styles.pointGuideChip}>📊 জরিপ +২০</Text>
          <Text style={styles.pointGuideChip}>🎨 পোস্টার +১৫</Text>
        </View>

        {loadingPts ? (
          <ActivityIndicator color="#fbbf24" style={{ marginVertical: 14 }} />
        ) : pointLogs.length === 0 ? (
          <Text style={{ color: '#64748b', fontSize: 11, textAlign: 'center', paddingVertical: 12 }}>
            এখনও কোনো কাজের পয়েন্ট হিস্ট্রি নেই — হোম পোস্ট, অভিযোগ, QR হাজিরা, রক্তদান বা জরিপ করলেই পয়েন্ট যুক্ত হবে!
          </Text>
        ) : (
          <View style={{ marginTop: 10, gap: 8 }}>
            {pointLogs.map((log) => (
              <View key={log.id} style={styles.pointLogRow}>
                <View style={{ flex: 1 }}>
                  <Text style={styles.pointLogTitle}>{log.title_bn}</Text>
                  <Text style={styles.pointLogDesc}>{log.description_bn}</Text>
                  <Text style={styles.pointLogMeta}>
                    {log.created_at} • যাচাই: {log.verified_by || 'সিস্টেম'}
                  </Text>
                </View>
                <View style={styles.pointGainPill}>
                  <Text style={styles.pointGainText}>+{log.points}</Text>
                </View>
              </View>
            ))}
          </View>
        )}

        {ptsTotalPages > 1 && (
          <View style={styles.paginationRow}>
            <TouchableOpacity
              style={[styles.pageBtn, ptsPage <= 1 && styles.pageBtnDisabled]}
              disabled={ptsPage <= 1}
              onPress={() => loadPointsPage(ptsPage - 1)}
            >
              <Text style={styles.pageBtnText}>← পূর্ববর্তী</Text>
            </TouchableOpacity>
            <Text style={styles.pageInfo}>
              পেজ {ptsPage} / {ptsTotalPages}
            </Text>
            <TouchableOpacity
              style={[styles.pageBtn, ptsPage >= ptsTotalPages && styles.pageBtnDisabled]}
              disabled={ptsPage >= ptsTotalPages}
              onPress={() => loadPointsPage(ptsPage + 1)}
            >
              <Text style={styles.pageBtnText}>পরবর্তী →</Text>
            </TouchableOpacity>
          </View>
        )}
      </View>

      {/* Passkey & Biometric App Lock Protection Card */}
      <View style={[styles.card, { borderColor: passkeyEnabled ? '#10b98188' : '#f59e0b66', backgroundColor: '#071a14' }]}>
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
          <Text style={styles.cardTitle}>🔐 পাসকি ও ফিঙ্গারপ্রিন্ট অ্যাপ লক</Text>
          <View
            style={{
              backgroundColor: passkeyEnabled ? '#10b98133' : '#f59e0b22',
              borderWidth: 1,
              borderColor: passkeyEnabled ? '#10b981' : '#f59e0b',
              paddingHorizontal: 8,
              paddingVertical: 2,
              borderRadius: 99,
            }}
          >
            <Text style={{ color: passkeyEnabled ? '#34d399' : '#fbbf24', fontSize: 10, fontWeight: '900' }}>
              {passkeyEnabled ? 'সক্রিয় ✓' : 'বন্ধ'}
            </Text>
          </View>
        </View>
        <Text style={styles.cardSub}>
          আপনার ফোন অন্য কেউ হাতে নিলেও পাসকি বা ফিঙ্গারপ্রিন্ট ছাড়া অ্যাপে ঢুকতে পারবে না।
        </Text>
        <View style={{ flexDirection: 'row', gap: 8, marginTop: 10 }}>
          {onOpenPasskeySetup && (
            <TouchableOpacity
              onPress={onOpenPasskeySetup}
              style={{
                flex: 1,
                backgroundColor: '#10b981',
                borderRadius: 11,
                paddingVertical: 10,
                alignItems: 'center',
              }}
            >
              <Text style={{ color: '#03150e', fontSize: 12, fontWeight: '900' }} numberOfLines={1}>
                {passkeyEnabled ? '⚙️ পাসকি পরিবর্তন / বন্ধ' : '🔐 পাসকি চালু করুন'}
              </Text>
            </TouchableOpacity>
          )}
          {passkeyEnabled && onLockAppNow && (
            <TouchableOpacity
              onPress={onLockAppNow}
              style={{
                paddingHorizontal: 14,
                backgroundColor: '#1e293b',
                borderWidth: 1,
                borderColor: '#34d39966',
                borderRadius: 11,
                paddingVertical: 10,
                alignItems: 'center',
              }}
            >
              <Text style={{ color: '#34d399', fontSize: 12, fontWeight: '900' }} numberOfLines={1}>
                🔒 লক করুন
              </Text>
            </TouchableOpacity>
          )}
        </View>
      </View>

      {/* Zero-Trust Privacy Controls: Hide Phone, Auto-Delete Chat, FLAG_SECURE */}
      <View style={[styles.card, { borderColor: '#0284c755' }]}>
        <Text style={styles.cardTitle}>🛡️ জিরো-ট্রাস্ট প্রাইভেসি ও গোপনীয়তা নিয়ন্ত্রণ</Text>
        <Text style={styles.cardSub}>
          আপনার ব্যক্তিগত তথ্য সুরক্ষিত রাখুন — স্ক্রিনশট ও স্ক্রিন-রেকর্ডিং স্বয়ংক্রিয়ভাবে ব্লক (FLAG_SECURE) চালু আছে ✓
        </Text>

        <TouchableOpacity
          onPress={async () => {
            const nextHide = !Boolean(currentUser.hide_phone);
            const updated = await mobileApi.updatePrivacySettings(currentUser.id, {
              hide_phone: nextHide,
            });
            if (updated && onProfileUpdated) {
              await onProfileUpdated(updated);
              Alert.alert(
                nextHide ? '🔒 মোবাইল নম্বর লুকানো হয়েছে' : '🔓 মোবাইল নম্বর দৃশ্যমান',
                nextHide
                  ? 'এখন সাধারণ সহযোদ্ধারা আপনার সিম নম্বর দেখতে পারবে না, তবে অ্যাপের ভেতর থেকে ভয়েস কল/মেসেজ করতে পারবে।'
                  : 'আপনার এলাকার অনুমোদিত টিম এখন আপনার মোবাইল নম্বর দেখতে পারবে।'
              );
            }
          }}
          style={{
            marginTop: 10,
            padding: 12,
            borderRadius: 12,
            backgroundColor: currentUser.hide_phone ? '#052e16' : '#080d1a',
            borderWidth: 1,
            borderColor: currentUser.hide_phone ? '#10b981' : '#1e293b',
            flexDirection: 'row',
            justifyContent: 'space-between',
            alignItems: 'center',
          }}
        >
          <View style={{ flex: 1 }}>
            <Text style={{ color: '#fff', fontSize: 12.5, fontWeight: '900' }}>
              🔒 আমার মোবাইল নম্বর লুকিয়ে রাখুন
            </Text>
            <Text style={{ color: '#94a3b8', fontSize: 10.5, marginTop: 2 }}>
              চালু রাখলে শুধু ইন-অ্যাপ কল হবে, সিম নম্বর গোপন থাকবে
            </Text>
          </View>
          <Text style={{ color: currentUser.hide_phone ? '#34d399' : '#94a3b8', fontWeight: '900', fontSize: 12 }}>
            {currentUser.hide_phone ? 'চালু ✓' : 'বন্ধ'}
          </Text>
        </TouchableOpacity>

        <Text style={[styles.cardSub, { marginTop: 12, fontWeight: '800' }]}>
          ⏱️ প্রাইভেট মেসেজ অটো-ডিলিট (Disappearing Chats):
        </Text>
        <View style={{ flexDirection: 'row', gap: 6, marginTop: 6 }}>
          {(
            [
              { hrs: 0 as const, label: 'বন্ধ' },
              { hrs: 24 as const, label: '২৪ ঘণ্টা পর' },
              { hrs: 168 as const, label: '৭ দিন পর' },
            ]
          ).map((opt) => {
            const active = (currentUser.disappearing_msg_hours || 0) === opt.hrs;
            return (
              <TouchableOpacity
                key={opt.hrs}
                onPress={async () => {
                  const updated = await mobileApi.updatePrivacySettings(currentUser.id, {
                    disappearing_msg_hours: opt.hrs,
                  });
                  if (updated && onProfileUpdated) {
                    await onProfileUpdated(updated);
                  }
                }}
                style={{
                  flex: 1,
                  paddingVertical: 8,
                  borderRadius: 10,
                  alignItems: 'center',
                  backgroundColor: active ? '#006A4E' : '#080d1a',
                  borderWidth: 1,
                  borderColor: active ? '#10b981' : '#1e293b',
                }}
              >
                <Text style={{ color: active ? '#fff' : '#94a3b8', fontSize: 11, fontWeight: '800' }}>
                  {opt.label}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>
      </View>

      {/* Approval & Verification Audit Trail Card */}
      <View style={[styles.card, { borderColor: '#10b98144' }]}>
        <Text style={styles.cardTitle}>✅ অনুমোদন ও ভেরিফিকেশন বিবরণ (Audit Trail)</Text>
        <Text style={styles.cardSub}>কে এবং কখন এই আইডিটি অনুমোদন করেছেন তার বিস্তারিত রেকর্ড</Text>
        <View style={{ marginTop: 10, gap: 4 }}>
          <Text style={styles.permLabel}>
            অনুমোদনকারী নেতা/অ্যাডমিন:{' '}
            <Text style={{ color: '#34d399', fontWeight: '900' }}>
              {currentUser.approved_by_name || 'কেন্দ্রীয় অ্যাডমিনিস্ট্রেশন'}
            </Text>
          </Text>
          <Text style={styles.permLabel}>
            পদবি ও ইউনিট:{' '}
            <Text style={{ color: '#e2e8f0' }}>
              {currentUser.approved_by_role || 'হাই-কমান্ড'} • {currentUser.approved_by_unit || 'কেন্দ্রীয় কার্যালয়'}
            </Text>
          </Text>
          <Text style={styles.permLabel}>
            অনুমোদনের তারিখ:{' '}
            <Text style={{ color: '#38bdf8' }}>
              {currentUser.approved_at || currentUser.joined_at || 'যাচাইকৃত'}
            </Text>
          </Text>
          {Boolean(currentUser.approval_note) && (
            <Text style={[styles.permLabel, { color: '#fde68a', marginTop: 2 }]}>
              নোট: &ldquo;{currentUser.approval_note}&rdquo;
            </Text>
          )}
        </View>
      </View>

      {/* Live Role Permissions Controlled From Web Admin Dashboard */}
      <View style={styles.card}>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
          <View style={{ flex: 1 }}>
            <Text style={styles.cardTitle}>🛡️ অ্যাডমিন ড্যাশবোর্ড থেকে নির্ধারিত অনুমতি</Text>
            <Text style={styles.cardSub}>আপনার রোল ({ROLE_LABELS_BN[currentUser.role]}) অনুযায়ী সক্রিয় ফিচারসমূহ</Text>
          </View>
          <TouchableOpacity style={styles.refreshBtn} onPress={handleSyncServer} disabled={syncing}>
            <Text style={styles.refreshText}>{syncing ? '...' : '🔄 সিঙ্ক'}</Text>
          </TouchableOpacity>
        </View>

        {PERMISSION_LABELS_BN.map((item) => {
          const allowed = Boolean(permissions[item.key]);
          return (
            <View key={item.key} style={styles.permRow}>
              <Text style={styles.permLabel}>{item.label}</Text>
              <View style={[styles.permBadge, allowed ? styles.permOn : styles.permOff]}>
                <Text style={[styles.permBadgeText, allowed ? { color: '#34d399' } : { color: '#fda4af' }]}>
                  {allowed ? 'চালু ✓' : 'বন্ধ ✕'}
                </Text>
              </View>
            </View>
          );
        })}
      </View>

      {/* Account Login PIN Security Card */}
      <View style={[styles.card, { borderColor: '#10b98155' }]}>
        <Text style={[styles.cardTitle, { color: '#34d399' }]}>
          🔐 একাউন্ট লগইন পিন (৪–৬ সংখ্যা)
        </Text>
        <Text style={styles.cardSub}>
          এটি সেট করলে কেউ শুধু আপনার মোবাইল নম্বর জেনে আপনার একাউন্টে লগইন করতে পারবে না।
        </Text>
        <View style={{ flexDirection: 'row', gap: 8, marginTop: 10 }}>
          <TextInput
            style={styles.input}
            value={accountLoginPinDraft}
            onChangeText={setAccountLoginPinDraft}
            keyboardType="number-pad"
            secureTextEntry
            maxLength={6}
            placeholder="নতুন ৪–৬ সংখ্যার পিন"
            placeholderTextColor="#64748b"
          />
          <TouchableOpacity
            style={styles.saveBtn}
            disabled={savingLoginPin}
            onPress={async () => {
              const p = accountLoginPinDraft.trim();
              if (!/^\d{4,6}$/.test(p)) {
                Alert.alert('সঠিক পিন দিন', 'পিন অবশ্যই ৪ থেকে ৬ সংখ্যার হতে হবে।');
                return;
              }
              setSavingLoginPin(true);
              try {
                const res = await mobileApi.setLoginPin(currentUser.id, p);
                Alert.alert(res.ok ? '✅ সফল' : 'ব্যর্থ', res.message);
                if (res.ok) setAccountLoginPinDraft('');
              } finally {
                setSavingLoginPin(false);
              }
            }}
          >
            <Text style={styles.saveBtnText}>{savingLoginPin ? '...' : 'পিন সেট'}</Text>
          </TouchableOpacity>
        </View>
      </View>

      {/* Panic Calculator Disguise & Privacy Security Card */}
      <View style={[styles.card, { borderColor: '#f59e0b55' }]}>
        <Text style={[styles.cardTitle, { color: '#fbbf24' }]}>
          🧮 জরুরি নিরাপত্তা ও ক্যালকুলেটর ছদ্মবেশ লক
        </Text>
        <Text style={styles.cardSub}>
          যেকোনো জরুরি মুহূর্তে ওপরে 🧮 চাপলেই অ্যাপ সাধারণ ক্যালকুলেটর হয়ে যাবে। গোপন পিন লিখে &ldquo;=&rdquo; চাপলে আবার খুলবে!
        </Text>
        <View style={{ flexDirection: 'row', gap: 8, marginTop: 10 }}>
          <TextInput
            style={styles.input}
            value={pinDraft}
            onChangeText={setPinDraft}
            keyboardType="number-pad"
            maxLength={6}
            placeholder="গোপন পিন (ডিফল্ট: 1971)"
            placeholderTextColor="#64748b"
          />
          <TouchableOpacity
            style={styles.saveBtn}
            onPress={async () => {
              const clean = pinDraft.trim() || '1971';
              await saveDisguisePin(clean);
              if (onChangeDisguisePin) onChangeDisguisePin(clean);
              Alert.alert('✓ পিন সেভ হয়েছে', `ক্যালকুলেটর ছদ্মবেশ খুলতে "${clean}=" চাপবেন।`);
            }}
          >
            <Text style={styles.saveBtnText}>পিন সেভ</Text>
          </TouchableOpacity>
        </View>
        <View style={{ flexDirection: 'row', gap: 8, marginTop: 10 }}>
          {onActivateDisguise && (
            <TouchableOpacity
              style={[styles.editProfileBtn, { flex: 1, marginTop: 0, backgroundColor: '#451a03', borderColor: '#f59e0b66', paddingHorizontal: 6 }]}
              onPress={onActivateDisguise}
            >
              <Text
                numberOfLines={1}
                adjustsFontSizeToFit
                minimumFontScale={0.78}
                style={[styles.editProfileBtnText, { color: '#fde68a', fontSize: 11 }]}
              >
                🧮 ক্যালকুলেটর লুকান
              </Text>
            </TouchableOpacity>
          )}
          <TouchableOpacity
            style={[styles.editProfileBtn, { flex: 1, marginTop: 0, backgroundColor: '#4c0519', borderColor: '#f43f5e66', paddingHorizontal: 6 }]}
            onPress={async () => {
              await clearLocalPrivacyCache();
              Alert.alert('🧹 লোকাল ক্যাশ পরিষ্কার', 'ফোনের অস্থায়ী ডেটা মুছে ফেলা হয়েছে (সার্ভারে সব রেকর্ড নিরাপদ আছে)।');
            }}
          >
            <Text
              numberOfLines={1}
              adjustsFontSizeToFit
              minimumFontScale={0.78}
              style={[styles.editProfileBtnText, { color: '#fda4af', fontSize: 11 }]}
            >
              🧹 জরুরি ক্যাশ মুছুন
            </Text>
          </TouchableOpacity>
        </View>
      </View>

      {/* Live Server Sync URL Settings */}
      <View style={styles.card}>
        <Text style={styles.cardTitle}>🌐 কেন্দ্রীয় সার্ভার কানেকশন</Text>
        <Text style={styles.cardSub}>সার্ভারের সাথে লাইভ সিঙ্ক করতে API URL দিন</Text>
        <View style={{ flexDirection: 'row', gap: 8, marginTop: 8 }}>
          <TextInput
            style={styles.input}
            value={serverInput}
            onChangeText={setServerInput}
            autoCapitalize="none"
            placeholder="https://kormishakti-api-raihan.loca.lt/api"
            placeholderTextColor="#64748b"
          />
          <TouchableOpacity style={styles.saveBtn} onPress={handleSyncServer}>
            <Text style={styles.saveBtnText}>সিঙ্ক</Text>
          </TouchableOpacity>
        </View>
      </View>

      {/* Logout Button */}
      <TouchableOpacity style={styles.logoutBtn} onPress={onLogout}>
        <Text style={styles.logoutText}>একাউন্ট থেকে লগআউট করুন (অন্য রোলে টেস্ট করতে)</Text>
      </TouchableOpacity>

      {/* ================================================================= */}
      {/* FULL SELF-SERVICE EDIT PROFILE & PHOTO MODAL (Syncs to Dashboard) */}
      {/* ================================================================= */}
      <Modal
        visible={showEditModal}
        transparent
        animationType="slide"
        onRequestClose={() => setShowEditModal(false)}
      >
        <KeyboardAvoidingView
          style={styles.modalBackdrop}
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        >
          <ScrollView
            style={{ width: '100%', maxHeight: '92%' }}
            contentContainerStyle={styles.modalBox}
            keyboardShouldPersistTaps="handled"
          >
            <Text style={styles.modalTitle}>✏️ প্রোফাইল তথ্য ও ছবি পরিবর্তন</Text>
            <Text style={styles.modalSub}>
              এখান থেকে আপনার ছবি ও তথ্য পরিবর্তন করলে সাথে সাথেই ওয়েব অ্যাডমিন ড্যাশবোর্ডে আপডেট হবে।
            </Text>

            {/* Avatar Preview + Camera/Gallery Buttons */}
            <View style={{ alignItems: 'center', marginVertical: 12 }}>
              {editAvatar ? (
                <Image source={{ uri: editAvatar }} style={styles.editAvatarPreview} />
              ) : (
                <View style={[styles.avatarFallback, { width: 82, height: 82, borderRadius: 41 }]}>
                  <Text style={[styles.avatarFallbackText, { fontSize: 32 }]}>
                    {(editName || 'ক').charAt(0)}
                  </Text>
                </View>
              )}
              <View style={{ flexDirection: 'row', gap: 8, marginTop: 10 }}>
                <TouchableOpacity style={styles.photoBtn} onPress={() => handlePickAvatar('camera')}>
                  <Text style={styles.photoBtnText}>📷 ক্যামেরা</Text>
                </TouchableOpacity>
                <TouchableOpacity style={styles.photoBtn} onPress={() => handlePickAvatar('gallery')}>
                  <Text style={styles.photoBtnText}>🖼️ গ্যালারি থেকে ছবি</Text>
                </TouchableOpacity>
              </View>
            </View>

            <Text style={styles.fieldLabel}>পুরো নাম *</Text>
            <TextInput
              style={styles.modalInput}
              value={editName}
              onChangeText={setEditName}
              placeholder="আপনার পুরো নাম"
              placeholderTextColor="#64748b"
            />

            <Text style={styles.fieldLabel}>মোবাইল নম্বর (১১ ডিজিট) *</Text>
            <TextInput
              style={styles.modalInput}
              value={editPhone}
              onChangeText={setEditPhone}
              keyboardType="phone-pad"
              placeholder="017XXXXXXXX"
              placeholderTextColor="#64748b"
            />

            <Text style={styles.fieldLabel}>ইমেইল ঠিকানা</Text>
            <TextInput
              style={styles.modalInput}
              value={editEmail}
              onChangeText={setEditEmail}
              keyboardType="email-address"
              autoCapitalize="none"
              placeholder="yourname@gmail.com"
              placeholderTextColor="#64748b"
            />

            <Text style={styles.fieldLabel}>রক্তের গ্রুপ</Text>
            <View style={styles.chipRow}>
              {BLOOD_GROUPS.map((bg) => (
                <TouchableOpacity
                  key={bg}
                  style={[styles.chip, editBlood === bg && styles.chipActive]}
                  onPress={() => setEditBlood(bg)}
                >
                  <Text style={[styles.chipText, editBlood === bg && styles.chipTextActive]}>{bg}</Text>
                </TouchableOpacity>
              ))}
            </View>

            <Text style={styles.fieldLabel}>সংগঠন / সহযোগী উইং (ছাত্রলীগ, যুবলীগ, মূল দল ইত্যাদি)</Text>
            <View style={styles.chipRow}>
              {PARTY_WING_LIST.map((wKey) => {
                const active = editWing === wKey;
                return (
                  <TouchableOpacity
                    key={wKey}
                    style={[
                      styles.chip,
                      active && {
                        backgroundColor: PARTY_WING_COLORS[wKey],
                        borderColor: '#FFFFFF',
                      },
                    ]}
                    onPress={() => setEditWing(wKey)}
                  >
                    <Text
                      style={[
                        styles.chipText,
                        active && { color: '#FFFFFF', fontWeight: '900' },
                      ]}
                    >
                      {PARTY_WING_SHORT_BN[wKey]}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>

            <Text style={styles.fieldLabel}>পদবি / দায়িত্ব</Text>
            <TextInput
              style={styles.modalInput}
              value={editDesignation}
              onChangeText={setEditDesignation}
              placeholder="যেমন: গ্রাম সাংগঠনিক সম্পাদক"
              placeholderTextColor="#64748b"
            />

            <Text style={styles.fieldLabel}>সংক্ষিপ্ত পরিচিতি (Bio)</Text>
            <TextInput
              style={[styles.modalInput, { minHeight: 54 }]}
              value={editBio}
              onChangeText={setEditBio}
              multiline
              placeholder="দলীয় কাজের অভিজ্ঞতা বা দায়িত্ব সম্পর্কে লিখুন..."
              placeholderTextColor="#64748b"
            />

            <Text style={styles.fieldLabel}>জাতীয় পরিচয়পত্র নম্বর (NID)</Text>
            <TextInput
              style={styles.modalInput}
              value={editNid}
              onChangeText={setEditNid}
              keyboardType="number-pad"
              placeholder="NID নম্বর"
              placeholderTextColor="#64748b"
            />

            <Text style={styles.fieldLabel}>ঠিকানা (বিভাগ → জেলা → উপজেলা → ইউনিয়ন → গ্রাম)</Text>
            <BdAddressPicker
              value={{
                division: editDivision,
                district: editDistrict,
                upazila: editUpazila,
                union: editUnion,
                village: editVillage,
              }}
              onChange={(next) => {
                setEditDivision(next.division);
                setEditDistrict(next.district);
                setEditUpazila(next.upazila);
                setEditUnion(next.union);
                setEditVillage(next.village);
              }}
            />

            <View style={{ flexDirection: 'row', gap: 10, marginTop: 16 }}>
              <TouchableOpacity
                style={[styles.cancelModalBtn, { flex: 1 }]}
                onPress={() => setShowEditModal(false)}
              >
                <Text style={{ color: '#cbd5e1', fontWeight: '800', fontSize: 12 }}>বাতিল</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.saveModalBtn, { flex: 2 }]}
                onPress={handleSaveProfile}
                disabled={savingProfile}
              >
                {savingProfile ? (
                  <ActivityIndicator color="#03150e" />
                ) : (
                  <Text style={{ color: '#03150e', fontWeight: '900', fontSize: 13 }}>
                    ✓ তথ্য ও ছবি সংরক্ষণ করুন
                  </Text>
                )}
              </TouchableOpacity>
            </View>
          </ScrollView>
        </KeyboardAvoidingView>
      </Modal>
    </ScrollView>
  );
};

const baseStyles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#080d1a' },
  idCard: {
    backgroundColor: '#0f172a',
    borderRadius: 22,
    padding: 18,
    borderWidth: 1.5,
    borderColor: '#10b98166',
  },
  idTopRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 },
  idBrand: { color: '#34d399', fontSize: 11, fontWeight: '900' },
  providerBadge: {
    backgroundColor: '#1e293b',
    paddingHorizontal: 10,
    paddingVertical: 3,
    borderRadius: 99,
  },
  providerText: { color: '#38bdf8', fontSize: 10, fontWeight: '800' },
  avatarRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  avatarImg: {
    width: 64,
    height: 64,
    borderRadius: 20,
    borderWidth: 2,
    borderColor: '#34d399',
  },
  avatarFallback: {
    width: 64,
    height: 64,
    borderRadius: 20,
    backgroundColor: '#10b98133',
    borderWidth: 2,
    borderColor: '#34d399',
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarFallbackText: { color: '#34d399', fontSize: 26, fontWeight: '900' },
  name: { color: '#fff', fontSize: 18, fontWeight: '900' },
  role: { color: '#34d399', fontSize: 11, fontWeight: '700', marginTop: 2 },
  unit: { color: '#94a3b8', fontSize: 11, marginTop: 3 },
  bioText: { color: '#cbd5e1', fontSize: 11, marginTop: 10, fontStyle: 'italic' },
  qrFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-end',
    marginTop: 14,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: '#1e293b',
  },
  metaLabel: { color: '#cbd5e1', fontSize: 11, marginBottom: 2 },
  qrToken: { color: '#fbbf24', fontSize: 11, fontWeight: '800', marginTop: 2 },
  qrBox: {
    width: 56,
    height: 56,
    borderRadius: 12,
    backgroundColor: '#fff',
    alignItems: 'center',
    justifyContent: 'center',
  },
  qrBoxText: { color: '#080d1a', fontSize: 12, fontWeight: '900', textAlign: 'center' },
  editProfileBtn: {
    marginTop: 12,
    backgroundColor: '#0284c722',
    borderWidth: 1,
    borderColor: '#38bdf855',
    borderRadius: 12,
    paddingVertical: 10,
    alignItems: 'center',
  },
  editProfileBtnText: { color: '#38bdf8', fontSize: 12, fontWeight: '900' },
  card: {
    backgroundColor: '#0f172a',
    borderRadius: 20,
    padding: 16,
    borderWidth: 1,
    borderColor: '#1e293b',
  },
  cardTitle: { color: '#fff', fontSize: 13, fontWeight: '900' },
  cardSub: { color: '#94a3b8', fontSize: 11, marginTop: 2 },
  totalPtsBadge: {
    backgroundColor: '#451a03',
    borderWidth: 1,
    borderColor: '#f59e0b55',
    borderRadius: 14,
    paddingHorizontal: 12,
    paddingVertical: 6,
    alignItems: 'center',
  },
  totalPtsNum: { color: '#fbbf24', fontSize: 18, fontWeight: '900' },
  totalPtsSub: { color: '#fde68a', fontSize: 9, fontWeight: '700' },
  pointGuideRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 5,
    marginTop: 10,
  },
  pointGuideChip: {
    backgroundColor: '#1e293b',
    color: '#cbd5e1',
    fontSize: 10,
    fontWeight: '700',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 99,
    overflow: 'hidden',
  },
  pointLogRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: '#080d1a',
    borderRadius: 12,
    padding: 10,
    borderWidth: 1,
    borderColor: '#1e293b',
  },
  pointLogTitle: { color: '#f8fafc', fontSize: 12, fontWeight: '800' },
  pointLogDesc: { color: '#94a3b8', fontSize: 11, marginTop: 2 },
  pointLogMeta: { color: '#64748b', fontSize: 10, marginTop: 3 },
  pointGainPill: {
    backgroundColor: '#10b98122',
    borderWidth: 1,
    borderColor: '#10b98155',
    paddingHorizontal: 9,
    paddingVertical: 5,
    borderRadius: 10,
  },
  pointGainText: { color: '#34d399', fontSize: 12, fontWeight: '900' },
  paginationRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 12,
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: '#1e293b',
  },
  pageBtn: {
    backgroundColor: '#1e293b',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 10,
  },
  pageBtnDisabled: { opacity: 0.4 },
  pageBtnText: { color: '#e2e8f0', fontSize: 11, fontWeight: '800' },
  pageInfo: { color: '#94a3b8', fontSize: 11, fontWeight: '700' },
  refreshBtn: {
    backgroundColor: '#0284c733',
    borderWidth: 1,
    borderColor: '#0284c766',
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 10,
  },
  refreshText: { color: '#38bdf8', fontSize: 11, fontWeight: '800' },
  permRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 8,
    borderTopWidth: 1,
    borderTopColor: '#1e293b',
  },
  permLabel: { color: '#cbd5e1', fontSize: 12, flex: 1 },
  permBadge: { paddingHorizontal: 10, paddingVertical: 3, borderRadius: 99 },
  permOn: { backgroundColor: '#10b98122' },
  permOff: { backgroundColor: '#f43f5e22' },
  permBadgeText: { fontSize: 10, fontWeight: '900' },
  input: {
    flex: 1,
    backgroundColor: '#080d1a',
    borderWidth: 1,
    borderColor: '#334155',
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 9,
    color: '#fff',
    fontSize: 12,
  },
  saveBtn: {
    backgroundColor: '#10b981',
    paddingHorizontal: 16,
    borderRadius: 12,
    justifyContent: 'center',
  },
  saveBtnText: { color: '#03150e', fontSize: 12, fontWeight: '900' },
  logoutBtn: {
    backgroundColor: '#f43f5e22',
    borderWidth: 1,
    borderColor: '#f43f5e55',
    borderRadius: 14,
    paddingVertical: 14,
    alignItems: 'center',
  },
  logoutText: { color: '#fda4af', fontSize: 12, fontWeight: '900' },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(2, 6, 23, 0.88)',
    justifyContent: 'center',
    padding: 16,
  },
  modalBox: {
    backgroundColor: '#0f172a',
    borderRadius: 22,
    padding: 18,
    borderWidth: 1,
    borderColor: '#334155',
  },
  modalTitle: { color: '#fff', fontSize: 16, fontWeight: '900', textAlign: 'center' },
  modalSub: { color: '#94a3b8', fontSize: 11, textAlign: 'center', marginTop: 4 },
  editAvatarPreview: {
    width: 84,
    height: 84,
    borderRadius: 42,
    borderWidth: 2.5,
    borderColor: '#34d399',
  },
  photoBtn: {
    backgroundColor: '#1e293b',
    borderWidth: 1,
    borderColor: '#38bdf855',
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 10,
  },
  photoBtnText: { color: '#38bdf8', fontSize: 11, fontWeight: '800' },
  fieldLabel: { color: '#cbd5e1', fontSize: 11, fontWeight: '800', marginTop: 10, marginBottom: 4 },
  modalInput: {
    backgroundColor: '#080d1a',
    borderWidth: 1,
    borderColor: '#334155',
    borderRadius: 11,
    paddingHorizontal: 11,
    paddingVertical: 8,
    color: '#fff',
    fontSize: 12,
  },
  chipRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  chip: {
    backgroundColor: '#080d1a',
    borderWidth: 1,
    borderColor: '#334155',
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 99,
  },
  chipActive: { backgroundColor: '#10b98133', borderColor: '#34d399' },
  chipText: { color: '#94a3b8', fontSize: 11, fontWeight: '700' },
  chipTextActive: { color: '#34d399', fontWeight: '900' },
  cancelModalBtn: {
    backgroundColor: '#1e293b',
    paddingVertical: 12,
    borderRadius: 12,
    alignItems: 'center',
  },
  saveModalBtn: {
    backgroundColor: '#10b981',
    paddingVertical: 12,
    borderRadius: 12,
    alignItems: 'center',
  },
});
