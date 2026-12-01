import React, { useState, useEffect, useCallback } from 'react';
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
} from 'react-native';
import { AppNotificationItem, CadreUser, MobileAppConfig, RolePermissions } from './src/types';
import {
  DEFAULT_MOBILE_CONFIG,
  FALLBACK_CADRES,
  getApiBase,
  initSavedApiBase,
  mobileApi,
  ROLE_LABELS_BN,
  setAuthToken,
} from './src/config/api';
import {
  clearUserSession,
  flushOfflineQueue,
  getOfflineQueue,
  loadDisguisePin,
  loadUserSession,
  saveUserSession,
} from './src/utils/offlineQueue';
import { DisguiseCalculatorLock } from './src/components/DisguiseCalculatorLock';
import { AwamiPowerHubScreen, PowerHubSubTab } from './src/screens/AwamiPowerHubScreen';
import { MobileAuthScreen } from './src/screens/MobileAuthScreen';
import { FeedAndOpsScreen } from './src/screens/FeedAndOpsScreen';
import { TeamCommsScreen } from './src/screens/TeamCommsScreen';
import { ComplaintScreen } from './src/screens/ComplaintScreen';
import { PartyServicesHubScreen } from './src/screens/PartyServicesHubScreen';
import { WalkieTalkieScreen } from './src/screens/WalkieTalkieScreen';
import { ProfileScreen } from './src/screens/ProfileScreen';

type MobileTab = 'home' | 'comms' | 'complaint' | 'services' | 'power' | 'ptt' | 'profile';
type ServiceSubTab = 'fund' | 'blood' | 'qr' | 'poster' | 'survey';

export default function App() {
  const [currentUser, setCurrentUser] = useState<CadreUser | null>(null);
  const [restoringSession, setRestoringSession] = useState(true);
  const [appConfig, setAppConfig] = useState<MobileAppConfig>(DEFAULT_MOBILE_CONFIG);
  const [cadres, setCadres] = useState<CadreUser[]>(FALLBACK_CADRES);
  const [activeTab, setActiveTab] = useState<MobileTab>('home');
  const [serviceSubTab, setServiceSubTab] = useState<ServiceSubTab>('fund');
  const [powerSubTab, setPowerSubTab] = useState<PowerHubSubTab>('missions');
  const [offlinePendingCount, setOfflinePendingCount] = useState(0);

  // Panic Calculator Disguise Lock + Live Notification Inbox
  const [disguiseLocked, setDisguiseLocked] = useState(false);
  const [disguisePin, setDisguisePin] = useState('1971');
  const [notifications, setNotifications] = useState<AppNotificationItem[]>([]);
  const [showNotiModal, setShowNotiModal] = useState(false);

  const handleQuickNavigate = (tab: MobileTab, subTab?: ServiceSubTab | PowerHubSubTab) => {
    if (tab === 'services' && subTab) setServiceSubTab(subTab as ServiceSubTab);
    if (tab === 'power' && subTab) setPowerSubTab(subTab as PowerHubSubTab);
    setActiveTab(tab);
  };

  const syncOfflineAndConfig = useCallback(async (userOverride?: CadreUser | null) => {
    const [cfg, team, queueRes] = await Promise.all([
      mobileApi.getAppConfig(),
      mobileApi.getCadres(),
      flushOfflineQueue(getApiBase()),
    ]);
    if (cfg && cfg.role_permissions) setAppConfig(cfg);
    if (team && team.length > 0) setCadres(team);
    setOfflinePendingCount(queueRes.remainingCount);

    const activeUser = userOverride !== undefined ? userOverride : currentUser;
    if (activeUser) {
      const [fresh, notis] = await Promise.all([
        mobileApi.lookupCadre(activeUser.id, activeUser.email, activeUser.phone),
        mobileApi.getNotifications(activeUser.id),
      ]);
      if (fresh) {
        setCurrentUser(fresh);
        await saveUserSession(fresh);
      }
      if (notis) setNotifications(notis);
    }

    if (queueRes.syncedCount > 0) {
      Alert.alert(
        '✅ অফলাইন ডেটা অটো-সিঙ্ক সম্পন্ন',
        `${queueRes.syncedCount}টি অফলাইন রিপোর্ট/অভিযোগ কেন্দ্রীয় সার্ভারে আপলোড হয়ে গেছে!`
      );
    }
  }, [currentUser]);

  const refreshPendingOfflineCount = useCallback(async () => {
    const list = await getOfflineQueue();
    setOfflinePendingCount(list.length);
  }, []);

  useEffect(() => {
    (async () => {
      await initSavedApiBase();
      const [saved, savedPin] = await Promise.all([loadUserSession(), loadDisguisePin()]);
      if (savedPin) setDisguisePin(savedPin);
      if (saved) setCurrentUser(saved);
      setRestoringSession(false);
      await syncOfflineAndConfig(saved);
    })();
  }, []);

  // Instant Panic Calculator Disguise Screen!
  if (disguiseLocked) {
    return (
      <DisguiseCalculatorLock
        secretPin={disguisePin}
        onUnlock={() => setDisguiseLocked(false)}
      />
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
    return (
      <SafeAreaView style={styles.safeArea}>
        <StatusBar barStyle="light-content" backgroundColor="#080d1a" />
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

  // 4. Build Dynamic Bottom Tabs strictly from Web Admin Role Permissions (Plain Bengali Labels!)
  const allowedTabs: { id: MobileTab; icon: string; label: string }[] = [
    { id: 'home', icon: '🏠', label: 'হোম' },
  ];

  if (permissions.can_send_direct_message || permissions.can_voice_call || permissions.can_view_subordinates) {
    allowedTabs.push({ id: 'comms', icon: '📞', label: 'কথা/কল' });
  }

  if (permissions.can_submit_complaint) {
    allowedTabs.push({ id: 'complaint', icon: '🛡️', label: 'অভিযোগ' });
  }

  allowedTabs.push({ id: 'services', icon: '⛵', label: 'সেবা' });

  if (permissions.can_walkie_talkie) {
    allowedTabs.push({ id: 'ptt', icon: '🆘', label: 'বিপদ' });
  }

  allowedTabs.push({ id: 'profile', icon: '🪪', label: 'আইডি' });

  const safeActiveTab: MobileTab =
    activeTab === 'power' || allowedTabs.some((t) => t.id === activeTab) ? activeTab : 'home';

  const unreadNotiCount = notifications.filter((n) => !n.is_read).length;

  return (
    <SafeAreaView style={styles.safeArea}>
      <StatusBar barStyle="light-content" backgroundColor="#051a14" />

      {/* Top Mobile Command Header — Awami League Green & Red + Panic Calculator + Bell */}
      <View style={styles.topHeader}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, flex: 1 }}>
          <View style={styles.miniLogo}>
            <Text style={styles.miniLogoText}>⛵</Text>
          </View>
          <View style={{ flex: 1 }}>
            <Text style={styles.topUserName} numberOfLines={1}>
              জয় বাংলা • {currentUser.full_name}
            </Text>
            <Text style={styles.topUserRole} numberOfLines={1}>
              {ROLE_LABELS_BN[currentUser.role]} • 🏅 {currentUser.loyalty_points} পয়েন্ট
            </Text>
          </View>
        </View>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
          <TouchableOpacity
            style={styles.syncPill}
            onPress={() => setShowNotiModal(true)}
          >
            <Text style={styles.syncPillText}>
              🔔{unreadNotiCount > 0 ? ` ${unreadNotiCount}` : ''}
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.syncPill, { backgroundColor: '#1e293b', borderColor: '#475569' }]}
            onPress={() => setDisguiseLocked(true)}
          >
            <Text style={[styles.syncPillText, { color: '#fbbf24' }]}>🧮</Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.syncPill} onPress={() => syncOfflineAndConfig()}>
            <Text style={styles.syncPillText}>🔄</Text>
          </TouchableOpacity>
        </View>
      </View>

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
        <View style={styles.noticeBar}>
          <Text style={styles.noticeText} numberOfLines={2}>
            📢 কেন্দ্রীয় নির্দেশনা: {appConfig.app_announcement_bn}
          </Text>
        </View>
      )}

      {/* Active Screen Content */}
      <View style={{ flex: 1 }}>
        {safeActiveTab === 'home' && (
          <FeedAndOpsScreen
            currentUser={currentUser}
            permissions={permissions}
            onQuickNavigate={handleQuickNavigate}
          />
        )}

        {safeActiveTab === 'comms' && (
          <TeamCommsScreen
            currentUser={currentUser}
            permissions={permissions}
            cadres={cadres}
            onAddSubordinate={(newSub) => setCadres((prev) => [newSub, ...prev])}
            onUpdateCadre={(updated) =>
              setCadres((prev) => prev.map((c) => (c.id === updated.id ? updated : c)))
            }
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

        {safeActiveTab === 'ptt' && <WalkieTalkieScreen currentUser={currentUser} />}

        {safeActiveTab === 'profile' && (
          <ProfileScreen
            currentUser={currentUser}
            permissions={permissions}
            disguisePin={disguisePin}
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

      {/* Live Notification Inbox Modal */}
      <Modal
        visible={showNotiModal}
        transparent
        animationType="slide"
        onRequestClose={() => setShowNotiModal(false)}
      >
        <View style={{ flex: 1, backgroundColor: 'rgba(2,6,23,0.88)', justifyContent: 'center', padding: 18 }}>
          <View style={{ backgroundColor: '#0f172a', borderRadius: 22, padding: 16, borderWidth: 1, borderColor: '#334155', maxHeight: '78%' }}>
            <Text style={{ color: '#fff', fontSize: 16, fontWeight: '900', marginBottom: 8 }}>
              🔔 নোটিফিকেশন ও জরুরি বার্তা ({notifications.length})
            </Text>
            <ScrollView contentContainerStyle={{ gap: 8 }}>
              {notifications.length === 0 ? (
                <Text style={{ color: '#94a3b8', fontSize: 12, textAlign: 'center', padding: 20 }}>
                  কোনো নতুন নোটিফিকেশন নেই ✓
                </Text>
              ) : (
                notifications.map((n) => (
                  <TouchableOpacity
                    key={n.id}
                    onPress={async () => {
                      await mobileApi.markNotificationRead(n.id);
                      setNotifications((prev) =>
                        prev.map((x) => (x.id === n.id ? { ...x, is_read: true } : x))
                      );
                    }}
                    style={{
                      backgroundColor: n.is_read ? '#080d1a' : '#052e16',
                      borderRadius: 12,
                      padding: 11,
                      borderWidth: 1,
                      borderColor: n.is_read ? '#1e293b' : '#10b98166',
                    }}
                  >
                    <Text style={{ color: '#fff', fontSize: 12, fontWeight: '900' }}>{n.title_bn}</Text>
                    <Text style={{ color: '#cbd5e1', fontSize: 11, marginTop: 2 }}>{n.body_bn}</Text>
                    <Text style={{ color: '#64748b', fontSize: 9, marginTop: 4 }}>{n.created_at}</Text>
                  </TouchableOpacity>
                ))
              )}
            </ScrollView>
            <TouchableOpacity
              onPress={() => setShowNotiModal(false)}
              style={{ marginTop: 12, backgroundColor: '#1e293b', borderRadius: 12, paddingVertical: 10, alignItems: 'center' }}
            >
              <Text style={{ color: '#fff', fontWeight: '900', fontSize: 12 }}>বন্ধ করুন</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>

      {/* Dynamic Role-Filtered Bottom Navigation Bar — Strictly Single-Line Labels */}
      <View style={styles.bottomBar}>
        {allowedTabs.map((tab) => {
          const active = safeActiveTab === tab.id;
          return (
            <TouchableOpacity
              key={tab.id}
              style={[styles.navBtn, active && styles.navBtnActive]}
              onPress={() => setActiveTab(tab.id)}
            >
              <Text style={styles.navIcon}>{tab.icon}</Text>
              <Text
                numberOfLines={1}
                adjustsFontSizeToFit
                minimumFontScale={0.75}
                style={[styles.navLabel, active && styles.navLabelActive]}
              >
                {tab.label}
              </Text>
            </TouchableOpacity>
          );
        })}
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: '#080d1a' },
  topHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 14,
    paddingVertical: 10,
    backgroundColor: '#0f172a',
    borderBottomWidth: 1,
    borderBottomColor: '#1e293b',
  },
  miniLogo: {
    width: 38,
    height: 38,
    borderRadius: 12,
    backgroundColor: '#006A4E',
    borderWidth: 1.5,
    borderColor: '#DC143C',
    alignItems: 'center',
    justifyContent: 'center',
  },
  miniLogoText: { color: '#fff', fontSize: 18, fontWeight: '900' },
  topUserName: { color: '#fff', fontSize: 13, fontWeight: '900' },
  topUserRole: { color: '#34d399', fontSize: 10, fontWeight: '700' },
  syncPill: {
    backgroundColor: '#10b98122',
    borderWidth: 1,
    borderColor: '#10b98155',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 99,
  },
  syncPillText: { color: '#34d399', fontSize: 10, fontWeight: '900' },
  offlineBar: {
    backgroundColor: '#1e1b4b',
    borderBottomWidth: 1,
    borderBottomColor: '#6366f155',
    paddingHorizontal: 14,
    paddingVertical: 6,
  },
  offlineText: { color: '#c7d2fe', fontSize: 10, fontWeight: '800', textAlign: 'center' },
  noticeBar: {
    backgroundColor: '#451a03',
    borderBottomWidth: 1,
    borderBottomColor: '#d9770655',
    paddingHorizontal: 14,
    paddingVertical: 7,
  },
  noticeText: { color: '#fde68a', fontSize: 11, fontWeight: '700' },
  bottomBar: {
    flexDirection: 'row',
    backgroundColor: '#0f172a',
    borderTopWidth: 1,
    borderTopColor: '#1e293b',
    paddingVertical: 6,
    paddingHorizontal: 4,
  },
  navBtn: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 5,
    borderRadius: 10,
  },
  navBtnActive: { backgroundColor: '#10b98122' },
  navIcon: { fontSize: 17 },
  navLabel: { color: '#94a3b8', fontSize: 9, fontWeight: '700', marginTop: 2 },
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
