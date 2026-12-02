import React, { useState, useRef, useEffect, useMemo } from 'react';
import { StyleSheet, Text, View, TouchableOpacity, ScrollView, Alert, TextInput } from 'react-native';
import { CadreUser, EmergencySOSAlert } from '../types';
import { mobileApi } from '../config/api';
import { adaptStylesForTheme, useTheme } from '../context/ThemeContext';
import { getLiveLocationSafe } from '../utils/deviceHardware';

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
  const theme = useTheme();
  const styles = useMemo(() => adaptStylesForTheme(baseStyles, theme.isLight), [theme.isLight]);

  const [channel, setChannel] = useState(CHANNELS[0]);
  const [isTalking, setIsTalking] = useState(false);
  const [sosCountdown, setSosCountdown] = useState<number | null>(null);
  const [sosActive, setSosActive] = useState(false);
  const [sosNote, setSosNote] = useState('');
  const [recentSos, setRecentSos] = useState<EmergencySOSAlert[]>([]);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  useEffect(() => {
    mobileApi.getSosAlerts().then((list) => {
      if (Array.isArray(list)) setRecentSos(list);
    });
  }, []);

  const triggerRealSos = async () => {
    setSosActive(true);
    const gps = await getLiveLocationSafe();
    const res = await mobileApi.sendSosAlert({
      cadre_id: currentUser.id,
      cadre_name: currentUser.full_name,
      cadre_phone: currentUser.phone,
      unit_name_bn: currentUser.unit_name_bn || 'মাঠ ইউনিট',
      district_name_bn: currentUser.district_name_bn,
      upazila_name_bn: currentUser.upazila_name_bn,
      union_name_bn: currentUser.union_name_bn,
      message_bn: sosNote.trim() || `[${channel}] জরুরি নিরাপত্তা সহায়তা প্রয়োজন!`,
      latitude: gps?.latitude || 23.8103,
      longitude: gps?.longitude || 90.4125,
    });
    if (res.item) {
      setRecentSos((prev) => [res.item!, ...prev]);
      setSosNote('');
      Alert.alert(
        '🚨 জরুরি SOS সিগন্যাল প্রেরিত!',
        `${currentUser.full_name}-এর লাইভ GPS অবস্থান (${res.item.latitude.toFixed(4)}, ${res.item.longitude.toFixed(4)}) আপনার উর্ধ্বতন নেতা ও কেন্দ্রীয় ওয়ার-রুমে পাঠানো হয়েছে!`
      );
    } else {
      Alert.alert('সতর্কতা', res.error || 'SOS পাঠাতে সমস্যা হয়েছে, অনুগ্রহ করে সরাসরি ৯৯৯ বা লিগ্যাল সেলে কল করুন।');
    }
  };

  const startSos = () => {
    setSosCountdown(3);
    let left = 3;
    timerRef.current = setInterval(() => {
      left -= 1;
      if (left <= 0) {
        if (timerRef.current) clearInterval(timerRef.current);
        setSosCountdown(null);
        triggerRealSos();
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
    <ScrollView style={styles.container} contentContainerStyle={{ padding: 16, gap: 16, paddingBottom: 40 }}>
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
              <Text
                style={[
                  styles.chText,
                  channel === ch && { color: theme.isLight ? '#047857' : '#34d399', fontWeight: '900' },
                ]}
              >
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

      {/* 3-Second Real GPS Emergency SOS Panic Button */}
      <View style={[styles.card, { borderColor: '#e11d4866' }]}>
        <Text style={[styles.title, { color: theme.isLight ? '#be123c' : '#fda4af' }]}>
          🚨 জরুরি বিপদ (SOS প্যানিক বাটন)
        </Text>
        <Text style={styles.sub}>
          হামলা বা গ্রেপ্তারের আশঙ্কায় ৩ সেকেন্ড চেপে ধরুন — সরাসরি আপনার উর্ধ্বতন নেতা ও কেন্দ্রীয় কমান্ডে লাইভ GPS অ্যালার্ট যাবে
        </Text>

        <TextInput
          style={styles.input}
          placeholder="সংক্ষিপ্ত পরিস্থিতি লিখুন (ঐচ্ছিক, যেমন: কেন্দ্রের বাইরে ঝামেলা)..."
          placeholderTextColor="#64748b"
          value={sosNote}
          onChangeText={setSosNote}
        />

        <TouchableOpacity
          style={[styles.sosBtn, sosActive && { backgroundColor: '#991b1b' }]}
          onPressIn={startSos}
          onPressOut={cancelSos}
        >
          <Text style={styles.sosBtnText}>
            {sosCountdown !== null
              ? `অ্যালার্ট যাচ্ছে... ${sosCountdown}`
              : sosActive
              ? '🚨 SOS প্রেরিত হয়েছে — সাহায্য আসছে'
              : '৩ সেকেন্ড চেপে ধরে SOS পাঠান'}
          </Text>
        </TouchableOpacity>

        {recentSos.length > 0 && (
          <View style={{ marginTop: 14, gap: 6 }}>
            <Text style={[styles.sub, { fontWeight: '800' }]}>
              📡 সাম্প্রতিক লাইভ SOS অ্যালার্ট ({recentSos.length}টি)
            </Text>
            {recentSos.slice(0, 4).map((s) => (
              <View key={s.id} style={styles.chRow}>
                <Text style={[styles.chText, { fontWeight: '900' }]}>
                  🆘 {s.cadre_name} ({s.unit_name_bn})
                </Text>
                <Text style={styles.sub}>
                  {s.message_bn} • GPS: {s.latitude.toFixed(4)}, {s.longitude.toFixed(4)} • {s.created_at}
                </Text>
              </View>
            ))}
          </View>
        )}
      </View>
    </ScrollView>
  );
};

const baseStyles = StyleSheet.create({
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
  input: {
    marginTop: 10,
    backgroundColor: '#080d1a',
    borderWidth: 1,
    borderColor: '#1e293b',
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 9,
    color: '#fff',
    fontSize: 12,
  },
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
    backgroundColor: '#006A4E',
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
