import React, { useState } from 'react';
import {
  StyleSheet,
  Text,
  View,
  TouchableOpacity,
  ScrollView,
  TextInput,
  Alert,
} from 'react-native';
import { CadreUser, RolePermissions } from '@kormi/shared-types';
import {
  getApiBase,
  PERMISSION_LABELS_BN,
  ROLE_LABELS_BN,
  setApiBase,
} from '../config/api';

interface ProfileScreenProps {
  currentUser: CadreUser;
  permissions: RolePermissions;
  onRefreshPermissions: () => Promise<void>;
  onLogout: () => void;
}

export const ProfileScreen: React.FC<ProfileScreenProps> = ({
  currentUser,
  permissions,
  onRefreshPermissions,
  onLogout,
}) => {
  const [serverInput, setServerInput] = useState(getApiBase());
  const [syncing, setSyncing] = useState(false);

  const handleSyncServer = async () => {
    setApiBase(serverInput);
    setSyncing(true);
    try {
      await onRefreshPermissions();
      Alert.alert(
        'সিঙ্ক সম্পন্ন ✓',
        'অ্যাডমিন ড্যাশবোর্ড থেকে সর্বশেষ রোল পারমিশন এবং অ্যাপ সেটিংস আপডেট করা হয়েছে!'
      );
    } finally {
      setSyncing(false);
    }
  };

  return (
    <ScrollView style={styles.container} contentContainerStyle={{ padding: 16, gap: 14, paddingBottom: 40 }}>
      {/* Digital Smart ID Card */}
      <View style={styles.idCard}>
        <View style={styles.idTopRow}>
          <Text style={styles.idBrand}>কর্মীশক্তি ডিজিটাল স্মার্ট আইডি</Text>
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

        <Text style={styles.name}>{currentUser.full_name}</Text>
        <Text style={styles.role}>{ROLE_LABELS_BN[currentUser.role]} • {currentUser.designation_bn}</Text>
        <Text style={styles.unit}>
          📍 {[currentUser.village_name_bn, currentUser.union_name_bn, currentUser.upazila_name_bn, currentUser.district_name_bn]
            .filter(Boolean)
            .join(', ') || currentUser.unit_name_bn}
        </Text>

        <View style={styles.qrFooter}>
          <View>
            <Text style={styles.metaLabel}>মোবাইল: {currentUser.phone}</Text>
            <Text style={styles.metaLabel}>লয়্যালটি স্কোর: {currentUser.loyalty_points} পয়েন্ট</Text>
            <Text style={styles.qrToken}>{currentUser.qr_code_token || 'QR-KS-VERIFIED'}</Text>
          </View>
          <View style={styles.qrBox}>
            <Text style={styles.qrBoxText}>QR{'\n'}ID</Text>
          </View>
        </View>
      </View>

      {/* Approval & Verification Audit Trail Card */}
      <View style={[styles.card, { borderColor: '#10b98144' }]}>
        <Text style={styles.cardTitle}>✅ অনুমোদন ও ভেরিফিকেশন বিবরণ (Audit Trail)</Text>
        <Text style={styles.cardSub}>কে এবং কখন এই আইডিটি অনুমোদন করেছেন তার বিস্তারিত রেকর্ড</Text>
        <View style={{ marginTop: 10, gap: 4 }}>
          <Text style={styles.permLabel}>
            অনুমোদনকারী নেতা/অ্যাডমিন: <Text style={{ color: '#34d399', fontWeight: '900' }}>{currentUser.approved_by_name || 'কেন্দ্রীয় অ্যাডমিনিস্ট্রেশন'}</Text>
          </Text>
          <Text style={styles.permLabel}>
            পদবি ও ইউনিট: <Text style={{ color: '#e2e8f0' }}>{currentUser.approved_by_role || 'হাই-কমান্ড'} • {currentUser.approved_by_unit || 'কেন্দ্রীয় কার্যালয়'}</Text>
          </Text>
          <Text style={styles.permLabel}>
            অনুমোদনের তারিখ: <Text style={{ color: '#38bdf8' }}>{currentUser.approved_at || currentUser.joined_at || 'যাচাইকৃত'}</Text>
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
          const allowed = permissions[item.key];
          return (
            <View key={item.key} style={styles.permRow}>
              <Text style={styles.permLabel}>{item.label}</Text>
              <Text style={[styles.permBadge, allowed ? styles.permOn : styles.permOff]}>
                {allowed ? '✓ অনুমোদিত' : '✕ বন্ধ'}
              </Text>
            </View>
          );
        })}
      </View>

      {/* Server Connection Config (for physical Android phone over Wi-Fi) */}
      <View style={styles.card}>
        <Text style={styles.cardTitle}>⚙️ কেন্দ্রীয় সার্ভার কানেকশন URL</Text>
        <Text style={styles.cardSub}>
          অ্যান্ড্রয়েড ফোনে লাইভ অ্যাডমিন ড্যাশবোর্ডের সাথে কানেক্ট করতে সার্ভার IP দিন
        </Text>
        <TextInput
          style={styles.input}
          value={serverInput}
          onChangeText={setServerInput}
          placeholder="http://192.168.0.100:4000/api"
          placeholderTextColor="#64748b"
        />
        <TouchableOpacity style={styles.saveServerBtn} onPress={handleSyncServer}>
          <Text style={styles.saveServerText}>সার্ভার সেভ ও পারমিশন সিঙ্ক করুন</Text>
        </TouchableOpacity>
      </View>

      {/* Logout Button */}
      <TouchableOpacity style={styles.logoutBtn} onPress={onLogout}>
        <Text style={styles.logoutText}>লগআউট করুন (অন্য একাউন্টে ঢুকুন)</Text>
      </TouchableOpacity>
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#080d1a' },
  idCard: {
    backgroundColor: '#064e3b',
    borderRadius: 24,
    padding: 18,
    borderWidth: 1,
    borderColor: '#10b981',
  },
  idTopRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  idBrand: { color: '#a7f3d0', fontSize: 11, fontWeight: '900' },
  providerBadge: { backgroundColor: '#022c22', paddingHorizontal: 8, paddingVertical: 3, borderRadius: 8 },
  providerText: { color: '#34d399', fontSize: 10, fontWeight: '800' },
  name: { color: '#fff', fontSize: 20, fontWeight: '900', marginTop: 10 },
  role: { color: '#a7f3d0', fontSize: 12, fontWeight: '700', marginTop: 2 },
  unit: { color: '#ecfdf5', fontSize: 11, marginTop: 6 },
  qrFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 14,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: '#10b98144',
  },
  metaLabel: { color: '#d1fae5', fontSize: 11, marginBottom: 2 },
  qrToken: { color: '#fbbf24', fontSize: 11, fontWeight: '800', marginTop: 4 },
  qrBox: {
    width: 54,
    height: 54,
    borderRadius: 12,
    backgroundColor: '#ffffff',
    alignItems: 'center',
    justifyContent: 'center',
  },
  qrBoxText: { color: '#022c22', fontWeight: '900', fontSize: 12, textAlign: 'center' },
  card: {
    backgroundColor: '#0f172a',
    borderRadius: 20,
    padding: 16,
    borderWidth: 1,
    borderColor: '#1e293b',
  },
  cardTitle: { color: '#fff', fontSize: 13, fontWeight: '900' },
  cardSub: { color: '#94a3b8', fontSize: 10, marginTop: 2 },
  refreshBtn: { backgroundColor: '#10b98122', borderWidth: 1, borderColor: '#10b981', paddingHorizontal: 10, paddingVertical: 6, borderRadius: 10 },
  refreshText: { color: '#34d399', fontSize: 11, fontWeight: '800' },
  permRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: '#1e293b',
  },
  permLabel: { color: '#cbd5e1', fontSize: 12, fontWeight: '600', flex: 1 },
  permBadge: { fontSize: 10, fontWeight: '900', paddingHorizontal: 8, paddingVertical: 3, borderRadius: 8 },
  permOn: { backgroundColor: '#10b98122', color: '#34d399' },
  permOff: { backgroundColor: '#334155', color: '#94a3b8' },
  input: {
    backgroundColor: '#080d1a',
    borderWidth: 1,
    borderColor: '#1e293b',
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 10,
    color: '#fff',
    fontSize: 12,
    marginTop: 10,
  },
  saveServerBtn: {
    backgroundColor: '#0e7490',
    paddingVertical: 11,
    borderRadius: 12,
    alignItems: 'center',
    marginTop: 10,
  },
  saveServerText: { color: '#fff', fontWeight: '800', fontSize: 12 },
  logoutBtn: {
    backgroundColor: '#1e293b',
    borderWidth: 1,
    borderColor: '#e11d4866',
    paddingVertical: 14,
    borderRadius: 14,
    alignItems: 'center',
  },
  logoutText: { color: '#fda4af', fontWeight: '900', fontSize: 13 },
});
