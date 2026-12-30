import React, { useState, useEffect, useCallback, useRef } from 'react';
import {
  StyleSheet,
  Text,
  View,
  TouchableOpacity,
  SafeAreaView,
  StatusBar,
  Alert,
  Modal,
  ScrollView,
  Vibration,
  Linking,
  AppState,
  Image,
} from 'react-native';
import {
  AppNotificationItem,
  CadreUser,
  MessageConversationSummary,
  MobileAppConfig,
  RolePermissions,
} from './src/types';
import {
  canCommunicateLocal,
  DEFAULT_MOBILE_CONFIG,
  getApiBase,
  initSavedApiBase,
  mobileApi,
  PARTY_WING_SHORT_BN,
  ROLE_LABELS_BN,
  setAuthToken,
} from './src/config/api';
import { ThemeProvider } from './src/context/ThemeContext';
import {
  clearUserSession,
  DEFAULT_PASSKEY_CONFIG,
  flushOfflineQueue,
  getOfflineQueue,
  loadDisguisePin,
  loadPasskeyConfig,
  loadThemeMode,
  loadUserSession,
  PasskeyConfig,
  savePasskeyConfig,
  saveThemeMode,
  saveUserSession,
  wipeAllSensitiveLocalData,
} from './src/utils/offlineQueue';
import { usePreventScreenCapture } from 'expo-screen-capture';
import { getLiveLocationSafe } from './src/utils/deviceHardware';
import { DisguiseCalculatorLock } from './src/components/DisguiseCalculatorLock';
import { PasskeyLockScreen, PasskeySetupModal } from './src/components/PasskeyLockScreen';
import { AppDrawerMenu, DrawerAction } from './src/components/AppDrawerMenu';
import { AwamiPowerHubScreen, PowerHubSubTab } from './src/screens/AwamiPowerHubScreen';
import { CommunityHubScreen, CommunitySubTab } from './src/screens/CommunityHubScreen';
import { MobileAuthScreen } from './src/screens/MobileAuthScreen';
import { FeedAndOpsScreen, HomeSubTab } from './src/screens/FeedAndOpsScreen';
import { TeamCommsScreen } from './src/screens/TeamCommsScreen';
import { ComplaintScreen } from './src/screens/ComplaintScreen';
import { PartyServicesHubScreen } from './src/screens/PartyServicesHubScreen';
import { WalkieTalkieScreen } from './src/screens/WalkieTalkieScreen';
import { ProfileScreen } from './src/screens/ProfileScreen';
import { DetentionRegistryScreen } from './src/screens/DetentionRegistryScreen';

type MobileTab = 'home' | 'comms' | 'complaint' | 'services' | 'power' | 'community' | 'detention' | 'ptt' | 'profile';
type ServiceSubTab = 'fund' | 'blood' | 'qr' | 'poster' | 'survey';

export default function App() {
  // Zero-Trust Android FLAG_SECURE: Block unauthorized screenshots & screen recordings!
  usePreventScreenCapture();

  const [currentUser, setCurrentUser] = useState<CadreUser | null>(null);
  const [restoringSession, setRestoringSession] = useState(true);
  const [appConfig, setAppConfig] = useState<MobileAppConfig>(DEFAULT_MOBILE_CONFIG);
  const [cadres, setCadres] = useState<CadreUser[]>([]);
  const [activeTab, setActiveTab] = useState<MobileTab>('home');
  const [homeSubTab, setHomeSubTab] = useState<HomeSubTab>('menu');
  const [commsViewMode, setCommsViewMode] = useState<'chat' | 'calls'>('chat');
  const [serviceSubTab, setServiceSubTab] = useState<ServiceSubTab>('fund');
  const [powerSubTab, setPowerSubTab] = useState<PowerHubSubTab>('missions');
  const [communitySubTab, setCommunitySubTab] = useState<CommunitySubTab>('directory');
  const [largeTextMode, setLargeTextMode] = useState(false);
  const [themeMode, setThemeMode] = useState<'dark' | 'light'>('light');
  const [offlinePendingCount, setOfflinePendingCount] = useState(0);

  // Slide-in Drawer Menu + Live Incoming Voice Call State
  const [showDrawer, setShowDrawer] = useState(false);
  const [incomingCall, setIncomingCall] = useState<{
    callId: string;
    fromId: string;
    fromName: string;
    fromPhone?: string;
    callType: 'DIRECT' | 'GROUP';
    accepted: boolean;
    seconds: number;
    muted: boolean;
    speakerOn: boolean;
  } | null>(null);

  // Panic Calculator Disguise Lock + Post-Login Passkey/Biometric App Lock
  const [disguiseLocked, setDisguiseLocked] = useState(false);
  const [disguisePin, setDisguisePin] = useState('1971');
  const [passkeyConfig, setPasskeyConfig] = useState<PasskeyConfig>(DEFAULT_PASSKEY_CONFIG);
  const [isPasskeyLocked, setIsPasskeyLocked] = useState(false);
  const [showPasskeySetup, setShowPasskeySetup] = useState(false);
  const backgroundAtRef = useRef<number | null>(null);
  const [notifications, setNotifications] = useState<AppNotificationItem[]>([]);
  const [showNotiModal, setShowNotiModal] = useState(false);
  const [notiFilter, setNotiFilter] = useState<'ALL' | 'UNREAD'>('ALL');
  const [inboxConversations, setInboxConversations] = useState<MessageConversationSummary[]>([]);
  const [unreadMsgCount, setUnreadMsgCount] = useState(0);
  const [showMsgModal, setShowMsgModal] = useState(false);
  const [commsTargetId, setCommsTargetId] = useState<string | null>(null);
  const [liveToast, setLiveToast] = useState<AppNotificationItem | null>(null);
  const seenNotiIdsRef = useRef<Set<string>>(new Set());
  const firstNotiLoadRef = useRef(true);
  const loginAtMsRef = useRef<number>(Date.now());

  const pollAlertsAndInbox = useCallback(async (uid: string) => {
    const [notis, inbox] = await Promise.all([
      mobileApi.getNotifications(uid),
      mobileApi.getMessageInbox(uid),
    ]);
    if (Array.isArray(notis)) {
      setNotifications(notis);
      if (firstNotiLoadRef.current) {
        notis.forEach((n) => seenNotiIdsRef.current.add(n.id));
        firstNotiLoadRef.current = false;
      } else {
        const brandNew = notis.find((n) => !n.is_read && !seenNotiIdsRef.current.has(n.id));
        notis.forEach((n) => seenNotiIdsRef.current.add(n.id));
        if (brandNew) {
          setLiveToast(brandNew);
          setTimeout(() => {
            setLiveToast((prev) => (prev?.id === brandNew.id ? null : prev));
          }, 4500);
        }
      }
    }
    if (inbox && Array.isArray(inbox.conversations)) {
      setInboxConversations(inbox.conversations);
      setUnreadMsgCount(Number(inbox.total_unread) || 0);
    }
  }, []);

  const handleQuickNavigate = (
    tab: MobileTab,
    subTab?: ServiceSubTab | PowerHubSubTab | CommunitySubTab
  ) => {
    if (tab === 'services' && subTab) setServiceSubTab(subTab as ServiceSubTab);
    if (tab === 'power' && subTab) setPowerSubTab(subTab as PowerHubSubTab);
    if (tab === 'community' && subTab) setCommunitySubTab(subTab as CommunitySubTab);
    setActiveTab(tab);
  };

  const syncOfflineAndConfig = useCallback(async (userOverride?: CadreUser | null) => {
    const activeUser = userOverride !== undefined ? userOverride : currentUser;
    const [cfg, team, queueRes] = await Promise.all([
      mobileApi.getAppConfig(),
      mobileApi.getCadres(activeUser?.id),
      flushOfflineQueue(getApiBase()),
    ]);
    if (cfg && cfg.role_permissions) setAppConfig(cfg);
    if (Array.isArray(team)) setCadres(team);
    setOfflinePendingCount(queueRes.remainingCount);

    if (activeUser) {
      const [fresh] = await Promise.all([
        mobileApi.lookupCadre(activeUser.id, activeUser.email, activeUser.phone),
        pollAlertsAndInbox(activeUser.id),
        mobileApi.sendHeartbeat(activeUser.id),
      ]);
      if (fresh) {
        setCurrentUser(fresh);
        await saveUserSession(fresh);
      }
    }

    if (queueRes.syncedCount > 0) {
      Alert.alert(
        '✅ অফলাইন ডেটা অটো-সিঙ্ক সম্পন্ন',
        `${queueRes.syncedCount}টি অফলাইন রিপোর্ট/অভিযোগ কেন্দ্রীয় সার্ভারে আপলোড হয়ে গেছে!`
      );
    }
  }, [currentUser, pollAlertsAndInbox]);

  // Live background auto-polling every 8s so Facebook-style Bell & Messenger badges update automatically!
  useEffect(() => {
    if (!currentUser?.id || currentUser.approval_status === 'PENDING' || currentUser.approval_status === 'REJECTED') {
      return;
    }
    firstNotiLoadRef.current = true;
    seenNotiIdsRef.current = new Set();
    loginAtMsRef.current = Date.now();
    pollAlertsAndInbox(currentUser.id);
    const runHeartbeatCheck = async () => {
      const hb = await mobileApi.sendHeartbeat(currentUser.id, loginAtMsRef.current);
      if (hb.revoked) {
        setAuthToken(null);
        await wipeAllSensitiveLocalData();
        setCurrentUser(null);
        Alert.alert(
          '🔒 সেশন বাতিল করা হয়েছে',
          hb.reason_bn || 'অ্যাডমিন থেকে আপনার ডিভাইসের সেশন বাতিল করা হয়েছে।'
        );
      }
    };
    runHeartbeatCheck();
    const interval = setInterval(() => {
      pollAlertsAndInbox(currentUser.id);
    }, 8000);
    const heartbeatTimer = setInterval(runHeartbeatCheck, 15 * 1000);
    return () => {
      clearInterval(interval);
      clearInterval(heartbeatTimer);
    };
  }, [currentUser?.id, currentUser?.approval_status, pollAlertsAndInbox]);

  // Live Incoming Voice Call Polling (every 4s via /api/rtc/signal)
  useEffect(() => {
    if (!currentUser?.id || currentUser.approval_status === 'PENDING' || currentUser.approval_status === 'REJECTED') {
      return;
    }
    const callPoll = setInterval(async () => {
      const signals = await mobileApi.pollRtcSignals(currentUser.id);
      for (const s of signals) {
        if (s.signal?.type === 'CALL_INVITE') {
          try {
            Vibration.vibrate([0, 350, 200, 350]);
          } catch {}
          setIncomingCall({
            callId: s.signal.call_id || `in-${Date.now()}`,
            fromId: s.from_user_id,
            fromName: s.from_name || 'নেতাকর্মী',
            fromPhone: s.from_phone,
            callType: s.call_type === 'GROUP' ? 'GROUP' : 'DIRECT',
            accepted: false,
            seconds: 0,
            muted: false,
            speakerOn: true,
          });
        } else if (s.signal?.type === 'CALL_END') {
          setIncomingCall((prev) =>
            prev && (!s.signal.call_id || prev.callId === s.signal.call_id) ? null : prev
          );
        }
      }
    }, 4000);
    return () => clearInterval(callPoll);
  }, [currentUser?.id, currentUser?.approval_status]);

  // Incoming accepted call timer
  useEffect(() => {
    if (!incomingCall?.accepted) return;
    const tick = setInterval(() => {
      setIncomingCall((prev) => (prev && prev.accepted ? { ...prev, seconds: prev.seconds + 1 } : prev));
    }, 1000);
    return () => clearInterval(tick);
  }, [incomingCall?.accepted]);

  const refreshPendingOfflineCount = useCallback(async () => {
    const list = await getOfflineQueue();
    setOfflinePendingCount(list.length);
  }, []);

  useEffect(() => {
    (async () => {
      await initSavedApiBase();
      const [saved, savedPin, savedPasskey, savedTheme] = await Promise.all([
        loadUserSession(),
        loadDisguisePin(),
        loadPasskeyConfig(),
        loadThemeMode(),
      ]);
      if (savedPin) setDisguisePin(savedPin);
      if (savedTheme) setThemeMode(savedTheme);
      if (savedPasskey) {
        setPasskeyConfig(savedPasskey);
        if (saved && savedPasskey.enabled && savedPasskey.passkeyHash) {
          setIsPasskeyLocked(true);
        }
      }
      if (saved) setCurrentUser(saved);
      setRestoringSession(false);
      await syncOfflineAndConfig(saved);

      // In-App Auto-Update Notifier (checks /api/app-version)
      try {
        const vRes = await fetch(`${getApiBase()}/app-version`);
        if (vRes.ok) {
          const vJson = await vRes.json();
          const latest = vJson?.data?.latest_version;
          const apkUrl = vJson?.data?.apk_url;
          if (latest && latest !== '1.0.0' && apkUrl) {
            Alert.alert(
              `📱 নতুন অ্যাপ আপডেট (v${latest})`,
              vJson?.data?.release_notes_bn || 'অ্যাপের নতুন ভার্সন প্রকাশিত হয়েছে।',
              [
                { text: 'পরে', style: 'cancel' },
                { text: 'ডাউনলোড করুন', onPress: () => Linking.openURL(apkUrl) },
              ]
            );
          }
        }
      } catch {}
    })();
  }, []);

  // Deep Link OAuth Callback Handler (kormishakti://auth-callback#access_token=...)
  useEffect(() => {
    const handleOAuthUrl = async (url: string | null) => {
      if (!url || !url.includes('auth-callback')) return;
      const hashPart = url.split('#')[1] || url.split('?')[1] || '';
      const params = new URLSearchParams(hashPart);
      const accessToken = params.get('access_token');
      if (!accessToken) return;
      try {
        const uRes = await fetch('https://pehyinhbgiiypvyzkwnh.supabase.co/auth/v1/user', {
          headers: {
            apikey: 'sb_publishable_po1KMzGHNLFy2khpJj77WQ_DjbZYTmc',
            Authorization: `Bearer ${accessToken}`,
          },
        });
        if (!uRes.ok) return;
        const sbUser = await uRes.json();
        const email = sbUser?.email;
        const provider = sbUser?.app_metadata?.provider === 'facebook' ? 'facebook' : 'google';
        const fullName = sbUser?.user_metadata?.full_name || sbUser?.user_metadata?.name || email || 'কর্মী';
        if (email) {
          const { user, error } = await mobileApi.socialLogin({
            provider,
            email,
            full_name: fullName,
          });
          if (user) {
            setCurrentUser(user);
            await saveUserSession(user);
            await syncOfflineAndConfig(user);
          } else if (error) {
            Alert.alert('OAuth তথ্য', error);
          }
        }
      } catch {}
    };
    Linking.getInitialURL().then(handleOAuthUrl).catch(() => {});
    const sub = Linking.addEventListener('url', ({ url }) => {
      void handleOAuthUrl(url);
    });
    return () => sub.remove();
  }, [syncOfflineAndConfig]);

  // Auto-Lock App with Passkey whenever returning from Background!
  useEffect(() => {
    const sub = AppState.addEventListener('change', (nextState) => {
      if (nextState === 'background' || nextState === 'inactive') {
        backgroundAtRef.current = Date.now();
      } else if (nextState === 'active') {
        if (
          currentUser &&
          passkeyConfig.enabled &&
          passkeyConfig.passkeyHash &&
          backgroundAtRef.current !== null
        ) {
          const elapsedSec = (Date.now() - backgroundAtRef.current) / 1000;
          if (elapsedSec >= (passkeyConfig.autoLockSeconds || 0)) {
            setIsPasskeyLocked(true);
          }
        }
        backgroundAtRef.current = null;
      }
    });
    return () => sub.remove();
  }, [currentUser, passkeyConfig]);

  // Remote Kill-Switch / Instant Device Wipe Poller (Protects data if phone is seized!)
  useEffect(() => {
    if (!currentUser) return;
    const checkWipe = async () => {
      const status = await mobileApi.checkSessionStatus();
      if (status.wiped) {
        setAuthToken(null);
        await wipeAllSensitiveLocalData();
        setPasskeyConfig(DEFAULT_PASSKEY_CONFIG);
        setIsPasskeyLocked(false);
        setCurrentUser(null);
        Alert.alert(
          '🔒 নিরাপত্তা লক সক্রিয়',
          'নিরাপত্তার স্বার্থে আপনার এই ডিভাইসের সেশন রিমোটলি বাতিল করে লোকাল ডেটা মুছে ফেলা হয়েছে।'
        );
      }
    };
    const t = setInterval(checkWipe, 12000);
    return () => clearInterval(t);
  }, [currentUser]);

  // Instant Panic Calculator Disguise Screen!
  if (disguiseLocked) {
    return (
      <DisguiseCalculatorLock
        secretPin={disguisePin}
        onUnlock={() => setDisguiseLocked(false)}
      />
    );
  }

  // Post-Login Passkey / Biometric App Lock Screen (with Secret Duress / Decoy PIN)!
  if (currentUser && passkeyConfig.enabled && passkeyConfig.passkeyHash && isPasskeyLocked) {
    return (
      <ThemeProvider mode={themeMode}>
        <PasskeyLockScreen
          userName={currentUser.full_name}
          config={passkeyConfig}
          onUnlock={() => setIsPasskeyLocked(false)}
          onDuressTrigger={async () => {
            // Silently fire GPS Duress SOS + wipe local sensitive data + switch to Calculator Disguise!
            const uid = currentUser.id;
            const uname = currentUser.full_name;
            getLiveLocationSafe()
              .then((gps) =>
                mobileApi.sendDuressAlert({
                  user_id: uid,
                  user_name: uname,
                  latitude: gps?.latitude || 23.8103,
                  longitude: gps?.longitude || 90.4125,
                })
              )
              .catch(() => {});
            setAuthToken(null);
            await wipeAllSensitiveLocalData();
            setPasskeyConfig(DEFAULT_PASSKEY_CONFIG);
            setIsPasskeyLocked(false);
            setCurrentUser(null);
            setDisguiseLocked(true);
          }}
          onLogoutReset={async () => {
            const resetCfg: PasskeyConfig = { ...DEFAULT_PASSKEY_CONFIG };
            await savePasskeyConfig(resetCfg);
            setPasskeyConfig(resetCfg);
            setIsPasskeyLocked(false);
            setAuthToken(null);
            await clearUserSession();
            setCurrentUser(null);
          }}
        />
      </ThemeProvider>
    );
  }

  if (restoringSession) {
    return (
      <SafeAreaView style={[styles.safeArea, { alignItems: 'center', justifyContent: 'center' }]}>
        <StatusBar barStyle="light-content" backgroundColor="#080d1a" />
        <View style={[styles.miniLogo, { width: 56, height: 56, borderRadius: 18, marginBottom: 12 }]}>
          <Text style={[styles.miniLogoText, { fontSize: 28 }]}>ক</Text>
        </View>
        <Text style={{ color: '#34d399', fontWeight: '800', fontSize: 13 }}>
          কর্মীশক্তি মোবাইল অ্যাপ লোড হচ্ছে...
        </Text>
      </SafeAreaView>
    );
  }

  // 1. Unauthenticated -> Easy Universal Login (Google, Facebook, Phone/OTP, Register)
  if (!currentUser) {
    const isLightAuth = themeMode === 'light';
    return (
      <ThemeProvider mode={themeMode}>
        <SafeAreaView style={[styles.safeArea, isLightAuth && { backgroundColor: '#eef2f6' }]}>
          <StatusBar
            barStyle={isLightAuth ? 'dark-content' : 'light-content'}
            backgroundColor={isLightAuth ? '#eef2f6' : '#080d1a'}
          />
          <MobileAuthScreen
            appConfig={appConfig}
            cadres={cadres}
            onAuthenticated={async (user, syncedToServer) => {
              setCurrentUser(user);
              await saveUserSession(user);
              setActiveTab('home');
              if (syncedToServer === false) {
                refreshPendingOfflineCount();
              } else {
                syncOfflineAndConfig(user);
              }
            }}
          />
        </SafeAreaView>
      </ThemeProvider>
    );
  }

  // 2. Strict Hierarchical Approval Gate (PENDING / REJECTED users cannot enter!)
  if (currentUser.approval_status === 'PENDING' || currentUser.approval_status === 'REJECTED') {
    const isRejected = currentUser.approval_status === 'REJECTED';
    return (
      <SafeAreaView style={styles.safeArea}>
        <StatusBar barStyle="light-content" backgroundColor="#080d1a" />
        <View style={styles.maintenanceBox}>
          <Text style={{ fontSize: 48 }}>{isRejected ? '⛔' : '⏳'}</Text>
          <Text style={styles.maintTitle}>
            {isRejected
              ? 'আপনার নিবন্ধন আবেদন বাতিল করা হয়েছে'
              : 'আপনার একাউন্ট অনুমোদনের অপেক্ষায় রয়েছে'}
          </Text>
          <Text style={styles.maintSub}>
            {isRejected
              ? `বাতিলকারী: ${currentUser.approved_by_name || 'নেতা/অ্যাডমিন'} (${currentUser.approved_by_role || ''})\nকারণ: ${currentUser.approval_note || 'তথ্য অসঙ্গতি'}`
              : `নিরাপত্তার স্বার্থে যে কেউ রেজিস্ট্রেশন করলেই ঢুকতে পারবে না। আপনার নির্ধারিত নেতা (${currentUser.requested_leader_name || 'ইউনিয়ন/উপজেলা নেতা'}) অথবা কেন্দ্রীয় অ্যাডমিনিস্ট্রেশন অনুমোদন (Approve) করলেই আপনি অ্যাপে প্রবেশ করতে পারবেন।`}
          </Text>

          <View
            style={{
              width: '100%',
              backgroundColor: '#0f172a',
              borderRadius: 16,
              padding: 14,
              borderWidth: 1,
              borderColor: '#1e293b',
              marginTop: 18,
              gap: 4,
            }}
          >
            <Text style={{ color: '#fff', fontWeight: '900', fontSize: 13 }}>
              আবেদনকারী: {currentUser.full_name}
            </Text>
            <Text style={{ color: '#94a3b8', fontSize: 11 }}>
              মোবাইল: {currentUser.phone} {currentUser.email ? `• ইমেইল: ${currentUser.email}` : ''}
            </Text>
            <Text style={{ color: '#fbbf24', fontSize: 11, fontWeight: '700' }}>
              পর্যায়: {ROLE_LABELS_BN[currentUser.role]}
            </Text>
            <Text style={{ color: '#34d399', fontSize: 11 }}>
              ঠিকানা: {[
                currentUser.village_name_bn && `গ্রাম: ${currentUser.village_name_bn}`,
                currentUser.union_name_bn && `ইউনিয়ন: ${currentUser.union_name_bn}`,
                currentUser.upazila_name_bn && `থানা: ${currentUser.upazila_name_bn}`,
                currentUser.district_name_bn && `জেলা: ${currentUser.district_name_bn}`,
                currentUser.division_name_bn && `বিভাগ: ${currentUser.division_name_bn}`,
              ]
                .filter(Boolean)
                .join(', ') || currentUser.unit_name_bn}
            </Text>
          </View>

          {offlinePendingCount > 0 && (
            <TouchableOpacity
              style={[styles.maintBtn, { width: '100%', alignItems: 'center', backgroundColor: '#d97706' }]}
              onPress={async () => {
                await syncOfflineAndConfig();
              }}
            >
              <Text style={[styles.maintBtnText, { color: '#fff' }]}>
                📤 আবেদনটি অ্যাডমিন সার্ভারে পুনরায় পাঠান ({offlinePendingCount} পেন্ডিং)
              </Text>
            </TouchableOpacity>
          )}

          {!isRejected && (
            <TouchableOpacity
              style={[styles.maintBtn, { width: '100%', alignItems: 'center' }]}
              onPress={async () => {
                await flushOfflineQueue(getApiBase());
                await refreshPendingOfflineCount();
                const latest = await mobileApi.lookupCadre(
                  currentUser.id,
                  currentUser.email,
                  currentUser.phone
                );
                if (latest && latest.approval_status === 'APPROVED') {
                  setCurrentUser(latest);
                  await saveUserSession(latest);
                  Alert.alert(
                    '✅ অনুমোদন সম্পন্ন হয়েছে!',
                    `আপনাকে অনুমোদন করেছেন: ${latest.approved_by_name || 'নেতা/অ্যাডমিন'} (${latest.approved_by_role || ''})\nস্বাগতম কর্মীশক্তি ওএস-এ!`
                  );
                } else if (latest && latest.approval_status === 'REJECTED') {
                  setCurrentUser(latest);
                  await saveUserSession(latest);
                } else {
                  Alert.alert(
                    'এখনও অপেক্ষমাণ',
                    'আপনার ওপরের নেতা বা অ্যাডমিনিস্ট্রেশন অনুমোদন করলে এখানে ট্যাপ করেই ঢুকতে পারবেন।'
                  );
                }
              }}
            >
              <Text style={styles.maintBtnText}>🔄 অনুমোদন স্ট্যাটাস রিফ্রেশ করুন</Text>
            </TouchableOpacity>
          )}

          <TouchableOpacity
            style={{
              marginTop: 12,
              paddingVertical: 11,
              paddingHorizontal: 20,
              borderRadius: 12,
              backgroundColor: '#1e293b',
            }}
            onPress={async () => {
              await clearUserSession();
              setCurrentUser(null);
            }}
          >
            <Text style={{ color: '#fda4af', fontWeight: '800', fontSize: 12 }}>
              অন্য একাউন্টে লগইন / লগআউট
            </Text>
          </TouchableOpacity>
        </View>
      </SafeAreaView>
    );
  }

  // 3. Resolve live Role Permissions controlled from Web Admin Dashboard
  const permissions: RolePermissions =
    appConfig.role_permissions[currentUser.role] ||
    DEFAULT_MOBILE_CONFIG.role_permissions.CADRE_VILLAGE;

  // 3. Maintenance Mode Lock (controlled remotely from Web Admin)
  if (appConfig.maintenance_mode && currentUser.role !== 'HIGH_COMMAND_CENTRAL') {
    return (
      <SafeAreaView style={styles.safeArea}>
        <StatusBar barStyle="light-content" backgroundColor="#080d1a" />
        <View style={styles.maintenanceBox}>
          <Text style={{ fontSize: 44 }}>🛠️</Text>
          <Text style={styles.maintTitle}>অ্যাপটি সাময়িক রক্ষণাবেক্ষণে রয়েছে</Text>
          <Text style={styles.maintSub}>
            কেন্দ্রীয় অ্যাডমিনিস্ট্রেশন থেকে নিরাপত্তা আপডেট চলছে। কিছুক্ষণ পর পুনরায় চেষ্টা করুন।
          </Text>
          <TouchableOpacity style={styles.maintBtn} onPress={() => syncOfflineAndConfig()}>
            <Text style={styles.maintBtnText}>পুনরায় যাচাই করুন</Text>
          </TouchableOpacity>
        </View>
      </SafeAreaView>
    );
  }

  // 3B. Force App Update Guard (controlled remotely from Web Admin)
  const CURRENT_APP_VERSION = '1.0.0';
  const isUpdateRequired = (() => {
    const minVer = (appConfig.min_app_version || '').trim();
    if (!minVer || minVer === CURRENT_APP_VERSION) return false;
    const toNums = (v: string) => v.split('.').map((n) => parseInt(n, 10) || 0);
    const a = toNums(CURRENT_APP_VERSION);
    const b = toNums(minVer);
    for (let i = 0; i < Math.max(a.length, b.length); i++) {
      if ((a[i] || 0) < (b[i] || 0)) return true;
      if ((a[i] || 0) > (b[i] || 0)) return false;
    }
    return false;
  })();

  if (isUpdateRequired) {
    const dlUrl =
      appConfig.apk_download_url ||
      'https://github.com/raihancsegit/kormi-management/releases/latest/download/AwamiLeague-Kormi-App-v1.0.0.apk';
    return (
      <SafeAreaView style={styles.safeArea}>
        <StatusBar barStyle="light-content" backgroundColor="#080d1a" />
        <View style={styles.maintenanceBox}>
          <Text style={{ fontSize: 44 }}>⬆️</Text>
          <Text style={styles.maintTitle}>অ্যাপের নতুন ভার্সন এসেছে (v{appConfig.min_app_version})</Text>
          <Text style={styles.maintSub}>
            সর্বশেষ নিরাপত্তা ও নতুন ফিচার ব্যবহার করতে অনুগ্রহ করে নতুন APK আপডেট ডাউনলোড করে ইনস্টল করুন।
          </Text>
          <TouchableOpacity style={styles.maintBtn} onPress={() => Linking.openURL(dlUrl)}>
            <Text style={styles.maintBtnText}>⬇️ নতুন APK ডাউনলোড করুন</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.maintBtn, { backgroundColor: '#1e293b', marginTop: 4 }]}
            onPress={() => syncOfflineAndConfig()}
          >
            <Text style={[styles.maintBtnText, { color: '#cbd5e1' }]}>🔄 পুনরায় যাচাই করুন</Text>
          </TouchableOpacity>
        </View>
      </SafeAreaView>
    );
  }

  // 4. Clean 5-Tab Standard Bottom Navigation (Spacious, Uncluttered, Zero Confusion!)
  const allowedTabs: { id: MobileTab; icon: string; label: string }[] = [
    { id: 'home', icon: '🏠', label: 'হোম' },
  ];

  if (permissions.can_send_direct_message || permissions.can_voice_call || permissions.can_view_subordinates) {
    allowedTabs.push({ id: 'comms', icon: '💬', label: 'কথা/কল' });
  }

  allowedTabs.push({ id: 'detention', icon: '🏛️', label: 'কারাবন্দি' });
  allowedTabs.push({ id: 'services', icon: '⛵', label: 'সেবা' });
  allowedTabs.push({ id: 'profile', icon: '🪪', label: 'আইডি' });

  const safeActiveTab: MobileTab =
    activeTab === 'power' ||
    activeTab === 'community' ||
    activeTab === 'detention' ||
    activeTab === 'complaint' ||
    activeTab === 'ptt' ||
    allowedTabs.some((t) => t.id === activeTab)
      ? activeTab
      : 'home';

  const unreadNotiCount = notifications.filter((n) => !n.is_read).length;

  const getNotiEmoji = (cat: AppNotificationItem['category']) => {
    switch (cat) {
      case 'MESSAGE': return '💬';
      case 'APPROVAL': return '✅';
      case 'MISSION': return '🎯';
      case 'FACT_CHECK': return '🔍';
      case 'EMERGENCY': return '🚨';
      case 'POINTS': return '🏅';
      case 'POST_REACTION': return '❤️';
      case 'WELFARE': return '⚖️';
      default: return '🔔';
    }
  };

  const handleOpenChatFromInbox = async (peerId: string) => {
    setShowMsgModal(false);
    setCommsTargetId(peerId);
    setActiveTab('comms');
    await mobileApi.markMessageThreadRead(currentUser.id, peerId);
    pollAlertsAndInbox(currentUser.id);
  };

  const handleTapNotification = async (n: AppNotificationItem) => {
    if (!n.is_read) {
      setNotifications((prev) => prev.map((x) => (x.id === n.id ? { ...x, is_read: true } : x)));
      await mobileApi.markNotificationRead(n.id, currentUser.id);
    }
    setShowNotiModal(false);
    setLiveToast(null);
    if (n.link_tab === 'directives') {
      setHomeSubTab('directives');
      setActiveTab('home');
    } else if (n.link_tab === 'detention') {
      setActiveTab('detention');
    } else if (n.category === 'MESSAGE' || n.link_tab === 'comms') {
      handleOpenChatFromInbox(n.link_id || n.sender_id || 'GROUP_ALL');
    } else if (n.category === 'MISSION') {
      handleQuickNavigate('power', 'missions');
    } else if (n.category === 'FACT_CHECK') {
      handleQuickNavigate('power', 'factcheck');
    } else if (n.category === 'WELFARE') {
      handleQuickNavigate('power', 'welfare');
    } else if (n.category === 'POINTS' || n.category === 'APPROVAL') {
      setActiveTab('profile');
    } else if (n.category === 'EMERGENCY') {
      setActiveTab(n.link_tab === 'party_ops' ? 'services' : 'complaint');
    } else if (n.category === 'POST_REACTION' || n.link_tab === 'social_feed') {
      setHomeSubTab('feed');
      setActiveTab('home');
    } else {
      setActiveTab('home');
    }
  };

  const handleDrawerAction = async (action: DrawerAction) => {
    switch (action.type) {
      case 'HOME_SUB':
        setHomeSubTab(action.subTab);
        setActiveTab('home');
        break;
      case 'TAB':
        if (action.tab === 'comms' && action.commsSub) {
          setCommsViewMode(action.commsSub);
        }
        setActiveTab(action.tab);
        break;
      case 'SERVICES':
        setServiceSubTab(action.subTab);
        setActiveTab('services');
        break;
      case 'POWER':
        setPowerSubTab(action.subTab);
        setActiveTab('power');
        break;
      case 'COMMUNITY':
        setCommunitySubTab(action.subTab);
        setActiveTab('community');
        break;
      case 'TOGGLE_LARGE_TEXT':
        setLargeTextMode((prev) => {
          const next = !prev;
          Alert.alert(
            next ? '🔠 বড় অক্ষর মোড (A+) চালু হয়েছে' : '🔠 সাধারণ অক্ষর মোড চালু',
            next
              ? 'এখন নাগরিক সেবা, পোল, ক্যালেন্ডার ও নোটিশের লেখা আরও বড় ও স্পষ্ট দেখা যাবে।'
              : 'স্বাভাবিক ফন্ট সাইজে ফিরে যাওয়া হয়েছে।'
          );
          return next;
        });
        break;
      case 'TOGGLE_THEME':
        setThemeMode((prev) => {
          const next = prev === 'dark' ? 'light' : 'dark';
          saveThemeMode(next);
          return next;
        });
        break;
      case 'OPEN_PASSKEY_SETUP':
        setShowPasskeySetup(true);
        break;
      case 'LOCK_APP_NOW':
        if (passkeyConfig.enabled && passkeyConfig.passkeyHash) {
          setIsPasskeyLocked(true);
        } else {
          setShowPasskeySetup(true);
        }
        break;
      case 'OPEN_NOTIFICATIONS':
        pollAlertsAndInbox(currentUser.id);
        setShowNotiModal(true);
        break;
      case 'OPEN_MESSENGER_INBOX':
        pollAlertsAndInbox(currentUser.id);
        setShowMsgModal(true);
        break;
      case 'DISGUISE_LOCK':
        setDisguiseLocked(true);
        break;
      case 'SYNC_NOW':
        await syncOfflineAndConfig();
        Alert.alert('✅ সিঙ্ক সম্পন্ন', 'সকল তথ্য, নোটিফিকেশন ও পারমিশন আপডেট হয়েছে।');
        break;
      case 'LOGOUT':
        setAuthToken(null);
        await clearUserSession();
        setCurrentUser(null);
        break;
    }
  };

  const fmtCallSec = (sec: number) =>
    `${Math.floor(sec / 60).toString().padStart(2, '0')}:${(sec % 60).toString().padStart(2, '0')}`;

  const acceptIncomingCall = async () => {
    if (!incomingCall) return;
    setIncomingCall((prev) => (prev ? { ...prev, accepted: true } : null));
    await mobileApi.sendRtcSignal({
      to_user_id: incomingCall.fromId,
      from_user_id: currentUser.id,
      from_name: currentUser.full_name,
      call_type: incomingCall.callType,
      signal: { type: 'CALL_ACCEPT', call_id: incomingCall.callId },
    });
  };

  const endOrDeclineIncomingCall = async () => {
    if (!incomingCall) return;
    const c = incomingCall;
    setIncomingCall(null);
    await mobileApi.sendRtcSignal({
      to_user_id: c.fromId,
      from_user_id: currentUser.id,
      from_name: currentUser.full_name,
      call_type: c.callType,
      signal: { type: c.accepted ? 'CALL_END' : 'CALL_DECLINE', call_id: c.callId },
    });
  };

  const filteredNotis =
    notiFilter === 'UNREAD' ? notifications.filter((n) => !n.is_read) : notifications;

  const existingPeerIds = new Set(inboxConversations.map((c) => c.peer_id));
  const quickChatTeammates = cadres
    .filter(
      (c) =>
        c.id !== currentUser.id &&
        (c.approval_status || 'APPROVED') === 'APPROVED' &&
        canCommunicateLocal(currentUser, c).allowed &&
        !existingPeerIds.has(c.id)
    )
    .slice(0, 6);

  const isLight = themeMode === 'light';

  const toggleThemeMode = () => {
    setThemeMode((prev) => {
      const next = prev === 'dark' ? 'light' : 'dark';
      saveThemeMode(next);
      return next;
    });
  };

  return (
    <ThemeProvider mode={themeMode}>
    <SafeAreaView style={[styles.safeArea, isLight && { backgroundColor: '#f2f7f4' }]}>
      <StatusBar
        barStyle={isLight ? 'dark-content' : 'light-content'}
        backgroundColor={isLight ? '#ffffff' : '#03140f'}
      />

      {/* Top Mobile Command Header — ☰ Drawer + Official Emblem + Wing + Bell + Light/Dark */}
      <View
        style={[
          styles.topHeader,
          isLight && { backgroundColor: '#ffffff', borderBottomColor: '#F42A41' },
        ]}
      >
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, flex: 1 }}>
          <TouchableOpacity
            style={styles.drawerHamburgerBtn}
            onPress={() => setShowDrawer(true)}
            activeOpacity={0.75}
          >
            <Text style={{ color: '#fff', fontSize: 18, fontWeight: '900' }}>☰</Text>
          </TouchableOpacity>
          <Image
            source={require('./assets/al-logo.png')}
            style={{
              width: 34,
              height: 34,
              borderRadius: 17,
              backgroundColor: '#FFFFFF',
              borderWidth: 1.5,
              borderColor: '#F42A41',
            }}
            resizeMode="contain"
          />
          <View style={{ flex: 1 }}>
            <Text
              style={[styles.topUserName, isLight && { color: '#0f172a' }]}
              numberOfLines={1}
            >
              {currentUser.full_name}
            </Text>
            <Text
              style={[styles.topUserRole, isLight && { color: '#006A4E' }]}
              numberOfLines={1}
            >
              {PARTY_WING_SHORT_BN[currentUser.wing || 'AWAMI_LEAGUE']} • {ROLE_LABELS_BN[currentUser.role]} • 🏅 {currentUser.loyalty_points}
            </Text>
          </View>
        </View>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 5 }}>
          {/* 1-Tap Light / Dark Mode Toggle */}
          <TouchableOpacity
            style={[
              styles.fbCircleBtn,
              isLight && { backgroundColor: '#fef3c7', borderColor: '#f59e0b' },
            ]}
            onPress={toggleThemeMode}
          >
            <Text style={{ fontSize: 14 }}>{isLight ? '🌙' : '☀️'}</Text>
          </TouchableOpacity>

          {/* Facebook-Style Messenger Circle Icon */}
          <TouchableOpacity
            style={[
              styles.fbCircleBtn,
              isLight && { backgroundColor: '#ecfdf5', borderColor: '#10b98188' },
            ]}
            onPress={() => {
              pollAlertsAndInbox(currentUser.id);
              setShowMsgModal(true);
            }}
          >
            <Text style={{ fontSize: 15 }}>💬</Text>
            {unreadMsgCount > 0 && (
              <View style={styles.fbBadge}>
                <Text style={styles.fbBadgeText}>
                  {unreadMsgCount > 9 ? '9+' : unreadMsgCount}
                </Text>
              </View>
            )}
          </TouchableOpacity>

          {/* Facebook-Style Notification Bell Circle Icon */}
          <TouchableOpacity
            style={[
              styles.fbCircleBtn,
              isLight && { backgroundColor: '#ecfdf5', borderColor: '#10b98188' },
            ]}
            onPress={() => {
              pollAlertsAndInbox(currentUser.id);
              setShowNotiModal(true);
            }}
          >
            <Text style={{ fontSize: 15 }}>🔔</Text>
            {unreadNotiCount > 0 && (
              <View style={styles.fbBadge}>
                <Text style={styles.fbBadgeText}>
                  {unreadNotiCount > 9 ? '9+' : unreadNotiCount}
                </Text>
              </View>
            )}
          </TouchableOpacity>

          {/* 1-Tap Red Emergency SOS / Walkie-Talkie Button (Always Reachable!) */}
          {permissions.can_walkie_talkie && (
            <TouchableOpacity
              style={[
                styles.fbCircleBtn,
                {
                  backgroundColor: '#dc2626',
                  borderColor: '#f87171',
                },
              ]}
              onPress={() => setActiveTab('ptt')}
            >
              <Text style={{ fontSize: 13 }}>🆘</Text>
            </TouchableOpacity>
          )}
        </View>
      </View>

      {/* Facebook-Style Live In-App Notification / Message Toast */}
      {liveToast && (
        <TouchableOpacity
          activeOpacity={0.9}
          onPress={() => handleTapNotification(liveToast)}
          style={styles.liveToastBar}
        >
          <Text style={{ fontSize: 18 }}>{getNotiEmoji(liveToast.category)}</Text>
          <View style={{ flex: 1 }}>
            <Text style={styles.liveToastTitle} numberOfLines={1}>
              {liveToast.title_bn}
            </Text>
            <Text style={styles.liveToastBody} numberOfLines={1}>
              {liveToast.body_bn}
            </Text>
          </View>
          <TouchableOpacity onPress={() => setLiveToast(null)} style={{ padding: 4 }}>
            <Text style={{ color: '#94a3b8', fontWeight: '900', fontSize: 12 }}>✕</Text>
          </TouchableOpacity>
        </TouchableOpacity>
      )}

      {/* Offline Auto-Sync Pending Banner */}
      {offlinePendingCount > 0 && (
        <TouchableOpacity style={styles.offlineBar} onPress={() => syncOfflineAndConfig()}>
          <Text style={styles.offlineText}>
            📴 অফলাইন কিউ: {offlinePendingCount}টি রিপোর্ট অপেক্ষমাণ — নেট পেলেই অটো-সিঙ্ক হবে (ট্যাপ করে সিঙ্ক করুন)
          </Text>
        </TouchableOpacity>
      )}

      {/* Central Admin Live Announcement Ticker */}
      {Boolean(appConfig.app_announcement_bn) && (
        <View
          style={[
            styles.noticeBar,
            isLight && { backgroundColor: '#ecfdf5', borderBottomColor: '#a7f3d0' },
          ]}
        >
          <Text style={[styles.noticeText, isLight && { color: '#047857' }]} numberOfLines={2}>
            📢 কেন্দ্রীয় নির্দেশনা: {appConfig.app_announcement_bn}
          </Text>
        </View>
      )}

      {/* Active Screen Content */}
      <View style={{ flex: 1, backgroundColor: isLight ? '#eef2f6' : '#050814' }}>
        {safeActiveTab === 'home' && (
          <FeedAndOpsScreen
            currentUser={currentUser}
            permissions={permissions}
            initialSubTab={homeSubTab}
            isLight={isLight}
            onQuickNavigate={handleQuickNavigate}
          />
        )}

        {safeActiveTab === 'comms' && (
          <TeamCommsScreen
            currentUser={currentUser}
            permissions={permissions}
            cadres={cadres}
            initialTargetId={commsTargetId}
            initialView={commsViewMode}
            onAddSubordinate={(newSub) => setCadres((prev) => [newSub, ...prev])}
            onUpdateCadre={(updated) =>
              setCadres((prev) => prev.map((c) => (c.id === updated.id ? updated : c)))
            }
            onMessagesRead={() => pollAlertsAndInbox(currentUser.id)}
          />
        )}

        {safeActiveTab === 'complaint' && (
          <ComplaintScreen
            currentUser={currentUser}
            appConfig={appConfig}
            onOfflineQueued={refreshPendingOfflineCount}
          />
        )}

        {safeActiveTab === 'services' && (
          <PartyServicesHubScreen
            currentUser={currentUser}
            permissions={permissions}
            cadres={cadres}
            initialTab={serviceSubTab}
            onOfflineQueued={refreshPendingOfflineCount}
          />
        )}

        {safeActiveTab === 'power' && (
          <AwamiPowerHubScreen
            currentUser={currentUser}
            initialSubTab={powerSubTab}
            onPointsChanged={() => syncOfflineAndConfig()}
          />
        )}

        {safeActiveTab === 'community' && (
          <CommunityHubScreen
            currentUser={currentUser}
            cadres={cadres}
            initialSubTab={communitySubTab}
            largeTextMode={largeTextMode}
            isLight={isLight}
            onOpenChatWith={(peerId) => handleOpenChatFromInbox(peerId)}
            onPointsChanged={() => syncOfflineAndConfig()}
          />
        )}

        {safeActiveTab === 'detention' && (
          <DetentionRegistryScreen currentUser={currentUser} />
        )}

        {safeActiveTab === 'ptt' && <WalkieTalkieScreen currentUser={currentUser} />}

        {safeActiveTab === 'profile' && (
          <ProfileScreen
            currentUser={currentUser}
            permissions={permissions}
            disguisePin={disguisePin}
            passkeyEnabled={passkeyConfig.enabled}
            onOpenPasskeySetup={() => setShowPasskeySetup(true)}
            onLockAppNow={() => setIsPasskeyLocked(true)}
            onChangeDisguisePin={(p) => setDisguisePin(p)}
            onActivateDisguise={() => setDisguiseLocked(true)}
            onRefreshPermissions={() => syncOfflineAndConfig()}
            onProfileUpdated={async (updatedUser) => {
              setCurrentUser(updatedUser);
              await saveUserSession(updatedUser);
              setCadres((prev) => prev.map((c) => (c.id === updatedUser.id ? updatedUser : c)));
            }}
            onLogout={async () => {
              setAuthToken(null);
              await clearUserSession();
              setCurrentUser(null);
            }}
          />
        )}
      </View>

      {/* Facebook-Style Messenger Inbox Modal */}
      <Modal
        visible={showMsgModal}
        transparent
        animationType="slide"
        onRequestClose={() => setShowMsgModal(false)}
      >
        <View style={{ flex: 1, backgroundColor: isLight ? 'rgba(15,23,42,0.48)' : 'rgba(2,6,23,0.88)', justifyContent: 'center', padding: 16 }}>
          <View style={{ backgroundColor: isLight ? '#ffffff' : '#0f172a', borderRadius: 22, padding: 16, borderWidth: 1, borderColor: isLight ? '#cbd5e1' : '#334155', maxHeight: '82%' }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 10 }}>
              <Text style={{ color: isLight ? '#0f172a' : '#fff', fontSize: 16, fontWeight: '900' }} numberOfLines={1}>
                💬 মেসেঞ্জার চ্যাট {unreadMsgCount > 0 ? `(${unreadMsgCount} নতুন)` : ''}
              </Text>
              <TouchableOpacity
                onPress={() => {
                  setShowMsgModal(false);
                  setActiveTab('comms');
                }}
              >
                <Text style={{ color: isLight ? '#047857' : '#34d399', fontSize: 11, fontWeight: '900' }}>পূর্ণ ইনবক্স →</Text>
              </TouchableOpacity>
            </View>

            <ScrollView contentContainerStyle={{ gap: 8 }}>
              {inboxConversations.length === 0 ? (
                <Text style={{ color: isLight ? '#475569' : '#94a3b8', fontSize: 12, textAlign: 'center', paddingVertical: 14 }}>
                  এখনও কোনো মেসেজ নেই। নিচের আপনার এলাকার অনুমোদিত সহযোদ্ধাকে ট্যাপ করে চ্যাট শুরু করুন!
                </Text>
              ) : (
                inboxConversations.map((conv) => {
                  const hasUnread = conv.unread_count > 0;
                  return (
                    <TouchableOpacity
                      key={conv.thread_id}
                      onPress={() => handleOpenChatFromInbox(conv.peer_id)}
                      style={{
                        backgroundColor: hasUnread ? (isLight ? '#ecfdf5' : '#052e16') : (isLight ? '#f8fafc' : '#080d1a'),
                        borderRadius: 14,
                        padding: 11,
                        borderWidth: 1,
                        borderColor: hasUnread ? '#10b98166' : (isLight ? '#cbd5e1' : '#1e293b'),
                        flexDirection: 'row',
                        alignItems: 'center',
                        gap: 10,
                      }}
                    >
                      <View
                        style={{
                          width: 40,
                          height: 40,
                          borderRadius: 20,
                          backgroundColor: conv.is_broadcast ? '#d97706' : '#006A4E',
                          alignItems: 'center',
                          justifyContent: 'center',
                        }}
                      >
                        <Text style={{ color: '#fff', fontWeight: '900', fontSize: 16 }}>
                          {conv.is_broadcast ? '📢' : conv.peer_name.charAt(0)}
                        </Text>
                      </View>
                      <View style={{ flex: 1 }}>
                        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
                          <Text
                            style={{ color: isLight ? '#0f172a' : '#fff', fontSize: 12, fontWeight: hasUnread ? '900' : '700', flex: 1 }}
                            numberOfLines={1}
                          >
                            {conv.peer_name}
                          </Text>
                          <Text style={{ color: '#64748b', fontSize: 9 }}>{conv.last_message_at}</Text>
                        </View>
                        <Text
                          style={{
                            color: hasUnread ? (isLight ? '#047857' : '#6ee7b7') : (isLight ? '#475569' : '#94a3b8'),
                            fontSize: 11,
                            fontWeight: hasUnread ? '800' : '500',
                            marginTop: 2,
                          }}
                          numberOfLines={1}
                        >
                          {conv.last_sender_id === currentUser.id ? 'আপনি: ' : ''}
                          {conv.last_message_text}
                        </Text>
                      </View>
                      {hasUnread && (
                        <View
                          style={{
                            minWidth: 20,
                            height: 20,
                            borderRadius: 10,
                            backgroundColor: '#0ea5e9',
                            alignItems: 'center',
                            justifyContent: 'center',
                            paddingHorizontal: 5,
                          }}
                        >
                          <Text style={{ color: '#fff', fontSize: 10, fontWeight: '900' }}>
                            {conv.unread_count}
                          </Text>
                        </View>
                      )}
                    </TouchableOpacity>
                  );
                })
              )}

              {quickChatTeammates.length > 0 && (
                <View style={{ marginTop: 6 }}>
                  <Text style={{ color: isLight ? '#475569' : '#94a3b8', fontSize: 10, fontWeight: '800', marginBottom: 6 }}>
                    🛡️ আপনার এলাকার অনুমোদিত টিমের সাথে চ্যাট শুরু করুন
                  </Text>
                  <View style={{ gap: 6 }}>
                    {quickChatTeammates.map((person) => (
                      <TouchableOpacity
                        key={person.id}
                        onPress={() => handleOpenChatFromInbox(person.id)}
                        style={{
                          backgroundColor: isLight ? '#f8fafc' : '#080d1a',
                          borderRadius: 12,
                          padding: 10,
                          borderWidth: 1,
                          borderColor: isLight ? '#cbd5e1' : '#1e293b',
                          flexDirection: 'row',
                          alignItems: 'center',
                          justifyContent: 'space-between',
                        }}
                      >
                        <View style={{ flex: 1 }}>
                          <Text style={{ color: isLight ? '#0f172a' : '#e2e8f0', fontSize: 12, fontWeight: '800' }} numberOfLines={1}>
                            {person.full_name}
                          </Text>
                          <Text style={{ color: '#64748b', fontSize: 10 }} numberOfLines={1}>
                            {person.designation_bn || person.unit_name_bn}
                          </Text>
                        </View>
                        <Text style={{ color: isLight ? '#047857' : '#34d399', fontSize: 11, fontWeight: '900' }}>মেসেজ →</Text>
                      </TouchableOpacity>
                    ))}
                  </View>
                </View>
              )}
            </ScrollView>

            <TouchableOpacity
              onPress={() => setShowMsgModal(false)}
              style={{ marginTop: 12, backgroundColor: isLight ? '#e2e8f0' : '#1e293b', borderRadius: 12, paddingVertical: 10, alignItems: 'center' }}
            >
              <Text style={{ color: isLight ? '#0f172a' : '#fff', fontWeight: '900', fontSize: 12 }}>বন্ধ করুন</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>

      {/* Facebook-Style Notification Bell Modal */}
      <Modal
        visible={showNotiModal}
        transparent
        animationType="slide"
        onRequestClose={() => setShowNotiModal(false)}
      >
        <View style={{ flex: 1, backgroundColor: isLight ? 'rgba(15,23,42,0.48)' : 'rgba(2,6,23,0.88)', justifyContent: 'center', padding: 16 }}>
          <View style={{ backgroundColor: isLight ? '#ffffff' : '#0f172a', borderRadius: 22, padding: 16, borderWidth: 1, borderColor: isLight ? '#cbd5e1' : '#334155', maxHeight: '82%' }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 8 }}>
              <Text style={{ color: isLight ? '#0f172a' : '#fff', fontSize: 16, fontWeight: '900' }} numberOfLines={1}>
                🔔 নোটিফিকেশন ({unreadNotiCount} নতুন)
              </Text>
              {unreadNotiCount > 0 && (
                <TouchableOpacity
                  onPress={async () => {
                    setNotifications((prev) => prev.map((x) => ({ ...x, is_read: true })));
                    await mobileApi.markAllNotificationsRead(currentUser.id);
                  }}
                >
                  <Text style={{ color: isLight ? '#047857' : '#34d399', fontSize: 11, fontWeight: '900' }}>✓ সব পঠিত</Text>
                </TouchableOpacity>
              )}
            </View>

            {/* Facebook-Style All / Unread Filter Pills */}
            <View style={{ flexDirection: 'row', gap: 8, marginBottom: 10 }}>
              <TouchableOpacity
                onPress={() => setNotiFilter('ALL')}
                style={{
                  paddingHorizontal: 12,
                  paddingVertical: 5,
                  borderRadius: 99,
                  backgroundColor: notiFilter === 'ALL' ? (isLight ? '#dcfce7' : '#10b98133') : (isLight ? '#f1f5f9' : '#1e293b'),
                  borderWidth: 1,
                  borderColor: notiFilter === 'ALL' ? '#10b981' : (isLight ? '#cbd5e1' : '#334155'),
                }}
              >
                <Text style={{ color: notiFilter === 'ALL' ? (isLight ? '#047857' : '#34d399') : (isLight ? '#475569' : '#94a3b8'), fontSize: 11, fontWeight: '800' }}>
                  সব ({notifications.length})
                </Text>
              </TouchableOpacity>
              <TouchableOpacity
                onPress={() => setNotiFilter('UNREAD')}
                style={{
                  paddingHorizontal: 12,
                  paddingVertical: 5,
                  borderRadius: 99,
                  backgroundColor: notiFilter === 'UNREAD' ? (isLight ? '#e0f2fe' : '#0ea5e933') : (isLight ? '#f1f5f9' : '#1e293b'),
                  borderWidth: 1,
                  borderColor: notiFilter === 'UNREAD' ? '#38bdf8' : (isLight ? '#cbd5e1' : '#334155'),
                }}
              >
                <Text style={{ color: notiFilter === 'UNREAD' ? (isLight ? '#0369a1' : '#38bdf8') : (isLight ? '#475569' : '#94a3b8'), fontSize: 11, fontWeight: '800' }}>
                  অপঠিত ({unreadNotiCount})
                </Text>
              </TouchableOpacity>
            </View>

            <ScrollView contentContainerStyle={{ gap: 8 }}>
              {filteredNotis.length === 0 ? (
                <Text style={{ color: isLight ? '#475569' : '#94a3b8', fontSize: 12, textAlign: 'center', padding: 20 }}>
                  {notiFilter === 'UNREAD' ? 'সব নোটিফিকেশন পড়া হয়ে গেছে ✓' : 'কোনো নোটিফিকেশন নেই ✓'}
                </Text>
              ) : (
                filteredNotis.map((n) => (
                  <TouchableOpacity
                    key={n.id}
                    onPress={() => handleTapNotification(n)}
                    style={{
                      backgroundColor: n.is_read ? (isLight ? '#f8fafc' : '#080d1a') : (isLight ? '#ecfdf5' : '#052e16'),
                      borderRadius: 14,
                      padding: 11,
                      borderWidth: 1,
                      borderColor: n.is_read ? (isLight ? '#cbd5e1' : '#1e293b') : '#10b98166',
                      flexDirection: 'row',
                      alignItems: 'flex-start',
                      gap: 10,
                    }}
                  >
                    <View
                      style={{
                        width: 36,
                        height: 36,
                        borderRadius: 18,
                        backgroundColor: isLight ? '#e2e8f0' : '#1e293b',
                        alignItems: 'center',
                        justifyContent: 'center',
                      }}
                    >
                      <Text style={{ fontSize: 16 }}>{getNotiEmoji(n.category)}</Text>
                    </View>
                    <View style={{ flex: 1 }}>
                      <Text style={{ color: isLight ? '#0f172a' : '#fff', fontSize: 12, fontWeight: n.is_read ? '700' : '900' }}>
                        {n.title_bn}
                      </Text>
                      <Text style={{ color: isLight ? '#334155' : '#cbd5e1', fontSize: 11, marginTop: 2 }} numberOfLines={2}>
                        {n.body_bn}
                      </Text>
                      <Text style={{ color: isLight ? '#047857' : '#34d399', fontSize: 9, fontWeight: '700', marginTop: 4 }}>
                        {n.created_at}
                      </Text>
                    </View>
                    {!n.is_read && (
                      <View style={{ width: 9, height: 9, borderRadius: 5, backgroundColor: '#0ea5e9', marginTop: 6 }} />
                    )}
                  </TouchableOpacity>
                ))
              )}
            </ScrollView>
            <TouchableOpacity
              onPress={() => setShowNotiModal(false)}
              style={{ marginTop: 12, backgroundColor: isLight ? '#e2e8f0' : '#1e293b', borderRadius: 12, paddingVertical: 10, alignItems: 'center' }}
            >
              <Text style={{ color: isLight ? '#0f172a' : '#fff', fontWeight: '900', fontSize: 12 }}>বন্ধ করুন</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>

      {/* Slide-In Drawer Menu with Rich Awami League Options & Hotlines */}
      <AppDrawerMenu
        visible={showDrawer}
        onClose={() => setShowDrawer(false)}
        currentUser={currentUser}
        permissions={permissions}
        unreadNotiCount={unreadNotiCount}
        unreadMsgCount={unreadMsgCount}
        offlinePendingCount={offlinePendingCount}
        largeTextMode={largeTextMode}
        passkeyEnabled={passkeyConfig.enabled}
        isLight={isLight}
        onSelectAction={handleDrawerAction}
      />

      {/* Post-Login Passkey & Biometric App Lock Setup Modal */}
      <PasskeySetupModal
        visible={showPasskeySetup}
        config={passkeyConfig}
        onClose={() => setShowPasskeySetup(false)}
        onSaved={(next) => setPasskeyConfig(next)}
        onLockNow={() => setIsPasskeyLocked(true)}
      />

      {/* Live Incoming Voice Call Modal (via /api/rtc/signal) */}
      <Modal
        visible={incomingCall !== null}
        transparent
        animationType="fade"
        onRequestClose={endOrDeclineIncomingCall}
      >
        {incomingCall && (
          <View style={{ flex: 1, backgroundColor: 'rgba(2,6,23,0.92)', justifyContent: 'center', padding: 20 }}>
            <View
              style={{
                backgroundColor: '#0f172a',
                borderRadius: 24,
                padding: 22,
                borderWidth: 1.5,
                borderColor: '#10b98188',
                alignItems: 'center',
              }}
            >
              <Text style={{ color: '#34d399', fontSize: 12, fontWeight: '900' }}>
                {incomingCall.callType === 'GROUP' ? '👥 ইনকামিং গ্রুপ কল' : '📞 ইনকামিং ভয়েস কল'}
              </Text>
              <Text style={{ color: '#fff', fontSize: 20, fontWeight: '900', marginTop: 8, textAlign: 'center' }}>
                {incomingCall.fromName}
              </Text>
              <Text style={{ color: '#fbbf24', fontSize: 13, fontWeight: '800', marginTop: 6 }}>
                {incomingCall.accepted
                  ? `🟢 সংযুক্ত • ${fmtCallSec(incomingCall.seconds)}`
                  : '🔔 রিং হচ্ছে... রিসিভ করতে চাপ দিন'}
              </Text>

              {!incomingCall.accepted ? (
                <View style={{ flexDirection: 'row', gap: 12, marginTop: 22, width: '100%' }}>
                  <TouchableOpacity
                    onPress={endOrDeclineIncomingCall}
                    style={{
                      flex: 1,
                      backgroundColor: '#e11d48',
                      borderRadius: 14,
                      paddingVertical: 13,
                      alignItems: 'center',
                    }}
                  >
                    <Text style={{ color: '#fff', fontWeight: '900', fontSize: 13 }}>❌ কেটে দিন</Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    onPress={acceptIncomingCall}
                    style={{
                      flex: 1,
                      backgroundColor: '#10b981',
                      borderRadius: 14,
                      paddingVertical: 13,
                      alignItems: 'center',
                    }}
                  >
                    <Text style={{ color: '#03150e', fontWeight: '900', fontSize: 13 }}>✅ রিসিভ করুন</Text>
                  </TouchableOpacity>
                </View>
              ) : (
                <View style={{ width: '100%', marginTop: 18, gap: 10 }}>
                  <View style={{ flexDirection: 'row', gap: 10 }}>
                    <TouchableOpacity
                      onPress={() =>
                        setIncomingCall((prev) => (prev ? { ...prev, muted: !prev.muted } : null))
                      }
                      style={{
                        flex: 1,
                        backgroundColor: incomingCall.muted ? '#d97706' : '#1e293b',
                        borderRadius: 12,
                        paddingVertical: 11,
                        alignItems: 'center',
                      }}
                    >
                      <Text style={{ color: '#fff', fontWeight: '800', fontSize: 12 }}>
                        {incomingCall.muted ? '🔇 মিউট' : '🎙️ মাইক'}
                      </Text>
                    </TouchableOpacity>
                    <TouchableOpacity
                      onPress={() =>
                        setIncomingCall((prev) => (prev ? { ...prev, speakerOn: !prev.speakerOn } : null))
                      }
                      style={{
                        flex: 1,
                        backgroundColor: incomingCall.speakerOn ? '#0284c7' : '#1e293b',
                        borderRadius: 12,
                        paddingVertical: 11,
                        alignItems: 'center',
                      }}
                    >
                      <Text style={{ color: '#fff', fontWeight: '800', fontSize: 12 }}>
                        {incomingCall.speakerOn ? '🔊 স্পিকার' : '🔈 নরমাল'}
                      </Text>
                    </TouchableOpacity>
                  </View>
                  {Boolean(incomingCall.fromPhone) && (
                    <TouchableOpacity
                      onPress={() => {
                        const ph = incomingCall.fromPhone;
                        endOrDeclineIncomingCall();
                        if (ph) Linking.openURL(`tel:${ph}`).catch(() => {});
                      }}
                      style={{
                        backgroundColor: '#1e293b',
                        borderRadius: 12,
                        paddingVertical: 10,
                        alignItems: 'center',
                      }}
                    >
                      <Text style={{ color: '#38bdf8', fontWeight: '800', fontSize: 12 }}>
                        📞 সরাসরি সিম কল করুন ({incomingCall.fromPhone})
                      </Text>
                    </TouchableOpacity>
                  )}
                  <TouchableOpacity
                    onPress={endOrDeclineIncomingCall}
                    style={{
                      backgroundColor: '#e11d48',
                      borderRadius: 14,
                      paddingVertical: 13,
                      alignItems: 'center',
                    }}
                  >
                    <Text style={{ color: '#fff', fontWeight: '900', fontSize: 13 }}>🔴 কল কাটুন</Text>
                  </TouchableOpacity>
                </View>
              )}
            </View>
          </View>
        )}
      </Modal>

      {/* Dynamic Role-Filtered Bottom Navigation Bar — Strictly Single-Line Labels + Light/Dark Mode */}
      <View
        style={[
          styles.bottomBar,
          isLight && { backgroundColor: '#ffffff', borderTopColor: '#cbd5e1' },
        ]}
      >
        {allowedTabs.map((tab) => {
          const active = safeActiveTab === tab.id;
          const showTabBadge = tab.id === 'comms' && unreadMsgCount > 0;
          return (
            <TouchableOpacity
              key={tab.id}
              style={[
                styles.navBtn,
                active && (isLight ? { backgroundColor: '#dcfce7' } : styles.navBtnActive),
              ]}
              onPress={() => {
                if (tab.id === 'home') setHomeSubTab('menu');
                setActiveTab(tab.id);
              }}
            >
              <View style={{ position: 'relative' }}>
                <Text style={styles.navIcon}>{tab.icon}</Text>
                {showTabBadge && (
                  <View style={styles.tabUnreadBadge}>
                    <Text style={styles.fbBadgeText}>
                      {unreadMsgCount > 9 ? '9+' : unreadMsgCount}
                    </Text>
                  </View>
                )}
              </View>
              <Text
                numberOfLines={1}
                adjustsFontSizeToFit
                minimumFontScale={0.85}
                style={[
                  styles.navLabel,
                  isLight && { color: '#475569' },
                  active && (isLight ? { color: '#047857', fontWeight: '900' } : styles.navLabelActive),
                ]}
              >
                {tab.label}
              </Text>
            </TouchableOpacity>
          );
        })}
      </View>
    </SafeAreaView>
    </ThemeProvider>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: '#03140f' },
  topHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 14,
    paddingVertical: 10,
    backgroundColor: '#061d16',
    borderBottomWidth: 2,
    borderBottomColor: '#006A4E',
  },
  miniLogo: {
    width: 38,
    height: 38,
    borderRadius: 12,
    backgroundColor: '#006A4E',
    borderWidth: 1.5,
    borderColor: '#F42A41',
    alignItems: 'center',
    justifyContent: 'center',
  },
  miniLogoText: { color: '#fff', fontSize: 18, fontWeight: '900' },
  drawerHamburgerBtn: {
    width: 36,
    height: 36,
    borderRadius: 11,
    backgroundColor: '#006A4E',
    borderWidth: 1.5,
    borderColor: '#F42A41',
    alignItems: 'center',
    justifyContent: 'center',
  },
  topUserName: { color: '#fff', fontSize: 13, fontWeight: '900' },
  topUserRole: { color: '#34d399', fontSize: 11.5, fontWeight: '700' },
  syncPill: {
    backgroundColor: '#10b98122',
    borderWidth: 1,
    borderColor: '#10b98155',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 99,
  },
  syncPillText: { color: '#34d399', fontSize: 10, fontWeight: '900' },
  fbCircleBtn: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: '#10b98122',
    borderWidth: 1,
    borderColor: '#10b98155',
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
  },
  fbBadge: {
    position: 'absolute',
    top: -4,
    right: -4,
    minWidth: 17,
    height: 17,
    borderRadius: 9,
    backgroundColor: '#e11d48',
    borderWidth: 1.5,
    borderColor: '#0f172a',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 3,
  },
  tabUnreadBadge: {
    position: 'absolute',
    top: -4,
    right: -10,
    minWidth: 16,
    height: 16,
    borderRadius: 8,
    backgroundColor: '#e11d48',
    borderWidth: 1.5,
    borderColor: '#0f172a',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 3,
  },
  fbBadgeText: { color: '#fff', fontSize: 9, fontWeight: '900' },
  liveToastBar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: '#052e16',
    borderBottomWidth: 1,
    borderBottomColor: '#10b98188',
    paddingHorizontal: 14,
    paddingVertical: 9,
  },
  liveToastTitle: { color: '#fff', fontSize: 12, fontWeight: '900' },
  liveToastBody: { color: '#a7f3d0', fontSize: 11, marginTop: 1 },
  offlineBar: {
    backgroundColor: '#1e1b4b',
    borderBottomWidth: 1,
    borderBottomColor: '#6366f155',
    paddingHorizontal: 14,
    paddingVertical: 6,
  },
  offlineText: { color: '#c7d2fe', fontSize: 11.5, fontWeight: '800', textAlign: 'center' },
  noticeBar: {
    backgroundColor: '#451a03',
    borderBottomWidth: 1,
    borderBottomColor: '#d9770655',
    paddingHorizontal: 14,
    paddingVertical: 8,
  },
  noticeText: { color: '#fde68a', fontSize: 12.5, fontWeight: '700' },
  bottomBar: {
    flexDirection: 'row',
    backgroundColor: '#061d16',
    borderTopWidth: 1.5,
    borderTopColor: '#006A4E',
    paddingVertical: 8,
    paddingHorizontal: 6,
  },
  navBtn: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 8,
    borderRadius: 12,
  },
  navBtnActive: { backgroundColor: '#006A4E55', borderWidth: 1, borderColor: '#10b981' },
  navIcon: { fontSize: 20 },
  navLabel: { color: '#94a3b8', fontSize: 11.5, fontWeight: '800', marginTop: 3 },
  navLabelActive: { color: '#34d399', fontWeight: '900' },
  maintenanceBox: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 30,
  },
  maintTitle: { color: '#fff', fontSize: 18, fontWeight: '900', marginTop: 14, textAlign: 'center' },
  maintSub: { color: '#94a3b8', fontSize: 13, textAlign: 'center', marginTop: 8, lineHeight: 20 },
  maintBtn: {
    marginTop: 20,
    backgroundColor: '#10b981',
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: 12,
  },
  maintBtnText: { color: '#03150e', fontWeight: '900', fontSize: 13 },
});
