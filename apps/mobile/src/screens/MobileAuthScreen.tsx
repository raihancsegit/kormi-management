import React, { useState, useEffect, useMemo } from 'react';
import {
  StyleSheet,
  Text,
  View,
  TouchableOpacity,
  TextInput,
  ScrollView,
  Modal,
  Alert,
  ActivityIndicator,
  Image,
  KeyboardAvoidingView,
  Platform,
  Linking,
} from 'react-native';
import { CadreUser, MobileAppConfig, PartyWing, UserRole } from '../types';
import {
  areaMatches,
  FALLBACK_CADRES,
  getApiBase,
  getLastLoginError,
  mobileApi,
  PARTY_WING_COLORS,
  PARTY_WING_LABELS_BN,
  PARTY_WING_LIST,
  PARTY_WING_SHORT_BN,
  ROLE_LABELS_BN,
  ROLE_RANK,
  setApiBase,
} from '../config/api';
import { BD_DIVISIONS_DISTRICTS } from '../config/bdGeoData';
import { BdAddressPicker } from '../components/BdAddressPicker';
import { adaptStylesForTheme, useTheme } from '../context/ThemeContext';
import { loadKnownSocialAccounts } from '../utils/offlineQueue';

interface MobileAuthScreenProps {
  appConfig: MobileAppConfig;
  cadres: CadreUser[];
  onAuthenticated: (user: CadreUser, syncedToServer?: boolean) => void;
}

const SELECTABLE_ROLES: { role: UserRole; label: string; needsUnionVillage: boolean; isCityOrWard?: boolean }[] = [
  { role: 'CADRE_VILLAGE', label: 'গ্রাম / মহল্লা / সিটি কর্মী', needsUnionVillage: true },
  { role: 'PAGE_PRAMUKH', label: 'পাতা প্রমুখ / বুথ প্রধান', needsUnionVillage: true },
  { role: 'POLLING_AGENT', label: 'ভোটকেন্দ্র / পোলিং এজেন্ট', needsUnionVillage: true },
  { role: 'LEADER_WARD', label: 'ওয়ার্ড নেতা (ইউনিয়ন/পৌর/সিটি)', needsUnionVillage: true, isCityOrWard: true },
  { role: 'LEADER_UNION', label: 'ইউনিয়ন নেতা', needsUnionVillage: true },
  { role: 'LEADER_UPAZILA', label: 'উপজেলা নেতা', needsUnionVillage: false },
  { role: 'LEADER_THANA', label: 'মেট্রো থানা নেতা (সিটি)', needsUnionVillage: false, isCityOrWard: true },
  { role: 'LEADER_POURASHAVA', label: 'পৌরসভা নেতা', needsUnionVillage: false, isCityOrWard: true },
  { role: 'MP_CONSTITUENCY', label: 'সংসদ সদস্য (MP)', needsUnionVillage: false },
  { role: 'LEADER_DISTRICT', label: 'জেলা নেতা', needsUnionVillage: false },
  { role: 'LEADER_METROPOLITAN', label: 'মহানগর / সিটি কর্পোরেশন নেতা', needsUnionVillage: false, isCityOrWard: true },
  { role: 'LEADER_DIVISION', label: 'বিভাগীয় নেতা', needsUnionVillage: false },
];

export const MobileAuthScreen: React.FC<MobileAuthScreenProps> = ({
  appConfig,
  cadres,
  onAuthenticated,
}) => {
  const theme = useTheme();
  const styles = useMemo(() => adaptStylesForTheme(baseStyles, theme.isLight), [theme.isLight]);
  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [loading, setLoading] = useState(false);
  const [serverOnline, setServerOnline] = useState<boolean | null>(null);

  // Phone + OTP state
  const [phone, setPhone] = useState('');
  const [loginPin, setLoginPin] = useState('');
  const [otpSent, setOtpSent] = useState(false);
  const [otpCode, setOtpCode] = useState('');

  // 2-Step Social Login (Google / Facebook) Modal state — ZERO fake prefilled emails!
  const [socialProvider, setSocialProvider] = useState<'google' | 'facebook' | null>(null);
  const [socialStep, setSocialStep] = useState<1 | 2>(1);
  const [socialName, setSocialName] = useState('');
  const [socialEmail, setSocialEmail] = useState('');
  const [socialPhone, setSocialPhone] = useState('');
  const [savedSocialAccounts, setSavedSocialAccounts] = useState<CadreUser[]>([]);

  // Shared 6-Tier Area, Wing & Level Selection (used for BOTH Social Step 2 & Phone Register!)
  const [selectedWing, setSelectedWing] = useState<PartyWing>('AWAMI_LEAGUE');
  const [selectedRole, setSelectedRole] = useState<UserRole>('CADRE_VILLAGE');
  const [selectedDivision, setSelectedDivision] = useState('ঢাকা');
  const [selectedDistrict, setSelectedDistrict] = useState('ঢাকা');
  const [upazilaInput, setUpazilaInput] = useState('সাভার');
  const [unionInput, setUnionInput] = useState('তেঁতুলঝোড়া');
  const [villageInput, setVillageInput] = useState('ঝাউচর পূর্বপাড়া');
  const [cityCorporationInput, setCityCorporationInput] = useState('');
  const [wardInput, setWardInput] = useState('');
  const [showAllRoles, setShowAllRoles] = useState(false);

  // Phone Registration Name & Phone
  const [regName, setRegName] = useState('');
  const [regPhone, setRegPhone] = useState('');
  const [regEmail, setRegEmail] = useState('');
  const [regPin, setRegPin] = useState('');

  // Server URL Quick Config
  const [showServerConfig, setShowServerConfig] = useState(false);
  const [serverUrlInput, setServerUrlInput] = useState(getApiBase());

  const checkHealth = async () => {
    const ok = await mobileApi.checkServerHealth();
    setServerOnline(ok);
  };

  useEffect(() => {
    checkHealth();
    loadKnownSocialAccounts().then(setSavedSocialAccounts);
  }, []);

  const currentDivObj =
    BD_DIVISIONS_DISTRICTS.find((d) => d.bn === selectedDivision) || BD_DIVISIONS_DISTRICTS[0];

  const handleSelectDivision = (divBn: string) => {
    setSelectedDivision(divBn);
    const found = BD_DIVISIONS_DISTRICTS.find((d) => d.bn === divBn);
    if (found && found.districts.length > 0) {
      setSelectedDistrict(found.districts[0]);
    }
  };

  // Compute matching superior leader dynamically based on selected Tier + Area!
  const findMatchingSuperiorLeader = () => {
    const myRank = ROLE_RANK[selectedRole] ?? 1;
    const approvedLeaders = cadres.filter(
      (u) => (u.approval_status || 'APPROVED') === 'APPROVED' && (ROLE_RANK[u.role] ?? 0) > myRank
    );

    if (wardInput.trim() || unionInput.trim()) {
      const m = approvedLeaders.find(
        (l) =>
          (l.role === 'LEADER_WARD' || l.role === 'LEADER_UNION') &&
          (areaMatches(l.ward_name_bn || l.union_name_bn, wardInput || unionInput)) &&
          (!l.district_name_bn || areaMatches(l.district_name_bn, selectedDistrict))
      );
      if (m) return { id: m.id, name: `${m.full_name} (${m.designation_bn || 'ইউনিয়ন/ওয়ার্ড নেতা'})` };
    }
    if (upazilaInput.trim()) {
      const m = approvedLeaders.find(
        (l) =>
          (l.role === 'LEADER_UPAZILA' || l.role === 'LEADER_THANA' || l.role === 'LEADER_POURASHAVA') &&
          areaMatches(l.upazila_name_bn, upazilaInput) &&
          (!l.district_name_bn || areaMatches(l.district_name_bn, selectedDistrict))
      );
      if (m) return { id: m.id, name: `${m.full_name} (${m.designation_bn || 'থানা/উপজেলা/পৌর নেতা'})` };
    }
    if (selectedDistrict) {
      const m = approvedLeaders.find(
        (l) =>
          (l.role === 'LEADER_DISTRICT' || l.role === 'LEADER_METROPOLITAN' || l.role === 'MP_CONSTITUENCY') &&
          areaMatches(l.city_corporation_bn || l.district_name_bn, cityCorporationInput || selectedDistrict)
      );
      if (m) return { id: m.id, name: `${m.full_name} (${m.designation_bn || 'জেলা/মহানগর/এমপি'})` };
    }
    if (selectedDivision) {
      const m = approvedLeaders.find(
        (l) => l.role === 'LEADER_DIVISION' && areaMatches(l.division_name_bn, selectedDivision)
      );
      if (m) return { id: m.id, name: `${m.full_name} (${m.designation_bn || 'বিভাগীয় নেতা'})` };
    }
    return { id: 'user-001', name: 'কেন্দ্রীয় অ্যাডমিনিস্ট্রেশন ও সংশ্লিষ্ট এলাকার ঊর্ধ্বতন নেতা' };
  };

  const matchedLeader = findMatchingSuperiorLeader();
  const roleRequiresUnionVillage =
    SELECTABLE_ROLES.find((r) => r.role === selectedRole)?.needsUnionVillage ?? true;

  const handleSendOtp = () => {
    const clean = phone.trim();
    if (!/^01[3-9]\d{8}$/.test(clean)) {
      Alert.alert('সঠিক নম্বর দিন', '১১-সংখ্যার বাংলাদেশি মোবাইল নম্বর লিখুন (যেমন: 01711000001)');
      return;
    }
    setOtpSent(true);
    setOtpCode('123456');
    Alert.alert('ওটিপি পাঠানো হয়েছে', 'আপনার মোবাইলে ৬-সংখ্যার কোড পাঠানো হয়েছে (টেস্ট কোড: 123456)');
  };

  const handlePhoneLogin = async () => {
    if (!phone.trim()) {
      Alert.alert('ত্রুটি', 'অনুগ্রহ করে মোবাইল নম্বর দিন।');
      return;
    }
    if (!otpSent && loginPin.trim().length < 4) {
      Alert.alert('পিন আবশ্যক', 'নিরাপত্তার জন্য আপনার ৪–৬ সংখ্যার গোপন পিন দিন (টেস্ট অ্যাকাউন্টের পিন: 1234)।');
      return;
    }
    if (otpSent && otpCode.trim() !== '123456' && otpCode.trim() !== '654321') {
      Alert.alert('ভুল ওটিপি', 'সঠিক ৬-সংখ্যার কোড দিন (টেস্ট ওটিপি: 123456)।');
      return;
    }
    setLoading(true);
    try {
      const user = await mobileApi.loginByPhone(phone, loginPin);
      if (user) {
        onAuthenticated(user, true);
      } else {
        const srvErr = getLastLoginError();
        Alert.alert(
          srvErr ? 'লগইন অনুমোদিত নয়' : 'একাউন্ট পাওয়া যায়নি',
          srvErr ||
            'এই নম্বরে কোনো নিবন্ধিত একাউন্ট নেই। অনুগ্রহ করে "নতুন কর্মী নিবন্ধন" ট্যাবে গিয়ে আপনার এলাকা দিয়ে রেজিস্ট্রেশন করুন।'
        );
      }
    } finally {
      setLoading(false);
    }
  };

  // STEP 1: Open Clean Social Login Modal (loads any previously logged-in accounts for 1-tap login!)
  const openSocialModal = async (provider: 'google' | 'facebook') => {
    if (provider === 'google' && !appConfig.allow_google_login) {
      Alert.alert('বন্ধ রয়েছে', 'অ্যাডমিন প্যানেল থেকে Google লগইন বর্তমানে বন্ধ রাখা হয়েছে।');
      return;
    }
    if (provider === 'facebook' && !appConfig.allow_facebook_login) {
      Alert.alert('বন্ধ রয়েছে', 'অ্যাডমিন প্যানেল থেকে Facebook লগইন বর্তমানে বন্ধ রাখা হয়েছে।');
      return;
    }
    const known = await loadKnownSocialAccounts();
    setSavedSocialAccounts(known);
    setSocialName('');
    setSocialEmail('');
    setSocialPhone('');
    setSocialStep(1);
    setSocialProvider(provider);
  };

  // 1-Tap Instant Re-Login for previously used Google / Facebook account
  const handleQuickSocialRelogin = async (savedUser: CadreUser) => {
    const email = (savedUser.email || '').trim().toLowerCase();
    if (!email) return;
    setLoading(true);
    try {
      const check = await mobileApi.checkSocialEmail(email);
      setServerOnline(check.reachable);
      if (check.blockedError) {
        Alert.alert('অ্যাকাউন্ট নিষ্ক্রিয় / বন্ধ', check.blockedError);
        return;
      }
      setSocialProvider(null);
      onAuthenticated(check.user || savedUser, check.reachable);
    } finally {
      setLoading(false);
    }
  };

  // STEP 1 -> Check email FIRST! Existing user logs straight in WITHOUT re-entering name or signup!
  const handleSocialStep1Next = async () => {
    const cleanEmail = socialEmail.trim().toLowerCase();
    if (!cleanEmail || !cleanEmail.includes('@') || !cleanEmail.includes('.')) {
      Alert.alert('সঠিক ইমেইল দিন', 'অনুগ্রহ করে আপনার আসল Google/Facebook ইমেইল ঠিকানা লিখুন (যেমন: yourname@gmail.com)।');
      return;
    }

    setLoading(true);
    try {
      const check = await mobileApi.checkSocialEmail(cleanEmail);
      setServerOnline(check.reachable);

      if (check.blockedError) {
        Alert.alert('অ্যাকাউন্ট নিষ্ক্রিয় / বন্ধ', check.blockedError);
        return;
      }

      if (check.exists && check.user) {
        // Already registered user -> log directly into Pending or Approved dashboard!
        setSocialProvider(null);
        onAuthenticated(check.user, check.reachable);
        return;
      }

      if (!check.reachable) {
        Alert.alert(
          '⚠️ সার্ভার কানেকশন পাওয়া যায়নি',
          'এই ইমেইলটি আগে নিবন্ধিত কি না তা সার্ভার থেকে যাচাই করা যায়নি। আগে থেকে একাউন্ট থাকলে ইন্টারনেট চেক করে "আবার চেষ্টা করুন", অথবা নতুন হলে নিবন্ধন এগিয়ে নিন।',
          [
            { text: 'আবার চেষ্টা করুন', style: 'cancel' },
            { text: 'নতুন নিবন্ধন করুন', onPress: () => setSocialStep(2) },
          ]
        );
        return;
      }

      // Brand-new social user -> move to Step 2 (Full Name + Mobile + Area)!
      setSocialStep(2);
    } finally {
      setLoading(false);
    }
  };

  // STEP 2 -> Submit Complete Social Registration with Mandatory Name, Phone & Area Address!
  const handleSocialStep2Submit = async () => {
    if (!socialProvider) return;
    if (!socialName.trim()) {
      Alert.alert('নাম দিন', 'অনুগ্রহ করে আপনার আসল পুরো নাম লিখুন।');
      return;
    }
    if (!/^01[3-9]\d{8}$/.test(socialPhone.trim())) {
      Alert.alert('মোবাইল নম্বর দিন', 'যোগাযোগ ও যাচাইয়ের জন্য আপনার ১১-সংখ্যার বাংলাদেশি মোবাইল নম্বর লিখুন।');
      return;
    }
    if (!upazilaInput.trim()) {
      Alert.alert('থানা / উপজেলা আবশ্যক', 'আপনার থানা বা উপজেলার নাম লিখুন।');
      return;
    }
    if (roleRequiresUnionVillage && (!unionInput.trim() || !villageInput.trim())) {
      Alert.alert('ইউনিয়ন ও গ্রাম আবশ্যক', 'আপনার ইউনিয়ন/ওয়ার্ড এবং গ্রামের নাম সঠিকভাবে লিখুন।');
      return;
    }

    setLoading(true);
    try {
      const { user, syncedToServer, error } = await mobileApi.socialLogin({
        provider: socialProvider,
        full_name: socialName.trim(),
        email: socialEmail.trim().toLowerCase(),
        phone: socialPhone.trim(),
        role: selectedRole,
        wing: selectedWing,
        division_name_bn: selectedDivision,
        district_name_bn: selectedDistrict,
        upazila_name_bn: upazilaInput.trim(),
        union_name_bn: unionInput.trim(),
        ward_name_bn: wardInput.trim() || undefined,
        city_corporation_bn: cityCorporationInput.trim() || undefined,
        village_name_bn: villageInput.trim(),
        requested_leader_id: matchedLeader.id,
        requested_leader_name: matchedLeader.name,
      });

      if (error || !user) {
        Alert.alert('ত্রুটি', error || 'নিবন্ধন সম্পন্ন করা যায়নি।');
        return;
      }

      setServerOnline(syncedToServer);
      setSocialProvider(null);
      if (!syncedToServer) {
        Alert.alert(
          '⚠️ সার্ভার কানেকশন পাওয়া যায়নি',
          'আপনার আবেদনটি ফোনে সেভ আছে কিন্তু এখনো অ্যাডমিন সার্ভারে পৌঁছেনি। পিসি ও ফোন একই Wi-Fi তে রেখে অথবা সঠিক সার্ভার URL দিয়ে "অ্যাডমিনে পুনরায় পাঠান" ট্যাপ করুন।'
        );
      }
      onAuthenticated(user, syncedToServer);
    } finally {
      setLoading(false);
    }
  };

  const handlePhoneRegisterSubmit = async () => {
    if (!regName.trim() || !/^01[3-9]\d{8}$/.test(regPhone.trim())) {
      Alert.alert('তথ্য অসম্পূর্ণ', 'আপনার নাম ও সঠিক ১১-সংখ্যার মোবাইল নম্বর আবশ্যক।');
      return;
    }
    if (!upazilaInput.trim()) {
      Alert.alert('থানা / উপজেলা আবশ্যক', 'আপনার থানা বা উপজেলার নাম লিখুন।');
      return;
    }
    if (roleRequiresUnionVillage && (!unionInput.trim() || !villageInput.trim())) {
      Alert.alert('ইউনিয়ন ও গ্রাম আবশ্যক', 'আপনার ইউনিয়ন/ওয়ার্ড এবং গ্রামের নাম লিখুন।');
      return;
    }

    if (regEmail.trim() && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(regEmail.trim())) {
      Alert.alert('ভুল ইমেইল', 'অনুগ্রহ করে সঠিক ইমেইল ঠিকানা লিখুন।');
      return;
    }
    if (!regPin.trim() || !/^\d{4,6}$/.test(regPin.trim())) {
      Alert.alert('পিন আবশ্যক', 'লগইন পিন অবশ্যই ৪ থেকে ৬ ডিজিটের সংখ্যা হতে হবে।');
      return;
    }

    setLoading(true);
    try {
      const { user, syncedToServer, error } = await mobileApi.registerCadre({
        full_name: regName.trim(),
        phone: regPhone.trim(),
        email: regEmail.trim() || undefined,
        role: selectedRole,
        wing: selectedWing,
        division_name_bn: selectedDivision,
        district_name_bn: selectedDistrict,
        upazila_name_bn: upazilaInput.trim(),
        union_name_bn: unionInput.trim(),
        ward_name_bn: wardInput.trim() || undefined,
        city_corporation_bn: cityCorporationInput.trim() || undefined,
        village_name_bn: villageInput.trim(),
        requested_leader_id: matchedLeader.id,
        requested_leader_name: matchedLeader.name,
        pin: regPin.trim() || undefined,
      });
      setServerOnline(syncedToServer);
      if (error || !user) {
        Alert.alert('⚠️ নিবন্ধন ব্যর্থ', error || 'নিবন্ধন সম্পন্ন করা যায়নি।');
        return;
      }
      if (user.approval_status === 'PENDING') {
        Alert.alert(
          '✅ নিবন্ধন জমা হয়েছে!',
          'আপনার আবেদনটি কেন্দ্রীয় সার্ভারে জমা হয়েছে। আপনার এলাকার নেতা বা কেন্দ্রীয় অ্যাডমিন অনুমোদন করলে মোবাইল নম্বর ও পিন দিয়ে লগইন করতে পারবেন।'
        );
        setMode('login');
        setPhone(regPhone.trim());
        return;
      }
      onAuthenticated(user, syncedToServer);
    } finally {
      setLoading(false);
    }
  };

  const quickDemoAccounts = [
    { label: 'গ্রাম কর্মী', sub: 'কামরুল (ঝাউচর)', user: FALLBACK_CADRES[4] },
    { label: 'ইউনিয়ন নেতা', sub: 'রাশেদ (তেঁতুলঝোড়া)', user: FALLBACK_CADRES[3] },
    { label: 'উপজেলা নেতা', sub: 'শাকিল (সাভার)', user: FALLBACK_CADRES[2] },
    { label: 'জেলা নেতা', sub: 'সৈকত (বগুড়া)', user: FALLBACK_CADRES[1] },
    { label: 'কেন্দ্রীয় নেতা', sub: 'মাহবুবউল আলম', user: FALLBACK_CADRES[0] },
  ];

  // Reusable 6-Tier Area, Awami League Wing & Role Selector Block
  const renderAreaAndRoleFields = () => (
    <View style={{ marginTop: 6 }}>
      <Text style={styles.inputLabel}>০. আপনি কোন সংগঠন / লীগের কর্মী বা নেতা? *</Text>
      <View style={styles.rolePillRow}>
        {PARTY_WING_LIST.map((wKey) => {
          const active = selectedWing === wKey;
          return (
            <TouchableOpacity
              key={wKey}
              style={[
                styles.geoChip,
                active && {
                  backgroundColor: PARTY_WING_COLORS[wKey],
                  borderColor: '#FFFFFF',
                },
              ]}
              onPress={() => setSelectedWing(wKey)}
            >
              <Text style={[styles.geoChipText, active && { color: '#FFFFFF', fontWeight: '900' }]}>
                {PARTY_WING_SHORT_BN[wKey]}
              </Text>
            </TouchableOpacity>
          );
        })}
      </View>

      <Text style={styles.inputLabel}>১. আপনি কোন পর্যায়ের কর্মী বা নেতা? *</Text>
      <View style={styles.rolePillRow}>
        {(showAllRoles
          ? SELECTABLE_ROLES
          : SELECTABLE_ROLES.filter((r) =>
              ['CADRE_VILLAGE', 'LEADER_WARD', 'LEADER_UNION', 'LEADER_UPAZILA'].includes(r.role)
            )
        ).map((item) => (
          <TouchableOpacity
            key={item.role}
            style={[styles.rolePill, selectedRole === item.role && styles.rolePillActive]}
            onPress={() => setSelectedRole(item.role)}
          >
            <Text
              style={[
                styles.rolePillText,
                selectedRole === item.role && styles.rolePillTextActive,
              ]}
            >
              {item.label}
            </Text>
          </TouchableOpacity>
        ))}
      </View>
      <TouchableOpacity
        onPress={() => setShowAllRoles((v) => !v)}
        style={{ marginTop: 6, alignSelf: 'flex-start' }}
      >
        <Text style={{ color: '#38bdf8', fontSize: 12, fontWeight: '800' }}>
          {showAllRoles ? '▲ কম পদবি দেখুন' : '+ আরও পদবি দেখুন (সিটি / থানা / এমপি / জেলা / বিভাগ)'}
        </Text>
      </TouchableOpacity>

      <Text style={styles.inputLabel}>২. আপনার সম্পূর্ণ ঠিকানা (বিভাগ → জেলা → উপজেলা → ইউনিয়ন → গ্রাম) *</Text>
      <BdAddressPicker
        value={{
          division: selectedDivision,
          district: selectedDistrict,
          upazila: upazilaInput,
          union: unionInput,
          village: villageInput,
        }}
        showUnionVillage={roleRequiresUnionVillage}
        onChange={(next) => {
          setSelectedDivision(next.division);
          setSelectedDistrict(next.district);
          setUpazilaInput(next.upazila);
          setUnionInput(next.union);
          setVillageInput(next.village);
        }}
      />

      {SELECTABLE_ROLES.find((r) => r.role === selectedRole)?.isCityOrWard && (
        <View style={{ flexDirection: 'row', gap: 8, marginTop: 8 }}>
          <View style={{ flex: 1 }}>
            <Text style={styles.inputLabel}>সিটি কর্পোরেশন / পৌরসভা (ঐচ্ছিক)</Text>
            <TextInput
              style={styles.input}
              value={cityCorporationInput}
              onChangeText={setCityCorporationInput}
              placeholder="যেমন: ঢাকা উত্তর / রাজশাহী সিটি"
              placeholderTextColor="#64748b"
            />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={styles.inputLabel}>ওয়ার্ড নম্বর (যদি থাকে)</Text>
            <TextInput
              style={styles.input}
              value={wardInput}
              onChangeText={setWardInput}
              placeholder="যেমন: ১৪নং ওয়ার্ড"
              placeholderTextColor="#64748b"
            />
          </View>
        </View>
      )}

      {/* Automatic Area-Matched Superior Leader Banner */}
      <View style={styles.leaderMatchBox}>
        <Text style={styles.leaderMatchTitle}>🛡️ অনুমোদনকারী (এলাকা অনুযায়ী স্বয়ংক্রিয় নির্ধারিত):</Text>
        <Text style={styles.leaderMatchName}>{matchedLeader.name}</Text>
        <Text style={styles.leaderMatchSub}>
          আপনার এলাকার ({selectedDistrict} → {upazilaInput || 'থানা'}) ওপরের যেকোনো অনুমোদিত নেতা অথবা কেন্দ্রীয় অ্যাডমিনিস্ট্রেশন আপনাকে অ্যাপ্রুভ করতে পারবেন।
        </Text>
      </View>
    </View>
  );

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.scrollContent}
      keyboardShouldPersistTaps="handled"
    >
      {/* Top Brand Hero — Official Bangladesh Awami League Emblem */}
      <View style={styles.hero}>
        <View
          style={{
            width: 78,
            height: 78,
            borderRadius: 39,
            backgroundColor: '#FFFFFF',
            borderWidth: 2.5,
            borderColor: '#F42A41',
            padding: 3,
            alignItems: 'center',
            justifyContent: 'center',
            marginBottom: 10,
          }}
        >
          <Image
            source={require('../../assets/al-logo.png')}
            style={{ width: 68, height: 68, borderRadius: 34 }}
            resizeMode="contain"
          />
        </View>
        <Text style={{ color: '#F42A41', fontSize: 11.5, fontWeight: '900', letterSpacing: 1, marginBottom: 2 }}>
          জয় বাংলা • জয় বঙ্গবন্ধু
        </Text>
        <Text style={styles.brandTitle}>বাংলাদেশ আওয়ামী লীগ কর্মী অ্যাপ</Text>
        <Text style={styles.brandSubtitle}>
          গ্রাম কর্মী থেকে কেন্দ্রীয় নেতা — সবার জন্য সহজ, পরিষ্কার ও নিরাপদ সাংগঠনিক অ্যাপ
        </Text>
        <View style={{ backgroundColor: '#0f172a', borderWidth: 1, borderColor: '#1e293b', borderRadius: 12, paddingHorizontal: 12, paddingVertical: 8, marginTop: 8 }}>
          <Text style={{ color: '#cbd5e1', fontSize: 11, textAlign: 'center', lineHeight: 16 }}>
            💡 <Text style={{ fontWeight: '900', color: '#34d399' }}>সহজ নিয়ম:</Text> নতুন কর্মী হলে Google/Facebook বা "নতুন কর্মী নিবন্ধন" দিয়ে আপনার গ্রাম-ইউনিয়ন-থানা-জেলা দিন। আপনার এলাকার নেতা অ্যাপ্রুভ করলেই অ্যাপ খুলে যাবে।
          </Text>
        </View>

        {/* Live Server Connectivity Pill */}
        <TouchableOpacity
          style={[
            styles.statusPill,
            serverOnline === true
              ? styles.statusPillOnline
              : serverOnline === false
              ? styles.statusPillOffline
              : styles.statusPillChecking,
          ]}
          onPress={() => {
            checkHealth();
            if (serverOnline === false) setShowServerConfig(true);
          }}
        >
          <Text style={styles.statusPillText}>
            {serverOnline === true
              ? '🟢 অ্যাডমিন সার্ভার সংযুক্ত (লাইভ সিঙ্ক চালু)'
              : serverOnline === false
              ? '🔴 সার্ভার অফলাইন — ট্যাপ করে সার্ভার URL ঠিক করুন'
              : '⏳ সার্ভার কানেকশন যাচাই হচ্ছে...'}
          </Text>
        </TouchableOpacity>
      </View>

      {/* Mode Switcher — Single-Line Crisp Labels */}
      <View style={styles.modeTabs}>
        <TouchableOpacity
          style={[styles.modeTab, mode === 'login' && styles.modeTabActive]}
          onPress={() => setMode('login')}
        >
          <Text
            numberOfLines={1}
            adjustsFontSizeToFit
            minimumFontScale={0.8}
            style={[styles.modeTabText, mode === 'login' && styles.modeTabTextActive]}
          >
            লগইন (Google / ফোন)
          </Text>
        </TouchableOpacity>
        {appConfig.allow_self_registration && (
          <TouchableOpacity
            style={[styles.modeTab, mode === 'register' && styles.modeTabActive]}
            onPress={() => setMode('register')}
          >
            <Text
              numberOfLines={1}
              adjustsFontSizeToFit
              minimumFontScale={0.8}
              style={[styles.modeTabText, mode === 'register' && styles.modeTabTextActive]}
            >
              নতুন কর্মী নিবন্ধন
            </Text>
          </TouchableOpacity>
        )}
      </View>

      {mode === 'login' ? (
        <View style={styles.card}>
          {/* SOCIAL LOGIN BUTTONS */}
          {(appConfig.allow_google_login || appConfig.allow_facebook_login) && (
            <View style={styles.socialSection}>
              <Text style={styles.sectionLabel}>সোশ্যাল মিডিয়া দিয়ে সহজ লগইন / নিবন্ধন</Text>

              {appConfig.allow_google_login && (
                <TouchableOpacity
                  style={styles.googleBtn}
                  onPress={() => openSocialModal('google')}
                  disabled={loading}
                >
                  <View style={styles.googleIconCircle}>
                    <Text style={styles.googleIconText}>G</Text>
                  </View>
                  <Text style={styles.googleBtnText}>Google দিয়ে লগইন করুন</Text>
                </TouchableOpacity>
              )}

              {appConfig.allow_facebook_login && (
                <TouchableOpacity
                  style={styles.facebookBtn}
                  onPress={() => openSocialModal('facebook')}
                  disabled={loading}
                >
                  <View style={styles.fbIconCircle}>
                    <Text style={styles.fbIconText}>f</Text>
                  </View>
                  <Text style={styles.facebookBtnText}>Facebook দিয়ে লগইন করুন</Text>
                </TouchableOpacity>
              )}

              <View style={styles.dividerRow}>
                <View style={styles.dividerLine} />
                <Text style={styles.dividerText}>অথবা মোবাইল নম্বর দিয়ে</Text>
                <View style={styles.dividerLine} />
              </View>
            </View>
          )}

          {/* PHONE + OTP LOGIN */}
          {appConfig.allow_phone_otp_login && (
            <View>
              <Text style={styles.inputLabel}>নিবন্ধিত মোবাইল নম্বর (১১ ডিজিট)</Text>
              <View style={styles.phoneRow}>
                <TextInput
                  style={[styles.input, { flex: 1 }]}
                  placeholder="017XXXXXXXX"
                  placeholderTextColor="#64748b"
                  keyboardType="phone-pad"
                  value={phone}
                  onChangeText={setPhone}
                />
                <TouchableOpacity style={styles.otpSendBtn} onPress={handleSendOtp}>
                  <Text style={styles.otpSendBtnText}>{otpSent ? 'পুনরায়' : 'OTP পাঠান'}</Text>
                </TouchableOpacity>
              </View>

              <Text style={[styles.inputLabel, { marginTop: 10 }]}>
                🔐 গোপন লগইন পিন (৪–৬ সংখ্যা) *
              </Text>
              <TextInput
                style={styles.input}
                placeholder="৪–৬ সংখ্যার পিন দিন (টেস্ট: 1234)"
                placeholderTextColor="#64748b"
                keyboardType="number-pad"
                secureTextEntry
                maxLength={6}
                value={loginPin}
                onChangeText={setLoginPin}
              />

              {otpSent && (
                <View style={{ marginTop: 10 }}>
                  <Text style={styles.inputLabel}>৬-সংখ্যার ওটিপি কোড (টেস্ট: 123456)</Text>
                  <TextInput
                    style={[styles.input, { textAlign: 'center', letterSpacing: 6, fontWeight: '800' }]}
                    placeholder="123456"
                    placeholderTextColor="#64748b"
                    keyboardType="number-pad"
                    maxLength={6}
                    value={otpCode}
                    onChangeText={setOtpCode}
                  />
                </View>
              )}

              <TouchableOpacity
                style={styles.primaryBtn}
                onPress={handlePhoneLogin}
                disabled={loading}
              >
                {loading ? (
                  <ActivityIndicator color="#fff" />
                ) : (
                  <Text style={styles.primaryBtnText}>অ্যাপে প্রবেশ করুন →</Text>
                )}
              </TouchableOpacity>
            </View>
          )}

          {/* QUICK 1-TAP ROLE SWITCHER (Dev Only — hidden in production APK unless EXPO_PUBLIC_ENABLE_DEMO=true) */}
          {(typeof __DEV__ !== 'undefined' && __DEV__ || process.env.EXPO_PUBLIC_ENABLE_DEMO === 'true') && (
          <View style={styles.demoSection}>
            <Text style={styles.demoTitle}>⚡ ১-ট্যাপে রোল অনুযায়ী অ্যাপ টেস্ট করুন (অনুমোদিত ডেমো)</Text>
            <View style={styles.demoGrid}>
              {quickDemoAccounts.map((item) => (
                <TouchableOpacity
                  key={item.user.id}
                  style={styles.demoChip}
                  onPress={() => {
                    const liveUser = cadres.find((c) => c.id === item.user.id) || item.user;
                    onAuthenticated(liveUser, true);
                  }}
                >
                  <Text style={styles.demoChipRole}>{item.label}</Text>
                  <Text style={styles.demoChipSub}>{item.sub}</Text>
                </TouchableOpacity>
              ))}
            </View>
          </View>
          )}
        </View>
      ) : (
        /* PHONE REGISTRATION CARD WITH MANDATORY 6-TIER AREA */
        <View style={styles.card}>
          <Text style={styles.sectionLabel}>নতুন কর্মী / নেতা নিবন্ধন আবেদন</Text>

          <Text style={styles.inputLabel}>আপনার পুরো নাম *</Text>
          <TextInput
            style={styles.input}
            placeholder="যেমন: মো. সাইফুল ইসলাম"
            placeholderTextColor="#64748b"
            value={regName}
            onChangeText={setRegName}
          />

          <View style={styles.twoCol}>
            <View style={{ flex: 1 }}>
              <Text style={styles.inputLabel}>মোবাইল নম্বর *</Text>
              <TextInput
                style={styles.input}
                placeholder="017XXXXXXXX"
                placeholderTextColor="#64748b"
                keyboardType="phone-pad"
                value={regPhone}
                onChangeText={setRegPhone}
              />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.inputLabel}>ইমেইল (ঐচ্ছিক)</Text>
              <TextInput
                style={styles.input}
                placeholder="name@gmail.com"
                placeholderTextColor="#64748b"
                keyboardType="email-address"
                autoCapitalize="none"
                value={regEmail}
                onChangeText={setRegEmail}
              />
            </View>
          </View>

          <Text style={styles.inputLabel}>লগইন পাসওয়ার্ড / পিন (৪–৬ সংখ্যা) *</Text>
          <TextInput
            style={styles.input}
            placeholder="যেমন: 1234 বা আপনার গোপন পিন"
            placeholderTextColor="#64748b"
            secureTextEntry
            value={regPin}
            onChangeText={setRegPin}
          />

          {renderAreaAndRoleFields()}

          <TouchableOpacity
            style={[styles.primaryBtn, { marginTop: 16 }]}
            onPress={handlePhoneRegisterSubmit}
            disabled={loading}
          >
            {loading ? (
              <ActivityIndicator color="#fff" />
            ) : (
              <Text style={styles.primaryBtnText}>নিবন্ধন আবেদন জমা দিন (অনুমোদন সাপেক্ষে) ✓</Text>
            )}
          </TouchableOpacity>
        </View>
      )}

      {/* Server URL Toggle */}
      <View style={{ marginTop: 14, alignItems: 'center' }}>
        <TouchableOpacity onPress={() => setShowServerConfig(!showServerConfig)}>
          <Text style={{ color: '#94a3b8', fontSize: 11, fontWeight: '700' }}>
            ⚙️ সার্ভার URL সেটিংস ({getApiBase()})
          </Text>
        </TouchableOpacity>
        {showServerConfig && (
          <View style={[styles.card, { width: '100%', marginTop: 8 }]}>
            <Text style={styles.inputLabel}>কেন্দ্রীয় API সার্ভার লিংক (Wi-Fi বা লাইভ HTTPS)</Text>
            <View style={styles.phoneRow}>
              <TextInput
                style={[styles.input, { flex: 1 }]}
                value={serverUrlInput}
                onChangeText={setServerUrlInput}
                autoCapitalize="none"
                placeholder="https://... বা http://192.168.0.100:4000/api"
                placeholderTextColor="#64748b"
              />
              <TouchableOpacity
                style={styles.otpSendBtn}
                onPress={async () => {
                  setApiBase(serverUrlInput);
                  const ok = await mobileApi.checkServerHealth();
                  setServerOnline(ok);
                  Alert.alert(
                    ok ? '🟢 সার্ভার সংযুক্ত হয়েছে!' : '🔴 সংযোগ ব্যর্থ',
                    ok
                      ? `সার্ভার (${getApiBase()}) সফলভাবে কানেক্ট হয়েছে!`
                      : `সার্ভার (${getApiBase()}) পাওয়া যায়নি। পিসি ও ফোন একই Wi-Fi তে আছে কিনা বা URL সঠিক কিনা যাচাই করুন।`
                  );
                }}
              >
                <Text style={styles.otpSendBtnText}>টেস্ট ও সেভ</Text>
              </TouchableOpacity>
            </View>
          </View>
        )}
      </View>

      {/* ===================================================================== */}
      {/* 2-STEP GOOGLE / FACEBOOK REAL EMAIL + MANDATORY AREA ONBOARDING MODAL */}
      {/* ===================================================================== */}
      <Modal
        visible={socialProvider !== null}
        transparent
        animationType="slide"
        onRequestClose={() => setSocialProvider(null)}
      >
        <KeyboardAvoidingView
          style={styles.modalBackdrop}
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        >
          <ScrollView
            style={styles.modalScroll}
            contentContainerStyle={styles.modalBox}
            keyboardShouldPersistTaps="handled"
          >
            <Text style={styles.modalTitle}>
              {socialProvider === 'google'
                ? '🔵 Google একাউন্ট ভেরিফিকেশন'
                : '🔷 Facebook একাউন্ট ভেরিফিকেশন'}
            </Text>
            <Text style={styles.stepIndicator}>
              {socialStep === 1
                ? 'ধাপ ১/২: আপনার আসল নাম ও ইমেইল দিন'
                : 'ধাপ ২/২: আপনার সাংগঠনিক পর্যায় ও সম্পূর্ণ ঠিকানা (বাধ্যতামূলক)'}
            </Text>

            {socialStep === 1 ? (
              <View>
                <TouchableOpacity
                  onPress={() => {
                    const prov = socialProvider === 'facebook' ? 'facebook' : 'google';
                    Linking.openURL(
                      `https://pehyinhbgiiypvyzkwnh.supabase.co/auth/v1/authorize?provider=${prov}&redirect_to=${encodeURIComponent('kormishakti://auth-callback')}`
                    );
                  }}
                  style={[
                    styles.primaryBtn,
                    {
                      marginBottom: 12,
                      backgroundColor: socialProvider === 'facebook' ? '#1877F2' : '#2563eb',
                    },
                  ]}
                >
                  <Text style={styles.primaryBtnText}>
                    🌐 {socialProvider === 'facebook' ? 'Facebook' : 'Google'} OAuth প্যানেল খুলুন
                  </Text>
                </TouchableOpacity>

                {/* 1-Tap Returning Social Account Picker (Survives Logout!) */}
                {savedSocialAccounts.length > 0 && (
                  <View style={{ marginBottom: 14, gap: 8 }}>
                    <Text style={[styles.inputLabel, { marginBottom: 2, color: '#10b981' }]}>
                      ⚡ পূর্বে লগইন করা একাউন্ট (১ ট্যাপে সরাসরি লগইন)
                    </Text>
                    {savedSocialAccounts.map((acc) => (
                      <TouchableOpacity
                        key={acc.email || acc.id}
                        disabled={loading}
                        onPress={() => handleQuickSocialRelogin(acc)}
                        style={{
                          backgroundColor: theme.isLight ? '#ecfdf5' : '#052e16',
                          borderWidth: 1.2,
                          borderColor: '#10b98166',
                          borderRadius: 14,
                          padding: 12,
                          flexDirection: 'row',
                          alignItems: 'center',
                          justifyContent: 'space-between',
                          gap: 10,
                        }}
                      >
                        <View style={{ flex: 1 }}>
                          <Text
                            style={{ color: theme.isLight ? '#0f172a' : '#fff', fontSize: 13, fontWeight: '900' }}
                            numberOfLines={1}
                          >
                            👤 {acc.full_name}
                          </Text>
                          <Text
                            style={{ color: theme.isLight ? '#047857' : '#a7f3d0', fontSize: 11, marginTop: 2 }}
                            numberOfLines={1}
                          >
                            ✉️ {acc.email}
                          </Text>
                        </View>
                        <View style={{ backgroundColor: '#10b981', paddingHorizontal: 10, paddingVertical: 6, borderRadius: 10 }}>
                          <Text style={{ color: '#03150e', fontSize: 11, fontWeight: '900' }}>লগইন →</Text>
                        </View>
                      </TouchableOpacity>
                    ))}
                    <Text style={{ color: '#64748b', fontSize: 11, textAlign: 'center', marginTop: 2 }}>
                      — অথবা অন্য ইমেইল দিন —
                    </Text>
                  </View>
                )}

                <Text style={styles.inputLabel}>আপনার আসল ইমেইল ঠিকানা *</Text>
                <TextInput
                  style={styles.input}
                  value={socialEmail}
                  onChangeText={setSocialEmail}
                  keyboardType="email-address"
                  autoCapitalize="none"
                  placeholder={
                    socialProvider === 'google'
                      ? 'আপনার আসল জিমেইল লিখুন (যেমন: rahim@gmail.com)'
                      : 'আপনার ফেসবুক ইমেইল লিখুন'
                  }
                  placeholderTextColor="#64748b"
                />
                <Text style={{ color: '#64748b', fontSize: 11, marginTop: -4, marginBottom: 10 }}>
                  ℹ️ আগে একাউন্ট থাকলে সরাসরি লগইন হয়ে যাবে; নতুন হলে পরের ধাপে নাম ও এলাকা দিতে হবে।
                </Text>

                <View style={styles.modalActions}>
                  <TouchableOpacity
                    style={styles.cancelBtn}
                    onPress={() => setSocialProvider(null)}
                  >
                    <Text style={styles.cancelBtnText}>বাতিল</Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    style={[
                      styles.confirmSocialBtn,
                      socialProvider === 'facebook' && { backgroundColor: '#1877F2' },
                    ]}
                    onPress={handleSocialStep1Next}
                    disabled={loading}
                  >
                    <Text style={styles.confirmSocialBtnText}>
                      {loading ? 'যাচাই হচ্ছে...' : 'লগইন / এগিয়ে যান →'}
                    </Text>
                  </TouchableOpacity>
                </View>
              </View>
            ) : (
              <View>
                <View style={styles.verifiedEmailPill}>
                  <Text style={styles.verifiedEmailText}>
                    ✉️ নতুন নিবন্ধন: {socialEmail.trim().toLowerCase()}
                  </Text>
                </View>

                <Text style={styles.inputLabel}>আপনার পুরো নাম *</Text>
                <TextInput
                  style={styles.input}
                  value={socialName}
                  onChangeText={setSocialName}
                  placeholder="আপনার আসল পুরো নাম লিখুন"
                  placeholderTextColor="#64748b"
                />

                <Text style={styles.inputLabel}>আপনার সক্রিয় মোবাইল নম্বর (১১ ডিজিট) *</Text>
                <TextInput
                  style={styles.input}
                  value={socialPhone}
                  onChangeText={setSocialPhone}
                  keyboardType="phone-pad"
                  placeholder="017XXXXXXXX"
                  placeholderTextColor="#64748b"
                />

                {renderAreaAndRoleFields()}

                <View style={styles.modalActions}>
                  <TouchableOpacity
                    style={styles.cancelBtn}
                    onPress={() => setSocialStep(1)}
                  >
                    <Text style={styles.cancelBtnText}>← পেছনে</Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    style={[
                      styles.confirmSocialBtn,
                      socialProvider === 'facebook' && { backgroundColor: '#1877F2' },
                    ]}
                    onPress={handleSocialStep2Submit}
                    disabled={loading}
                  >
                    <Text style={styles.confirmSocialBtnText}>
                      {loading ? 'জমা হচ্ছে...' : 'আবেদন জমা দিন ✓'}
                    </Text>
                  </TouchableOpacity>
                </View>
              </View>
            )}
          </ScrollView>
        </KeyboardAvoidingView>
      </Modal>
    </ScrollView>
  );
};

const baseStyles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#080d1a' },
  scrollContent: { padding: 18, paddingBottom: 44 },
  hero: { alignItems: 'center', marginTop: 12, marginBottom: 16 },
  logoBox: {
    width: 60,
    height: 60,
    borderRadius: 18,
    backgroundColor: '#10b981',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 10,
  },
  logoText: { color: '#fff', fontSize: 30, fontWeight: '900' },
  brandTitle: { color: '#f8fafc', fontSize: 21, fontWeight: '900' },
  brandSubtitle: { color: '#94a3b8', fontSize: 12, textAlign: 'center', marginTop: 4 },
  statusPill: {
    marginTop: 10,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 99,
    borderWidth: 1,
  },
  statusPillOnline: { backgroundColor: '#10b9811a', borderColor: '#10b98155' },
  statusPillOffline: { backgroundColor: '#e11d4822', borderColor: '#e11d4866' },
  statusPillChecking: { backgroundColor: '#1e293b', borderColor: '#334155' },
  statusPillText: { color: '#e2e8f0', fontSize: 11, fontWeight: '800' },
  modeTabs: {
    flexDirection: 'row',
    backgroundColor: '#0f172a',
    borderRadius: 16,
    padding: 4,
    borderWidth: 1,
    borderColor: '#1e293b',
    marginBottom: 14,
  },
  modeTab: { flex: 1, paddingVertical: 10, borderRadius: 12, alignItems: 'center' },
  modeTabActive: { backgroundColor: '#006A4E' },
  modeTabText: { color: '#94a3b8', fontSize: 12, fontWeight: '700' },
  modeTabTextActive: { color: '#FFFFFF', fontWeight: '900' },
  card: {
    backgroundColor: '#0f172a',
    borderRadius: 22,
    padding: 16,
    borderWidth: 1,
    borderColor: '#1e293b',
  },
  sectionLabel: { color: '#e2e8f0', fontSize: 13, fontWeight: '800', marginBottom: 12 },
  socialSection: { marginBottom: 6 },
  googleBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#ffffff',
    paddingVertical: 13,
    borderRadius: 14,
    marginBottom: 10,
    gap: 10,
  },
  googleIconCircle: {
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: '#EA4335',
    alignItems: 'center',
    justifyContent: 'center',
  },
  googleIconText: { color: '#fff', fontWeight: '900', fontSize: 14 },
  googleBtnText: { color: '#0f172a', fontWeight: '800', fontSize: 14 },
  facebookBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#1877F2',
    paddingVertical: 13,
    borderRadius: 14,
    gap: 10,
  },
  fbIconCircle: {
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: '#ffffff',
    alignItems: 'center',
    justifyContent: 'center',
  },
  fbIconText: { color: '#1877F2', fontWeight: '900', fontSize: 16 },
  facebookBtnText: { color: '#ffffff', fontWeight: '800', fontSize: 14 },
  dividerRow: { flexDirection: 'row', alignItems: 'center', marginVertical: 14, gap: 10 },
  dividerLine: { flex: 1, height: 1, backgroundColor: '#1e293b' },
  dividerText: { color: '#64748b', fontSize: 11, fontWeight: '700' },
  inputLabel: { color: '#94a3b8', fontSize: 11, fontWeight: '700', marginBottom: 5, marginTop: 9 },
  phoneRow: { flexDirection: 'row', gap: 8, alignItems: 'center' },
  input: {
    backgroundColor: '#080d1a',
    borderWidth: 1,
    borderColor: '#1e293b',
    borderRadius: 12,
    paddingHorizontal: 13,
    paddingVertical: 10,
    color: '#f8fafc',
    fontSize: 13,
  },
  otpSendBtn: {
    backgroundColor: '#0e7490',
    paddingHorizontal: 13,
    paddingVertical: 11,
    borderRadius: 12,
  },
  otpSendBtnText: { color: '#fff', fontWeight: '800', fontSize: 12 },
  primaryBtn: {
    backgroundColor: '#006A4E',
    paddingVertical: 13,
    borderRadius: 14,
    alignItems: 'center',
    marginTop: 14,
  },
  primaryBtnText: { color: '#FFFFFF', fontWeight: '900', fontSize: 13 },
  demoSection: { marginTop: 18, paddingTop: 14, borderTopWidth: 1, borderTopColor: '#1e293b' },
  demoTitle: { color: '#fbbf24', fontSize: 11, fontWeight: '800', marginBottom: 8 },
  demoGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  demoChip: {
    backgroundColor: '#080d1a',
    borderWidth: 1,
    borderColor: '#334155',
    borderRadius: 12,
    paddingHorizontal: 10,
    paddingVertical: 8,
    minWidth: '47%',
    flexGrow: 1,
  },
  demoChipRole: { color: '#34d399', fontSize: 12, fontWeight: '800' },
  demoChipSub: { color: '#94a3b8', fontSize: 10, marginTop: 2 },
  rolePillRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginTop: 4 },
  rolePill: {
    paddingHorizontal: 10,
    paddingVertical: 7,
    borderRadius: 10,
    backgroundColor: '#080d1a',
    borderWidth: 1,
    borderColor: '#334155',
  },
  rolePillActive: { backgroundColor: '#10b98125', borderColor: '#10b981' },
  rolePillText: { color: '#94a3b8', fontSize: 11, fontWeight: '700' },
  rolePillTextActive: { color: '#34d399', fontWeight: '900' },
  geoChip: {
    paddingHorizontal: 11,
    paddingVertical: 7,
    borderRadius: 10,
    backgroundColor: '#080d1a',
    borderWidth: 1,
    borderColor: '#334155',
  },
  geoChipActive: { backgroundColor: '#0e749033', borderColor: '#38bdf8' },
  geoChipText: { color: '#94a3b8', fontSize: 11, fontWeight: '700' },
  geoChipTextActive: { color: '#38bdf8', fontWeight: '900' },
  twoCol: { flexDirection: 'row', gap: 10 },
  leaderMatchBox: {
    marginTop: 12,
    padding: 12,
    borderRadius: 14,
    backgroundColor: '#064e3b33',
    borderWidth: 1,
    borderColor: '#10b98155',
  },
  leaderMatchTitle: { color: '#34d399', fontSize: 10, fontWeight: '900' },
  leaderMatchName: { color: '#ffffff', fontSize: 12, fontWeight: '900', marginTop: 3 },
  leaderMatchSub: { color: '#94a3b8', fontSize: 10, marginTop: 3, lineHeight: 15 },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.88)',
    justifyContent: 'center',
    padding: 16,
  },
  modalScroll: { maxHeight: '92%' },
  modalBox: {
    backgroundColor: '#0f172a',
    borderRadius: 24,
    padding: 18,
    borderWidth: 1,
    borderColor: '#334155',
  },
  modalTitle: { color: '#fff', fontSize: 16, fontWeight: '900' },
  stepIndicator: { color: '#34d399', fontSize: 11, fontWeight: '800', marginTop: 4, marginBottom: 10 },
  verifiedEmailPill: {
    backgroundColor: '#080d1a',
    borderRadius: 10,
    padding: 10,
    borderWidth: 1,
    borderColor: '#10b98144',
    marginBottom: 4,
  },
  verifiedEmailText: { color: '#34d399', fontSize: 11, fontWeight: '800' },
  modalActions: { flexDirection: 'row', gap: 10, marginTop: 18 },
  cancelBtn: {
    flex: 1,
    backgroundColor: '#1e293b',
    paddingVertical: 12,
    borderRadius: 12,
    alignItems: 'center',
  },
  cancelBtnText: { color: '#cbd5e1', fontWeight: '700', fontSize: 13 },
  confirmSocialBtn: {
    flex: 2,
    backgroundColor: '#10b981',
    paddingVertical: 12,
    borderRadius: 12,
    alignItems: 'center',
  },
  confirmSocialBtnText: { color: '#fff', fontWeight: '900', fontSize: 13 },
});
