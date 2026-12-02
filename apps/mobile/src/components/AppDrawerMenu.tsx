import React, { useEffect, useRef, useState } from 'react';
import {
  StyleSheet,
  Text,
  View,
  TouchableOpacity,
  Modal,
  ScrollView,
  Animated,
  Dimensions,
  Image,
  Linking,
  Alert,
  SafeAreaView,
} from 'react-native';
import { CadreUser, RolePermissions } from '../types';
import { PARTY_WING_LABELS_BN, ROLE_LABELS_BN } from '../config/api';

const DRAWER_WIDTH = Math.min(Dimensions.get('window').width * 0.85, 340);

export type DrawerAction =
  | { type: 'HOME_SUB'; subTab: 'menu' | 'feed' | 'report' | 'voter' | 'e10' | 'legal' }
  | { type: 'TAB'; tab: 'comms' | 'complaint' | 'ptt' | 'profile'; commsSub?: 'chat' | 'calls' }
  | { type: 'SERVICES'; subTab: 'fund' | 'blood' | 'qr' | 'poster' | 'survey' }
  | { type: 'POWER'; subTab: 'missions' | 'factcheck' | 'learning' | 'booth' | 'welfare' }
  | {
      type: 'COMMUNITY';
      subTab: 'directory' | 'guides' | 'polls_notices' | 'calendar' | 'aid_jobs' | 'leaderboard';
    }
  | { type: 'TOGGLE_LARGE_TEXT' }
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
  onSelectAction: (action: DrawerAction) => void;
}

type GroupKey = 'core' | 'everyday' | 'comms' | 'field' | 'security';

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
  onSelectAction,
}) => {
  const slideAnim = useRef(new Animated.Value(-DRAWER_WIDTH)).current;
  const [openGroups, setOpenGroups] = useState<Record<GroupKey, boolean>>({
    core: true,
    everyday: true,
    comms: false,
    field: false,
    security: false,
  });

  useEffect(() => {
    if (visible) {
      slideAnim.setValue(-DRAWER_WIDTH);
      Animated.timing(slideAnim, {
        toValue: 0,
        duration: 200,
        useNativeDriver: true,
      }).start();
    }
  }, [visible, slideAnim]);

  const toggleGroup = (key: GroupKey) => {
    setOpenGroups((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  const trigger = (action: DrawerAction) => {
    onClose();
    setTimeout(() => onSelectAction(action), 60);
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

  const renderItem = (
    icon: string,
    label: string,
    onPress: () => void,
    badge?: string | number,
    badgeColor = '#10b981'
  ) => (
    <TouchableOpacity style={styles.menuItem} onPress={onPress} activeOpacity={0.72}>
      <View style={styles.menuIconWrap}>
        <Text style={styles.menuIcon}>{icon}</Text>
      </View>
      <Text style={styles.menuLabel} numberOfLines={1}>
        {label}
      </Text>
      {badge !== undefined && badge !== '' && badge !== 0 && (
        <View style={[styles.badgePill, { backgroundColor: badgeColor }]}>
          <Text style={styles.badgeText} numberOfLines={1}>
            {badge}
          </Text>
        </View>
      )}
    </TouchableOpacity>
  );

  const renderGroup = (
    key: GroupKey,
    icon: string,
    title: string,
    countText: string,
    accent: string,
    children: React.ReactNode
  ) => {
    const expanded = openGroups[key];
    return (
      <View style={[styles.groupCard, expanded && { borderColor: `${accent}55` }]}>
        <TouchableOpacity
          style={styles.groupHeader}
          activeOpacity={0.75}
          onPress={() => toggleGroup(key)}
        >
          <Text style={{ fontSize: 15 }}>{icon}</Text>
          <Text style={styles.groupTitle} numberOfLines={1}>
            {title}
          </Text>
          <View style={[styles.countChip, { backgroundColor: `${accent}22`, borderColor: `${accent}55` }]}>
            <Text style={[styles.countChipText, { color: accent }]} numberOfLines={1}>
              {countText}
            </Text>
          </View>
          <Text style={{ color: '#94a3b8', fontSize: 11, fontWeight: '900', marginLeft: 4 }}>
            {expanded ? '▲' : '▼'}
          </Text>
        </TouchableOpacity>
        {expanded && <View style={styles.groupBody}>{children}</View>}
      </View>
    );
  };

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <View style={styles.overlay}>
        <Animated.View style={[styles.drawerPanel, { transform: [{ translateX: slideAnim }] }]}>
          <SafeAreaView style={{ flex: 1 }}>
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
                    🏅 {currentUser.loyalty_points} পয়েন্ট •{' '}
                    {passkeyEnabled ? '🔐 পাসকি চালু' : '🔓 পাসকি বন্ধ'}
                  </Text>
                </View>
                <TouchableOpacity style={styles.closeBtn} onPress={onClose}>
                  <Text style={{ color: '#fff', fontWeight: '900', fontSize: 13 }}>✕</Text>
                </TouchableOpacity>
              </View>

              {/* Quick 4-Button Control Bar (Strictly Single-Line!) */}
              <View style={styles.quickStrip}>
                <TouchableOpacity
                  style={styles.quickPill}
                  onPress={() => trigger({ type: 'HOME_SUB', subTab: 'menu' })}
                >
                  <Text style={styles.quickPillText} numberOfLines={1}>
                    🏠 হোম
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
                  onPress={() => trigger({ type: 'TOGGLE_LARGE_TEXT' })}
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

            {/* 2. Smooth-Scrolling Organized Collapsible Menu List (flex: 1 + nestedScrollEnabled!) */}
            <ScrollView
              style={{ flex: 1 }}
              contentContainerStyle={{ padding: 11, paddingBottom: 30, gap: 9 }}
              nestedScrollEnabled={true}
              showsVerticalScrollIndicator={true}
              keyboardShouldPersistTaps="handled"
            >
              {/* GROUP 1: Core Party & News */}
              {renderGroup(
                'core',
                '⛵',
                'দলীয় মূল মেনু ও খবর',
                '৫টি',
                '#34d399',
                <>
                  {renderItem('🏠', 'সহজ হোম মেনু', () => trigger({ type: 'HOME_SUB', subTab: 'menu' }))}
                  {renderItem('📰', 'দলের খবর ও সম্পূর্ণ পোস্ট', () =>
                    trigger({ type: 'HOME_SUB', subTab: 'feed' })
                  )}
                  {renderItem(
                    '🎯',
                    'আজকের দলীয় মিশন',
                    () => trigger({ type: 'POWER', subTab: 'missions' }),
                    '+৩৫',
                    '#059669'
                  )}
                  {renderItem(
                    '🔍',
                    'গুজব যাচাই ও সত্যের জবাব',
                    () => trigger({ type: 'POWER', subTab: 'factcheck' }),
                    '+১৫',
                    '#0284c7'
                  )}
                  {renderItem(
                    '🎓',
                    '১ মিনিটের প্রশিক্ষণ ও কুইজ',
                    () => trigger({ type: 'POWER', subTab: 'learning' }),
                    '+৩০',
                    '#4f46e5'
                  )}
                </>
              )}

              {/* GROUP 2: Everyday Citizen & Party Services */}
              {renderGroup(
                'everyday',
                '🌟',
                'সবার প্রতিদিনের সেবা',
                '৬টি',
                '#38bdf8',
                <>
                  {renderItem('🏛️', 'কমিটি তালিকা ও জরুরি নম্বর', () =>
                    trigger({ type: 'COMMUNITY', subTab: 'directory' })
                  )}
                  {renderItem('📋', 'সরকারি নাগরিক সেবা গাইড', () =>
                    trigger({ type: 'COMMUNITY', subTab: 'guides' })
                  )}
                  {renderItem(
                    '🗳️',
                    'দলীয় পোল, নোটিশ ও লাইব্রেরি',
                    () => trigger({ type: 'COMMUNITY', subTab: 'polls_notices' }),
                    '+১০',
                    '#059669'
                  )}
                  {renderItem('📅', 'ইভেন্ট ক্যালেন্ডার ও RSVP', () =>
                    trigger({ type: 'COMMUNITY', subTab: 'calendar' })
                  )}
                  {renderItem('🤝', 'মানবিক ত্রাণ ও চাকরি/প্রবাসী', () =>
                    trigger({ type: 'COMMUNITY', subTab: 'aid_jobs' })
                  )}
                  {renderItem(
                    '🏆',
                    'সেরা কর্মী, সনদ ও রেফারেল',
                    () => trigger({ type: 'COMMUNITY', subTab: 'leaderboard' }),
                    'টপ ১০',
                    '#d97706'
                  )}
                </>
              )}

              {/* GROUP 3: Communication, Messenger & Calls */}
              {renderGroup(
                'comms',
                '💬',
                'মেসেঞ্জার, কল ও অ্যালার্ট',
                unreadMsgCount + unreadNotiCount > 0 ? `${unreadMsgCount + unreadNotiCount} নতুন` : '৪টি',
                '#f43f5e',
                <>
                  {renderItem(
                    '💬',
                    'মেসেঞ্জার ইনবক্স ও চ্যাট',
                    () => trigger({ type: 'OPEN_MESSENGER_INBOX' }),
                    unreadMsgCount > 0 ? unreadMsgCount : undefined,
                    '#e11d48'
                  )}
                  {renderItem(
                    '📞',
                    'ভয়েস কল, গ্রুপ কল ও হিস্ট্রি',
                    () => trigger({ type: 'TAB', tab: 'comms', commsSub: 'calls' }),
                    'কল',
                    '#0d9488'
                  )}
                  {renderItem(
                    '🔔',
                    'নোটিফিকেশন বেল অ্যালার্ট',
                    () => trigger({ type: 'OPEN_NOTIFICATIONS' }),
                    unreadNotiCount > 0 ? unreadNotiCount : undefined,
                    '#e11d48'
                  )}
                  {permissions.can_walkie_talkie &&
                    renderItem(
                      '🆘',
                      'ওয়াকি-টকি (PTT) ও জরুরি SOS',
                      () => trigger({ type: 'TAB', tab: 'ptt' }),
                      'লাইভ',
                      '#dc2626'
                    )}
                </>
              )}

              {/* GROUP 4: Field Ops, Election & Support */}
              {renderGroup(
                'field',
                '🗳️',
                'মাঠ, নির্বাচন ও সহায়তা',
                '১২টি',
                '#fbbf24',
                <>
                  {permissions.can_submit_field_report &&
                    renderItem('📍', 'GPS উঠান বৈঠক রিপোর্ট', () =>
                      trigger({ type: 'HOME_SUB', subTab: 'report' })
                    )}
                  {permissions.can_generate_voter_slip &&
                    renderItem('🎫', 'ভোটার স্লিপ ও কেন্দ্র খুঁজুন', () =>
                      trigger({ type: 'HOME_SUB', subTab: 'voter' })
                    )}
                  {renderItem('🏠', 'ভোটকেন্দ্র পরিবার টার্নআউট', () =>
                    trigger({ type: 'POWER', subTab: 'booth' })
                  )}
                  {permissions.can_submit_e10_tally &&
                    renderItem('🗳️', 'ভোটের রাতের E-10 ফলাফল', () =>
                      trigger({ type: 'HOME_SUB', subTab: 'e10' })
                    )}
                  {renderItem(
                    '📍',
                    'QR মিটিং-মিছিলে হাজিরা',
                    () => trigger({ type: 'SERVICES', subTab: 'qr' }),
                    '+৫০',
                    '#2563eb'
                  )}
                  {renderItem(
                    '📊',
                    'ডোর-টু-ডোর জনমত জরিপ',
                    () => trigger({ type: 'SERVICES', subTab: 'survey' }),
                    '+২০',
                    '#7c3aed'
                  )}
                  {permissions.can_submit_complaint &&
                    renderItem(
                      '🛡️',
                      'মিথ্যা মামলা / নির্যাতন অভিযোগ',
                      () => trigger({ type: 'TAB', tab: 'complaint' }),
                      '+৪০',
                      '#be123c'
                    )}
                  {renderItem('⚖️', 'কারাবন্দি পরিবার কল্যাণ ও তারিখ', () =>
                    trigger({ type: 'POWER', subTab: 'welfare' })
                  )}
                  {permissions.can_access_legal_cell &&
                    renderItem('👨‍⚖️', '২৪ ঘণ্টা উকিল ও আইনি সাহায্য', () =>
                      trigger({ type: 'HOME_SUB', subTab: 'legal' })
                    )}
                  {renderItem(
                    '🩸',
                    'জরুরি রক্তদান (Blood SOS)',
                    () => trigger({ type: 'SERVICES', subTab: 'blood' }),
                    '+৬০',
                    '#dc2626'
                  )}
                  {renderItem('💰', 'দলীয় চাঁদা ও ডিজিটাল রশিদ', () =>
                    trigger({ type: 'SERVICES', subTab: 'fund' })
                  )}
                  {renderItem('🎨', '১-ক্লিকে নৌকার পোস্টার স্টুডিও', () =>
                    trigger({ type: 'SERVICES', subTab: 'poster' })
                  )}
                </>
              )}

              {/* GROUP 5: Security, Passkey & Emergency Hotlines */}
              {renderGroup(
                'security',
                '🔐',
                'নিরাপত্তা ও জরুরি হটলাইন',
                '৬টি',
                '#a78bfa',
                <>
                  {renderItem(
                    '🔐',
                    'পাসকি ও ফিঙ্গারপ্রিন্ট অ্যাপ লক',
                    () => trigger({ type: 'OPEN_PASSKEY_SETUP' }),
                    passkeyEnabled ? 'চালু' : 'সেট করুন',
                    passkeyEnabled ? '#059669' : '#d97706'
                  )}
                  {renderItem(
                    '🧮',
                    'ক্যালকুলেটর ছদ্মবেশ লক চালু',
                    () => trigger({ type: 'DISGUISE_LOCK' }),
                    'গোপন',
                    '#475569'
                  )}
                  {renderItem('🪪', 'আমার আইডি, ছবি ও পয়েন্ট লগ', () =>
                    trigger({ type: 'TAB', tab: 'profile' })
                  )}
                  {renderItem(
                    '☎️',
                    'কেন্দ্রীয় কন্ট্রোল রুম (01711000001)',
                    () => dialHotline('কেন্দ্রীয় কন্ট্রোল রুম', '01711000001'),
                    'কল',
                    '#059669'
                  )}
                  {renderItem(
                    '⚖️',
                    '২৪ ঘণ্টা আইনি হেল্পলাইন (01711999999)',
                    () => dialHotline('আইনি হেল্পলাইন', '01711999999'),
                    'কল',
                    '#d97706'
                  )}
                  {renderItem(
                    '🚨',
                    'জাতীয় জরুরি সেবা ৯৯৯',
                    () => dialHotline('জাতীয় জরুরি সেবা', '999'),
                    '999',
                    '#dc2626'
                  )}
                </>
              )}

              {offlinePendingCount > 0 && (
                <TouchableOpacity
                  style={styles.offlineBanner}
                  onPress={() => trigger({ type: 'SYNC_NOW' })}
                >
                  <Text style={{ color: '#fde68a', fontSize: 11, fontWeight: '800', textAlign: 'center' }}>
                    📴 {offlinePendingCount}টি অফলাইন রিপোর্ট অপেক্ষমাণ — ট্যাপ করে সিঙ্ক করুন
                  </Text>
                </TouchableOpacity>
              )}
            </ScrollView>

            {/* 3. Pinned Bottom Security Footer (Always Visible & Never Clipped!) */}
            <View style={styles.pinnedFooter}>
              <View style={{ flexDirection: 'row', gap: 8 }}>
                <TouchableOpacity
                  style={[styles.footerBtn, { backgroundColor: '#052e16', borderColor: '#10b98166' }]}
                  onPress={() =>
                    trigger(passkeyEnabled ? { type: 'LOCK_APP_NOW' } : { type: 'OPEN_PASSKEY_SETUP' })
                  }
                >
                  <Text style={{ color: '#34d399', fontSize: 11.5, fontWeight: '900' }} numberOfLines={1}>
                    {passkeyEnabled ? '🔒 অ্যাপ লক করুন' : '🔐 পাসকি সেট করুন'}
                  </Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={[styles.footerBtn, { backgroundColor: '#4c0519', borderColor: '#e11d4866' }]}
                  onPress={() => trigger({ type: 'LOGOUT' })}
                >
                  <Text style={{ color: '#fda4af', fontSize: 11.5, fontWeight: '900' }} numberOfLines={1}>
                    🚪 লগআউট
                  </Text>
                </TouchableOpacity>
              </View>
              <Text style={styles.versionFooter}>
                বাংলাদেশ আওয়ামী লীগ কর্মী অ্যাপ • v1.0.0 • জয় বাংলা
              </Text>
            </View>
          </SafeAreaView>
        </Animated.View>

        {/* Tap outside to dismiss drawer */}
        <TouchableOpacity style={styles.backdropDismiss} activeOpacity={1} onPress={onClose} />
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    flexDirection: 'row',
    backgroundColor: 'rgba(2, 6, 23, 0.74)',
  },
  drawerPanel: {
    width: DRAWER_WIDTH,
    height: '100%',
    maxHeight: '100%',
    backgroundColor: '#080d1a',
    borderRightWidth: 1.5,
    borderRightColor: '#10b98144',
    shadowColor: '#000',
    shadowOpacity: 0.55,
    shadowRadius: 16,
    elevation: 20,
  },
  backdropDismiss: {
    flex: 1,
  },
  profileHeader: {
    backgroundColor: '#052e16',
    paddingTop: 14,
    paddingHorizontal: 13,
    paddingBottom: 12,
    borderBottomWidth: 1.5,
    borderBottomColor: '#10b98155',
  },
  avatar: {
    width: 46,
    height: 46,
    borderRadius: 23,
    borderWidth: 2,
    borderColor: '#34d399',
  },
  avatarFallback: {
    width: 46,
    height: 46,
    borderRadius: 23,
    backgroundColor: '#006A4E',
    borderWidth: 2,
    borderColor: '#DC143C',
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarFallbackText: { fontSize: 20, color: '#fff' },
  userName: { color: '#fff', fontSize: 14, fontWeight: '900' },
  userRole: { color: '#34d399', fontSize: 10.5, fontWeight: '800', marginTop: 1 },
  userUnit: { color: '#cbd5e1', fontSize: 10, fontWeight: '700', marginTop: 2 },
  closeBtn: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: 'rgba(0,0,0,0.35)',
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
    backgroundColor: 'rgba(2, 6, 23, 0.55)',
    borderWidth: 1,
    borderColor: '#10b98144',
    borderRadius: 10,
    paddingVertical: 7,
    paddingHorizontal: 4,
    alignItems: 'center',
  },
  quickPillText: { color: '#ecfdf5', fontSize: 10, fontWeight: '900' },
  groupCard: {
    backgroundColor: '#0f172a',
    borderRadius: 15,
    borderWidth: 1,
    borderColor: '#1e293b',
    overflow: 'hidden',
  },
  groupHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 12,
    paddingVertical: 11,
    backgroundColor: '#0f172a',
  },
  groupTitle: {
    flex: 1,
    color: '#f8fafc',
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
    backgroundColor: '#0b1224',
    paddingTop: 6,
    borderTopWidth: 1,
    borderTopColor: '#1e293b',
  },
  menuItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 9,
    paddingVertical: 8.5,
    paddingHorizontal: 9,
    borderRadius: 11,
    backgroundColor: '#0f172a',
    borderWidth: 1,
    borderColor: '#1e293b',
  },
  menuIconWrap: {
    width: 26,
    height: 26,
    borderRadius: 8,
    backgroundColor: '#1e293b',
    alignItems: 'center',
    justifyContent: 'center',
  },
  menuIcon: { fontSize: 14 },
  menuLabel: { flex: 1, color: '#e2e8f0', fontSize: 11.5, fontWeight: '800' },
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
  },
  pinnedFooter: {
    paddingHorizontal: 12,
    paddingTop: 10,
    paddingBottom: 12,
    backgroundColor: '#0b1224',
    borderTopWidth: 1,
    borderTopColor: '#1e293b',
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
