import React, { useEffect, useRef } from 'react';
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
} from 'react-native';
import { CadreUser, RolePermissions } from '../types';
import { PARTY_WING_LABELS_BN, ROLE_LABELS_BN } from '../config/api';

const DRAWER_WIDTH = Math.min(Dimensions.get('window').width * 0.84, 330);

export type DrawerAction =
  | { type: 'HOME_SUB'; subTab: 'menu' | 'feed' | 'report' | 'voter' | 'e10' | 'legal' }
  | { type: 'TAB'; tab: 'comms' | 'complaint' | 'ptt' | 'profile'; commsSub?: 'chat' | 'calls' }
  | { type: 'SERVICES'; subTab: 'fund' | 'blood' | 'qr' | 'poster' | 'survey' }
  | { type: 'POWER'; subTab: 'missions' | 'factcheck' | 'learning' | 'booth' | 'welfare' }
  | { type: 'COMMUNITY'; subTab: 'directory' | 'guides' | 'polls_notices' | 'calendar' | 'aid_jobs' | 'leaderboard' }
  | { type: 'TOGGLE_LARGE_TEXT' }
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
  onSelectAction: (action: DrawerAction) => void;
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
  onSelectAction,
}) => {
  const slideAnim = useRef(new Animated.Value(-DRAWER_WIDTH)).current;

  useEffect(() => {
    if (visible) {
      slideAnim.setValue(-DRAWER_WIDTH);
      Animated.timing(slideAnim, {
        toValue: 0,
        duration: 210,
        useNativeDriver: true,
      }).start();
    }
  }, [visible, slideAnim]);

  const trigger = (action: DrawerAction) => {
    onClose();
    setTimeout(() => onSelectAction(action), 60);
  };

  const dialHotline = async (label: string, phone: string) => {
    onClose();
    try {
      const url = `tel:${phone}`;
      const supported = await Linking.canOpenURL(url);
      if (supported) {
        await Linking.openURL(url);
      } else {
        Alert.alert(`☎️ ${label}`, `সরাসরি কল করুন: ${phone}`);
      }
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
    <TouchableOpacity style={styles.menuItem} onPress={onPress} activeOpacity={0.75}>
      <Text style={styles.menuIcon}>{icon}</Text>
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

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <View style={styles.overlay}>
        <Animated.View style={[styles.drawerPanel, { transform: [{ translateX: slideAnim }] }]}>
          {/* Top Awami League Identity Header */}
          <View style={styles.profileHeader}>
            <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, flex: 1 }}>
                {currentUser.avatar_url ? (
                  <Image source={{ uri: currentUser.avatar_url }} style={styles.avatar} />
                ) : (
                  <View style={styles.avatarFallback}>
                    <Text style={styles.avatarFallbackText}>⛵</Text>
                  </View>
                )}
                <View style={{ flex: 1 }}>
                  <Text style={styles.userName} numberOfLines={1}>
                    {currentUser.full_name}
                  </Text>
                  <Text style={styles.userRole} numberOfLines={1}>
                    {ROLE_LABELS_BN[currentUser.role]} • {wingLabel}
                  </Text>
                  <Text style={styles.userUnit} numberOfLines={1}>
                    📍 {currentUser.unit_name_bn || currentUser.district_name_bn || 'বাংলাদেশ'}
                  </Text>
                </View>
              </View>
              <TouchableOpacity style={styles.closeBtn} onPress={onClose}>
                <Text style={{ color: '#fff', fontWeight: '900', fontSize: 13 }}>✕</Text>
              </TouchableOpacity>
            </View>

            {/* Quick Stats Strip */}
            <View style={styles.statsRow}>
              <TouchableOpacity
                style={styles.statChip}
                onPress={() => trigger({ type: 'TAB', tab: 'profile' })}
              >
                <Text style={styles.statVal} numberOfLines={1}>
                  🏅 {currentUser.loyalty_points}
                </Text>
                <Text style={styles.statLbl} numberOfLines={1}>
                  পয়েন্ট
                </Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.statChip}
                onPress={() => trigger({ type: 'OPEN_MESSENGER_INBOX' })}
              >
                <Text style={styles.statVal} numberOfLines={1}>
                  💬 {unreadMsgCount}
                </Text>
                <Text style={styles.statLbl} numberOfLines={1}>
                  অপঠিত মেসেজ
                </Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.statChip}
                onPress={() => trigger({ type: 'OPEN_NOTIFICATIONS' })}
              >
                <Text style={styles.statVal} numberOfLines={1}>
                  🔔 {unreadNotiCount}
                </Text>
                <Text style={styles.statLbl} numberOfLines={1}>
                  নোটিফিকেশন
                </Text>
              </TouchableOpacity>
            </View>
          </View>

          <ScrollView contentContainerStyle={{ padding: 12, paddingBottom: 32, gap: 4 }}>
            {/* 1. Core Party & Feed */}
            <Text style={styles.sectionTitle}>⛵ দলীয় মূল মেনু</Text>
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

            {/* 1B. Everyday Citizen & Organizational Services (v1.0) */}
            <Text style={styles.sectionTitle}>🌟 সবার প্রতিদিনের সেবা ও সুবিধা</Text>
            {renderItem('🏛️', 'এলাকার পূর্ণ কমিটি ও জরুরি নম্বর', () =>
              trigger({ type: 'COMMUNITY', subTab: 'directory' })
            )}
            {renderItem('📋', 'সরকারি ও নাগরিক সেবা গাইড', () =>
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
            {renderItem('🤝', 'মানবিক ত্রাণ ও চাকরি/প্রবাসী ডেস্ক', () =>
              trigger({ type: 'COMMUNITY', subTab: 'aid_jobs' })
            )}
            {renderItem(
              '🏆',
              'সেরা কর্মী, সনদ, রেফারেল ও শুভেচ্ছা',
              () => trigger({ type: 'COMMUNITY', subTab: 'leaderboard' }),
              'টপ ১০',
              '#d97706'
            )}

            {/* 2. Communication & Calls */}
            <Text style={styles.sectionTitle}>💬 যোগাযোগ, মেসেঞ্জার ও কল</Text>
            {renderItem(
              '💬',
              'মেসেঞ্জার ইনবক্স ও চ্যাট',
              () => trigger({ type: 'OPEN_MESSENGER_INBOX' }),
              unreadMsgCount > 0 ? unreadMsgCount : undefined,
              '#e11d48'
            )}
            {renderItem(
              '📞',
              'সরাসরি ভয়েস কল ও কল হিস্ট্রি',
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

            {/* 3. Field & Election */}
            <Text style={styles.sectionTitle}>🗳️ মাঠ ও নির্বাচনি অপারেশন</Text>
            {permissions.can_submit_field_report &&
              renderItem('📍', 'GPS উঠান বৈঠক ও ফিল্ড রিপোর্ট', () =>
                trigger({ type: 'HOME_SUB', subTab: 'report' })
              )}
            {permissions.can_generate_voter_slip &&
              renderItem('🎫', 'ভোটার স্লিপ ও কেন্দ্র খুঁজুন', () =>
                trigger({ type: 'HOME_SUB', subTab: 'voter' })
              )}
            {renderItem('🏠', 'ভোটকেন্দ্র ও পরিবার টার্নআউট', () =>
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

            {/* 4. Support, Welfare & Campaign */}
            <Text style={styles.sectionTitle}>🛡️ সহায়তা, কল্যাণ ও প্রচারণা</Text>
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

            {/* 5. 1-Tap Real Emergency Hotlines */}
            <Text style={styles.sectionTitle}>☎️ জরুরি হটলাইন (১ চাপে কল)</Text>
            {renderItem(
              '📞',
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

            {/* 6. Profile, Security & Account */}
            <Text style={styles.sectionTitle}>🔐 প্রোফাইল ও নিরাপত্তা</Text>
            {renderItem(
              '🔠',
              largeTextMode ? 'বড় অক্ষর মোড (A+) — চালু আছে' : 'বড় অক্ষর মোড (A+) চালু করুন',
              () => trigger({ type: 'TOGGLE_LARGE_TEXT' }),
              largeTextMode ? 'ON' : 'A+',
              largeTextMode ? '#10b981' : '#334155'
            )}
            {renderItem('🪪', 'আমার আইডি, ছবি ও পয়েন্ট লগ', () =>
              trigger({ type: 'TAB', tab: 'profile' })
            )}
            {renderItem(
              '🧮',
              'ক্যালকুলেটর ছদ্মবেশ লক চালু',
              () => trigger({ type: 'DISGUISE_LOCK' }),
              'গোপন',
              '#475569'
            )}
            {renderItem(
              '🔄',
              'সার্ভার সিঙ্ক ও আপডেট',
              () => trigger({ type: 'SYNC_NOW' }),
              offlinePendingCount > 0 ? `${offlinePendingCount} কিউ` : undefined,
              '#d97706'
            )}

            <TouchableOpacity
              style={styles.logoutBtn}
              onPress={() => trigger({ type: 'LOGOUT' })}
            >
              <Text style={styles.logoutBtnText}>🚪 একাউন্ট থেকে লগআউট করুন</Text>
            </TouchableOpacity>

            <Text style={styles.versionFooter}>
              বাংলাদেশ আওয়ামী লীগ কর্মী অ্যাপ • v1.0.0 • জয় বাংলা
            </Text>
          </ScrollView>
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
    backgroundColor: 'rgba(2, 6, 23, 0.72)',
  },
  drawerPanel: {
    width: DRAWER_WIDTH,
    height: '100%',
    backgroundColor: '#0b1224',
    borderRightWidth: 1.5,
    borderRightColor: '#10b98144',
    shadowColor: '#000',
    shadowOpacity: 0.5,
    shadowRadius: 16,
    elevation: 18,
  },
  backdropDismiss: {
    flex: 1,
  },
  profileHeader: {
    backgroundColor: '#052e16',
    paddingTop: 18,
    paddingHorizontal: 14,
    paddingBottom: 14,
    borderBottomWidth: 1.5,
    borderBottomColor: '#10b98155',
  },
  avatar: {
    width: 48,
    height: 48,
    borderRadius: 24,
    borderWidth: 2,
    borderColor: '#34d399',
  },
  avatarFallback: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: '#006A4E',
    borderWidth: 2,
    borderColor: '#DC143C',
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarFallbackText: { fontSize: 22, color: '#fff' },
  userName: { color: '#fff', fontSize: 14, fontWeight: '900' },
  userRole: { color: '#34d399', fontSize: 10.5, fontWeight: '800', marginTop: 1 },
  userUnit: { color: '#cbd5e1', fontSize: 10, marginTop: 1 },
  closeBtn: {
    width: 30,
    height: 30,
    borderRadius: 15,
    backgroundColor: 'rgba(0,0,0,0.35)',
    alignItems: 'center',
    justifyContent: 'center',
    marginLeft: 6,
  },
  statsRow: {
    flexDirection: 'row',
    gap: 6,
    marginTop: 12,
  },
  statChip: {
    flex: 1,
    backgroundColor: 'rgba(2, 6, 23, 0.55)',
    borderWidth: 1,
    borderColor: '#10b98133',
    borderRadius: 12,
    paddingVertical: 6,
    paddingHorizontal: 6,
    alignItems: 'center',
  },
  statVal: { color: '#fff', fontSize: 12, fontWeight: '900' },
  statLbl: { color: '#a7f3d0', fontSize: 9, fontWeight: '700', marginTop: 1 },
  sectionTitle: {
    color: '#94a3b8',
    fontSize: 10.5,
    fontWeight: '900',
    marginTop: 12,
    marginBottom: 4,
    paddingHorizontal: 6,
    letterSpacing: 0.3,
  },
  menuItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingVertical: 10,
    paddingHorizontal: 10,
    borderRadius: 12,
    backgroundColor: '#0f172a',
    borderWidth: 1,
    borderColor: '#1e293b',
    marginBottom: 4,
  },
  menuIcon: { fontSize: 16, width: 22, textAlign: 'center' },
  menuLabel: { flex: 1, color: '#f1f5f9', fontSize: 12, fontWeight: '800' },
  badgePill: {
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: 99,
  },
  badgeText: { color: '#fff', fontSize: 9.5, fontWeight: '900' },
  logoutBtn: {
    marginTop: 14,
    backgroundColor: '#4c0519',
    borderWidth: 1,
    borderColor: '#e11d4866',
    borderRadius: 12,
    paddingVertical: 11,
    alignItems: 'center',
  },
  logoutBtnText: { color: '#fda4af', fontSize: 12, fontWeight: '900' },
  versionFooter: {
    color: '#64748b',
    fontSize: 10,
    textAlign: 'center',
    marginTop: 14,
    fontWeight: '700',
  },
});
