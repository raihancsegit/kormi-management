import React, { useState, useEffect } from 'react';
import {
  Modal,
  View,
  Text,
  TouchableOpacity,
  ScrollView,
  SafeAreaView,
  Linking,
  Share,
} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { CadreUser } from '../types';
import { mobileApi, ROLE_LABELS_BN, ROLE_RANK } from '../config/api';

const OFFLINE_CONTACTS_KEY = '@kormi_offline_emergency_contacts_v1';

interface EmergencyContact {
  id: string;
  name: string;
  role_bn: string;
  phone: string;
  unit_bn: string;
  kind: 'LEADER' | 'LAWYER';
}

const DEFAULT_PANEL_LAWYERS: EmergencyContact[] = [
  {
    id: 'law-1',
    name: 'অ্যাড. সাইফুল ইসলাম ভূঁইয়া',
    role_bn: 'প্রধান প্যানেল আইনজীবী • সুপ্রিম কোর্ট ও ঢাকা বার',
    phone: '01819223344',
    unit_bn: 'কেন্দ্রীয় লিগ্যাল সেল',
    kind: 'LAWYER',
  },
  {
    id: 'law-2',
    name: 'অ্যাড. ফারহানা ইয়াসমিন',
    role_bn: 'জামিন ও মানবাধিকার সেল সমন্বয়ক',
    phone: '01711889900',
    unit_bn: 'কেন্দ্রীয় লিগ্যাল সেল',
    kind: 'LAWYER',
  },
];

const SIX_POINTS_BN = [
  {
    no: '১ম দফা',
    title: 'যুক্তরাষ্ট্রীয় ও সংসদীয় সরকার',
    desc: '১৯৪০ সালের লাহোর প্রস্তাবের ভিত্তিতে পাকিস্তান হবে একটি ফেডারেশন বা যুক্তরাষ্ট্র; সার্বজনীন প্রাপ্তবয়স্ক ভোটাধিকারের ভিত্তিতে নির্বাচিত সংসদীয় সরকার থাকবে।',
  },
  {
    no: '২য় দফা',
    title: 'কেন্দ্রীয় সরকারের ক্ষমতা',
    desc: 'কেন্দ্রীয় সরকারের হাতে কেবল প্রতিরক্ষা ও পররাষ্ট্র বিষয় থাকবে; অবশিষ্ট সকল ক্ষমতা অঙ্গরাজ্যগুলোর হাতে থাকবে।',
  },
  {
    no: '৩য় দফা',
    title: 'পৃথক মুদ্রা বা অর্থব্যবস্থা',
    desc: 'পূর্ব ও পশ্চিম পাকিস্তানের জন্য দুটি পৃথক ও সহজে বিনিময়যোগ্য মুদ্রা থাকবে, অথবা এক মুদ্রা থাকলে পূর্ব বাংলা থেকে মূলধন পাচার রোধে কার্যকর সাংবিধানিক ব্যবস্থা থাকবে।',
  },
  {
    no: '৪র্থ দফা',
    title: 'কর ও রাজস্বের অধিকার',
    desc: 'সকল প্রকার কর ও শুল্ক ধার্য ও আদায়ের ক্ষমতা অঙ্গরাজ্য সরকারের হাতে থাকবে; কেন্দ্রীয় সরকারের ব্যয়ের জন্য নির্ধারিত অংশ দেওয়া হবে।',
  },
  {
    no: '৫ম দফা',
    title: 'বৈদেশিক বাণিজ্য ও মুদ্রা',
    desc: 'অঙ্গরাজ্যগুলোর অর্জিত বৈদেশিক মুদ্রা নিজ নিজ এখতিয়ারে থাকবে এবং বিদেশের সাথে বাণিজ্য চুক্তি করার সাংবিধানিক ক্ষমতা থাকবে।',
  },
  {
    no: '৬ষ্ঠ দফা',
    title: 'আঞ্চলিক প্রতিরক্ষা বাহিনী',
    desc: 'পূর্ব বাংলার নিরাপত্তা ও প্রতিরক্ষার জন্য নিজস্ব আধাসামরিক বাহিনী বা মিলিশিয়া গঠন করার ক্ষমতা থাকবে।',
  },
];

const HISTORIC_DATES_BN = [
  { date: '২১ ফেব্রুয়ারি ১৯৫২', title: 'মহান ভাষা আন্দোলন ও শহীদ দিবস', desc: 'বাংলাকে রাষ্ট্রভাষা করার দাবিতে আত্মত্যাগ।' },
  { date: '২৩ জুন ১৯৪৯', title: 'বাংলাদেশ আওয়ামী লীগের প্রতিষ্ঠা', desc: 'পুরান ঢাকার রোজ গার্ডেনে প্রতিষ্ঠা; সভাপতি মওলানা ভাসানী, সাধারণ সম্পাদক শামসুল হক, যুগ্ম সম্পাদক বঙ্গবন্ধু শেখ মুজিবুর রহমান।' },
  { date: '৭ মার্চ ১৯৭১', title: 'বঙ্গবন্ধুর ঐতিহাসিক ভাষণ', desc: '“এবারের সংগ্রাম আমাদের মুক্তির সংগ্রাম, এবারের সংগ্রাম স্বাধীনতার সংগ্রাম।”' },
  { date: '১৭ মার্চ ১৯২০', title: 'জাতির পিতার জন্মদিন ও জাতীয় শিশু দিবস', desc: 'টুঙ্গিপাড়ায় বঙ্গবন্ধু শেখ মুজিবুর রহমানের জন্ম।' },
  { date: '২৬ মার্চ ১৯৭১', title: 'মহান স্বাধীনতা দিবস', desc: 'বঙ্গবন্ধু কর্তৃক বাংলাদেশের স্বাধীনতা ঘোষণা ও মুক্তিযুদ্ধ শুরু।' },
  { date: '১৭ এপ্রিল ১৯৭১', title: 'মুজিবনগর দিবস', desc: 'মেহেরপুরের বৈদ্যনাথতলায় প্রথম গণপ্রজাতন্ত্রী বাংলাদেশ সরকারের শপথ গ্রহণ।' },
  { date: '১৫ আগস্ট ১৯৭৫', title: 'জাতীয় শোক দিবস', desc: 'সপরিবারে জাতির পিতা বঙ্গবন্ধু শেখ মুজিবুর রহমানের শাহাদাত।' },
  { date: '৩ নভেম্বর ১৯৭৫', title: 'জেলহত্যা দিবস', desc: 'ঢাকা কেন্দ্রীয় কারাগারে জাতীয় চার নেতার নির্মম হত্যাকাণ্ড।' },
  { date: '১৬ ডিসেম্বর ১৯৭১', title: 'মহান বিজয় দিবস', desc: 'ত্রিশ লক্ষ শহীদের রক্তের বিনিময়ে স্বাধীন বাংলাদেশের চূড়ান্ত বিজয়।' },
];

interface Props {
  visible: boolean;
  initialMode: 'heritage' | 'emergency';
  onClose: () => void;
  currentUser: CadreUser;
}

export const AwamiHeritageAndEmergencyModal: React.FC<Props> = ({
  visible,
  initialMode,
  onClose,
  currentUser,
}) => {
  const [tab, setTab] = useState<'heritage' | 'emergency'>(initialMode);
  const [contacts, setContacts] = useState<EmergencyContact[]>(DEFAULT_PANEL_LAWYERS);

  useEffect(() => {
    setTab(initialMode);
  }, [initialMode, visible]);

  useEffect(() => {
    const syncContacts = async () => {
      try {
        const cachedRaw = await AsyncStorage.getItem(OFFLINE_CONTACTS_KEY);
        if (cachedRaw) {
          const parsed = JSON.parse(cachedRaw);
          if (Array.isArray(parsed) && parsed.length > 0) setContacts(parsed);
        }
      } catch {}

      try {
        const list = await mobileApi.getCadres(currentUser.id);
        if (Array.isArray(list) && list.length > 0) {
          const myRank = ROLE_RANK[currentUser.role] ?? 1;
          const leaders: EmergencyContact[] = list
            .filter(
              (u) =>
                u.id !== currentUser.id &&
                u.is_active &&
                u.account_status !== 'DISABLED' &&
                Boolean(u.phone) &&
                (ROLE_RANK[u.role] ?? 0) >= Math.max(3, myRank)
            )
            .slice(0, 8)
            .map((u) => ({
              id: u.id,
              name: u.full_name,
              role_bn: u.designation_bn || ROLE_LABELS_BN[u.role],
              phone: u.phone,
              unit_bn: u.unit_name_bn || u.district_name_bn || 'বাংলাদেশ',
              kind: 'LEADER' as const,
            }));
          const merged = [...DEFAULT_PANEL_LAWYERS, ...leaders];
          setContacts(merged);
          await AsyncStorage.setItem(OFFLINE_CONTACTS_KEY, JSON.stringify(merged));
        }
      } catch {}
    };
    if (visible) syncContacts();
  }, [visible, currentUser.id, currentUser.role]);

  return (
    <Modal visible={visible} animationType="slide" onRequestClose={onClose}>
      <SafeAreaView style={{ flex: 1, backgroundColor: '#050b16' }}>
        <View
          style={{
            flexDirection: 'row',
            justifyContent: 'space-between',
            alignItems: 'center',
            paddingHorizontal: 14,
            paddingVertical: 12,
            borderBottomWidth: 1,
            borderBottomColor: '#1e293b',
            backgroundColor: '#03241a',
          }}
        >
          <Text style={{ color: '#fff', fontSize: 14.5, fontWeight: '900', flex: 1 }}>
            ⛵ বাংলাদেশ আওয়ামী লীগ — ঐতিহ্য ও জরুরি সহায়তা
          </Text>
          <TouchableOpacity onPress={onClose}>
            <Text style={{ color: '#fda4af', fontWeight: '900', fontSize: 13 }}>✕ বন্ধ</Text>
          </TouchableOpacity>
        </View>

        <View style={{ flexDirection: 'row', gap: 8, padding: 12 }}>
          <TouchableOpacity
            onPress={() => setTab('heritage')}
            style={{
              flex: 1,
              backgroundColor: tab === 'heritage' ? '#006A4E' : '#0f172a',
              borderWidth: 1,
              borderColor: tab === 'heritage' ? '#fbbf24' : '#1e293b',
              borderRadius: 12,
              paddingVertical: 10,
              alignItems: 'center',
            }}
          >
            <Text style={{ color: '#fff', fontSize: 12, fontWeight: '900' }}>
              📚 ঐতিহ্য, ৬-দফা ও দিবস
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            onPress={() => setTab('emergency')}
            style={{
              flex: 1,
              backgroundColor: tab === 'emergency' ? '#dc2626' : '#0f172a',
              borderWidth: 1,
              borderColor: tab === 'emergency' ? '#fde047' : '#1e293b',
              borderRadius: 12,
              paddingVertical: 10,
              alignItems: 'center',
            }}
          >
            <Text style={{ color: '#fff', fontSize: 12, fontWeight: '900' }}>
              📞 অফলাইন জরুরি নম্বর
            </Text>
          </TouchableOpacity>
        </View>

        <ScrollView contentContainerStyle={{ padding: 14, gap: 12, paddingBottom: 36 }}>
          {tab === 'heritage' ? (
            <>
              {/* Founding & 4 Principles */}
              <View
                style={{
                  backgroundColor: '#03241a',
                  borderRadius: 18,
                  padding: 14,
                  borderWidth: 1.5,
                  borderColor: '#006A4E',
                  gap: 6,
                }}
              >
                <Text style={{ color: '#fde047', fontSize: 13, fontWeight: '900' }}>
                  🏛️ ২৩ জুন ১৯৪৯ — বাংলাদেশ আওয়ামী লীগের প্রতিষ্ঠা
                </Text>
                <Text style={{ color: '#e2e8f0', fontSize: 12, lineHeight: 19 }}>
                  ১৯৪৯ সালের ২৩ জুন পুরান ঢাকার কেএম দাস লেনের ঐতিহাসিক রোজ গার্ডেনে পূর্ব পাকিস্তান আওয়ামী মুসলিম লীগ প্রতিষ্ঠিত হয় (১৯৫৫ সালে অসাম্প্রদায়িক 'আওয়ামী লীগ' নাম ধারণ করে)। প্রথম সভাপতি ছিলেন মওলানা আব্দুল হামিদ খান ভাসানী, সাধারণ সম্পাদক শামসুল হক এবং কারাবন্দি অবস্থায় যুগ্ম সাধারণ সম্পাদক ছিলেন বঙ্গবন্ধু শেখ মুজিবুর রহমান।
                </Text>
                <Text style={{ color: '#34d399', fontSize: 12, fontWeight: '900', marginTop: 4 }}>
                  সংবিধানের ৪ মূলনীতি: জাতীয়তাবাদ • সমাজতন্ত্র • গণতন্ত্র • ধর্মনিরপেক্ষতা
                </Text>
              </View>

              {/* 6-Point Demand */}
              <View
                style={{
                  backgroundColor: '#0f172a',
                  borderRadius: 18,
                  padding: 14,
                  borderWidth: 1,
                  borderColor: '#1e293b',
                  gap: 8,
                }}
              >
                <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
                  <Text style={{ color: '#fbbf24', fontSize: 13.5, fontWeight: '900', flex: 1 }}>
                    📜 ঐতিহাসিক ৬-দফা (মুক্তির সনদ, ১৯৬৬)
                  </Text>
                  <TouchableOpacity
                    onPress={() =>
                      Share.share({
                        message:
                          '📜 ঐতিহাসিক ৬-দফা (মুক্তির সনদ, ১৯৬৬)\n\n' +
                          SIX_POINTS_BN.map((p) => `${p.no}: ${p.title} — ${p.desc}`).join('\n\n') +
                          '\n\n— জয় বাংলা, জয় বঙ্গবন্ধু!',
                      })
                    }
                    style={{ backgroundColor: '#006A4E', paddingHorizontal: 10, paddingVertical: 5, borderRadius: 8 }}
                  >
                    <Text style={{ color: '#fff', fontSize: 11, fontWeight: '900' }}>📤 শেয়ার</Text>
                  </TouchableOpacity>
                </View>
                {SIX_POINTS_BN.map((p) => (
                  <View
                    key={p.no}
                    style={{
                      backgroundColor: '#080d1a',
                      borderRadius: 12,
                      padding: 10,
                      borderWidth: 1,
                      borderColor: '#1e293b',
                    }}
                  >
                    <Text style={{ color: '#34d399', fontSize: 12, fontWeight: '900' }}>
                      {p.no}: {p.title}
                    </Text>
                    <Text style={{ color: '#cbd5e1', fontSize: 11.5, marginTop: 3, lineHeight: 17 }}>
                      {p.desc}
                    </Text>
                  </View>
                ))}
              </View>

              {/* Historic Days */}
              <View
                style={{
                  backgroundColor: '#0f172a',
                  borderRadius: 18,
                  padding: 14,
                  borderWidth: 1,
                  borderColor: '#1e293b',
                  gap: 8,
                }}
              >
                <Text style={{ color: '#fda4af', fontSize: 13.5, fontWeight: '900' }}>
                  📅 জাতীয় ও দলীয় ঐতিহাসিক দিবসসমূহ
                </Text>
                {HISTORIC_DATES_BN.map((d) => (
                  <View
                    key={d.date}
                    style={{
                      backgroundColor: '#080d1a',
                      borderRadius: 12,
                      padding: 10,
                      borderLeftWidth: 3,
                      borderLeftColor: '#F42A41',
                    }}
                  >
                    <Text style={{ color: '#fde047', fontSize: 11.5, fontWeight: '900' }}>
                      {d.date} — {d.title}
                    </Text>
                    <Text style={{ color: '#cbd5e1', fontSize: 11.5, marginTop: 2 }}>{d.desc}</Text>
                  </View>
                ))}
              </View>
            </>
          ) : (
            <>
              <View
                style={{
                  backgroundColor: '#052e16',
                  borderRadius: 14,
                  padding: 12,
                  borderWidth: 1,
                  borderColor: '#10b98155',
                }}
              >
                <Text style={{ color: '#6ee7b7', fontSize: 12, fontWeight: '800', lineHeight: 18 }}>
                  📶 এই প্যানেল আইনজীবী ও দায়িত্বশীল নেতার নম্বরগুলো আপনার ফোনে অফলাইনে সংরক্ষিত থাকে — ইন্টারনেট না থাকলেও ১-ট্যাপে কল করা যাবে।
                </Text>
              </View>

              {contacts.map((c) => (
                <View
                  key={c.id}
                  style={{
                    backgroundColor: '#0f172a',
                    borderRadius: 16,
                    padding: 14,
                    borderWidth: 1,
                    borderColor: c.kind === 'LAWYER' ? '#0284c766' : '#10b98155',
                    flexDirection: 'row',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: 10,
                  }}
                >
                  <View style={{ flex: 1 }}>
                    <Text style={{ color: c.kind === 'LAWYER' ? '#38bdf8' : '#34d399', fontSize: 10.5, fontWeight: '900' }}>
                      {c.kind === 'LAWYER' ? '⚖️ প্যানেল আইনজীবী' : '⭐ দায়িত্বশীল নেতা'}
                    </Text>
                    <Text style={{ color: '#fff', fontSize: 14, fontWeight: '900', marginTop: 2 }}>
                      {c.name}
                    </Text>
                    <Text style={{ color: '#cbd5e1', fontSize: 11.5, marginTop: 1 }}>{c.role_bn}</Text>
                    <Text style={{ color: '#94a3b8', fontSize: 11, marginTop: 1 }}>📍 {c.unit_bn}</Text>
                  </View>
                  <TouchableOpacity
                    onPress={() => Linking.openURL(`tel:${c.phone}`)}
                    style={{
                      backgroundColor: '#006A4E',
                      paddingHorizontal: 14,
                      paddingVertical: 10,
                      borderRadius: 12,
                      borderWidth: 1,
                      borderColor: '#34d399',
                    }}
                  >
                    <Text style={{ color: '#fff', fontSize: 12, fontWeight: '900' }}>📞 কল</Text>
                  </TouchableOpacity>
                </View>
              ))}
            </>
          )}
        </ScrollView>
      </SafeAreaView>
    </Modal>
  );
};
