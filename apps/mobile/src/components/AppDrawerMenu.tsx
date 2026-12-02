import React, { useState } from 'react';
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

const DRAWER_WIDTH = Math.min(Dimensions.get('window').width * 0.84, 340);

export type DrawerAction =
  | { type: 'HOME_SUB'; subTab: 'menu' | 'feed' | 'report' | 'voter' | 'e10' | 'legal' }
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

type GroupKey = 'core' | 'everyday' | 'comms' | 'field' | 'security';

interface DrawerMenuRow {
  id: string;
  icon: string;
  label: string;
  badge?: string | number;
  badgeColor?: string;
  onPress: () => void;
}

interface DrawerGroupDef {
  key: GroupKey;
  icon: string;
  title: string;
  countText: string;
  accent: string;
  items: DrawerMenuRow[];
}

export const AppDrawerMenu: React.FC<AppDrawerMenuProps> = ({
  visible,
  onClose,
  currentUser,
  permissions,
  unreadNotiCount,
  unreadMsgCount,
  offlinePendingCount,
  largeTextMode = false,
  passkeyEnabled = false,
  isLight = false,
  onSelectAction,
}) => {
  const [openGroups, setOpenGroups] = useState<Record<GroupKey, boolean>>({
    core: true,
    everyday: true,
    comms: false,
    field: false,
    security: false,
  });

  if (!visible) return null;

  const toggleGroup = (key: GroupKey) => {
    setOpenGroups((prev) => ({ ...prev, [key]: !prev[key] }));
  };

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

  const groups: DrawerGroupDef[] = [
    {
      key: 'core',
      icon: '⛵',
      title: 'দলীয় মূল মেনু ও খবর',
      countText: '৫টি',
      accent: '#10b981',
      items: [
        { id: 'c1', icon: '🏠', label: 'সহজ হোম মেনু', onPress: () => trigger({ type: 'HOME_SUB', subTab: 'menu' }) },
        { id: 'c2', icon: '📰', label: 'দলের খবর ও সম্পূর্ণ পোস্ট', onPress: () => trigger({ type: 'HOME_SUB', subTab: 'feed' }) },
        { id: 'c_det', icon: '🏛️', label: 'কারাবন্দি ও পুনঃগ্রেপ্তার তালিকা', badge: 'জরুরি', badgeColor: '#dc2626', onPress: () => trigger({ type: 'TAB', tab: 'detention' }) },
        { id: 'c3', icon: '🎯', label: 'আজকের দলীয় মিশন', badge: '+৩৫', badgeColor: '#059669', onPress: () => trigger({ type: 'POWER', subTab: 'missions' }) },
        { id: 'c4', icon: '🔍', label: 'গুজব যাচাই ও সত্যের জবাব', badge: '+১৫', badgeColor: '#0284c7', onPress: () => trigger({ type: 'POWER', subTab: 'factcheck' }) },
        { id: 'c5', icon: '🎓', label: '১ মিনিটের প্রশিক্ষণ ও কুইজ', badge: '+৩০', badgeColor: '#4f46e5', onPress: () => trigger({ type: 'POWER', subTab: 'learning' }) },
      ],
    },
    {
      key: 'everyday',
      icon: '🌟',
      title: 'সবার প্রতিদিনের সেবা',
      countText: '৬টি',
      accent: '#0284c7',
      items: [
        { id: 'e1', icon: '🏛️', label: 'কমিটি তালিকা ও জরুরি নম্বর', onPress: () => trigger({ type: 'COMMUNITY', subTab: 'directory' }) },
        { id: 'e2', icon: '📋', label: 'সরকারি নাগরিক সেবা গাইড', onPress: () => trigger({ type: 'COMMUNITY', subTab: 'guides' }) },
        { id: 'e3', icon: '🗳️', label: 'দলীয় পোল, নোটিশ ও লাইব্রেরি', badge: '+১০', badgeColor: '#059669', onPress: () => trigger({ type: 'COMMUNITY', subTab: 'polls_notices' }) },
        { id: 'e4', icon: '📅', label: 'ইভেন্ট ক্যালেন্ডার ও RSVP', onPress: () => trigger({ type: 'COMMUNITY', subTab: 'calendar' }) },
        { id: 'e5', icon: '🤝', label: 'মানবিক ত্রাণ ও চাকরি/প্রবাসী', onPress: () => trigger({ type: 'COMMUNITY', subTab: 'aid_jobs' }) },
        { id: 'e6', icon: '🏆', label: 'সেরা কর্মী, সনদ ও রেফারেল', badge: 'টপ ১০', badgeColor: '#d97706', onPress: () => trigger({ type: 'COMMUNITY', subTab: 'leaderboard' }) },
      ],
    },
    {
      key: 'comms',
      icon: '💬',
      title: 'মেসেঞ্জার, কল ও অ্যালার্ট',
      countText: unreadMsgCount + unreadNotiCount > 0 ? `${unreadMsgCount + unreadNotiCount} নতুন` : '৪টি',
      accent: '#e11d48',
      items: [
        { id: 'm1', icon: '💬', label: 'মেসেঞ্জার ইনবক্স ও চ্যাট', badge: unreadMsgCount > 0 ? unreadMsgCount : undefined, badgeColor: '#e11d48', onPress: () => trigger({ type: 'OPEN_MESSENGER_INBOX' }) },
        { id: 'm2', icon: '📞', label: 'ভয়েস কল, গ্রুপ কল ও হিস্ট্রি', badge: 'কল', badgeColor: '#0d9488', onPress: () => trigger({ type: 'TAB', tab: 'comms', commsSub: 'calls' }) },
        { id: 'm3', icon: '🔔', label: 'নোটিফিকেশন বেল অ্যালার্ট', badge: unreadNotiCount > 0 ? unreadNotiCount : undefined, badgeColor: '#e11d48', onPress: () => trigger({ type: 'OPEN_NOTIFICATIONS' }) },
        ...(permissions.can_walkie_talkie
          ? [{ id: 'm4', icon: '🆘', label: 'ওয়াকি-টকি (PTT) ও জরুরি SOS', badge: 'লাইভ', badgeColor: '#dc2626', onPress: () => trigger({ type: 'TAB', tab: 'ptt' }) }]
          : []),
      ],
    },
    {
      key: 'field',
      icon: '🗳️',
      title: 'মাঠ, নির্বাচন ও সহায়তা',
      countText: '১২টি',
      accent: '#d97706',
      items: [
        ...(permissions.can_submit_field_report
          ? [{ id: 'f1', icon: '📍', label: 'GPS উঠান বৈঠক রিপোর্ট', onPress: () => trigger({ type: 'HOME_SUB', subTab: 'report' }) }]
          : []),
        ...(permissions.can_generate_voter_slip
          ? [{ id: 'f2', icon: '🎫', label: 'ভোটার স্লিপ ও কেন্দ্র খুঁজুন', onPress: () => trigger({ type: 'HOME_SUB', subTab: 'voter' }) }]
          : []),
        { id: 'f3', icon: '🏠', label: 'ভোটকেন্দ্র পরিবার টার্নআউট', onPress: () => trigger({ type: 'POWER', subTab: 'booth' }) },
        ...(permissions.can_submit_e10_tally
          ? [{ id: 'f4', icon: '🗳️', label: 'ভোটের রাতের E-10 ফলাফল', onPress: () => trigger({ type: 'HOME_SUB', subTab: 'e10' }) }]
          : []),
        { id: 'f5', icon: '📍', label: 'QR মিটিং-মিছিলে হাজিরা', badge: '+৫০', badgeColor: '#2563eb', onPress: () => trigger({ type: 'SERVICES', subTab: 'qr' }) },
        { id: 'f6', icon: '📊', label: 'ডোর-টু-ডোর জনমত জরিপ', badge: '+২০', badgeColor: '#7c3aed', onPress: () => trigger({ type: 'SERVICES', subTab: 'survey' }) },
        ...(permissions.can_submit_complaint
          ? [{ id: 'f7', icon: '🛡️', label: 'মিথ্যা মামলা / নির্যাতন অভিযোগ', badge: '+৪০', badgeColor: '#be123c', onPress: () => trigger({ type: 'TAB', tab: 'complaint' }) }]
          : []),
        { id: 'f8', icon: '⚖️', label: 'কারাবন্দি পরিবার কল্যাণ ও তারিখ', onPress: () => trigger({ type: 'POWER', subTab: 'welfare' }) },
        ...(permissions.can_access_legal_cell
          ? [{ id: 'f9', icon: '👨‍⚖️', label: '২৪ ঘণ্টা উকিল ও আইনি সাহায্য', onPress: () => trigger({ type: 'HOME_SUB', subTab: 'legal' }) }]
          : []),
        { id: 'f10', icon: '🩸', label: 'জরুরি রক্তদান (Blood SOS)', badge: '+৬০', badgeColor: '#dc2626', onPress: () => trigger({ type: 'SERVICES', subTab: 'blood' }) },
        { id: 'f11', icon: '💰', label: 'দলীয় চাঁদা ও ডিজিটাল রশিদ', onPress: () => trigger({ type: 'SERVICES', subTab: 'fund' }) },
        { id: 'f12', icon: '🎨', label: '১-ক্লিকে নৌকার পোস্টার স্টুডিও', onPress: () => trigger({ type: 'SERVICES', subTab: 'poster' }) },
      ],
    },
    {
      key: 'security',
      icon: '🔐',
      title: 'নিরাপত্তা ও জরুরি হটলাইন',
      countText: '৬টি',
      accent: '#7c3aed',
      items: [
        { id: 's1', icon: '🔐', label: 'পাসকি ও ফিঙ্গারপ্রিন্ট অ্যাপ লক', badge: passkeyEnabled ? 'চালু' : 'সেট করুন', badgeColor: passkeyEnabled ? '#059669' : '#d97706', onPress: () => trigger({ type: 'OPEN_PASSKEY_SETUP' }) },
        { id: 's2', icon: '🧮', label: 'ক্যালকুলেটর ছদ্মবেশ লক চালু', badge: 'গোপন', badgeColor: '#475569', onPress: () => trigger({ type: 'DISGUISE_LOCK' }) },
        { id: 's3', icon: '🪪', label: 'আমার আইডি, ছবি ও পয়েন্ট লগ', onPress: () => trigger({ type: 'TAB', tab: 'profile' }) },
        { id: 's4', icon: '☎️', label: 'কেন্দ্রীয় কন্ট্রোল রুম (01711000001)', badge: 'কল', badgeColor: '#059669', onPress: () => dialHotline('কেন্দ্রীয় কন্ট্রোল রুম', '01711000001') },
        { id: 's5', icon: '⚖️', label: '২৪ ঘণ্টা আইনি হেল্পলাইন (01711999999)', badge: 'কল', badgeColor: '#d97706', onPress: () => dialHotline('আইনি হেল্পলাইন', '01711999999') },
        { id: 's6', icon: '🚨', label: 'জাতীয় জরুরি সেবা ৯৯৯', badge: '999', badgeColor: '#dc2626', onPress: () => dialHotline('জাতীয় জরুরি সেবা', '999') },
      ],
    },
  ];

  // Theme colors
  const panelBg = isLight ? '#f1f5f9' : '#080d1a';
  const cardBg = isLight ? '#ffffff' : '#0f172a';
  const bodyBg = isLight ? '#f8fafc' : '#0b1224';
  const borderClr = isLight ? '#cbd5e1' : '#1e293b';
  const titleClr = isLight ? '#0f172a' : '#f8fafc';
  const itemTextClr = isLight ? '#1e293b' : '#e2e8f0';
  const iconBoxBg = isLight ? '#e2e8f0' : '#1e293b';

  return (
    <View style={styles.rootOverlay} pointerEvents="box-none">
      {/* Backdrop behind drawer — ZERO gesture conflict with FlatList! */}
      <Pressable style={styles.backdrop} onPress={onClose} />

      {/* Drawer Panel pinned left, full height, zero Modal/AnimatedView scroll trap */}
      <View style={[styles.drawerPanel, { backgroundColor: panelBg }]}>
        {/* 1. Compact Awami League Identity Header */}
        <View style={styles.profileHeader}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
            <TouchableOpacity onPress={() => trigger({ type: 'TAB', tab: 'profile' })}>
              {currentUser.avatar_url ? (
                <Image source={{ uri: currentUser.avatar_url }} style={styles.avatar} />
              ) : (
                <View style={styles.avatarFallback}>
                  <Text style={styles.avatarFallbackText}>⛵</Text>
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
                🏅 {currentUser.loyalty_points} পয়েন্ট • {passkeyEnabled ? '🔐 পাসকি চালু' : '🔓 পাসকি বন্ধ'}
              </Text>
            </View>
            <TouchableOpacity style={styles.closeBtn} onPress={onClose}>
              <Text style={{ color: '#fff', fontWeight: '900', fontSize: 13 }}>✕</Text>
            </TouchableOpacity>
          </View>

          {/* Quick 4-Button Control Strip (Theme + Passkey + A+ + Sync) */}
          <View style={styles.quickStrip}>
            <TouchableOpacity
              style={[styles.quickPill, isLight && { backgroundColor: '#f59e0b', borderColor: '#fde68a' }]}
              onPress={() => onSelectAction({ type: 'TOGGLE_THEME' })}
            >
              <Text style={[styles.quickPillText, isLight && { color: '#0f172a' }]} numberOfLines={1}>
                {isLight ? '🌙 ডার্ক' : '☀️ লাইট'}
              </Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[
                styles.quickPill,
                passkeyEnabled && { backgroundColor: '#065f46', borderColor: '#34d399' },
              ]}
              onPress={() => trigger({ type: 'OPEN_PASSKEY_SETUP' })}
            >
              <Text style={styles.quickPillText} numberOfLines={1}>
                🔐 পাসকি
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
                🔠 {largeTextMode ? 'A+ ON' : 'A+'}
              </Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={styles.quickPill}
              onPress={() => trigger({ type: 'SYNC_NOW' })}
            >
              <Text style={styles.quickPillText} numberOfLines={1}>
                🔄 সিঙ্ক
              </Text>
            </TouchableOpacity>
          </View>
        </View>

        {/* 2. Native Android FlatList — Scrolls Smoothly on VERY FIRST OPEN! */}
        <FlatList
          data={groups}
          keyExtractor={(g) => g.key}
          style={{ flex: 1 }}
          contentContainerStyle={{ padding: 11, paddingBottom: 34, gap: 9 }}
          showsVerticalScrollIndicator={true}
          removeClippedSubviews={false}
          keyboardShouldPersistTaps="handled"
          renderItem={({ item: g }) => {
            const expanded = openGroups[g.key];
            return (
              <View
                style={[
                  styles.groupCard,
                  { backgroundColor: cardBg, borderColor: expanded ? `${g.accent}66` : borderClr },
                ]}
              >
                <TouchableOpacity
                  style={[styles.groupHeader, { backgroundColor: cardBg }]}
                  activeOpacity={0.75}
                  onPress={() => toggleGroup(g.key)}
                >
                  <Text style={{ fontSize: 15 }}>{g.icon}</Text>
                  <Text style={[styles.groupTitle, { color: titleClr }]} numberOfLines={1}>
                    {g.title}
                  </Text>
                  <View
                    style={[
                      styles.countChip,
                      { backgroundColor: `${g.accent}22`, borderColor: `${g.accent}55` },
                    ]}
                  >
                    <Text style={[styles.countChipText, { color: g.accent }]} numberOfLines={1}>
                      {g.countText}
                    </Text>
                  </View>
                  <Text style={{ color: '#64748b', fontSize: 11, fontWeight: '900', marginLeft: 4 }}>
                    {expanded ? '▲' : '▼'}
                  </Text>
                </TouchableOpacity>
                {expanded && (
                  <View style={[styles.groupBody, { backgroundColor: bodyBg, borderTopColor: borderClr }]}>
                    {g.items.map((row) => (
                      <TouchableOpacity
                        key={row.id}
                        style={[styles.menuItem, { backgroundColor: cardBg, borderColor: borderClr }]}
                        onPress={row.onPress}
                        activeOpacity={0.72}
                      >
                        <View style={[styles.menuIconWrap, { backgroundColor: iconBoxBg }]}>
                          <Text style={styles.menuIcon}>{row.icon}</Text>
                        </View>
                        <Text style={[styles.menuLabel, { color: itemTextClr }]} numberOfLines={1}>
                          {row.label}
                        </Text>
                        {row.badge !== undefined && row.badge !== '' && row.badge !== 0 && (
                          <View style={[styles.badgePill, { backgroundColor: row.badgeColor || '#10b981' }]}>
                            <Text style={styles.badgeText} numberOfLines={1}>
                              {row.badge}
                            </Text>
                          </View>
                        )}
                      </TouchableOpacity>
                    ))}
                  </View>
                )}
              </View>
            );
          }}
          ListFooterComponent={
            offlinePendingCount > 0 ? (
              <TouchableOpacity
                style={styles.offlineBanner}
                onPress={() => trigger({ type: 'SYNC_NOW' })}
              >
                <Text style={{ color: '#fde68a', fontSize: 11, fontWeight: '800', textAlign: 'center' }}>
                  📴 {offlinePendingCount}টি অফলাইন রিপোর্ট অপেক্ষমাণ — ট্যাপ করে সিঙ্ক করুন
                </Text>
              </TouchableOpacity>
            ) : null
          }
        />

        {/* 3. Pinned Bottom Footer */}
        <View style={[styles.pinnedFooter, { backgroundColor: cardBg, borderTopColor: borderClr }]}>
          <View style={{ flexDirection: 'row', gap: 8 }}>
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
                style={{ color: isLight ? '#047857' : '#34d399', fontSize: 11.5, fontWeight: '900' }}
                numberOfLines={1}
              >
                {passkeyEnabled ? '🔒 অ্যাপ লক করুন' : '🔐 পাসকি সেট করুন'}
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
                style={{ color: isLight ? '#be123c' : '#fda4af', fontSize: 11.5, fontWeight: '900' }}
                numberOfLines={1}
              >
                🚪 লগআউট
              </Text>
            </TouchableOpacity>
          </View>
          <Text style={styles.versionFooter}>
            বাংলাদেশ আওয়ামী লীগ কর্মী অ্যাপ • v1.0.0 • জয় বাংলা
          </Text>
        </View>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  rootOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    zIndex: 999,
    elevation: 999,
  },
  backdrop: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(2, 6, 23, 0.72)',
  },
  drawerPanel: {
    position: 'absolute',
    top: 0,
    left: 0,
    bottom: 0,
    width: DRAWER_WIDTH,
    borderRightWidth: 1.5,
    borderRightColor: '#10b98155',
    shadowColor: '#000',
    shadowOpacity: 0.5,
    shadowRadius: 16,
    elevation: 24,
  },
  profileHeader: {
    backgroundColor: '#006A4E',
    paddingTop: 14,
    paddingHorizontal: 13,
    paddingBottom: 12,
    borderBottomWidth: 2,
    borderBottomColor: '#DC143C',
  },
  avatar: {
    width: 46,
    height: 46,
    borderRadius: 23,
    borderWidth: 2,
    borderColor: '#ffffff',
  },
  avatarFallback: {
    width: 46,
    height: 46,
    borderRadius: 23,
    backgroundColor: '#052e16',
    borderWidth: 2,
    borderColor: '#DC143C',
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarFallbackText: { fontSize: 20, color: '#fff' },
  userName: { color: '#fff', fontSize: 14, fontWeight: '900' },
  userRole: { color: '#d1fae5', fontSize: 10.5, fontWeight: '800', marginTop: 1 },
  userUnit: { color: '#fde68a', fontSize: 10, fontWeight: '800', marginTop: 2 },
  closeBtn: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: 'rgba(0,0,0,0.3)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  quickStrip: {
    flexDirection: 'row',
    gap: 6,
    marginTop: 11,
  },
  quickPill: {
    flex: 1,
    backgroundColor: 'rgba(2, 6, 23, 0.42)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.25)',
    borderRadius: 10,
    paddingVertical: 7,
    paddingHorizontal: 4,
    alignItems: 'center',
  },
  quickPillText: { color: '#ffffff', fontSize: 10, fontWeight: '900' },
  groupCard: {
    borderRadius: 15,
    borderWidth: 1,
    overflow: 'hidden',
  },
  groupHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 12,
    paddingVertical: 11,
  },
  groupTitle: {
    flex: 1,
    fontSize: 12,
    fontWeight: '900',
  },
  countChip: {
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: 99,
    borderWidth: 1,
  },
  countChipText: {
    fontSize: 9.5,
    fontWeight: '900',
  },
  groupBody: {
    paddingHorizontal: 8,
    paddingBottom: 8,
    gap: 5,
    paddingTop: 6,
    borderTopWidth: 1,
  },
  menuItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 9,
    paddingVertical: 8.5,
    paddingHorizontal: 9,
    borderRadius: 11,
    borderWidth: 1,
  },
  menuIconWrap: {
    width: 26,
    height: 26,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  menuIcon: { fontSize: 14 },
  menuLabel: { flex: 1, fontSize: 11.5, fontWeight: '800' },
  badgePill: {
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: 99,
  },
  badgeText: { color: '#fff', fontSize: 9.5, fontWeight: '900' },
  offlineBanner: {
    backgroundColor: '#451a03',
    borderWidth: 1,
    borderColor: '#f59e0b66',
    borderRadius: 12,
    padding: 10,
    marginTop: 8,
  },
  pinnedFooter: {
    paddingHorizontal: 12,
    paddingTop: 10,
    paddingBottom: 12,
    borderTopWidth: 1,
  },
  footerBtn: {
    flex: 1,
    borderWidth: 1,
    borderRadius: 11,
    paddingVertical: 9.5,
    alignItems: 'center',
  },
  versionFooter: {
    color: '#64748b',
    fontSize: 9.5,
    textAlign: 'center',
    marginTop: 8,
    fontWeight: '700',
  },
});
