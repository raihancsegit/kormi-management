import React, { useState } from 'react';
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
} from 'react-native';
import { CadreUser, MobileAppConfig, UserRole } from '@kormi/shared-types';
import { FALLBACK_CADRES, getApiBase, mobileApi, ROLE_LABELS_BN, setApiBase } from '../config/api';

const APPROVING_LEADERS = [
  { id: 'user-005', name: 'রাশেদ চৌধুরী জীবন (ইউনিয়ন সভাপতি)' },
  { id: 'user-004', name: 'মাহমুদুল হক শাকিল (উপজেলা সাধারণ সম্পাদক)' },
  { id: 'user-003', name: 'তানভীর হাসান সৈকত (জেলা সভাপতি)' },
  { id: 'user-001', name: 'কেন্দ্রীয় অ্যাডমিনিস্ট্রেশন (হাই-কমান্ড)' },
];

interface MobileAuthScreenProps {
  appConfig: MobileAppConfig;
  onAuthenticated: (user: CadreUser) => void;
}

export const MobileAuthScreen: React.FC<MobileAuthScreenProps> = ({
  appConfig,
  onAuthenticated,
}) => {
  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [loading, setLoading] = useState(false);

  // Phone + OTP state
  const [phone, setPhone] = useState('');
  const [otpSent, setOtpSent] = useState(false);
  const [otpCode, setOtpCode] = useState('');

  // Social OAuth Picker Modal (Google / Facebook)
  const [socialModalProvider, setSocialModalProvider] = useState<'google' | 'facebook' | null>(null);
  const [socialName, setSocialName] = useState('');
  const [socialEmail, setSocialEmail] = useState('');
  const [socialRole, setSocialRole] = useState<UserRole>('CADRE_VILLAGE');

  // Registration state
  const [regName, setRegName] = useState('');
  const [regPhone, setRegPhone] = useState('');
  const [regRole, setRegRole] = useState<UserRole>('CADRE_VILLAGE');
  const [regDistrict, setRegDistrict] = useState('ঢাকা');
  const [regUpazila, setRegUpazila] = useState('সাভার');
  const [regUnion, setRegUnion] = useState('তেঁতুলঝোড়া ইউনিয়ন');
  const [regVillage, setRegVillage] = useState('');
  const [selectedLeaderId, setSelectedLeaderId] = useState('user-005');
  const [showServerConfig, setShowServerConfig] = useState(false);
  const [serverUrlInput, setServerUrlInput] = useState(getApiBase());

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
    if (otpSent && otpCode.trim() !== '123456' && otpCode.trim() !== '654321') {
      Alert.alert('ভুল ওটিপি', 'সঠিক ৬-সংখ্যার কোড দিন (টেস্ট ওটিপি: 123456)।');
      return;
    }
    setLoading(true);
    try {
      const user = await mobileApi.loginByPhone(phone);
      if (user) {
        onAuthenticated(user);
      } else {
        Alert.alert('পাওয়া যায়নি', 'সঠিক ১১-সংখ্যার মোবাইল নম্বর দিন অথবা নতুন রেজিস্ট্রেশন করুন।');
      }
    } finally {
      setLoading(false);
    }
  };

  const openSocialFlow = (provider: 'google' | 'facebook') => {
    if (provider === 'google' && !appConfig.allow_google_login) {
      Alert.alert('বন্ধ রয়েছে', 'অ্যাডমিন প্যানেল থেকে Google লগইন বর্তমানে বন্ধ রাখা হয়েছে।');
      return;
    }
    if (provider === 'facebook' && !appConfig.allow_facebook_login) {
      Alert.alert('বন্ধ রয়েছে', 'অ্যাডমিন প্যানেল থেকে Facebook লগইন বর্তমানে বন্ধ রাখা হয়েছে।');
      return;
    }
    setSocialName(provider === 'google' ? 'মো. রাকিবুল ইসলাম' : 'মো. তানভীর আহমেদ');
    setSocialEmail(provider === 'google' ? 'rakib.kormi@gmail.com' : 'tanvir.bd@facebook.com');
    setSocialRole('CADRE_VILLAGE');
    setSocialModalProvider(provider);
  };

  const handleConfirmSocialLogin = async () => {
    if (!socialModalProvider || !socialName.trim()) return;
    setLoading(true);
    try {
      const leaderObj = APPROVING_LEADERS.find((l) => l.id === selectedLeaderId) || APPROVING_LEADERS[0];
      const { user, error } = await mobileApi.socialLogin({
        provider: socialModalProvider,
        full_name: socialName.trim(),
        email: socialEmail.trim() || `user@${socialModalProvider}.com`,
        role: socialRole,
        requested_leader_id: leaderObj.id,
        requested_leader_name: leaderObj.name,
      });
      if (error || !user) {
        Alert.alert('লগইন ব্যর্থ', error || 'সোশ্যাল লগইন সম্পন্ন করা যায়নি।');
        return;
      }
      setSocialModalProvider(null);
      onAuthenticated(user);
    } finally {
      setLoading(false);
    }
  };

  const handleRegisterSubmit = async () => {
    if (!regName.trim() || !regPhone.trim() || !regUnion.trim()) {
      Alert.alert('অসম্পূর্ণ তথ্য', 'আপনার নাম, মোবাইল নম্বর এবং ইউনিয়ন/ওয়ার্ডের নাম আবশ্যক।');
      return;
    }
    if (!/^01[3-9]\d{8}$/.test(regPhone.trim())) {
      Alert.alert('ভুল মোবাইল নম্বর', 'সঠিক ১১-সংখ্যার বাংলাদেশি নম্বর দিন।');
      return;
    }
    setLoading(true);
    try {
      const leaderObj = APPROVING_LEADERS.find((l) => l.id === selectedLeaderId) || APPROVING_LEADERS[0];
      const created = await mobileApi.registerCadre({
        full_name: regName.trim(),
        phone: regPhone.trim(),
        role: regRole,
        district_name_bn: regDistrict.trim() || 'ঢাকা',
        upazila_name_bn: regUpazila.trim() || 'সাভার',
        union_name_bn: regUnion.trim(),
        village_name_bn: regVillage.trim() || 'পূর্বপাড়া',
        requested_leader_id: leaderObj.id,
        requested_leader_name: leaderObj.name,
      });
      onAuthenticated(created);
    } finally {
      setLoading(false);
    }
  };

  const quickDemoAccounts = [
    { label: 'গ্রাম কর্মী', sub: 'কামরুল (ঝাউচর)', user: FALLBACK_CADRES[4] },
    { label: 'ইউনিয়ন নেতা', sub: 'রাশেদ (তেঁতুলঝোড়া)', user: FALLBACK_CADRES[3] },
    { label: 'উপজেলা নেতা', sub: 'শাকিল (সাভার)', user: FALLBACK_CADRES[2] },
    { label: 'জেলা নেতা', sub: 'সৈকত (বগুড়া)', user: FALLBACK_CADRES[1] },
    { label: 'কেন্দ্রীয় নেতা', sub: 'মির্জা ফখরুল', user: FALLBACK_CADRES[0] },
  ];

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.scrollContent}
      keyboardShouldPersistTaps="handled"
    >
      {/* Top Brand Hero */}
      <View style={styles.hero}>
        <View style={styles.logoBox}>
          <Text style={styles.logoText}>ক</Text>
        </View>
        <Text style={styles.brandTitle}>কর্মীশক্তি মোবাইল অ্যাপ</Text>
        <Text style={styles.brandSubtitle}>
          গ্রাম কর্মী থেকে কেন্দ্রীয় নেতা — সবার জন্য সহজ ও নিরাপদ সাংগঠনিক অ্যাপ
        </Text>
      </View>

      {/* Mode Switcher */}
      <View style={styles.modeTabs}>
        <TouchableOpacity
          style={[styles.modeTab, mode === 'login' && styles.modeTabActive]}
          onPress={() => setMode('login')}
        >
          <Text style={[styles.modeTabText, mode === 'login' && styles.modeTabTextActive]}>
            সহজ লগইন
          </Text>
        </TouchableOpacity>
        {appConfig.allow_self_registration && (
          <TouchableOpacity
            style={[styles.modeTab, mode === 'register' && styles.modeTabActive]}
            onPress={() => setMode('register')}
          >
            <Text style={[styles.modeTabText, mode === 'register' && styles.modeTabTextActive]}>
              নতুন কর্মী নিবন্ধন
            </Text>
          </TouchableOpacity>
        )}
      </View>

      {mode === 'login' ? (
        <View style={styles.card}>
          {/* 1-TAP SOCIAL LOGIN: GOOGLE & FACEBOOK */}
          {(appConfig.allow_google_login || appConfig.allow_facebook_login) && (
            <View style={styles.socialSection}>
              <Text style={styles.sectionLabel}>১-ক্লিকে সোশ্যাল মিডিয়া দিয়ে লগইন</Text>

              {appConfig.allow_google_login && (
                <TouchableOpacity
                  style={styles.googleBtn}
                  onPress={() => openSocialFlow('google')}
                  disabled={loading}
                >
                  <View style={styles.googleIconCircle}>
                    <Text style={styles.googleIconText}>G</Text>
                  </View>
                  <Text style={styles.googleBtnText}>Google দিয়ে সহজে লগইন করুন</Text>
                </TouchableOpacity>
              )}

              {appConfig.allow_facebook_login && (
                <TouchableOpacity
                  style={styles.facebookBtn}
                  onPress={() => openSocialFlow('facebook')}
                  disabled={loading}
                >
                  <View style={styles.fbIconCircle}>
                    <Text style={styles.fbIconText}>f</Text>
                  </View>
                  <Text style={styles.facebookBtnText}>Facebook দিয়ে সহজে লগইন করুন</Text>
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
            <View style={styles.phoneSection}>
              <Text style={styles.inputLabel}>আপনার মোবাইল নম্বর (১১ ডিজিট)</Text>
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
                  <Text style={styles.otpSendBtnText}>
                    {otpSent ? 'পুনরায়' : 'OTP পাঠান'}
                  </Text>
                </TouchableOpacity>
              </View>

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

          {/* QUICK 1-TAP ROLE SWITCHER FOR TESTING PERMISSIONS */}
          <View style={styles.demoSection}>
            <Text style={styles.demoTitle}>⚡ ১-ট্যাপে রোল অনুযায়ী অ্যাপ দেখুন (ডেমো)</Text>
            <View style={styles.demoGrid}>
              {quickDemoAccounts.map((item) => (
                <TouchableOpacity
                  key={item.user.id}
                  style={styles.demoChip}
                  onPress={() => onAuthenticated(item.user)}
                >
                  <Text style={styles.demoChipRole}>{item.label}</Text>
                  <Text style={styles.demoChipSub}>{item.sub}</Text>
                </TouchableOpacity>
              ))}
            </View>
          </View>
        </View>
      ) : (
        /* REGISTRATION CARD */
        <View style={styles.card}>
          <Text style={styles.sectionLabel}>নতুন কর্মী / নেতা রেজিস্ট্রেশন</Text>

          <Text style={styles.inputLabel}>আপনার পুরো নাম *</Text>
          <TextInput
            style={styles.input}
            placeholder="যেমন: মো. সাইফুল ইসলাম"
            placeholderTextColor="#64748b"
            value={regName}
            onChangeText={setRegName}
          />

          <Text style={styles.inputLabel}>মোবাইল নম্বর *</Text>
          <TextInput
            style={styles.input}
            placeholder="017XXXXXXXX"
            placeholderTextColor="#64748b"
            keyboardType="phone-pad"
            value={regPhone}
            onChangeText={setRegPhone}
          />

          <Text style={styles.inputLabel}>আপনার সাংগঠনিক পদবি / রোল নির্বাচন করুন</Text>
          <View style={styles.rolePillRow}>
            {(
              [
                'CADRE_VILLAGE',
                'PAGE_PRAMUKH',
                'LEADER_UNION',
                'LEADER_UPAZILA',
                'LEADER_DISTRICT',
              ] as UserRole[]
            ).map((r) => (
              <TouchableOpacity
                key={r}
                style={[styles.rolePill, regRole === r && styles.rolePillActive]}
                onPress={() => setRegRole(r)}
              >
                <Text style={[styles.rolePillText, regRole === r && styles.rolePillTextActive]}>
                  {ROLE_LABELS_BN[r]}
                </Text>
              </TouchableOpacity>
            ))}
          </View>

          <View style={styles.twoCol}>
            <View style={{ flex: 1 }}>
              <Text style={styles.inputLabel}>জেলা</Text>
              <TextInput
                style={styles.input}
                value={regDistrict}
                onChangeText={setRegDistrict}
                placeholder="ঢাকা"
                placeholderTextColor="#64748b"
              />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.inputLabel}>উপজেলা / থানা</Text>
              <TextInput
                style={styles.input}
                value={regUpazila}
                onChangeText={setRegUpazila}
                placeholder="সাভার"
                placeholderTextColor="#64748b"
              />
            </View>
          </View>

          <View style={styles.twoCol}>
            <View style={{ flex: 1 }}>
              <Text style={styles.inputLabel}>ইউনিয়ন / ওয়ার্ড *</Text>
              <TextInput
                style={styles.input}
                value={regUnion}
                onChangeText={setRegUnion}
                placeholder="তেঁতুলঝোড়া"
                placeholderTextColor="#64748b"
              />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.inputLabel}>গ্রামের নাম</Text>
              <TextInput
                style={styles.input}
                value={regVillage}
                onChangeText={setRegVillage}
                placeholder="ঝাউচর পশ্চিমপাড়া"
                placeholderTextColor="#64748b"
              />
            </View>
          </View>

          <Text style={styles.inputLabel}>কোন নেতার অধীনে যুক্ত হবেন? (অনুমোদনকারী নেতা) *</Text>
          <View style={styles.rolePillRow}>
            {APPROVING_LEADERS.map((ldr) => (
              <TouchableOpacity
                key={ldr.id}
                style={[styles.rolePill, selectedLeaderId === ldr.id && styles.rolePillActive]}
                onPress={() => setSelectedLeaderId(ldr.id)}
              >
                <Text
                  style={[
                    styles.rolePillText,
                    selectedLeaderId === ldr.id && styles.rolePillTextActive,
                  ]}
                >
                  {ldr.name}
                </Text>
              </TouchableOpacity>
            ))}
          </View>

          <TouchableOpacity
            style={[styles.primaryBtn, { marginTop: 16 }]}
            onPress={handleRegisterSubmit}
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

      {/* Server URL Toggle for APK Physical Device Testing */}
      <View style={{ marginTop: 14, alignItems: 'center' }}>
        <TouchableOpacity onPress={() => setShowServerConfig(!showServerConfig)}>
          <Text style={{ color: '#64748b', fontSize: 11, fontWeight: '700' }}>
            ⚙️ সার্ভার URL সেটিংস ({showServerConfig ? 'লুকান' : 'পরিবর্তন করুন'})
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
                placeholder="http://192.168.0.100:4000/api"
                placeholderTextColor="#64748b"
              />
              <TouchableOpacity
                style={styles.otpSendBtn}
                onPress={() => {
                  setApiBase(serverUrlInput);
                  Alert.alert('সার্ভার সেভ হয়েছে', `বর্তমান সার্ভার: ${getApiBase()}`);
                }}
              >
                <Text style={styles.otpSendBtnText}>সেভ</Text>
              </TouchableOpacity>
            </View>
          </View>
        )}
      </View>

      {/* SOCIAL OAUTH ACCOUNT PICKER MODAL */}
      <Modal
        visible={socialModalProvider !== null}
        transparent
        animationType="slide"
        onRequestClose={() => setSocialModalProvider(null)}
      >
        <View style={styles.modalBackdrop}>
          <View style={styles.modalBox}>
            <Text style={styles.modalTitle}>
              {socialModalProvider === 'google'
                ? '🔵 Google একাউন্ট দিয়ে লগইন'
                : '🔷 Facebook একাউন্ট দিয়ে লগইন'}
            </Text>
            <Text style={styles.modalSub}>
              আপনার প্রোফাইলের নাম, ইমেইল ও পদবি নিশ্চিত করে ১-ট্যাপে প্রবেশ করুন
            </Text>

            <Text style={styles.inputLabel}>আপনার নাম</Text>
            <TextInput
              style={styles.input}
              value={socialName}
              onChangeText={setSocialName}
              placeholder="আপনার পুরো নাম"
              placeholderTextColor="#64748b"
            />

            <Text style={styles.inputLabel}>ইমেইল / একাউন্ট</Text>
            <TextInput
              style={styles.input}
              value={socialEmail}
              onChangeText={setSocialEmail}
              keyboardType="email-address"
              placeholderTextColor="#64748b"
            />

            <Text style={styles.inputLabel}>আপনার পদবি নির্বাচন করুন</Text>
            <View style={styles.rolePillRow}>
              {(['CADRE_VILLAGE', 'LEADER_UNION', 'LEADER_UPAZILA'] as UserRole[]).map((r) => (
                <TouchableOpacity
                  key={r}
                  style={[styles.rolePill, socialRole === r && styles.rolePillActive]}
                  onPress={() => setSocialRole(r)}
                >
                  <Text style={[styles.rolePillText, socialRole === r && styles.rolePillTextActive]}>
                    {ROLE_LABELS_BN[r]}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>

            <View style={styles.modalActions}>
              <TouchableOpacity
                style={styles.cancelBtn}
                onPress={() => setSocialModalProvider(null)}
              >
                <Text style={styles.cancelBtnText}>বাতিল</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[
                  styles.confirmSocialBtn,
                  socialModalProvider === 'facebook' && { backgroundColor: '#1877F2' },
                ]}
                onPress={handleConfirmSocialLogin}
                disabled={loading}
              >
                <Text style={styles.confirmSocialBtnText}>
                  {loading ? 'লগইন হচ্ছে...' : 'নিশ্চিত করুন ও ঢুকুন'}
                </Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#080d1a' },
  scrollContent: { padding: 20, paddingBottom: 40 },
  hero: { alignItems: 'center', marginTop: 18, marginBottom: 20 },
  logoBox: {
    width: 64,
    height: 64,
    borderRadius: 20,
    backgroundColor: '#10b981',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 12,
  },
  logoText: { color: '#fff', fontSize: 32, fontWeight: '900' },
  brandTitle: { color: '#f8fafc', fontSize: 22, fontWeight: '900' },
  brandSubtitle: {
    color: '#94a3b8',
    fontSize: 12,
    textAlign: 'center',
    marginTop: 4,
    lineHeight: 18,
  },
  modeTabs: {
    flexDirection: 'row',
    backgroundColor: '#0f172a',
    borderRadius: 16,
    padding: 4,
    borderWidth: 1,
    borderColor: '#1e293b',
    marginBottom: 16,
  },
  modeTab: { flex: 1, paddingVertical: 10, borderRadius: 12, alignItems: 'center' },
  modeTabActive: { backgroundColor: '#10b981' },
  modeTabText: { color: '#94a3b8', fontSize: 13, fontWeight: '700' },
  modeTabTextActive: { color: '#04120c', fontWeight: '900' },
  card: {
    backgroundColor: '#0f172a',
    borderRadius: 24,
    padding: 18,
    borderWidth: 1,
    borderColor: '#1e293b',
  },
  sectionLabel: { color: '#e2e8f0', fontSize: 13, fontWeight: '800', marginBottom: 12 },
  socialSection: { marginBottom: 8 },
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
  dividerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginVertical: 16,
    gap: 10,
  },
  dividerLine: { flex: 1, height: 1, backgroundColor: '#1e293b' },
  dividerText: { color: '#64748b', fontSize: 11, fontWeight: '700' },
  phoneSection: {},
  inputLabel: { color: '#94a3b8', fontSize: 11, fontWeight: '700', marginBottom: 6, marginTop: 8 },
  phoneRow: { flexDirection: 'row', gap: 8, alignItems: 'center' },
  input: {
    backgroundColor: '#080d1a',
    borderWidth: 1,
    borderColor: '#1e293b',
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 11,
    color: '#f8fafc',
    fontSize: 13,
  },
  otpSendBtn: {
    backgroundColor: '#0e7490',
    paddingHorizontal: 14,
    paddingVertical: 12,
    borderRadius: 12,
  },
  otpSendBtnText: { color: '#fff', fontWeight: '800', fontSize: 12 },
  primaryBtn: {
    backgroundColor: '#10b981',
    paddingVertical: 14,
    borderRadius: 14,
    alignItems: 'center',
    marginTop: 14,
  },
  primaryBtnText: { color: '#03150e', fontWeight: '900', fontSize: 14 },
  demoSection: {
    marginTop: 20,
    paddingTop: 16,
    borderTopWidth: 1,
    borderTopColor: '#1e293b',
  },
  demoTitle: { color: '#fbbf24', fontSize: 11, fontWeight: '800', marginBottom: 10 },
  demoGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  demoChip: {
    backgroundColor: '#080d1a',
    borderWidth: 1,
    borderColor: '#334155',
    borderRadius: 12,
    paddingHorizontal: 12,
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
  rolePillTextActive: { color: '#34d399', fontWeight: '800' },
  twoCol: { flexDirection: 'row', gap: 10 },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.8)',
    justifyContent: 'center',
    padding: 20,
  },
  modalBox: {
    backgroundColor: '#0f172a',
    borderRadius: 24,
    padding: 20,
    borderWidth: 1,
    borderColor: '#334155',
  },
  modalTitle: { color: '#fff', fontSize: 16, fontWeight: '900' },
  modalSub: { color: '#94a3b8', fontSize: 12, marginTop: 4, marginBottom: 10 },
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
