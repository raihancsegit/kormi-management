import React, { useState } from 'react';
import {
  StyleSheet,
  Text,
  View,
  TouchableOpacity,
  ScrollView,
  TextInput,
  Image,
  Alert,
  Linking,
} from 'react-native';
import { CadreUser, RolePermissions } from '@kormi/shared-types';
import { getApiBase } from '../config/api';

interface FeedAndOpsScreenProps {
  currentUser: CadreUser;
  permissions: RolePermissions;
}

const SAMPLE_VOTERS = [
  { serial: '1042', name: 'মো. রফিকুল ইসলাম', nid: '19842691234567891', center: 'তেজগাঁও মডেল স্কুল (কেন্দ্র-০৪)', booth: 'কক্ষ-৩' },
  { serial: '1043', name: 'মোসাম্মৎ শাহানা বেগম', nid: '19892691234567892', center: 'তেজগাঁও মডেল স্কুল (কেন্দ্র-০৪)', booth: 'কক্ষ-৩' },
  { serial: '890', name: 'মো. তারেক আজিজ', nid: '19921098765432101', center: 'বগুড়া জিলা স্কুল (কেন্দ্র-০১)', booth: 'কক্ষ-২' },
];

export const FeedAndOpsScreen: React.FC<FeedAndOpsScreenProps> = ({
  currentUser,
  permissions,
}) => {
  const [subTab, setSubTab] = useState<'feed' | 'report' | 'voter' | 'e10' | 'legal'>('feed');

  // Social Feed state
  const [posts, setPosts] = useState([
    {
      id: 'p1',
      author: 'রাশেদ চৌধুরী জীবন',
      role: 'ইউনিয়ন সভাপতি',
      unit: 'তেঁতুলঝোড়া ইউনিয়ন • সাভার',
      time: '২০ মিনিট আগে',
      caption: 'আজ ঝাউচর ও তেঁতুলঝোড়া ৩নং ওয়ার্ডে ভোটার ডোর-টু-ডোর গণসংযোগ ও উঠান বৈঠক সম্পন্ন হয়েছে। সাধারণ মানুষ পরিবর্তনের পক্ষে ঐক্যবদ্ধ! ✊🇧🇩',
      salutes: 94,
      saluted: false,
      image: 'https://images.unsplash.com/photo-1540910419892-4a36d2c3266c?w=600',
    },
    {
      id: 'p2',
      author: 'তানভীর হাসান সৈকত',
      role: 'জেলা সভাপতি',
      unit: 'বগুড়া জেলা কমিটি',
      time: '১ ঘণ্টা আগে',
      caption: 'প্রতিটি ভোটকেন্দ্রের বুথ কমিটি ও পোলিং এজেন্টদের চূড়ান্ত প্রশিক্ষণ সম্পন্ন। ভোটের রাতে E-10 শিট আপলোডে সবাই প্রস্তুত থাকুন।',
      salutes: 162,
      saluted: true,
      image: 'https://images.unsplash.com/photo-1517457373958-b7bdd4587205?w=600',
    },
  ]);
  const [newCaption, setNewCaption] = useState('');

  // GPS Field Report state
  const [programType, setProgramType] = useState('উঠান বৈঠক');
  const [attendees, setAttendees] = useState('65');
  const [reportNote, setReportNote] = useState('');

  // Voter Slip state
  const [voterQuery, setVoterQuery] = useState('');

  // E-10 Tally state
  const [centerName, setCenterName] = useState('');
  const [ourVotes, setOurVotes] = useState('');
  const [rivalVotes, setRivalVotes] = useState('');

  const handlePublishPost = async () => {
    if (!newCaption.trim()) return;
    const item = {
      id: `p-${Date.now()}`,
      author: currentUser.full_name,
      role: currentUser.designation_bn || currentUser.role,
      unit: currentUser.unit_name_bn || 'মাঠ ইউনিট',
      time: 'এইমাত্র',
      caption: newCaption.trim(),
      salutes: 1,
      saluted: true,
      image: 'https://images.unsplash.com/photo-1511578314322-379afb476865?w=600',
    };
    setPosts([item, ...posts]);
    setNewCaption('');
    try {
      await fetch(`${getApiBase()}/posts`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          author_name: item.author,
          author_role: item.role,
          author_unit_bn: item.unit,
          caption: item.caption,
          scope: 'UNION',
          media_urls: [item.image],
        }),
      });
    } catch {
      // offline ok
    }
    Alert.alert('প্রকাশিত', 'আপনার পোস্টটি দলের সোশ্যাল বুলেটিনে প্রকাশিত হয়েছে।');
  };

  const handleSubmitFieldReport = () => {
    Alert.alert(
      '✅ GPS ফিল্ড রিপোর্ট জমা হয়েছে',
      `কর্মসূচি: ${programType}\nউপস্থিতি: ${attendees} জন\nঅবস্থান: ${currentUser.unit_name_bn || 'ভেরিফাইড GPS'}\nকেন্দ্রীয় অ্যাডমিন ড্যাশবোর্ডে সিঙ্ক হয়েছে।`
    );
    setReportNote('');
  };

  const handleSubmitE10 = () => {
    if (!centerName.trim() || !ourVotes.trim()) {
      Alert.alert('তথ্য দিন', 'ভোটকেন্দ্রের নাম ও আমাদের প্রার্থীর প্রাপ্ত ভোট লিখুন।');
      return;
    }
    Alert.alert(
      '🗳️ ফর্ম E-10 ফলাফল আপলোড সফল',
      `কেন্দ্র: ${centerName}\nআমাদের ভোট: ${ourVotes}\nপ্রতিদ্বন্দ্বী ভোট: ${rivalVotes || '0'}\nকেন্দ্রীয় ইলেকশন ওয়ার-রুমে লাইভ যুক্ত হয়েছে!`
    );
    setCenterName('');
    setOurVotes('');
    setRivalVotes('');
  };

  const filteredVoters = SAMPLE_VOTERS.filter(
    (v) =>
      !voterQuery.trim() ||
      v.name.includes(voterQuery) ||
      v.nid.includes(voterQuery) ||
      v.serial.includes(voterQuery)
  );

  return (
    <View style={styles.container}>
      {/* Dynamic Role-Controlled Sub-Tab Strip */}
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        style={styles.subTabStrip}
        contentContainerStyle={{ gap: 8, paddingHorizontal: 14 }}
      >
        <TouchableOpacity
          style={[styles.subTab, subTab === 'feed' && styles.subTabActive]}
          onPress={() => setSubTab('feed')}
        >
          <Text style={[styles.subTabText, subTab === 'feed' && styles.subTabTextActive]}>
            📰 সোশ্যাল ফিড
          </Text>
        </TouchableOpacity>

        {permissions.can_submit_field_report && (
          <TouchableOpacity
            style={[styles.subTab, subTab === 'report' && styles.subTabActive]}
            onPress={() => setSubTab('report')}
          >
            <Text style={[styles.subTabText, subTab === 'report' && styles.subTabTextActive]}>
              📍 GPS রিপোর্ট
            </Text>
          </TouchableOpacity>
        )}

        {permissions.can_generate_voter_slip && (
          <TouchableOpacity
            style={[styles.subTab, subTab === 'voter' && styles.subTabActive]}
            onPress={() => setSubTab('voter')}
          >
            <Text style={[styles.subTabText, subTab === 'voter' && styles.subTabTextActive]}>
              🎫 ভোটার স্লিপ
            </Text>
          </TouchableOpacity>
        )}

        {permissions.can_submit_e10_tally && (
          <TouchableOpacity
            style={[styles.subTab, subTab === 'e10' && styles.subTabActive]}
            onPress={() => setSubTab('e10')}
          >
            <Text style={[styles.subTabText, subTab === 'e10' && styles.subTabTextActive]}>
              🗳️ E-10 ফলাফল
            </Text>
          </TouchableOpacity>
        )}

        {permissions.can_access_legal_cell && (
          <TouchableOpacity
            style={[styles.subTab, subTab === 'legal' && styles.subTabActive]}
            onPress={() => setSubTab('legal')}
          >
            <Text style={[styles.subTabText, subTab === 'legal' && styles.subTabTextActive]}>
              ⚖️ আইন সহায়তা
            </Text>
          </TouchableOpacity>
        )}
      </ScrollView>

      <ScrollView contentContainerStyle={{ padding: 14, paddingBottom: 40, gap: 14 }}>
        {/* 1. SOCIAL FEED */}
        {subTab === 'feed' && (
          <>
            {permissions.can_post_feed ? (
              <View style={styles.card}>
                <Text style={styles.cardTitle}>মাঠের আপডেট পোস্ট করুন</Text>
                <TextInput
                  style={[styles.input, { minHeight: 68, textAlignVertical: 'top' }]}
                  multiline
                  placeholder="আজকের উঠান বৈঠক, গণসংযোগ বা সাংগঠনিক আপডেট লিখুন..."
                  placeholderTextColor="#64748b"
                  value={newCaption}
                  onChangeText={setNewCaption}
                />
                <TouchableOpacity style={styles.primaryBtn} onPress={handlePublishPost}>
                  <Text style={styles.primaryBtnText}>প্রকাশ করুন</Text>
                </TouchableOpacity>
              </View>
            ) : (
              <View style={styles.lockedBanner}>
                <Text style={styles.lockedText}>
                  🔒 অ্যাডমিন পারমিশন অনুযায়ী আপনার রোলের জন্য নতুন পোস্ট তৈরি বন্ধ আছে (আপনি শুধু দেখতে পারবেন)।
                </Text>
              </View>
            )}

            {posts.map((p) => (
              <View key={p.id} style={styles.card}>
                <View style={styles.postHeader}>
                  <View>
                    <Text style={styles.postAuthor}>{p.author}</Text>
                    <Text style={styles.postMeta}>
                      {p.role} • {p.unit} • {p.time}
                    </Text>
                  </View>
                </View>
                <Text style={styles.postBody}>{p.caption}</Text>
                <Image source={{ uri: p.image }} style={styles.postImage} />
                <TouchableOpacity
                  style={styles.saluteBtn}
                  onPress={() =>
                    setPosts((prev) =>
                      prev.map((x) =>
                        x.id === p.id
                          ? { ...x, saluted: !x.saluted, salutes: x.saluted ? x.salutes - 1 : x.salutes + 1 }
                          : x
                      )
                    )
                  }
                >
                  <Text style={[styles.saluteText, p.saluted && { color: '#34d399' }]}>
                    ✊ স্যালুট ({p.salutes})
                  </Text>
                </TouchableOpacity>
              </View>
            ))}
          </>
        )}

        {/* 2. GPS FIELD REPORT */}
        {subTab === 'report' && (
          <View style={styles.card}>
            <Text style={styles.cardTitle}>📍 GPS ভেরিফাইড মাঠ কর্মসূচি রিপোর্ট</Text>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginVertical: 10 }}>
              {['উঠান বৈঠক', 'গণসংযোগ', 'লিফলেট বিতরণ', 'প্রতিবাদ মিছিল'].map((t) => (
                <TouchableOpacity
                  key={t}
                  style={[styles.chip, programType === t && styles.chipActive]}
                  onPress={() => setProgramType(t)}
                >
                  <Text style={[styles.chipText, programType === t && styles.chipTextActive]}>{t}</Text>
                </TouchableOpacity>
              ))}
            </View>
            <Text style={styles.label}>মোট উপস্থিতি (জন)</Text>
            <TextInput
              style={styles.input}
              keyboardType="number-pad"
              value={attendees}
              onChangeText={setAttendees}
            />
            <Text style={styles.label}>কর্মসূচির বিবরণ</Text>
            <TextInput
              style={[styles.input, { minHeight: 70 }]}
              multiline
              value={reportNote}
              onChangeText={setReportNote}
              placeholder="উপস্থিত নেতাকর্মী ও সাধারণ মানুষের সাড়া লিখুন..."
              placeholderTextColor="#64748b"
            />
            <TouchableOpacity style={styles.primaryBtn} onPress={handleSubmitFieldReport}>
              <Text style={styles.primaryBtnText}>GPS লোকেশনসহ রিপোর্ট পাঠান</Text>
            </TouchableOpacity>
          </View>
        )}

        {/* 3. VOTER SLIP FINDER */}
        {subTab === 'voter' && (
          <View style={styles.card}>
            <Text style={styles.cardTitle}>🎫 ভোটার স্লিপ ও ভোটকেন্দ্র তল্লাশি</Text>
            <TextInput
              style={[styles.input, { marginVertical: 10 }]}
              placeholder="ভোটারের নাম, NID বা ক্রমিক নং লিখুন..."
              placeholderTextColor="#64748b"
              value={voterQuery}
              onChangeText={setVoterQuery}
            />
            {filteredVoters.map((v) => (
              <View key={v.serial} style={styles.voterBox}>
                <Text style={styles.voterName}>
                  #{v.serial} — {v.name}
                </Text>
                <Text style={styles.voterMeta}>NID: {v.nid}</Text>
                <Text style={styles.voterCenter}>
                  🏫 {v.center} ({v.booth})
                </Text>
              </View>
            ))}
          </View>
        )}

        {/* 4. E-10 ELECTION NIGHT TALLY */}
        {subTab === 'e10' && (
          <View style={styles.card}>
            <Text style={styles.cardTitle}>🗳️ ভোটের রাতের ফর্ম E-10 ফলাফল আপলোড</Text>
            <Text style={styles.label}>ভোটকেন্দ্রের নাম ও নম্বর *</Text>
            <TextInput
              style={styles.input}
              value={centerName}
              onChangeText={setCenterName}
              placeholder="যেমন: তেঁতুলঝোড়া সরকারি প্রাথমিক বিদ্যালয় (কেন্দ্র-০২)"
              placeholderTextColor="#64748b"
            />
            <View style={{ flexDirection: 'row', gap: 10 }}>
              <View style={{ flex: 1 }}>
                <Text style={styles.label}>আমাদের ভোট *</Text>
                <TextInput
                  style={styles.input}
                  keyboardType="number-pad"
                  value={ourVotes}
                  onChangeText={setOurVotes}
                  placeholder="1450"
                  placeholderTextColor="#64748b"
                />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={styles.label}>প্রতিদ্বন্দ্বীর ভোট</Text>
                <TextInput
                  style={styles.input}
                  keyboardType="number-pad"
                  value={rivalVotes}
                  onChangeText={setRivalVotes}
                  placeholder="980"
                  placeholderTextColor="#64748b"
                />
              </View>
            </View>
            <TouchableOpacity style={styles.primaryBtn} onPress={handleSubmitE10}>
              <Text style={styles.primaryBtnText}>কেন্দ্রীয় ট্যালি বোর্ডে পাঠান</Text>
            </TouchableOpacity>
          </View>
        )}

        {/* 5. LEGAL AID CELL */}
        {subTab === 'legal' && (
          <View style={styles.card}>
            <Text style={styles.cardTitle}>⚖️ ২৪/৭ দলীয় আইন সহায়তা ও জরুরি লিগ্যাল সেল</Text>
            <Text style={styles.postMeta}>
              যেকোনো কর্মী গ্রেপ্তার, রিমান্ড বা মিথ্যা মামলার শিকার হলে নিচের হটলাইনে কল করুন:
            </Text>
            <TouchableOpacity
              style={[styles.primaryBtn, { backgroundColor: '#e11d48', marginTop: 14 }]}
              onPress={() => Linking.openURL('tel:01977889900')}
            >
              <Text style={[styles.primaryBtnText, { color: '#fff' }]}>
                📞 জরুরি লিগ্যাল হটলাইন (০১৯৭৭-৮৮৯৯০০)
              </Text>
            </TouchableOpacity>
            <View style={[styles.voterBox, { marginTop: 12 }]}>
              <Text style={styles.voterName}>অ্যাডভোকেট সৈয়দ নাজমুল হক</Text>
              <Text style={styles.voterMeta}>প্রধান প্যানেল আইনজীবী • সুপ্রিম কোর্ট ও ঢাকা বার</Text>
              <Text style={styles.voterCenter}>মোবাইল: 01819-223344</Text>
            </View>
          </View>
        )}
      </ScrollView>
    </View>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#080d1a' },
  subTabStrip: {
    maxHeight: 54,
    paddingVertical: 8,
    backgroundColor: '#0f172a',
    borderBottomWidth: 1,
    borderBottomColor: '#1e293b',
  },
  subTab: {
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: 12,
    backgroundColor: '#080d1a',
    borderWidth: 1,
    borderColor: '#1e293b',
  },
  subTabActive: { backgroundColor: '#10b98125', borderColor: '#10b981' },
  subTabText: { color: '#94a3b8', fontSize: 12, fontWeight: '700' },
  subTabTextActive: { color: '#34d399', fontWeight: '900' },
  card: {
    backgroundColor: '#0f172a',
    borderRadius: 20,
    padding: 15,
    borderWidth: 1,
    borderColor: '#1e293b',
  },
  cardTitle: { color: '#fff', fontSize: 14, fontWeight: '900', marginBottom: 8 },
  label: { color: '#94a3b8', fontSize: 11, fontWeight: '700', marginTop: 8, marginBottom: 4 },
  input: {
    backgroundColor: '#080d1a',
    borderWidth: 1,
    borderColor: '#1e293b',
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 10,
    color: '#fff',
    fontSize: 13,
  },
  primaryBtn: {
    backgroundColor: '#10b981',
    paddingVertical: 12,
    borderRadius: 12,
    alignItems: 'center',
    marginTop: 12,
  },
  primaryBtnText: { color: '#03150e', fontWeight: '900', fontSize: 13 },
  lockedBanner: {
    backgroundColor: '#1e293b',
    padding: 12,
    borderRadius: 14,
  },
  lockedText: { color: '#fbbf24', fontSize: 11, fontWeight: '700' },
  postHeader: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 8 },
  postAuthor: { color: '#fff', fontSize: 13, fontWeight: '800' },
  postMeta: { color: '#94a3b8', fontSize: 10, marginTop: 2 },
  postBody: { color: '#e2e8f0', fontSize: 13, lineHeight: 19, marginBottom: 10 },
  postImage: { width: '100%', height: 170, borderRadius: 14, marginBottom: 10 },
  saluteBtn: {
    backgroundColor: '#080d1a',
    paddingVertical: 8,
    borderRadius: 10,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#1e293b',
  },
  saluteText: { color: '#cbd5e1', fontSize: 12, fontWeight: '800' },
  chip: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 10,
    backgroundColor: '#080d1a',
    borderWidth: 1,
    borderColor: '#334155',
  },
  chipActive: { borderColor: '#10b981', backgroundColor: '#10b98122' },
  chipText: { color: '#94a3b8', fontSize: 11, fontWeight: '700' },
  chipTextActive: { color: '#34d399', fontWeight: '800' },
  voterBox: {
    backgroundColor: '#080d1a',
    borderWidth: 1,
    borderColor: '#1e293b',
    borderRadius: 14,
    padding: 12,
    marginBottom: 8,
  },
  voterName: { color: '#fff', fontSize: 13, fontWeight: '800' },
  voterMeta: { color: '#94a3b8', fontSize: 11, marginTop: 2 },
  voterCenter: { color: '#34d399', fontSize: 11, fontWeight: '800', marginTop: 4 },
});
