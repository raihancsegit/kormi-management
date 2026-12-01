import React, { useState, useEffect, useCallback } from 'react';
import {
  StyleSheet,
  Text,
  View,
  TouchableOpacity,
  SafeAreaView,
  StatusBar,
} from 'react-native';
import { CadreUser, MobileAppConfig, RolePermissions } from '@kormi/shared-types';
import {
  DEFAULT_MOBILE_CONFIG,
  FALLBACK_CADRES,
  mobileApi,
  ROLE_LABELS_BN,
} from './src/config/api';
import { MobileAuthScreen } from './src/screens/MobileAuthScreen';
import { FeedAndOpsScreen } from './src/screens/FeedAndOpsScreen';
import { TeamCommsScreen } from './src/screens/TeamCommsScreen';
import { ComplaintScreen } from './src/screens/ComplaintScreen';
import { WalkieTalkieScreen } from './src/screens/WalkieTalkieScreen';
import { ProfileScreen } from './src/screens/ProfileScreen';

type MobileTab = 'home' | 'comms' | 'complaint' | 'ptt' | 'profile';

export default function App() {
  const [currentUser, setCurrentUser] = useState<CadreUser | null>(null);
  const [appConfig, setAppConfig] = useState<MobileAppConfig>(DEFAULT_MOBILE_CONFIG);
  const [cadres, setCadres] = useState<CadreUser[]>(FALLBACK_CADRES);
  const [activeTab, setActiveTab] = useState<MobileTab>('home');

  const refreshConfigAndTeam = useCallback(async () => {
    const [cfg, team] = await Promise.all([
      mobileApi.getAppConfig(),
      mobileApi.getCadres(),
    ]);
    if (cfg && cfg.role_permissions) setAppConfig(cfg);
    if (team && team.length > 0) setCadres(team);
  }, []);

  useEffect(() => {
    refreshConfigAndTeam();
  }, [refreshConfigAndTeam]);

  // 1. Unauthenticated -> Easy Universal Login (Google, Facebook, Phone/OTP, Register)
  if (!currentUser) {
    return (
      <SafeAreaView style={styles.safeArea}>
        <StatusBar barStyle="light-content" backgroundColor="#080d1a" />
        <MobileAuthScreen
          appConfig={appConfig}
          onAuthenticated={(user) => {
            setCurrentUser(user);
            setActiveTab('home');
            refreshConfigAndTeam();
          }}
        />
      </SafeAreaView>
    );
  }

  // 2. Resolve live Role Permissions controlled from Web Admin Dashboard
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
          <TouchableOpacity style={styles.maintBtn} onPress={refreshConfigAndTeam}>
            <Text style={styles.maintBtnText}>পুনরায় যাচাই করুন</Text>
          </TouchableOpacity>
        </View>
      </SafeAreaView>
    );
  }

  // 4. Build Dynamic Bottom Tabs strictly from Web Admin Role Permissions
  const allowedTabs: { id: MobileTab; icon: string; label: string }[] = [
    { id: 'home', icon: '🏠', label: 'হোম ও মাঠ' },
  ];

  if (permissions.can_send_direct_message || permissions.can_voice_call || permissions.can_view_subordinates) {
    allowedTabs.push({ id: 'comms', icon: '📞', label: 'টিম ও কল' });
  }

  if (permissions.can_submit_complaint) {
    allowedTabs.push({ id: 'complaint', icon: '🛡️', label: 'অভিযোগ' });
  }

  if (permissions.can_walkie_talkie) {
    allowedTabs.push({ id: 'ptt', icon: '📻', label: 'SOS / PTT' });
  }

  allowedTabs.push({ id: 'profile', icon: '🪪', label: 'আইডি' });

  const safeActiveTab: MobileTab = allowedTabs.some((t) => t.id === activeTab)
    ? activeTab
    : 'home';

  return (
    <SafeAreaView style={styles.safeArea}>
      <StatusBar barStyle="light-content" backgroundColor="#080d1a" />

      {/* Top Mobile Command Header */}
      <View style={styles.topHeader}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, flex: 1 }}>
          <View style={styles.miniLogo}>
            <Text style={styles.miniLogoText}>ক</Text>
          </View>
          <View style={{ flex: 1 }}>
            <Text style={styles.topUserName} numberOfLines={1}>
              {currentUser.full_name}
            </Text>
            <Text style={styles.topUserRole} numberOfLines={1}>
              {ROLE_LABELS_BN[currentUser.role]} • {currentUser.union_name_bn || currentUser.unit_name_bn}
            </Text>
          </View>
        </View>
        <TouchableOpacity style={styles.syncPill} onPress={refreshConfigAndTeam}>
          <Text style={styles.syncPillText}>● লাইভ</Text>
        </TouchableOpacity>
      </View>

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
          <FeedAndOpsScreen currentUser={currentUser} permissions={permissions} />
        )}

        {safeActiveTab === 'comms' && (
          <TeamCommsScreen
            currentUser={currentUser}
            permissions={permissions}
            cadres={cadres}
            onAddSubordinate={(newSub) => setCadres((prev) => [newSub, ...prev])}
          />
        )}

        {safeActiveTab === 'complaint' && (
          <ComplaintScreen currentUser={currentUser} appConfig={appConfig} />
        )}

        {safeActiveTab === 'ptt' && <WalkieTalkieScreen currentUser={currentUser} />}

        {safeActiveTab === 'profile' && (
          <ProfileScreen
            currentUser={currentUser}
            permissions={permissions}
            onRefreshPermissions={refreshConfigAndTeam}
            onLogout={() => setCurrentUser(null)}
          />
        )}
      </View>

      {/* Dynamic Role-Filtered Bottom Navigation Bar */}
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
              <Text style={[styles.navLabel, active && styles.navLabelActive]}>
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
    width: 36,
    height: 36,
    borderRadius: 12,
    backgroundColor: '#10b981',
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
    paddingHorizontal: 6,
  },
  navBtn: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 6,
    borderRadius: 12,
  },
  navBtnActive: { backgroundColor: '#10b98122' },
  navIcon: { fontSize: 18 },
  navLabel: { color: '#94a3b8', fontSize: 10, fontWeight: '700', marginTop: 2 },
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
