import React, { useState, useEffect, useMemo } from 'react';
import {
  StyleSheet,
  Text,
  View,
  TouchableOpacity,
  ScrollView,
  TextInput,
  Alert,
  Share,
  Linking,
} from 'react-native';
import {
  BoothVoterFamily,
  CadreUser,
  DailyMissionItem,
  FactCheckItem,
  LearningModuleItem,
  WelfareCaseItem,
} from '../types';
import { mobileApi, PARTY_WING_LABELS_BN } from '../config/api';
import { adaptStylesForTheme, useTheme } from '../context/ThemeContext';

export type PowerHubSubTab = 'missions' | 'factcheck' | 'learning' | 'booth' | 'welfare';

interface AwamiPowerHubScreenProps {
  currentUser: CadreUser;
  initialSubTab?: PowerHubSubTab;
  onPointsChanged?: () => void;
}

export const AwamiPowerHubScreen: React.FC<AwamiPowerHubScreenProps> = ({
  currentUser,
  initialSubTab,
  onPointsChanged,
}) => {
  const theme = useTheme();
  const styles = useMemo(() => adaptStylesForTheme(baseStyles, theme.isLight), [theme.isLight]);
  const [subTab, setSubTab] = useState<PowerHubSubTab>(initialSubTab || 'missions');

  const [missions, setMissions] = useState<DailyMissionItem[]>([]);
  const [factChecks, setFactChecks] = useState<FactCheckItem[]>([]);
  const [learning, setLearning] = useState<LearningModuleItem[]>([]);
  const [boothList, setBoothList] = useState<BoothVoterFamily[]>([]);
  const [welfareList, setWelfareList] = useState<WelfareCaseItem[]>([]);

  // Rumor report input
  const [rumorDraft, setRumorDraft] = useState('');

  // Booth family add input
  const [newFamName, setNewFamName] = useState('');
  const [newFamPhone, setNewFamPhone] = useState('');
  const [newFamCount, setNewFamCount] = useState('4');

  // Pagination (5 per page)
  const [page, setPage] = useState(1);
  const PAGE_SIZE = 5;

  useEffect(() => {
    if (initialSubTab) {
      setSubTab(initialSubTab);
      setPage(1);
    }
  }, [initialSubTab]);

  useEffect(() => {
    Promise.all([
      mobileApi.getMissions(currentUser.wing),
      mobileApi.getFactChecks(),
      mobileApi.getLearningModules(),
      mobileApi.getBoothFamilies(),
      mobileApi.getWelfareCases(),
    ]).then(([m, fc, lrn, bf, wl]) => {
      setMissions(m);
      setFactChecks(fc);
      setLearning(lrn);
      setBoothList(bf);
      setWelfareList(wl);
    });
  }, [currentUser.wing]);

  const handleCompleteMission = async (m: DailyMissionItem) => {
    const updated = await mobileApi.completeMission(m.id, currentUser.id, currentUser.full_name);
    if (updated) {
      setMissions((prev) => prev.map((x) => (x.id === m.id ? updated : x)));
    } else {
      setMissions((prev) =>
        prev.map((x) =>
          x.id === m.id ? { ...x, completed_by_ids: [...x.completed_by_ids, currentUser.id] } : x
        )
      );
    }
    if (onPointsChanged) onPointsChanged();
    Alert.alert('✅ মিশন সম্পন্ন!', `অভিনন্দন! আপনার অ্যাকাউন্টে +${m.points_reward} দলীয় পয়েন্ট যুক্ত হয়েছে!`);
  };

  const handleShareFactCheck = async (fc: FactCheckItem) => {
    try {
      await Share.share({ message: fc.share_reply_bn });
      const updated = await mobileApi.shareFactCheck(fc.id, currentUser.id, currentUser.full_name);
      if (updated) setFactChecks((prev) => prev.map((x) => (x.id === fc.id ? updated : x)));
      if (onPointsChanged) onPointsChanged();
    } catch {
      Alert.alert('সত্যের জবাব প্রস্তুত', fc.share_reply_bn);
    }
  };

  const handleReportRumor = async () => {
    if (!rumorDraft.trim()) return;
    const created = await mobileApi.reportRumor(rumorDraft.trim(), currentUser.full_name);
    if (created) setFactChecks((prev) => [created, ...prev]);
    setRumorDraft('');
    Alert.alert('🔍 গুজব রিপোর্ট জমা হয়েছে', 'কেন্দ্রীয় মিডিয়া ও ফ্যাক্ট-চেক সেল যাচাই করে সঠিক উত্তর পাঠাবে।');
  };

  const handleQuizAnswer = async (mod: LearningModuleItem, optionIdx: number) => {
    const res = await mobileApi.submitQuiz(mod.id, currentUser.id, currentUser.full_name, optionIdx);
    const passed = res ? res.passed : optionIdx === mod.correct_option_idx;
    if (passed) {
      setLearning((prev) =>
        prev.map((x) =>
          x.id === mod.id && !x.completed_by_ids.includes(currentUser.id)
            ? { ...x, completed_by_ids: [...x.completed_by_ids, currentUser.id] }
            : x
        )
      );
      if (onPointsChanged) onPointsChanged();
      Alert.alert('🎓 অভিনন্দন! সঠিক উত্তর!', `আপনি কুইজে উত্তীর্ণ হয়েছেন এবং +${mod.points_reward} দলীয় পয়েন্ট অর্জন করেছেন!`);
    } else {
      Alert.alert('❌ উত্তর সঠিক নয়', 'উপরের ১ মিনিটের পাঠটি আরেকবার পড়ে আবার চেষ্টা করুন।');
    }
  };

  const handleToggleBoothStatus = async (
    fam: BoothVoterFamily,
    nextStatus: BoothVoterFamily['voted_status']
  ) => {
    const updated = await mobileApi.updateBoothFamily(fam.id, nextStatus);
    setBoothList((prev) =>
      prev.map((x) => (x.id === fam.id ? updated || { ...x, voted_status: nextStatus } : x))
    );
  };

  const handleAddBoothFamily = async () => {
    if (!newFamName.trim()) return;
    const created = await mobileApi.addBoothFamily({
      head_name: newFamName.trim(),
      phone: newFamPhone.trim() || '01700000000',
      ward_village_bn: currentUser.village_name_bn || currentUser.union_name_bn || 'ওয়ার্ড ইউনিট',
      booth_name_bn: `${currentUser.union_name_bn || 'নির্ধারিত'} ভোটকেন্দ্র`,
      voter_count: Number(newFamCount) || 4,
      voted_status: 'NOT_YET',
      assigned_cadre_id: currentUser.id,
    });
    if (created) setBoothList((prev) => [created, ...prev]);
    setNewFamName('');
    setNewFamPhone('');
    Alert.alert('✓ পরিবার যুক্ত হয়েছে', 'ভোটের দিন এই পরিবারের ভোট উপস্থিতি সহজেই ট্র্যাক করতে পারবেন।');
  };

  const renderPager = (total: number) => {
    const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));
    if (totalPages <= 1) return null;
    return (
      <View style={styles.pagerRow}>
        <TouchableOpacity
          disabled={page <= 1}
          onPress={() => setPage(page - 1)}
          style={[styles.pagerBtn, page <= 1 && { opacity: 0.4 }]}
        >
          <Text style={styles.pagerBtnText}>← পূর্ববর্তী</Text>
        </TouchableOpacity>
        <Text style={styles.pagerInfo}>
          পেজ {page}/{totalPages}
        </Text>
        <TouchableOpacity
          disabled={page >= totalPages}
          onPress={() => setPage(page + 1)}
          style={[styles.pagerBtn, page >= totalPages && { opacity: 0.4 }]}
        >
          <Text style={styles.pagerBtnText}>পরবর্তী →</Text>
        </TouchableOpacity>
      </View>
    );
  };

  return (
    <View style={styles.container}>
      {/* Clear Bengali Sub-Tabs */}
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        style={styles.strip}
        contentContainerStyle={{ gap: 8, paddingHorizontal: 14 }}
      >
        {[
          { id: 'missions' as const, label: '🎯 দৈনিক মিশন' },
          { id: 'factcheck' as const, label: '🔍 গুজব যাচাই' },
          { id: 'learning' as const, label: '🎓 প্রশিক্ষণ কুইজ' },
          { id: 'booth' as const, label: '🗳️ পরিবার/বুথ' },
          { id: 'welfare' as const, label: '⚖️ পরিবার কল্যাণ' },
        ].map((t) => (
          <TouchableOpacity
            key={t.id}
            style={[styles.tabPill, subTab === t.id && styles.tabPillActive]}
            onPress={() => {
              setSubTab(t.id);
              setPage(1);
            }}
          >
            <Text style={[styles.tabPillText, subTab === t.id && styles.tabPillTextActive]}>
              {t.label}
            </Text>
          </TouchableOpacity>
        ))}
      </ScrollView>

      <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ padding: 14, gap: 12, paddingBottom: 96 }}>
        {/* 1. DAILY MISSIONS */}
        {subTab === 'missions' && (
          <>
            <View style={styles.infoBanner}>
              <Text style={styles.infoTitle}>🎯 আজকের দলীয় কাজ (মিশন)</Text>
              <Text style={styles.infoSub}>
                কেন্দ্র ও জেলা থেকে পাঠানো প্রতিদিনের কাজ শেষ করে "সম্পন্ন" চাপলেই পয়েন্ট জমা হবে।
              </Text>
            </View>
            {missions.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE).map((m) => {
              const done = m.completed_by_ids.includes(currentUser.id);
              return (
                <View key={m.id} style={styles.card}>
                  <View style={{ flexDirection: 'row', justifyContent: 'space-between', gap: 8 }}>
                    <Text style={styles.cardTitle}>{m.title_bn}</Text>
                    <Text style={styles.ptsBadge}>+{m.points_reward} পয়েন্ট</Text>
                  </View>
                  <Text style={styles.cardDesc}>{m.description_bn}</Text>
                  <Text style={styles.cardMeta}>
                    সময়সীমা: {m.deadline_bn} • সম্পন্ন করেছে: {m.completed_by_ids.length} জন
                  </Text>
                  <TouchableOpacity
                    disabled={done}
                    style={[styles.actionBtn, done && { backgroundColor: '#1e293b' }]}
                    onPress={() => handleCompleteMission(m)}
                  >
                    <Text style={[styles.actionBtnText, done && { color: '#34d399' }]}>
                      {done ? '✅ আপনি এই কাজটি সম্পন্ন করেছেন' : `✓ কাজ সম্পন্ন করেছি (+${m.points_reward} পয়েন্ট নিন)`}
                    </Text>
                  </TouchableOpacity>
                </View>
              );
            })}
            {renderPager(missions.length)}
          </>
        )}

        {/* 2. RAPID FACT-CHECK & RUMOR BUSTER */}
        {subTab === 'factcheck' && (
          <>
            <View style={[styles.card, { borderColor: '#e11d4855' }]}>
              <Text style={styles.cardTitle}>🚨 নতুন কোনো গুজব চোখে পড়েছে?</Text>
              <Text style={styles.cardMeta}>ফেসবুক বা এলাকার কোনো ভুয়া খবর দেখলে এখানে লিখুন — মিডিয়া সেল সত্য যাচাই করবে</Text>
              <TextInput
                style={styles.input}
                value={rumorDraft}
                onChangeText={setRumorDraft}
                placeholder="সন্দেহজনক গুজব বা ভিডিওর কথা লিখুন..."
                placeholderTextColor="#64748b"
              />
              <TouchableOpacity style={[styles.actionBtn, { backgroundColor: '#e11d48' }]} onPress={handleReportRumor}>
                <Text style={[styles.actionBtnText, { color: '#fff' }]}>🔍 কেন্দ্রীয় মিডিয়া সেলে রিপোর্ট করুন</Text>
              </TouchableOpacity>
            </View>

            {factChecks.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE).map((fc) => (
              <View key={fc.id} style={[styles.card, { borderColor: '#f59e0b44' }]}>
                <Text style={{ color: '#fda4af', fontSize: 11, fontWeight: '900' }}>
                  {fc.verdict === 'DEEPFAKE_AI' ? '🤖 AI এডিটেড / ডিপফেক' : '❌ সম্পূর্ণ ভুয়া গুজব'}
                </Text>
                <Text style={[styles.cardTitle, { marginTop: 4 }]}>{fc.rumor_claim_bn}</Text>
                <View style={styles.truthBox}>
                  <Text style={{ color: '#34d399', fontSize: 12, fontWeight: '800' }}>
                    ✓ আসল সত্য: {fc.truth_explanation_bn}
                  </Text>
                </View>
                <TouchableOpacity style={styles.actionBtn} onPress={() => handleShareFactCheck(fc)}>
                  <Text style={styles.actionBtnText}>
                    📤 সত্যের জবাব শেয়ার করুন (+১৫ পয়েন্ট) • {fc.share_count} শেয়ার
                  </Text>
                </TouchableOpacity>
              </View>
            ))}
            {renderPager(factChecks.length)}
          </>
        )}

        {/* 3. 1-MINUTE MICRO-LEARNING & QUIZ */}
        {subTab === 'learning' && (
          <>
            <View style={styles.infoBanner}>
              <Text style={styles.infoTitle}>🎓 ১ মিনিটের সাংগঠনিক প্রশিক্ষণ ও কুইজ</Text>
              <Text style={styles.infoSub}>
                সহজ বাংলায় দলীয় আদর্শ, ভোটকেন্দ্রের দায়িত্ব ও নিরাপত্তা শিখুন এবং কুইজে জিতে +৩০ পয়েন্ট নিন!
              </Text>
            </View>
            {learning.map((mod) => {
              const passed = mod.completed_by_ids.includes(currentUser.id);
              return (
                <View key={mod.id} style={styles.card}>
                  <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
                    <Text style={{ color: '#38bdf8', fontSize: 10, fontWeight: '800' }}>
                      {mod.category_bn} • {mod.duration_bn}
                    </Text>
                    <Text style={styles.ptsBadge}>
                      {passed ? '✓ উত্তীর্ণ' : `+${mod.points_reward} পয়েন্ট`}
                    </Text>
                  </View>
                  <Text style={[styles.cardTitle, { marginTop: 4 }]}>{mod.title_bn}</Text>
                  <Text style={styles.cardDesc}>{mod.summary_bn}</Text>
                  <View style={{ marginTop: 8, gap: 4 }}>
                    {mod.key_points_bn.map((kp, i) => (
                      <Text key={i} style={{ color: '#cbd5e1', fontSize: 11 }}>
                        • {kp}
                      </Text>
                    ))}
                  </View>
                  <View style={styles.quizBox}>
                    <Text style={{ color: '#fbbf24', fontSize: 12, fontWeight: '900', marginBottom: 8 }}>
                      ❓ কুইজ: {mod.quiz_question_bn}
                    </Text>
                    {mod.quiz_options_bn.map((opt, idx) => (
                      <TouchableOpacity
                        key={idx}
                        style={styles.quizOpt}
                        onPress={() => handleQuizAnswer(mod, idx)}
                      >
                        <Text style={{ color: '#f8fafc', fontSize: 12, fontWeight: '700' }}>
                          {idx + 1}. {opt}
                        </Text>
                      </TouchableOpacity>
                    ))}
                  </View>
                </View>
              );
            })}
          </>
        )}

        {/* 4. ELECTION DAY FAMILY / BOOTH TURNOUT CHECKLIST */}
        {subTab === 'booth' && (
          <>
            <View style={styles.card}>
              <Text style={styles.cardTitle}>🗳️ আপনার দায়িত্বপ্রাপ্ত পরিবার যুক্ত করুন</Text>
              <TextInput
                style={styles.input}
                value={newFamName}
                onChangeText={setNewFamName}
                placeholder="পরিবারের প্রধানের নাম *"
                placeholderTextColor="#64748b"
              />
              <View style={{ flexDirection: 'row', gap: 8 }}>
                <TextInput
                  style={[styles.input, { flex: 2 }]}
                  value={newFamPhone}
                  onChangeText={setNewFamPhone}
                  keyboardType="phone-pad"
                  placeholder="মোবাইল নম্বর"
                  placeholderTextColor="#64748b"
                />
                <TextInput
                  style={[styles.input, { flex: 1 }]}
                  value={newFamCount}
                  onChangeText={setNewFamCount}
                  keyboardType="number-pad"
                  placeholder="ভোটার"
                  placeholderTextColor="#64748b"
                />
              </View>
              <TouchableOpacity style={styles.actionBtn} onPress={handleAddBoothFamily}>
                <Text style={styles.actionBtnText}>+ পরিবার তালিকায় যুক্ত করুন</Text>
              </TouchableOpacity>
            </View>

            {boothList.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE).map((fam) => (
              <View key={fam.id} style={styles.card}>
                <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.cardTitle}>{fam.head_name} ({fam.voter_count} ভোটার)</Text>
                    <Text style={styles.cardMeta}>📍 {fam.booth_name_bn} • {fam.ward_village_bn}</Text>
                  </View>
                  <TouchableOpacity
                    style={styles.callBtn}
                    onPress={() => Linking.openURL(`tel:${fam.phone}`)}
                  >
                    <Text style={{ color: '#34d399', fontSize: 11, fontWeight: '900' }}>📞 কল</Text>
                  </TouchableOpacity>
                </View>
                <View style={{ flexDirection: 'row', gap: 6, marginTop: 10 }}>
                  {[
                    { s: 'VOTED' as const, label: '✓ দিয়েছে' },
                    { s: 'NOT_YET' as const, label: '⏳ বাকি' },
                    { s: 'NEEDS_TRANSPORT' as const, label: '🚗 গাড়ি' },
                  ].map((opt) => (
                    <TouchableOpacity
                      key={opt.s}
                      onPress={() => handleToggleBoothStatus(fam, opt.s)}
                      style={[
                        styles.statusChip,
                        fam.voted_status === opt.s && styles.statusChipActive,
                      ]}
                    >
                      <Text
                        numberOfLines={1}
                        adjustsFontSizeToFit
                        minimumFontScale={0.8}
                        style={[
                          styles.statusChipText,
                          fam.voted_status === opt.s && { color: '#03150e', fontWeight: '900' },
                        ]}
                      >
                        {opt.label}
                      </Text>
                    </TouchableOpacity>
                  ))}
                </View>
              </View>
            ))}
            {renderPager(boothList.length)}
          </>
        )}

        {/* 5. DETAINED / INJURED CADRE FAMILY WELFARE & COURT DATES */}
        {subTab === 'welfare' && (
          <>
            <View style={styles.infoBanner}>
              <Text style={styles.infoTitle}>⚖️ কারাবন্দি ও আহত কর্মী পরিবার কল্যাণ</Text>
              <Text style={styles.infoSub}>
                মামলার পরবর্তী শুনানির তারিখ, আইনজীবীর নম্বর ও মাসিক পরিবার সহায়তার লাইভ তথ্য।
              </Text>
            </View>
            {welfareList.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE).map((w) => (
              <View key={w.id} style={[styles.card, { borderColor: '#f59e0b44' }]}>
                <Text style={styles.cardTitle}>{w.cadre_name}</Text>
                <Text style={{ color: '#38bdf8', fontSize: 11, fontWeight: '700', marginTop: 2 }}>
                  {PARTY_WING_LABELS_BN[w.wing]} • {w.unit_name_bn}
                </Text>
                <Text style={{ color: '#fbbf24', fontSize: 12, fontWeight: '900', marginTop: 6 }}>
                  📅 পরবর্তী শুনানি: {w.next_court_date || 'নির্ধারিত নয়'}
                </Text>
                <Text style={{ color: '#34d399', fontSize: 11, fontWeight: '800', marginTop: 2 }}>
                  💰 মাসিক পরিবার সহায়তা: ৳{w.monthly_stipend_bdt.toLocaleString()}
                </Text>
                {w.notes_bn && <Text style={styles.cardDesc}>{w.notes_bn}</Text>}
                <View style={{ flexDirection: 'row', gap: 8, marginTop: 10 }}>
                  {w.lawyer_phone && (
                    <TouchableOpacity
                      style={[styles.callBtn, { flex: 1, alignItems: 'center' }]}
                      onPress={() => Linking.openURL(`tel:${w.lawyer_phone}`)}
                    >
                      <Text style={{ color: '#34d399', fontSize: 11, fontWeight: '900' }}>⚖️ আইনজীবী কল</Text>
                    </TouchableOpacity>
                  )}
                  <TouchableOpacity
                    style={[styles.callBtn, { flex: 1, alignItems: 'center', borderColor: '#38bdf855' }]}
                    onPress={() => Linking.openURL(`tel:${w.family_contact_phone}`)}
                  >
                    <Text style={{ color: '#38bdf8', fontSize: 11, fontWeight: '900' }}>📞 পরিবারের খোঁজ নিন</Text>
                  </TouchableOpacity>
                </View>
              </View>
            ))}
            {renderPager(welfareList.length)}
          </>
        )}
      </ScrollView>
    </View>
  );
};

const baseStyles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#080d1a' },
  strip: {
    maxHeight: 50,
    backgroundColor: '#0f172a',
    borderBottomWidth: 1,
    borderBottomColor: '#1e293b',
    paddingVertical: 8,
  },
  tabPill: {
    backgroundColor: '#080d1a',
    borderWidth: 1,
    borderColor: '#334155',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 99,
  },
  tabPillActive: { backgroundColor: '#006A4E', borderColor: '#34d399' },
  tabPillText: { color: '#94a3b8', fontSize: 11, fontWeight: '800' },
  tabPillTextActive: { color: '#fff', fontWeight: '900' },
  infoBanner: {
    backgroundColor: '#052e16',
    borderRadius: 16,
    padding: 14,
    borderWidth: 1,
    borderColor: '#10b98155',
  },
  infoTitle: { color: '#fff', fontSize: 14, fontWeight: '900' },
  infoSub: { color: '#a7f3d0', fontSize: 11, marginTop: 3 },
  card: {
    backgroundColor: '#0f172a',
    borderRadius: 18,
    padding: 14,
    borderWidth: 1,
    borderColor: '#1e293b',
  },
  cardTitle: { color: '#fff', fontSize: 13, fontWeight: '900', flex: 1 },
  cardDesc: { color: '#cbd5e1', fontSize: 12, marginTop: 5, lineHeight: 18 },
  cardMeta: { color: '#94a3b8', fontSize: 10, marginTop: 6 },
  ptsBadge: {
    color: '#fbbf24',
    backgroundColor: '#451a03',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 99,
    fontSize: 10,
    fontWeight: '900',
    overflow: 'hidden',
  },
  actionBtn: {
    marginTop: 10,
    backgroundColor: '#10b981',
    borderRadius: 12,
    paddingVertical: 10,
    alignItems: 'center',
  },
  actionBtnText: { color: '#03150e', fontSize: 12, fontWeight: '900' },
  input: {
    backgroundColor: '#080d1a',
    borderWidth: 1,
    borderColor: '#334155',
    borderRadius: 11,
    paddingHorizontal: 11,
    paddingVertical: 9,
    color: '#fff',
    fontSize: 12,
    marginTop: 8,
  },
  truthBox: {
    backgroundColor: '#022c22',
    borderRadius: 12,
    padding: 10,
    marginTop: 8,
    borderWidth: 1,
    borderColor: '#10b98144',
  },
  quizBox: {
    backgroundColor: '#080d1a',
    borderRadius: 14,
    padding: 12,
    marginTop: 12,
    borderWidth: 1,
    borderColor: '#f59e0b33',
    gap: 6,
  },
  quizOpt: {
    backgroundColor: '#1e293b',
    borderRadius: 10,
    paddingVertical: 9,
    paddingHorizontal: 12,
  },
  callBtn: {
    backgroundColor: '#052e16',
    borderWidth: 1,
    borderColor: '#10b98155',
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 10,
  },
  statusChip: {
    flex: 1,
    backgroundColor: '#1e293b',
    paddingVertical: 7,
    borderRadius: 9,
    alignItems: 'center',
  },
  statusChipActive: { backgroundColor: '#10b981' },
  statusChipText: { color: '#cbd5e1', fontSize: 10, fontWeight: '700' },
  pagerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingTop: 6,
  },
  pagerBtn: { backgroundColor: '#1e293b', paddingHorizontal: 12, paddingVertical: 7, borderRadius: 10 },
  pagerBtnText: { color: '#e2e8f0', fontSize: 11, fontWeight: '800' },
  pagerInfo: { color: '#94a3b8', fontSize: 11, fontWeight: '700' },
});
