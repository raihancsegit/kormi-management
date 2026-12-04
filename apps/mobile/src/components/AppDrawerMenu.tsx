import React from 'react';
import {
  StyleSheet,
  Text,
  View,
  TouchableOpacity,
  Pressable,
  FlatList,
  Dimensions,
  Image,
  Linking,
  Alert,
} from 'react-native';
import { CadreUser, RolePermissions } from '../types';
import { PARTY_WING_LABELS_BN, ROLE_LABELS_BN } from '../config/api';

const DRAWER_WIDTH = Math.min(Dimensions.get('window').width * 0.84, 330);

export type DrawerAction =
  | { type: 'HOME_SUB'; subTab: 'menu' | 'directives' | 'feed' | 'report' | 'voter' | 'e10' | 'legal' }
  | { type: 'TAB'; tab: 'comms' | 'complaint' | 'ptt' | 'profile' | 'detention'; commsSub?: 'chat' | 'calls' }
  | { type: 'SERVICES'; subTab: 'fund' | 'blood' | 'qr' | 'poster' | 'survey' }
  | { type: 'POWER'; subTab: 'missions' | 'factcheck' | 'learning' | 'booth' | 'welfare' }
  | {
      type: 'COMMUNITY';
      subTab: 'directory' | 'guides' | 'polls_notices' | 'calendar' | 'aid_jobs' | 'leaderboard';
    }
  | { type: 'TOGGLE_LARGE_TEXT' }
  | { type: 'TOGGLE_THEME' }
  | { type: 'OPEN_PASSKEY_SETUP' }
  | { type: 'LOCK_APP_NOW' }
  | { type: 'OPEN_NOTIFICATIONS' }
  | { type: 'OPEN_MESSENGER_INBOX' }
  | { type: 'DISGUISE_LOCK' }
  | { type: 'SYNC_NOW' }
  | { type: 'LOGOUT' };

interface AppDrawerMenuProps {
  visible: boolean;
  onClose: () => void;
  currentUser: CadreUser;
  permissions: RolePermissions;
  unreadNotiCount: number;
  unreadMsgCount: number;
  offlinePendingCount: number;
  largeTextMode?: boolean;
  passkeyEnabled?: boolean;
  isLight?: boolean;
  onSelectAction: (action: DrawerAction) => void;
}

interface CleanDrawerItem {
  id: string;
  icon: string;
  title: string;
  subtitle: string;
  accent: string;
  badge?: string | number;
  onPress: () => void;
}

export const AppDrawerMenu: React.FC<AppDrawerMenuProps> = ({
  visible,
  onClose,
  currentUser,
  permissions,
  offlinePendingCount,
  largeTextMode = false,
  passkeyEnabled = false,
  isLight = false,
  onSelectAction,
}) => {
  if (!visible) return null;

  const trigger = (action: DrawerAction) => {
    onClose();
    setTimeout(() => onSelectAction(action), 40);
  };

  const dialHotline = async (label: string, phone: string) => {
    onClose();
    try {
      const url = `tel:${phone}`;
      const supported = await Linking.canOpenURL(url);
      if (supported) await Linking.openURL(url);
      else Alert.alert(`☎️ ${label}`, `সরাসরি কল করুন: ${phone}`);
    } catch {
      Alert.alert(`☎️ ${label}`, `সরাসরি কল করুন: ${phone}`);
    }
  };

  const wingLabel =
    currentUser.wing && PARTY_WING_LABELS_BN[currentUser.wing]
      ? PARTY_WING_LABELS_BN[currentUser.wing]
      : 'মূল আওয়ামী লীগ';

  // Clean, spacious 8-item menu — zero duplicates, zero nested accordions!
  const menuItems: CleanDrawerItem[] = [
    {
      id: 'home',
      icon: '🏠',
      title: 'হোম ও দলের খবর',
      subtitle: 'সহজ হোম মেনু, পোস্ট ও গুজব যাচাই',
      accent: '#10b981',
      onPress: () => trigger({ type: 'HOME_SUB', subTab: 'menu' }),
    },
    {
      id: 'directives',
      icon: '📢',
      title: 'এলাকা ও গ্লোবাল নির্দেশনা',
      subtitle: 'ইউনিয়ন/উপজেলা/কেন্দ্রীয় নির্দেশনা ও নোটিশ',
      accent: '#F42A41',
      badge: 'লাইভ',
      onPress: () => trigger({ type: 'HOME_SUB', subTab: 'directives' }),
    },
    {
      id: 'detention',
      icon: '🏛️',
      title: 'কারাবন্দি ও আইনি সেল',
      subtitle: 'জেল, রিমান্ড, পুনঃগ্রেপ্তার ও উকিল সাহায্য',
      accent: '#e11d48',
      badge: 'জরুরি',
      onPress: () => trigger({ type: 'TAB', tab: 'detention' }),
    },
    ...(permissions.can_submit_complaint
      ? [
          {
            id: 'complaint',
            icon: '🛡️',
            title: 'মিথ্যা মামলা ও অভিযোগ',
            subtitle: 'নির্যাতন বা দলের ক্ষতির গোপন রিপোর্ট',
            accent: '#f43f5e',
            onPress: () => trigger({ type: 'TAB', tab: 'complaint' }),
          },
        ]
      : []),
    ...(permissions.can_submit_field_report || permissions.can_generate_voter_slip || permissions.can_submit_e10_tally
      ? [
          {
            id: 'field',
            icon: '🗳️',
            title: 'মাঠ রিপোর্ট ও নির্বাচন',
            subtitle: 'GPS উঠান বৈঠক, ভোটার স্লিপ ও E-10',
            accent: '#0ea5e9',
            onPress: () =>
              trigger({
                type: 'HOME_SUB',
                subTab: permissions.can_submit_field_report ? 'report' : 'voter',
              }),
          },
        ]
      : []),
    {
      id: 'services',
      icon: '⛵',
      title: 'রক্তদান, চাঁদা ও পোস্টার',
      subtitle: 'জরুরি রক্ত, QR মিটিং হাজিরা ও পোস্টার',
      accent: '#f59e0b',
      onPress: () => trigger({ type: 'SERVICES', subTab: 'blood' }),
    },
    {
      id: 'community',
      icon: '🤝',
      title: 'কমিটি, নোটিশ ও ত্রাণ',
      subtitle: 'পোল, ক্যালেন্ডার, নাগরিক সেবা ও চাকরি',
      accent: '#06b6d4',
      onPress: () => trigger({ type: 'COMMUNITY', subTab: 'directory' }),
    },
    {
      id: 'power',
      icon: '🏆',
      title: 'মিশন, গুজব যাচাই ও সনদ',
      subtitle: 'দৈনিক কাজ, প্রশিক্ষণ ও সেরা কর্মী',
      accent: '#8b5cf6',
      onPress: () => trigger({ type: 'POWER', subTab: 'missions' }),
    },
    {
      id: 'security',
      icon: '🔐',
      title: 'পাসকি ও ক্যালকুলেটর লক',
      subtitle: passkeyEnabled ? 'অ্যাপ লক চালু আছে • পরিবর্তন করুন' : 'নিরাপত্তার জন্য পিন ও ডিকয় লক সেট করুন',
      accent: '#6366f1',
      badge: passkeyEnabled ? 'চালু' : 'সেট',
      onPress: () => trigger({ type: 'OPEN_PASSKEY_SETUP' }),
    },
  ];

  // Clean Dark & Light Awami League emblem palette
  const panelBg = isLight ? '#f2f7f4' : '#03140f';
  const cardBg = isLight ? '#ffffff' : '#0a271e';
  const borderClr = isLight ? '#c6dfd2' : '#12392c';
  const titleClr = isLight ? '#0f172a' : '#f8fafc';
  const subClr = isLight ? '#475569' : '#94a3b8';

  return (
    <View style={styles.rootOverlay} pointerEvents="box-none">
      <Pressable style={styles.backdrop} onPress={onClose} />

      <View style={[styles.drawerPanel, { backgroundColor: panelBg }]}>
        {/* 1. Spacious Profile Header with Official Awami League Emblem */}
        <View style={styles.profileHeader}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
            <TouchableOpacity onPress={() => trigger({ type: 'TAB', tab: 'profile' })}>
              {currentUser.avatar_url ? (
                <Image source={{ uri: currentUser.avatar_url }} style={styles.avatar} />
              ) : (
                <View style={styles.avatarFallback}>
                  <Image
                    source={require('../../assets/al-logo.png')}
                    style={{ width: 42, height: 42, borderRadius: 21 }}
                    resizeMode="contain"
                  />
                </View>
              )}
            </TouchableOpacity>
            <View style={{ flex: 1 }}>
              <Text style={styles.userName} numberOfLines={1}>
                {currentUser.full_name}
              </Text>
              <Text style={styles.userRole} numberOfLines={1}>
                {ROLE_LABELS_BN[currentUser.role]} • {wingLabel}
              </Text>
              <Text style={styles.userUnit} numberOfLines={1}>
                🏅 {currentUser.loyalty_points} পয়েন্ট
              </Text>
            </View>
            <TouchableOpacity style={styles.closeBtn} onPress={onClose}>
              <Text style={{ color: '#fff', fontWeight: '900', fontSize: 14 }}>✕</Text>
            </TouchableOpacity>
          </View>

          {/* Clean 3-Pill Quick Settings Row (No clutter!) */}
          <View style={styles.quickStrip}>
            <TouchableOpacity
              style={[styles.quickPill, isLight && { backgroundColor: '#f59e0b', borderColor: '#fde68a' }]}
              onPress={() => onSelectAction({ type: 'TOGGLE_THEME' })}
            >
              <Text style={[styles.quickPillText, isLight && { color: '#0f172a' }]} numberOfLines={1}>
                {isLight ? '🌙 ডার্ক মোড' : '☀️ লাইট মোড'}
              </Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[
                styles.quickPill,
                largeTextMode && { backgroundColor: '#0284c7', borderColor: '#38bdf8' },
              ]}
              onPress={() => onSelectAction({ type: 'TOGGLE_LARGE_TEXT' })}
            >
              <Text style={styles.quickPillText} numberOfLines={1}>
                🔠 {largeTextMode ? 'বড় লেখা ✓' : 'বড় লেখা'}
              </Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={styles.quickPill}
              onPress={() => trigger({ type: 'DISGUISE_LOCK' })}
            >
              <Text style={styles.quickPillText} numberOfLines={1}>
                🧮 ছদ্মবেশ
              </Text>
            </TouchableOpacity>
          </View>
        </View>

        {/* 2. Spacious 8-Item Menu List — Smooth Native Scroll, Zero Clutter */}
        <FlatList
          data={menuItems}
          keyExtractor={(item) => item.id}
          style={{ flex: 1 }}
          contentContainerStyle={{ padding: 14, paddingBottom: 26, gap: 10 }}
          showsVerticalScrollIndicator={false}
          removeClippedSubviews={false}
          keyboardShouldPersistTaps="handled"
          renderItem={({ item }) => (
            <TouchableOpacity
              style={[
                styles.menuCard,
                {
                  backgroundColor: cardBg,
                  borderColor: borderClr,
                },
              ]}
              onPress={item.onPress}
              activeOpacity={0.75}
            >
              <View style={[styles.menuIconWrap, { backgroundColor: `${item.accent}1a` }]}>
                <Text style={styles.menuIcon}>{item.icon}</Text>
              </View>
              <View style={{ flex: 1 }}>
                <Text style={[styles.menuTitle, { color: titleClr }]} numberOfLines={1}>
                  {item.title}
                </Text>
                <Text style={[styles.menuSubtitle, { color: subClr }]} numberOfLines={1}>
                  {item.subtitle}
                </Text>
              </View>
              {item.badge !== undefined && (
                <View style={[styles.badgePill, { backgroundColor: item.accent }]}>
                  <Text style={styles.badgeText}>{item.badge}</Text>
                </View>
              )}
            </TouchableOpacity>
          )}
          ListFooterComponent={
            <View style={{ gap: 10, marginTop: 6 }}>
              {offlinePendingCount > 0 && (
                <TouchableOpacity
                  style={styles.offlineBanner}
                  onPress={() => trigger({ type: 'SYNC_NOW' })}
                >
                  <Text style={{ color: '#fde68a', fontSize: 11.5, fontWeight: '800', textAlign: 'center' }}>
                    📴 {offlinePendingCount}টি অফলাইন রিপোর্ট — সিঙ্ক করতে চাপ দিন
                  </Text>
                </TouchableOpacity>
              )}

              {/* Compact 2-Button Emergency Hotline Row */}
              <View style={{ flexDirection: 'row', gap: 10 }}>
                <TouchableOpacity
                  style={[
                    styles.hotlineBtn,
                    { backgroundColor: isLight ? '#ecfdf5' : '#052e16', borderColor: '#10b98155' },
                  ]}
                  onPress={() => dialHotline('কেন্দ্রীয় কন্ট্রোল রুম', '01711000001')}
                >
                  <Text style={{ color: isLight ? '#047857' : '#34d399', fontSize: 11.5, fontWeight: '900' }}>
                    ☎️ কন্ট্রোল রুম
                  </Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={[
                    styles.hotlineBtn,
                    { backgroundColor: isLight ? '#fef2f2' : '#450a0a', borderColor: '#ef444455' },
                  ]}
                  onPress={() => dialHotline('জাতীয় জরুরি সেবা', '999')}
                >
                  <Text style={{ color: isLight ? '#b91c1c' : '#fca5a5', fontSize: 11.5, fontWeight: '900' }}>
                    🚨 জরুরি ৯৯৯
                  </Text>
                </TouchableOpacity>
              </View>
            </View>
          }
        />

        {/* 3. Pinned Clean Bottom Footer */}
        <View style={[styles.pinnedFooter, { backgroundColor: cardBg, borderTopColor: borderClr }]}>
          <View style={{ flexDirection: 'row', gap: 10 }}>
            <TouchableOpacity
              style={[
                styles.footerBtn,
                {
                  backgroundColor: isLight ? '#ecfdf5' : '#052e16',
                  borderColor: '#10b98166',
                },
              ]}
              onPress={() =>
                trigger(passkeyEnabled ? { type: 'LOCK_APP_NOW' } : { type: 'OPEN_PASSKEY_SETUP' })
              }
            >
              <Text
                style={{ color: isLight ? '#047857' : '#34d399', fontSize: 12, fontWeight: '900' }}
                numberOfLines={1}
              >
                {passkeyEnabled ? '🔒 লক করুন' : '🔐 পাসকি সেট'}
              </Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[
                styles.footerBtn,
                {
                  backgroundColor: isLight ? '#fff1f2' : '#4c0519',
                  borderColor: '#e11d4866',
                },
              ]}
              onPress={() => trigger({ type: 'LOGOUT' })}
            >
              <Text
                style={{ color: isLight ? '#be123c' : '#fda4af', fontSize: 12, fontWeight: '900' }}
                numberOfLines={1}
              >
                🚪 লগআউট
              </Text>
            </TouchableOpacity>
          </View>
        </View>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  rootOverlay: {
    ...StyleSheet.absoluteFillObject,
    zIndex: 9999,
    elevation: 9999,
    flexDirection: 'row',
  },
  backdrop: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(2, 6, 23, 0.72)',
  },
  drawerPanel: {
    width: DRAWER_WIDTH,
    height: '100%',
    borderRightWidth: 1,
    borderRightColor: '#1e293b',
    shadowColor: '#000',
    shadowOpacity: 0.45,
    shadowRadius: 16,
    elevation: 20,
  },
  profileHeader: {
    backgroundColor: '#006A4E',
    paddingTop: 42,
    paddingHorizontal: 16,
    paddingBottom: 14,
    borderBottomWidth: 3,
    borderBottomColor: '#F42A41',
  },
  avatar: {
    width: 48,
    height: 48,
    borderRadius: 16,
    borderWidth: 2,
    borderColor: '#FFFFFF',
  },
  avatarFallback: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: '#F42A41',
  },
  avatarFallbackText: {
    fontSize: 22,
  },
  userName: {
    color: '#ffffff',
    fontSize: 15,
    fontWeight: '900',
  },
  userRole: {
    color: '#a7f3d0',
    fontSize: 11,
    fontWeight: '700',
    marginTop: 2,
  },
  userUnit: {
    color: '#fde68a',
    fontSize: 11,
    fontWeight: '800',
    marginTop: 2,
  },
  closeBtn: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: 'rgba(0,0,0,0.28)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  quickStrip: {
    flexDirection: 'row',
    gap: 8,
    marginTop: 14,
  },
  quickPill: {
    flex: 1,
    paddingVertical: 7,
    paddingHorizontal: 6,
    borderRadius: 10,
    backgroundColor: 'rgba(2, 44, 34, 0.72)',
    borderWidth: 1,
    borderColor: 'rgba(52, 211, 153, 0.35)',
    alignItems: 'center',
  },
  quickPillText: {
    color: '#ecfdf5',
    fontSize: 10.5,
    fontWeight: '800',
  },
  menuCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 13,
    paddingHorizontal: 13,
    borderRadius: 16,
    borderWidth: 1,
  },
  menuIconWrap: {
    width: 42,
    height: 42,
    borderRadius: 13,
    alignItems: 'center',
    justifyContent: 'center',
  },
  menuIcon: {
    fontSize: 20,
  },
  menuTitle: {
    fontSize: 13.5,
    fontWeight: '900',
  },
  menuSubtitle: {
    fontSize: 11,
    fontWeight: '600',
    marginTop: 2,
  },
  badgePill: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 99,
  },
  badgeText: {
    color: '#ffffff',
    fontSize: 10,
    fontWeight: '900',
  },
  offlineBanner: {
    backgroundColor: '#78350f',
    borderRadius: 12,
    padding: 10,
    borderWidth: 1,
    borderColor: '#f59e0b66',
  },
  hotlineBtn: {
    flex: 1,
    paddingVertical: 11,
    borderRadius: 13,
    borderWidth: 1,
    alignItems: 'center',
  },
  pinnedFooter: {
    paddingHorizontal: 14,
    paddingVertical: 12,
    borderTopWidth: 1,
  },
  footerBtn: {
    flex: 1,
    paddingVertical: 11,
    borderRadius: 12,
    borderWidth: 1,
    alignItems: 'center',
  },
});
