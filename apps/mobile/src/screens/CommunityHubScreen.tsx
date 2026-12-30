import React, { useState, useEffect, useMemo } from 'react';
import {
  StyleSheet,
  Text,
  View,
  TouchableOpacity,
  ScrollView,
  TextInput,
  Alert,
  Linking,
  Share,
  Modal,
} from 'react-native';
import {
  CadreUser,
  CalendarEventItem,
  CitizenServiceGuideItem,
  HumanitarianAidRequest,
  LocalDirectoryEntry,
  PartyNoticeDocItem,
  PartyPollItem,
  YouthOpportunityItem,
} from '../types';
import {
  canCommunicateLocal,
  mobileApi,
  PARTY_WING_COLORS,
  PARTY_WING_LIST,
  PARTY_WING_SHORT_BN,
  ROLE_LABELS_BN,
} from '../config/api';
import { adaptStylesForTheme, useTheme } from '../context/ThemeContext';
import { PaginationControls } from '../components/PaginationControls';

export type CommunitySubTab =
  | 'directory'
  | 'guides'
  | 'polls_notices'
  | 'calendar'
  | 'aid_jobs'
  | 'leaderboard';

interface CommunityHubScreenProps {
  currentUser: CadreUser;
  cadres: CadreUser[];
  initialSubTab?: CommunitySubTab;
  largeTextMode?: boolean;
  isLight?: boolean;
  onOpenChatWith?: (peerId: string) => void;
  onPointsChanged?: () => void;
}

export const CommunityHubScreen: React.FC<CommunityHubScreenProps> = ({
  currentUser,
  cadres,
  initialSubTab = 'directory',
  largeTextMode = false,
  isLight: isLightProp,
  onOpenChatWith,
  onPointsChanged,
}) => {
  const theme = useTheme();
  const isLight = isLightProp !== undefined ? isLightProp : theme.isLight;
  const styles = useMemo(() => adaptStylesForTheme(baseStyles, isLight), [isLight]);
  const [subTab, setSubTab] = useState<CommunitySubTab>(initialSubTab);
  const [directory, setDirectory] = useState<LocalDirectoryEntry[]>([]);
  const [guides, setGuides] = useState<CitizenServiceGuideItem[]>([]);
  const [polls, setPolls] = useState<PartyPollItem[]>([]);
  const [notices, setNotices] = useState<PartyNoticeDocItem[]>([]);
  const [calendar, setCalendar] = useState<CalendarEventItem[]>([]);
  const [aidList, setAidList] = useState<HumanitarianAidRequest[]>([]);
  const [jobs, setJobs] = useState<YouthOpportunityItem[]>([]);
  const [leaderboard, setLeaderboard] = useState<any[]>([]);

  const [expandedGuideId, setExpandedGuideId] = useState<string | null>(null);
  const [openDoc, setOpenDoc] = useState<PartyNoticeDocItem | null>(null);
  const [showCertModal, setShowCertModal] = useState(false);

  // Pagination across all Community Hub tabs
  const [committeePage, setCommitteePage] = useState(1);
  const [selectedWing, setSelectedWing] = useState<string>('ALL');
  const [pollsPage, setPollsPage] = useState(1);
  const [noticesPage, setNoticesPage] = useState(1);
  const [calPage, setCalPage] = useState(1);
  const [aidPage, setAidPage] = useState(1);
  const [jobsPage, setJobsPage] = useState(1);
  const [lbPage, setLbPage] = useState(1);
  const PAGE_SIZE = 6;

  // Aid Form
  const [aidType, setAidType] = useState<HumanitarianAidRequest['aid_type']>('MEDICAL_EMERGENCY');
  const [aidAmount, setAidAmount] = useState('10000');
  const [aidDesc, setAidDesc] = useState('');

  useEffect(() => {
    if (initialSubTab) setSubTab(initialSubTab);
  }, [initialSubTab]);

  useEffect(() => {
    (async () => {
      const [hub, p, n, c, a, j, lb] = await Promise.all([
        mobileApi.getCitizenHub(),
        mobileApi.getPolls(),
        mobileApi.getNotices(),
        mobileApi.getCalendarEvents(),
        mobileApi.getAidRequests(),
        mobileApi.getYouthOpportunities(),
        mobileApi.getLeaderboard(),
      ]);
      if (hub?.directory) setDirectory(hub.directory);
      if (hub?.guides) setGuides(hub.guides);
      if (p) setPolls(p);
      if (n) setNotices(n);
      if (c) setCalendar(c);
      if (a) setAidList(a);
      if (j) setJobs(j);
      if (lb) setLeaderboard(lb);
    })();
  }, []);

  const fs = (base: number) => (largeTextMode ? base + 2.5 : base);

  const safeCall = async (label: string, phone: string) => {
    const clean = (phone || '').replace(/[^\d+]/g, '');
    if (!clean) return;
    try {
      const can = await Linking.canOpenURL(`tel:${clean}`);
      if (can) await Linking.openURL(`tel:${clean}`);
      else Alert.alert(`☎️ ${label}`, `কল করুন: ${clean}`);
    } catch {
      Alert.alert(`☎️ ${label}`, `কল করুন: ${clean}`);
    }
  };

  const myReferralCode =
    currentUser.referral_code || `AL-${(currentUser.phone || '1971').slice(-4)}`;

  const myCertTier =
    currentUser.loyalty_points >= 800
      ? '🥇 প্লাটিনাম শ্রেষ্ঠ সংগঠক সনদ'
      : currentUser.loyalty_points >= 500
      ? '🥈 গোল্ড সক্রিয় কর্মী সনদ'
      : currentUser.loyalty_points >= 250
      ? '🥉 সিলভার তৃণমূল যোদ্ধা সনদ'
      : '⛵ নিবন্ধিত কর্মী সনদ';

  const handleVotePoll = async (poll: PartyPollItem, optIdx: number) => {
    if (poll.voted_user_ids.includes(currentUser.id)) {
      Alert.alert('ভোট গৃহীত আছে', 'আপনি ইতিমধ্যেই এই পোলে মতামত দিয়েছেন ✓');
      return;
    }
    const updated = await mobileApi.votePoll(
      poll.id,
      currentUser.id,
      currentUser.full_name,
      optIdx
    );
    if (updated) {
      setPolls((prev) => prev.map((x) => (x.id === updated.id ? updated : x)));
      onPointsChanged?.();
      Alert.alert('✅ মতামত গৃহীত (+১০ পয়েন্ট)', 'আপনার ভোট কেন্দ্রীয় জরিপে যুক্ত হয়েছে!');
    }
  };

  const handleRsvp = async (ev: CalendarEventItem) => {
    const updated = await mobileApi.toggleCalendarRsvp(
      ev.id,
      currentUser.id,
      currentUser.full_name
    );
    if (updated) {
      setCalendar((prev) => prev.map((x) => (x.id === updated.id ? updated : x)));
      const joined = updated.rsvp_user_ids.includes(currentUser.id);
      if (joined) onPointsChanged?.();
      Alert.alert(
        joined ? '✅ উপস্থিতি নিশ্চিত (+১০ পয়েন্ট)' : 'রিমাইন্ডার বাতিল',
        joined
          ? `"${ev.title_bn}" কর্মসূচিতে আপনার উপস্থিতি নথিভুক্ত হয়েছে!`
          : 'উপস্থিতি তালিকা থেকে নাম সরানো হয়েছে।'
      );
    }
  };

  const handleSubmitAid = async () => {
    if (!aidDesc.trim()) {
      Alert.alert('বিবরণ দিন', 'অসহায় কর্মী বা পরিবারের সাহায্যের বিবরণ লিখুন।');
      return;
    }
    const created = await mobileApi.submitAidRequest({
      applicant_id: currentUser.id,
      applicant_name: currentUser.full_name,
      applicant_phone: currentUser.phone,
      unit_name_bn: currentUser.unit_name_bn || currentUser.district_name_bn || 'মাঠ ইউনিট',
      aid_type: aidType,
      amount_needed_bdt: Number(aidAmount) || 5000,
      description_bn: aidDesc.trim(),
    });
    if (created) {
      setAidList((prev) => [created, ...prev]);
      setAidDesc('');
      Alert.alert(
        '✅ মানবিক আবেদন জমা হয়েছে',
        'আপনার আবেদনটি জেলা, কেন্দ্রীয় ও প্রবাসী কল্যাণ তহবিলে পাঠানো হয়েছে।'
      );
    }
  };

  const handleShareReferral = async () => {
    await Share.share({
      message: `⛵ জয় বাংলা! বাংলাদেশ আওয়ামী লীগ কর্মী অ্যাপ v1.0-এ যুক্ত হোন।\nআমার রেফারেল কোড: ${myReferralCode}\n— ${currentUser.full_name} (${currentUser.unit_name_bn || 'বাংলাদেশ আওয়ামী লীগ'})`,
    });
  };

  const handleShareCertificate = async () => {
    await Share.share({
      message: `🏆 ডিজিটাল সাংগঠনিক প্রশংসাপত্র\n━━━━━━━━━━━━━━\n⛵ বাংলাদেশ আওয়ামী লীগ\nসম্মাননা: ${myCertTier}\nকর্মীর নাম: ${currentUser.full_name}\nপদবি: ${ROLE_LABELS_BN[currentUser.role]}\nইউনিট: ${currentUser.unit_name_bn || 'বাংলাদেশ'}\nমোট দলীয় পয়েন্ট: 🏅 ${currentUser.loyalty_points}\n━━━━━━━━━━━━━━\nজয় বাংলা • জয় বঙ্গবন্ধু!`,
    });
  };

  const handleSendGreeting = async (target: CadreUser, wishType: 'BIRTHDAY' | 'MEMORIAL') => {
    const ok = await mobileApi.sendWish({
      from_user_id: currentUser.id,
      from_name: currentUser.full_name,
      target_user_id: target.id,
      wish_type: wishType,
    });
    Alert.alert(
      wishType === 'BIRTHDAY' ? '🎂 শুভেচ্ছা পাঠানো হয়েছে!' : '🤲 দোয়া ও শোকবার্তা পাঠানো হয়েছে!',
      ok
        ? `${target.full_name}-এর নোটিফিকেশন বেলে আপনার বার্তা পৌঁছে গেছে।`
        : 'বার্তা সংরক্ষিত হয়েছে।'
    );
  };

  // Strictly show only authorized Union/Upazila/command-chain teammates!
  const approvedCommittee = cadres.filter(
    (c) =>
      (c.approval_status || 'APPROVED') === 'APPROVED' &&
      (c.id === currentUser.id || canCommunicateLocal(currentUser, c).allowed)
  );

  const filteredCommittee = approvedCommittee.filter(
    (c) => selectedWing === 'ALL' || (c.wing || 'AWAMI_LEAGUE') === selectedWing
  );

  return (
    <View style={[styles.container, isLight && { backgroundColor: '#f1f5f9' }]}>
      {/* Single-Line Horizontal Sub-Tabs */}
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        style={[styles.tabStrip, isLight && { backgroundColor: '#ffffff', borderBottomColor: '#cbd5e1' }]}
        contentContainerStyle={{ gap: 7, paddingHorizontal: 12 }}
      >
        {(
          [
            { id: 'directory', label: '🏛️ কমিটি ও নম্বর' },
            { id: 'guides', label: '📋 নাগরিক সেবা' },
            { id: 'polls_notices', label: '🗳️ পোল ও নোটিশ' },
            { id: 'calendar', label: '📅 ক্যালেন্ডার' },
            { id: 'aid_jobs', label: '🤝 ত্রাণ ও চাকরি' },
            { id: 'leaderboard', label: '🏆 সেরা কর্মী' },
          ] as { id: CommunitySubTab; label: string }[]
        ).map((t) => (
          <TouchableOpacity
            key={t.id}
            style={[styles.tabPill, subTab === t.id && styles.tabPillActive]}
            onPress={() => setSubTab(t.id)}
          >
            <Text
              numberOfLines={1}
              style={[styles.tabText, subTab === t.id && styles.tabTextActive]}
            >
              {t.label}
            </Text>
          </TouchableOpacity>
        ))}
      </ScrollView>

      <ScrollView contentContainerStyle={{ padding: 14, paddingBottom: 42, gap: 12 }}>
        {/* 1. LOCAL COMMITTEE TREE + EMERGENCY NUMBER DIRECTORY */}
        {subTab === 'directory' && (
          <>
            <Text style={[styles.sectionHead, { fontSize: fs(13.5) }]}>
              ☎️ এলাকার জরুরি নম্বর ও হেল্পলাইন (১ চাপে কল)
            </Text>
            {directory.map((d) => (
              <View key={d.id} style={styles.cardRow}>
                <View style={{ flex: 1 }}>
                  <Text style={[styles.title, { fontSize: fs(12.5) }]}>{d.title_bn}</Text>
                  <Text style={[styles.sub, { fontSize: fs(10.5) }]}>
                    📍 {d.area_bn} {d.note_bn ? `• ${d.note_bn}` : ''}
                  </Text>
                </View>
                <TouchableOpacity
                  style={styles.callPill}
                  onPress={() => safeCall(d.title_bn, d.phone)}
                >
                  <Text style={styles.callPillText} numberOfLines={1}>
                    📞 {d.phone}
                  </Text>
                </TouchableOpacity>
              </View>
            ))}

            <Text style={[styles.sectionHead, { fontSize: fs(13.5), marginTop: 8 }]}>
              🏛️ আমাদের এলাকার পূর্ণ কমিটি তালিকা ({filteredCommittee.length} জন)
            </Text>
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={{ gap: 6, paddingVertical: 4 }}
            >
              <TouchableOpacity
                onPress={() => {
                  setSelectedWing('ALL');
                  setCommitteePage(1);
                }}
                style={[styles.tabPill, selectedWing === 'ALL' && styles.tabPillActive]}
              >
                <Text style={[styles.tabText, selectedWing === 'ALL' && styles.tabTextActive]}>
                  সকল ({PARTY_WING_LIST.length}টি উইং)
                </Text>
              </TouchableOpacity>
              {PARTY_WING_LIST.map((w) => (
                <TouchableOpacity
                  key={w}
                  onPress={() => {
                    setSelectedWing(w);
                    setCommitteePage(1);
                  }}
                  style={[
                    styles.tabPill,
                    selectedWing === w && {
                      backgroundColor: PARTY_WING_COLORS[w],
                      borderColor: PARTY_WING_COLORS[w],
                    },
                  ]}
                >
                  <Text style={[styles.tabText, selectedWing === w && { color: '#fff', fontWeight: '900' }]}>
                    {PARTY_WING_SHORT_BN[w]}
                  </Text>
                </TouchableOpacity>
              ))}
            </ScrollView>
            {filteredCommittee
              .slice((committeePage - 1) * PAGE_SIZE, committeePage * PAGE_SIZE)
              .map((member) => (
              <View key={member.id} style={styles.card}>
                <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
                  <View style={{ flex: 1 }}>
                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
                      <Text style={[styles.title, { fontSize: fs(13) }]}>{member.full_name}</Text>
                      <View
                        style={{
                          paddingHorizontal: 6,
                          paddingVertical: 1,
                          borderRadius: 999,
                          backgroundColor: PARTY_WING_COLORS[member.wing || 'AWAMI_LEAGUE'],
                        }}
                      >
                        <Text style={{ color: '#fff', fontSize: 9, fontWeight: '800' }}>
                          {PARTY_WING_SHORT_BN[member.wing || 'AWAMI_LEAGUE']}
                        </Text>
                      </View>
                    </View>
                    <Text style={{ color: '#34d399', fontSize: fs(11), fontWeight: '800' }}>
                      {member.designation_bn || ROLE_LABELS_BN[member.role]}
                    </Text>
                    <Text style={[styles.sub, { fontSize: fs(10.5) }]}>
                      📍 {member.unit_name_bn || member.district_name_bn} • 📱 {member.phone}
                    </Text>
                  </View>
                  <View style={{ flexDirection: 'row', gap: 6 }}>
                    <TouchableOpacity
                      style={styles.callPill}
                      onPress={() => safeCall(member.full_name, member.phone)}
                    >
                      <Text style={styles.callPillText}>📞 কল</Text>
                    </TouchableOpacity>
                    {member.id !== currentUser.id && onOpenChatWith && (
                      <TouchableOpacity
                        style={[styles.callPill, { backgroundColor: '#0284c7' }]}
                        onPress={() => onOpenChatWith(member.id)}
                      >
                        <Text style={[styles.callPillText, { color: '#fff' }]}>💬</Text>
                      </TouchableOpacity>
                    )}
                  </View>
                </View>
              </View>
            ))}
            <PaginationControls
              currentPage={committeePage}
              totalItems={filteredCommittee.length}
              pageSize={PAGE_SIZE}
              onPageChange={setCommitteePage}
              itemLabelBn="জন সদস্য"
            />
          </>
        )}

        {/* 2. CITIZEN GOVERNMENT SERVICE GUIDES */}
        {subTab === 'guides' && (
          <>
            <View style={styles.infoBanner}>
              <Text style={{ color: '#a7f3d0', fontSize: fs(11.5), fontWeight: '800' }}>
                🏛️ এলাকার সাধারণ মানুষকে সরকারি সেবা পেতে সাহায্য করুন — ভাতা, জন্ম নিবন্ধন, NID ও জমির সহজ বাংলা গাইড!
              </Text>
            </View>
            {guides.map((g) => {
              const open = expandedGuideId === g.id;
              const filteredCommittee = approvedCommittee.filter(
    (c) => selectedWing === 'ALL' || (c.wing || 'AWAMI_LEAGUE') === selectedWing
  );

  return (
                <View key={g.id} style={styles.card}>
                  <TouchableOpacity
                    onPress={() => setExpandedGuideId(open ? null : g.id)}
                    style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}
                  >
                    <Text style={{ fontSize: 26 }}>{g.icon}</Text>
                    <View style={{ flex: 1 }}>
                      <Text style={[styles.title, { fontSize: fs(13) }]}>{g.title_bn}</Text>
                      <Text style={[styles.sub, { fontSize: fs(10.5) }]}>{g.office_bn}</Text>
                    </View>
                    <Text style={{ color: '#34d399', fontWeight: '900' }}>{open ? '▲' : '▼'}</Text>
                  </TouchableOpacity>

                  <Text style={[styles.body, { fontSize: fs(11.5), marginTop: 8 }]}>{g.summary_bn}</Text>

                  {open && (
                    <View style={{ marginTop: 10, gap: 8, borderTopWidth: 1, borderTopColor: '#1e293b', paddingTop: 10 }}>
                      <Text style={{ color: isLight ? '#b45309' : '#fbbf24', fontSize: fs(11.5), fontWeight: '900' }}>
                        📄 প্রয়োজনীয় কাগজপত্র:
                      </Text>
                      {g.required_docs_bn.map((doc, i) => (
                        <Text key={i} style={{ color: theme.text, fontSize: fs(11.5), lineHeight: 18 }}>
                          ✓ {doc}
                        </Text>
                      ))}
                      <Text style={{ color: isLight ? '#047857' : '#34d399', fontSize: fs(11.5), fontWeight: '900', marginTop: 4 }}>
                        🪜 ধাপে ধাপে নিয়ম:
                      </Text>
                      {g.steps_bn.map((st, i) => (
                        <Text key={i} style={{ color: theme.textSub, fontSize: fs(11.5), lineHeight: 19 }}>
                          {st}
                        </Text>
                      ))}
                      <View style={{ flexDirection: 'row', gap: 8, marginTop: 6 }}>
                        {g.helpline && (
                          <TouchableOpacity
                            style={[styles.primaryBtn, { flex: 1 }]}
                            onPress={() => safeCall(g.title_bn, g.helpline!)}
                          >
                            <Text style={styles.primaryBtnText}>☎️ হেল্পলাইন ({g.helpline})</Text>
                          </TouchableOpacity>
                        )}
                        <TouchableOpacity
                          style={[styles.secondaryBtn, { flex: 1 }]}
                          onPress={() =>
                            Share.share({
                              message: `${g.icon} ${g.title_bn}\n\nপ্রয়োজনীয় কাগজপত্র:\n• ${g.required_docs_bn.join('\n• ')}\n\nনিয়মাবলী:\n${g.steps_bn.join('\n')}\n\n— জনসেবায় বাংলাদেশ আওয়ামী লীগ`,
                            })
                          }
                        >
                          <Text style={styles.secondaryBtnText}>📤 শেয়ার করুন</Text>
                        </TouchableOpacity>
                      </View>
                    </View>
                  )}
                </View>
              );
            })}
          </>
        )}

        {/* 3. LIVE PARTY POLLS + OFFICIAL PRESS RELEASES & LIBRARY */}
        {subTab === 'polls_notices' && (
          <>
            <Text style={[styles.sectionHead, { fontSize: fs(13.5) }]}>
              🗳️ ১-ক্লিক দলীয় মতামত ও জরিপ পোল (+১০ পয়েন্ট)
            </Text>
            {polls.slice((pollsPage - 1) * PAGE_SIZE, pollsPage * PAGE_SIZE).map((poll) => {
              const total = poll.votes_by_option.reduce((a, b) => a + b, 0) || 1;
              const voted = poll.voted_user_ids.includes(currentUser.id);
              const filteredCommittee = approvedCommittee.filter(
    (c) => selectedWing === 'ALL' || (c.wing || 'AWAMI_LEAGUE') === selectedWing
  );

  return (
                <View key={poll.id} style={styles.card}>
                  <Text style={[styles.title, { fontSize: fs(13) }]}>{poll.question_bn}</Text>
                  <Text style={[styles.sub, { fontSize: fs(10), marginBottom: 8 }]}>
                    {poll.scope_bn} • মোট ভোট: {poll.votes_by_option.reduce((a, b) => a + b, 0)}
                  </Text>
                  <View style={{ gap: 7 }}>
                    {poll.options_bn.map((opt, idx) => {
                      const cnt = poll.votes_by_option[idx] || 0;
                      const pct = Math.round((cnt / total) * 100);
                      const filteredCommittee = approvedCommittee.filter(
    (c) => selectedWing === 'ALL' || (c.wing || 'AWAMI_LEAGUE') === selectedWing
  );

  return (
                        <TouchableOpacity
                          key={idx}
                          onPress={() => handleVotePoll(poll, idx)}
                          style={{
                            backgroundColor: '#080d1a',
                            borderWidth: 1,
                            borderColor: voted ? '#10b98166' : '#334155',
                            borderRadius: 12,
                            padding: 10,
                          }}
                        >
                          <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
                            <Text style={{ color: '#fff', fontSize: fs(11.5), fontWeight: '800', flex: 1 }}>
                              {opt}
                            </Text>
                            <Text style={{ color: '#34d399', fontSize: fs(11), fontWeight: '900' }}>
                              {pct}% ({cnt})
                            </Text>
                          </View>
                          <View style={{ height: 5, backgroundColor: '#1e293b', borderRadius: 4, marginTop: 6, overflow: 'hidden' }}>
                            <View style={{ height: '100%', width: `${pct}%`, backgroundColor: '#10b981' }} />
                          </View>
                        </TouchableOpacity>
                      );
                    })}
                  </View>
                </View>
              );
            })}
            <PaginationControls
              currentPage={pollsPage}
              totalItems={polls.length}
              pageSize={PAGE_SIZE}
              onPageChange={setPollsPage}
              itemLabelBn="টি পোল"
            />

            <Text style={[styles.sectionHead, { fontSize: fs(13.5), marginTop: 8 }]}>
              📚 অফিসিয়াল প্রেস বিজ্ঞপ্তি, গঠনতন্ত্র ও দলীয় লাইব্রেরি
            </Text>
            {notices.slice((noticesPage - 1) * PAGE_SIZE, noticesPage * PAGE_SIZE).map((doc) => (
              <TouchableOpacity
                key={doc.id}
                style={styles.card}
                activeOpacity={0.85}
                onPress={() => setOpenDoc(doc)}
              >
                <View style={{ flexDirection: 'row', justifyContent: 'space-between', gap: 8 }}>
                  <Text style={[styles.title, { fontSize: fs(12.5), flex: 1 }]}>{doc.title_bn}</Text>
                  <Text style={{ color: '#38bdf8', fontSize: 10, fontWeight: '900' }}>পড়ুন →</Text>
                </View>
                <Text style={[styles.body, { fontSize: fs(11), marginTop: 4 }]} numberOfLines={2}>
                  {doc.summary_bn}
                </Text>
                <Text style={[styles.sub, { fontSize: fs(10), marginTop: 4 }]}>
                  {doc.issued_by_bn} • {doc.published_at}
                </Text>
                <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 8 }}>
                  <Text style={{ color: '#34d399', fontSize: 10, fontWeight: '700' }}>
                    ✓ পড়েছেন: {Array.isArray((doc as any).read_by) ? (doc as any).read_by.length : 0} জন
                  </Text>
                  <TouchableOpacity
                    onPress={async () => {
                      const updated = await mobileApi.ackNoticeItem(doc.id, currentUser.id, currentUser.full_name);
                      if (updated) {
                        setNotices((prev) => prev.map((x) => (x.id === doc.id ? updated : x)));
                      }
                    }}
                    style={{
                      backgroundColor: 'rgba(16,185,129,0.18)',
                      paddingHorizontal: 10,
                      paddingVertical: 4,
                      borderRadius: 8,
                      borderWidth: 1,
                      borderColor: '#10b981',
                    }}
                  >
                    <Text style={{ color: '#34d399', fontSize: 10, fontWeight: '800' }}>✅ পড়েছি / নিশ্চিত</Text>
                  </TouchableOpacity>
                </View>
              </TouchableOpacity>
            ))}
            <PaginationControls
              currentPage={noticesPage}
              totalItems={notices.length}
              pageSize={PAGE_SIZE}
              onPageChange={setNoticesPage}
              itemLabelBn="টি নোটিশ"
            />
          </>
        )}

        {/* 4. PARTY CALENDAR & NATIONAL DAYS WITH RSVP */}
        {subTab === 'calendar' && (
          <>
            <Text style={[styles.sectionHead, { fontSize: fs(13.5) }]}>
              📅 দলীয় কর্মসূচি ও জাতীয় দিবস ক্যালেন্ডার
            </Text>
            {calendar.slice((calPage - 1) * PAGE_SIZE, calPage * PAGE_SIZE).map((ev) => {
              const going = ev.rsvp_user_ids.includes(currentUser.id);
              const filteredCommittee = approvedCommittee.filter(
    (c) => selectedWing === 'ALL' || (c.wing || 'AWAMI_LEAGUE') === selectedWing
  );

  return (
                <View key={ev.id} style={styles.card}>
                  <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
                    <Text style={{ color: '#fbbf24', fontSize: fs(11), fontWeight: '900' }}>
                      📅 {ev.date_bn} • 🕒 {ev.time_bn}
                    </Text>
                    <Text style={{ color: '#34d399', fontSize: 10.5, fontWeight: '900' }}>
                      👥 {ev.rsvp_user_ids.length} জন যাবেন
                    </Text>
                  </View>
                  <Text style={[styles.title, { fontSize: fs(13), marginTop: 4 }]}>{ev.title_bn}</Text>
                  <Text style={[styles.sub, { fontSize: fs(11), marginTop: 2 }]}>📍 {ev.location_bn}</Text>
                  <Text style={[styles.body, { fontSize: fs(11.5), marginTop: 6 }]}>{ev.description_bn}</Text>
                  <TouchableOpacity
                    style={[
                      going ? styles.secondaryBtn : styles.primaryBtn,
                      { marginTop: 10 },
                    ]}
                    onPress={() => handleRsvp(ev)}
                  >
                    <Text style={going ? styles.secondaryBtnText : styles.primaryBtnText}>
                      {going ? '✅ আমি যাব (নিশ্চিতকৃত ✓)' : '🙋 আমি যাব (RSVP +১০ পয়েন্ট)'}
                    </Text>
                  </TouchableOpacity>
                </View>
              );
            })}
            <PaginationControls
              currentPage={calPage}
              totalItems={calendar.length}
              pageSize={PAGE_SIZE}
              onPageChange={setCalPage}
              itemLabelBn="টি কর্মসূচি"
            />
          </>
        )}

        {/* 5. HUMANITARIAN AID APPLICATION + YOUTH JOBS & PROBASHI HELP */}
        {subTab === 'aid_jobs' && (
          <>
            <View style={styles.card}>
              <Text style={[styles.title, { fontSize: fs(13.5) }]}>
                🤝 মানবিক সহায়তা / চিকিৎসা / ত্রাণ আবেদন
              </Text>
              <Text style={[styles.sub, { fontSize: fs(10.5), marginBottom: 8 }]}>
                অসুস্থ কর্মী, বন্যার্ত বা দরিদ্র শিক্ষার্থীর সাহায্যের আবেদন সরাসরি জেলা, কেন্দ্র ও প্রবাসী তহবিলে পৌঁছাবে।
              </Text>
              <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginBottom: 8 }}>
                {(
                  [
                    { id: 'MEDICAL_EMERGENCY', label: '🏥 চিকিৎসা' },
                    { id: 'FLOOD_DISASTER', label: '🌊 দুর্যোগ ত্রাণ' },
                    { id: 'POOR_FAMILY_RELIEF', label: '🍚 দরিদ্র পরিবার' },
                    { id: 'STUDENT_SCHOLARSHIP', label: '🎓 শিক্ষা বৃত্তি' },
                  ] as const
                ).map((t) => (
                  <TouchableOpacity
                    key={t.id}
                    onPress={() => setAidType(t.id)}
                    style={[styles.chip, aidType === t.id && styles.chipActive]}
                  >
                    <Text style={[styles.chipText, aidType === t.id && { color: '#34d399' }]}>
                      {t.label}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>
              <TextInput
                style={styles.input}
                keyboardType="number-pad"
                placeholder="প্রয়োজনীয় টাকার পরিমাণ (যেমন: ১০০০০)"
                placeholderTextColor="#64748b"
                value={aidAmount}
                onChangeText={setAidAmount}
              />
              <TextInput
                style={[styles.input, { minHeight: 70, marginTop: 8, textAlignVertical: 'top' }]}
                multiline
                placeholder="রোগী বা অসহায় পরিবারের বিস্তারিত বিবরণ ও ঠিকানা লিখুন..."
                placeholderTextColor="#64748b"
                value={aidDesc}
                onChangeText={setAidDesc}
              />
              <TouchableOpacity style={[styles.primaryBtn, { marginTop: 10 }]} onPress={handleSubmitAid}>
                <Text style={styles.primaryBtnText}>🤝 মানবিক সহায়তা আবেদন পাঠান</Text>
              </TouchableOpacity>
            </View>

            {aidList.length > 0 && (
              <View style={{ gap: 8 }}>
                <Text style={[styles.sectionHead, { fontSize: fs(13) }]}>
                  সাম্প্রতিক মানবিক আবেদনসমূহ ({aidList.length})
                </Text>
                {aidList.slice((aidPage - 1) * PAGE_SIZE, aidPage * PAGE_SIZE).map((a) => (
                  <View key={a.id} style={styles.card}>
                    <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
                      <Text style={[styles.title, { fontSize: fs(12) }]}>
                        {a.applicant_name} • ৳{a.amount_needed_bdt}
                      </Text>
                      <Text style={{ color: a.status === 'DELIVERED' ? '#34d399' : '#fbbf24', fontSize: 10, fontWeight: '900' }}>
                        {a.status}
                      </Text>
                    </View>
                    <Text style={[styles.body, { fontSize: fs(11), marginTop: 3 }]}>{a.description_bn}</Text>
                  </View>
                ))}
                <PaginationControls
                  currentPage={aidPage}
                  totalItems={aidList.length}
                  pageSize={PAGE_SIZE}
                  onPageChange={setAidPage}
                  itemLabelBn="টি আবেদন"
                />
              </View>
            )}

            <Text style={[styles.sectionHead, { fontSize: fs(13.5), marginTop: 8 }]}>
              💼 তরুণ কর্মসংস্থান, আইটি স্কিল ও প্রবাসী হেল্প ডেস্ক
            </Text>
            {jobs.slice((jobsPage - 1) * PAGE_SIZE, jobsPage * PAGE_SIZE).map((j) => (
              <View key={j.id} style={styles.card}>
                <Text style={[styles.title, { fontSize: fs(12.5) }]}>{j.title_bn}</Text>
                <Text style={{ color: '#34d399', fontSize: fs(10.5), fontWeight: '800', marginTop: 2 }}>
                  🏢 {j.organization_bn} • শেষ তারিখ: {j.deadline_bn}
                </Text>
                <Text style={[styles.body, { fontSize: fs(11.5), marginTop: 5 }]}>{j.details_bn}</Text>
                <TouchableOpacity
                  style={[styles.secondaryBtn, { marginTop: 8 }]}
                  onPress={() => {
                    if (j.contact_or_link.startsWith('http')) {
                      Linking.openURL(j.contact_or_link).catch(() => {});
                    } else {
                      safeCall(j.organization_bn, j.contact_or_link);
                    }
                  }}
                >
                  <Text style={styles.secondaryBtnText}>
                    {j.contact_or_link.startsWith('http')
                      ? '🌐 ওয়েবসাইটে আবেদন দেখুন'
                      : `📞 কল করে তথ্য জানুন (${j.contact_or_link})`}
                  </Text>
                </TouchableOpacity>
              </View>
            ))}
            <PaginationControls
              currentPage={jobsPage}
              totalItems={jobs.length}
              pageSize={PAGE_SIZE}
              onPageChange={setJobsPage}
              itemLabelBn="টি বিজ্ঞপ্তি"
            />
          </>
        )}

        {/* 6. LEADERBOARD + DIGITAL MERIT CERTIFICATE + REFERRAL INVITE + BIRTHDAY/MEMORIAL WISHES */}
        {subTab === 'leaderboard' && (
          <>
            {/* My Digital Merit Certificate & Referral Card */}
            <View style={[styles.card, { backgroundColor: '#052e16', borderColor: '#10b98188' }]}>
              <Text style={{ color: '#fbbf24', fontSize: fs(12), fontWeight: '900' }}>
                {myCertTier}
              </Text>
              <Text style={{ color: '#fff', fontSize: fs(15), fontWeight: '900', marginTop: 2 }}>
                {currentUser.full_name} — 🏅 {currentUser.loyalty_points} পয়েন্ট
              </Text>
              <Text style={{ color: '#a7f3d0', fontSize: fs(11), marginTop: 3 }}>
                আমার রেফারেল কোড: {myReferralCode} (নতুন কর্মী যুক্ত করলে +২৫ পয়েন্ট!)
              </Text>
              <View style={{ flexDirection: 'row', gap: 8, marginTop: 10 }}>
                <TouchableOpacity
                  style={[styles.primaryBtn, { flex: 1 }]}
                  onPress={() => setShowCertModal(true)}
                >
                  <Text style={styles.primaryBtnText} numberOfLines={1}>
                    🏆 আমার সনদ দেখুন
                  </Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={[styles.secondaryBtn, { flex: 1 }]}
                  onPress={handleShareReferral}
                >
                  <Text style={styles.secondaryBtnText} numberOfLines={1}>
                    👥 রেফারেল শেয়ার
                  </Text>
                </TouchableOpacity>
              </View>
            </View>

            <Text style={[styles.sectionHead, { fontSize: fs(13.5) }]}>
              🏆 মাসিক সেরা সক্রিয় কর্মী লিডারবোর্ড ({leaderboard.length} জন)
            </Text>
            {leaderboard.slice((lbPage - 1) * PAGE_SIZE, lbPage * PAGE_SIZE).map((row) => (
              <View key={row.id} style={styles.cardRow}>
                <View style={styles.rankBadge}>
                  <Text style={{ color: '#fbbf24', fontWeight: '900', fontSize: 12 }}>#{row.rank}</Text>
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={[styles.title, { fontSize: fs(12.5) }]} numberOfLines={1}>
                    {row.full_name}
                  </Text>
                  <Text style={[styles.sub, { fontSize: fs(10) }]} numberOfLines={1}>
                    {row.unit_name_bn} • {row.certificate_tier_bn}
                  </Text>
                </View>
                <Text style={{ color: '#fbbf24', fontSize: fs(12), fontWeight: '900' }}>
                  🏅 {row.loyalty_points}
                </Text>
              </View>
            ))}
            <PaginationControls
              currentPage={lbPage}
              totalItems={leaderboard.length}
              pageSize={PAGE_SIZE}
              onPageChange={setLbPage}
              itemLabelBn="জন কর্মী"
            />

            {/* 1-Tap Birthday & Memorial Wishes */}
            <Text style={[styles.sectionHead, { fontSize: fs(13.5), marginTop: 8 }]}>
              🎂 সহযোদ্ধাদের জন্মদিন শুভেচ্ছা ও দোয়া/শোকবার্তা
            </Text>
            {approvedCommittee
              .filter((c) => c.id !== currentUser.id)
              .slice(0, 6)
              .map((peer) => (
                <View key={peer.id} style={styles.cardRow}>
                  <View style={{ flex: 1 }}>
                    <Text style={[styles.title, { fontSize: fs(12) }]} numberOfLines={1}>
                      {peer.full_name}
                    </Text>
                    <Text style={[styles.sub, { fontSize: fs(10) }]} numberOfLines={1}>
                      {peer.designation_bn || peer.unit_name_bn}
                    </Text>
                  </View>
                  <View style={{ flexDirection: 'row', gap: 6 }}>
                    <TouchableOpacity
                      style={[styles.callPill, { backgroundColor: '#10b981' }]}
                      onPress={() => handleSendGreeting(peer, 'BIRTHDAY')}
                    >
                      <Text style={styles.callPillText} numberOfLines={1}>
                        🎂 শুভেচ্ছা
                      </Text>
                    </TouchableOpacity>
                    <TouchableOpacity
                      style={[styles.callPill, { backgroundColor: '#334155' }]}
                      onPress={() => handleSendGreeting(peer, 'MEMORIAL')}
                    >
                      <Text style={[styles.callPillText, { color: '#e2e8f0' }]} numberOfLines={1}>
                        🤲 দোয়া
                      </Text>
                    </TouchableOpacity>
                  </View>
                </View>
              ))}
          </>
        )}
      </ScrollView>

      {/* Full Official Notice / Library Document Modal */}
      <Modal visible={openDoc !== null} animationType="slide" onRequestClose={() => setOpenDoc(null)}>
        {openDoc && (
          <View style={{ flex: 1, backgroundColor: '#080d1a' }}>
            <View style={styles.modalHeader}>
              <TouchableOpacity onPress={() => setOpenDoc(null)} style={styles.modalBackBtn}>
                <Text style={{ color: '#fff', fontWeight: '900', fontSize: 12 }}>← বন্ধ</Text>
              </TouchableOpacity>
              <Text style={{ color: '#fff', fontWeight: '900', fontSize: 13 }} numberOfLines={1}>
                📚 দলীয় লাইব্রেরি ও বিজ্ঞপ্তি
              </Text>
              <TouchableOpacity
                onPress={() =>
                  Share.share({
                    message: `📚 ${openDoc.title_bn}\n\n${openDoc.full_body_bn}\n\n— ${openDoc.issued_by_bn}`,
                  })
                }
                style={styles.callPill}
              >
                <Text style={styles.callPillText}>📤 শেয়ার</Text>
              </TouchableOpacity>
            </View>
            <ScrollView contentContainerStyle={{ padding: 16, gap: 12 }}>
              <Text style={{ color: theme.text, fontSize: fs(16), fontWeight: '900', lineHeight: 24 }}>
                {openDoc.title_bn}
              </Text>
              <Text style={{ color: isLight ? '#047857' : '#34d399', fontSize: fs(11), fontWeight: '800' }}>
                {openDoc.issued_by_bn} • {openDoc.published_at}
              </Text>
              <View style={styles.card}>
                <Text selectable style={{ color: theme.text, fontSize: fs(14), lineHeight: 24 }}>
                  {openDoc.full_body_bn}
                </Text>
              </View>
            </ScrollView>
          </View>
        )}
      </Modal>

      {/* Shareable Digital Merit Certificate Modal */}
      <Modal visible={showCertModal} transparent animationType="fade" onRequestClose={() => setShowCertModal(false)}>
        <View style={{ flex: 1, backgroundColor: 'rgba(2,6,23,0.9)', justifyContent: 'center', padding: 18 }}>
          <View
            style={{
              backgroundColor: '#052e16',
              borderRadius: 24,
              padding: 22,
              borderWidth: 2,
              borderColor: '#fbbf24',
              alignItems: 'center',
            }}
          >
            <Text style={{ fontSize: 36 }}>⛵</Text>
            <Text style={{ color: '#fbbf24', fontSize: 12, fontWeight: '900', marginTop: 4 }}>
              বাংলাদেশ আওয়ামী লীগ • ডিজিটাল সম্মাননা সনদ
            </Text>
            <Text style={{ color: '#fff', fontSize: 18, fontWeight: '900', marginTop: 10, textAlign: 'center' }}>
              {currentUser.full_name}
            </Text>
            <Text style={{ color: '#34d399', fontSize: 12, fontWeight: '800', marginTop: 4, textAlign: 'center' }}>
              {ROLE_LABELS_BN[currentUser.role]} • {currentUser.unit_name_bn || 'বাংলাদেশ'}
            </Text>
            <View
              style={{
                marginTop: 14,
                backgroundColor: '#451a03',
                borderWidth: 1,
                borderColor: '#fbbf2488',
                borderRadius: 14,
                paddingHorizontal: 16,
                paddingVertical: 10,
                alignItems: 'center',
              }}
            >
              <Text style={{ color: '#fde68a', fontSize: 13, fontWeight: '900' }}>{myCertTier}</Text>
              <Text style={{ color: '#fff', fontSize: 15, fontWeight: '900', marginTop: 2 }}>
                🏅 মোট অর্জিত পয়েন্ট: {currentUser.loyalty_points}
              </Text>
            </View>
            <Text style={{ color: '#cbd5e1', fontSize: 11, textAlign: 'center', marginTop: 12, lineHeight: 18 }}>
              সাংগঠনিক নিষ্ঠা, জনসংযোগ ও তৃণমূল কর্মকাণ্ডে সক্রিয় অবদানের স্বীকৃতিস্বরূপ এই ডিজিটাল প্রশংসাপত্র প্রদান করা হলো। জয় বাংলা!
            </Text>
            <View style={{ flexDirection: 'row', gap: 10, marginTop: 18, width: '100%' }}>
              <TouchableOpacity
                style={[styles.secondaryBtn, { flex: 1 }]}
                onPress={() => setShowCertModal(false)}
              >
                <Text style={styles.secondaryBtnText}>বন্ধ করুন</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.primaryBtn, { flex: 1 }]}
                onPress={handleShareCertificate}
              >
                <Text style={styles.primaryBtnText}>📤 শেয়ার করুন</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
};

const baseStyles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#080d1a' },
  tabStrip: {
    maxHeight: 52,
    paddingVertical: 8,
    backgroundColor: '#0f172a',
    borderBottomWidth: 1,
    borderBottomColor: '#1e293b',
  },
  tabPill: {
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 12,
    backgroundColor: '#080d1a',
    borderWidth: 1,
    borderColor: '#1e293b',
  },
  tabPillActive: { backgroundColor: '#10b98125', borderColor: '#10b981' },
  tabText: { color: '#94a3b8', fontSize: 11.5, fontWeight: '800' },
  tabTextActive: { color: '#34d399', fontWeight: '900' },
  sectionHead: { color: '#f8fafc', fontWeight: '900', marginBottom: 2 },
  infoBanner: {
    backgroundColor: '#052e16',
    borderWidth: 1,
    borderColor: '#10b98155',
    borderRadius: 14,
    padding: 12,
  },
  card: {
    backgroundColor: '#0f172a',
    borderRadius: 16,
    padding: 13,
    borderWidth: 1,
    borderColor: '#1e293b',
  },
  cardRow: {
    backgroundColor: '#0f172a',
    borderRadius: 14,
    padding: 12,
    borderWidth: 1,
    borderColor: '#1e293b',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  title: { color: '#fff', fontWeight: '900' },
  sub: { color: '#94a3b8', marginTop: 2 },
  body: { color: '#cbd5e1', lineHeight: 19 },
  callPill: {
    backgroundColor: '#10b981',
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 10,
  },
  callPillText: { color: '#03150e', fontSize: 11, fontWeight: '900' },
  primaryBtn: {
    backgroundColor: '#10b981',
    paddingVertical: 10,
    paddingHorizontal: 12,
    borderRadius: 12,
    alignItems: 'center',
  },
  primaryBtnText: { color: '#03150e', fontSize: 12, fontWeight: '900' },
  secondaryBtn: {
    backgroundColor: '#1e293b',
    paddingVertical: 10,
    paddingHorizontal: 12,
    borderRadius: 12,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#334155',
  },
  secondaryBtnText: { color: '#38bdf8', fontSize: 12, fontWeight: '900' },
  chip: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 10,
    backgroundColor: '#080d1a',
    borderWidth: 1,
    borderColor: '#334155',
  },
  chipActive: { borderColor: '#10b981', backgroundColor: '#10b98122' },
  chipText: { color: '#94a3b8', fontSize: 11, fontWeight: '800' },
  input: {
    backgroundColor: '#080d1a',
    borderWidth: 1,
    borderColor: '#1e293b',
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 9,
    color: '#fff',
    fontSize: 12.5,
  },
  rankBadge: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: '#451a03',
    borderWidth: 1,
    borderColor: '#fbbf2466',
    alignItems: 'center',
    justifyContent: 'center',
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 14,
    paddingVertical: 12,
    backgroundColor: '#0f172a',
    borderBottomWidth: 1,
    borderBottomColor: '#1e293b',
  },
  modalBackBtn: {
    backgroundColor: '#1e293b',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 10,
  },
});
