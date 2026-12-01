import React, { useState, useRef } from 'react';
import { StyleSheet, Text, View, TouchableOpacity, ScrollView, Alert } from 'react-native';
import { CadreUser } from '@kormi/shared-types';

interface WalkieTalkieScreenProps {
  currentUser: CadreUser;
}

const CHANNELS = [
  'CH-1: ইউনিয়ন/ওয়ার্ড ট্যাকটিকাল',
  'CH-2: উপজেলা জরুরি কমান্ড',
  'CH-3: ভোটকেন্দ্র বুথ প্রতিরক্ষা',
  'CH-4: কেন্দ্রীয় হাই-কমান্ড অ্যালার্ট',
];

export const WalkieTalkieScreen: React.FC<WalkieTalkieScreenProps> = ({ currentUser }) => {
  const [channel, setChannel] = useState(CHANNELS[0]);
  const [isTalking, setIsTalking] = useState(false);
  const [sosCountdown, setSosCountdown] = useState<number | null>(null);
  const [sosActive, setSosActive] = useState(false);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const startSos = () => {
    setSosCountdown(3);
    let left = 3;
    timerRef.current = setInterval(() => {
      left -= 1;
      if (left <= 0) {
        if (timerRef.current) clearInterval(timerRef.current);
        setSosCountdown(null);
        setSosActive(true);
        Alert.alert(
          '🚨 জরুরি SOS সিগন্যাল প্রেরিত!',
          `${currentUser.full_name}-এর লাইভ GPS অবস্থান (${currentUser.unit_name_bn || 'মাঠ ইউনিট'}) কেন্দ্রীয় ওয়ার-রুম ও লিগ্যাল সেলে পাঠানো হয়েছে।`
        );
      } else {
        setSosCountdown(left);
      }
    }, 1000);
  };

  const cancelSos = () => {
    if (timerRef.current) clearInterval(timerRef.current);
    setSosCountdown(null);
  };

  return (
    <ScrollView style={styles.container} contentContainerStyle={{ padding: 16, gap: 16 }}>
      <View style={styles.card}>
        <Text style={styles.title}>📻 ট্যাকটিকাল ওয়াকি-টকি (PTT)</Text>
        <Text style={styles.sub}>চ্যানেল নির্বাচন করে নিচের বাটনে চাপ দিয়ে সরাসরি কথা বলুন</Text>

        <View style={{ gap: 6, marginVertical: 12 }}>
          {CHANNELS.map((ch) => (
            <TouchableOpacity
              key={ch}
              style={[styles.chRow, channel === ch && styles.chRowActive]}
              onPress={() => setChannel(ch)}
            >
              <Text style={[styles.chText, channel === ch && { color: '#34d399', fontWeight: '900' }]}>
                {channel === ch ? '🟢 ' : '⚪ '}
                {ch}
              </Text>
            </TouchableOpacity>
          ))}
        </View>

        <TouchableOpacity
          style={[styles.pttCircle, isTalking && styles.pttCircleActive]}
          onPressIn={() => setIsTalking(true)}
          onPressOut={() => setIsTalking(false)}
          activeOpacity={0.85}
        >
          <Text style={styles.pttIcon}>{isTalking ? '🔊' : '🎙️'}</Text>
          <Text style={styles.pttLabel}>
            {isTalking ? 'লাইভ সম্প্রচার চলছে...' : 'চেপে ধরে কথা বলুন (PTT)'}
          </Text>
        </TouchableOpacity>
      </View>

      {/* 3-Second Emergency SOS Panic Button */}
      <View style={[styles.card, { borderColor: '#e11d4866' }]}>
        <Text style={[styles.title, { color: '#fda4af' }]}>🚨 জরুরি বিপদ (SOS প্যানিক বাটন)</Text>
        <Text style={styles.sub}>
          হামলা বা গ্রেপ্তারের আশঙ্কায় ৩ সেকেন্ড চেপে ধরুন — সরাসরি কেন্দ্রীয় কমান্ড ও আইন সেলে GPS অ্যালার্ট যাবে
        </Text>

        <TouchableOpacity
          style={[styles.sosBtn, sosActive && { backgroundColor: '#991b1b' }]}
          onPressIn={startSos}
          onPressOut={cancelSos}
        >
          <Text style={styles.sosBtnText}>
            {sosCountdown !== null
              ? `অ্যালার্ট যাচ্ছে... ${sosCountdown}`
              : sosActive
              ? '🚨 SOS সক্রিয় — সাহায্য আসছে'
              : '৩ সেকেন্ড চেপে ধরে SOS পাঠান'}
          </Text>
        </TouchableOpacity>
      </View>
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#080d1a' },
  card: {
    backgroundColor: '#0f172a',
    borderRadius: 22,
    padding: 16,
    borderWidth: 1,
    borderColor: '#1e293b',
  },
  title: { color: '#fff', fontSize: 15, fontWeight: '900' },
  sub: { color: '#94a3b8', fontSize: 11, marginTop: 4, lineHeight: 16 },
  chRow: {
    padding: 10,
    borderRadius: 12,
    backgroundColor: '#080d1a',
    borderWidth: 1,
    borderColor: '#1e293b',
  },
  chRowActive: { borderColor: '#10b981', backgroundColor: '#10b98118' },
  chText: { color: '#cbd5e1', fontSize: 12, fontWeight: '700' },
  pttCircle: {
    alignSelf: 'center',
    width: 170,
    height: 170,
    borderRadius: 85,
    backgroundColor: '#064e3b',
    borderWidth: 4,
    borderColor: '#10b981',
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 8,
  },
  pttCircleActive: { backgroundColor: '#10b981', borderColor: '#a7f3d0' },
  pttIcon: { fontSize: 40 },
  pttLabel: { color: '#fff', fontSize: 11, fontWeight: '900', textAlign: 'center', marginTop: 6, paddingHorizontal: 12 },
  sosBtn: {
    marginTop: 14,
    backgroundColor: '#e11d48',
    paddingVertical: 16,
    borderRadius: 16,
    alignItems: 'center',
  },
  sosBtnText: { color: '#fff', fontWeight: '900', fontSize: 14 },
});
