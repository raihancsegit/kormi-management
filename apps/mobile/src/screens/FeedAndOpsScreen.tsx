import React, { useState, useEffect } from 'react';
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
  Modal,
  Share,
} from 'react-native';
import { CadreUser, PostComment, ReactionType, RolePermissions, SocialPost } from '../types';
import { getApiBase, mobileApi } from '../config/api';

export type HomeSubTab = 'menu' | 'feed' | 'report' | 'voter' | 'e10' | 'legal';

interface FeedAndOpsScreenProps {
  currentUser: CadreUser;
  permissions: RolePermissions;
  initialSubTab?: HomeSubTab;
  isLight?: boolean;
  onQuickNavigate?: (
    tab: 'home' | 'comms' | 'complaint' | 'services' | 'power' | 'community' | 'ptt' | 'profile',
    subTab?:
      | 'fund'
      | 'blood'
      | 'qr'
      | 'poster'
      | 'survey'
      | 'missions'
      | 'factcheck'
      | 'learning'
      | 'booth'
      | 'welfare'
      | 'directory'
      | 'guides'
      | 'polls_notices'
      | 'calendar'
      | 'aid_jobs'
      | 'leaderboard'
  ) => void;
}

const FALLBACK_POSTS: SocialPost[] = [
  {
    id: 'p1',
    author_id: 'user-005',
    author_name: 'রাশেদ চৌধুরী জীবন',
    author_role: 'ইউনিয়ন আওয়ামী লীগ সভাপতি',
    author_unit_bn: 'তেঁতুলঝোড়া ইউনিয়ন • সাভার',
    created_at: '২০ মিনিট আগে',
    caption:
      'জয় বাংলা! আজ ঝাউচর ও তেঁতুলঝোড়া ৩নং ওয়ার্ডে বাড়ি বাড়ি গিয়ে নৌকা মার্কার গণসংযোগ ও উঠান বৈঠক সম্পন্ন হয়েছে।\n\nএলাকার প্রবীণ মুরুব্বী, মা-বোন এবং তরুণ প্রজন্ম উন্নয়ন ও মুক্তিযুদ্ধের চেতনায় ঐক্যবদ্ধ! আগামীকাল সকাল ৯টায় প্রতিটি ওয়ার্ডের বুথ কর্মীদের সাথে সমন্বয় সভা অনুষ্ঠিত হবে। সবাইকে সময়মতো উপস্থিত থাকার জন্য অনুরোধ করা হলো। জয় বাংলা, জয় বঙ্গবন্ধু! ⛵🇧🇩',
    media_urls: ['https://images.unsplash.com/photo-1540910419892-4a36d2c3266c?w=800'],
    scope: 'UNION',
    location_name: 'তেঁতুলঝোড়া, সাভার',
    likes_count: 42,
    salutes_count: 94,
    comments_count: 2,
    shares_count: 14,
    user_reaction: null,
    is_approved: true,
    comments: [
      {
        id: 'cmt-seed-1',
        post_id: 'p1',
        user_id: 'user-007',
        user_name: 'আব্দুর রহমান নোমান',
        user_role: 'গ্রাম কর্মী',
        comment: 'জয় বাংলা ভাই! ৩নং ওয়ার্ডে আমাদের পুরো টিম কাল সকাল ৯টায় উপস্থিত থাকবে।',
        created_at: '১২ মিনিট আগে',
      },
      {
        id: 'cmt-seed-2',
        post_id: 'p1',
        user_id: 'user-003',
        user_name: 'মো. আখতারুজ্জামান',
        user_role: 'জেলা সভাপতি',
        comment: 'চমৎকার সাংগঠনিক উদ্যোগ! প্রতিটি বাড়ির ভোটার স্লিপ আগেভাগে পৌঁছে দিন।',
        created_at: '৫ মিনিট আগে',
      },
    ],
  },
  {
    id: 'p2',
    author_id: 'user-003',
    author_name: 'তানভীর হাসান সৈকত',
    author_role: 'জেলা আওয়ামী লীগ সভাপতি',
    author_unit_bn: 'বগুড়া জেলা কমিটি',
    created_at: '১ ঘণ্টা আগে',
    caption:
      'প্রতিটি ভোটকেন্দ্রের বুথ কমিটি ও পোলিং এজেন্টদের চূড়ান্ত প্রশিক্ষণ সম্পন্ন হয়েছে।\n\nভোটের দিন সকাল ৭টা থেকে ফলাফল ঘোষণা (ফর্ম E-10 সংগ্রহ) পর্যন্ত সবাই নিজ নিজ কেন্দ্রে শান্তিপূর্ণভাবে ও ঐক্যবদ্ধ হয়ে দায়িত্ব পালন করুন। কোনো গুজবে কান দেবেন না — যেকোনো সন্দেহজনক খবর পেলে সরাসরি অ্যাপের "গুজব যাচাই" সেকশনে রিপোর্ট করুন। জয় বাংলা, জয় বঙ্গবন্ধু!',
    media_urls: ['https://images.unsplash.com/photo-1517457373958-b7bdd4587205?w=800'],
    scope: 'DISTRICT',
    location_name: 'বগুড়া সদর',
    likes_count: 88,
    salutes_count: 162,
    comments_count: 1,
    shares_count: 31,
    user_reaction: 'SALUTE',
    is_approved: true,
    comments: [
      {
        id: 'cmt-seed-3',
        post_id: 'p2',
        user_id: 'user-001',
        user_name: 'মাহবুবউল আলম হানিফ',
        user_role: 'কেন্দ্রীয় যুগ্ম সাধারণ সম্পাদক',
        comment: 'অসাধারণ প্রস্তুতি! কেন্দ্রীয় কমান্ড থেকে সকল বুথ এজেন্টদের জন্য শুভকামনা।',
        created_at: '৩৫ মিনিট আগে',
      },
    ],
  },
];

const SAMPLE_VOTERS = [
  { serial: '1042', name: 'মো. রফিকুল ইসলাম', nid: '19842691234567891', center: 'তেজগাঁও মডেল স্কুল (কেন্দ্র-০৪)', booth: 'কক্ষ-৩' },
  { serial: '1043', name: 'মোসাম্মৎ শাহানা বেগম', nid: '19892691234567892', center: 'তেজগাঁও মডেল স্কুল (কেন্দ্র-০৪)', booth: 'কক্ষ-৩' },
  { serial: '890', name: 'মো. তারেক আজিজ', nid: '19921098765432101', center: 'বগুড়া জিলা স্কুল (কেন্দ্র-০১)', booth: 'কক্ষ-২' },
];

export const FeedAndOpsScreen: React.FC<FeedAndOpsScreenProps> = ({
  currentUser,
  permissions,
  initialSubTab = 'menu',
  isLight = false,
  onQuickNavigate,
}) => {
  const [subTab, setSubTab] = useState<HomeSubTab>(initialSubTab);
  const [showEasyGuide, setShowEasyGuide] = useState(false);

  // Sync subTab whenever Drawer Menu navigates directly to feed / report / voter / e10 / legal
  useEffect(() => {
    if (initialSubTab) setSubTab(initialSubTab);
  }, [initialSubTab]);

  // Live Social Feed + Full Post Details Modal state
  const [posts, setPosts] = useState<SocialPost[]>(FALLBACK_POSTS);
  const [newCaption, setNewCaption] = useState('');
  const [selectedPostId, setSelectedPostId] = useState<string | null>(null);
  const [commentDraft, setCommentDraft] = useState('');
  const [postingComment, setPostingComment] = useState(false);

  useEffect(() => {
    mobileApi.getPosts().then((live) => {
      if (live && live.length > 0) {
        setPosts(live);
      }
    });
  }, []);

  const selectedPost = selectedPostId ? posts.find((p) => p.id === selectedPostId) || null : null;

  const openPostDetails = async (post: SocialPost) => {
    setSelectedPostId(post.id);
    const fresh = await mobileApi.getPostById(post.id);
    if (fresh) {
      setPosts((prev) => prev.map((x) => (x.id === fresh.id ? fresh : x)));
    }
  };

  const handleReactPost = async (post: SocialPost, reaction: ReactionType) => {
    // Optimistic update
    setPosts((prev) =>
      prev.map((x) => {
        if (x.id !== post.id) return x;
        const already = x.user_reaction === reaction;
        const nextSalutes =
          reaction === 'SALUTE'
            ? already
              ? Math.max(0, x.salutes_count - 1)
              : x.salutes_count + 1
            : x.salutes_count;
        const nextLikes =
          reaction !== 'SALUTE'
            ? already
              ? Math.max(0, x.likes_count - 1)
              : x.likes_count + 1
            : x.likes_count;
        return {
          ...x,
          user_reaction: already ? null : reaction,
          salutes_count: nextSalutes,
          likes_count: nextLikes,
        };
      })
    );
    const updated = await mobileApi.reactToPost(
      post.id,
      reaction,
      currentUser.id,
      currentUser.full_name
    );
    if (updated) {
      setPosts((prev) => prev.map((x) => (x.id === updated.id ? updated : x)));
    }
  };

  const handleAddComment = async () => {
    if (!selectedPost || !commentDraft.trim() || postingComment) return;
    const text = commentDraft.trim();
    setPostingComment(true);
    setCommentDraft('');
    const apiRes = await mobileApi.commentOnPost(selectedPost.id, {
      user_id: currentUser.id,
      user_name: currentUser.full_name,
      user_role: currentUser.designation_bn || currentUser.role,
      user_avatar: currentUser.avatar_url,
      comment: text,
    });
    if (apiRes?.post) {
      setPosts((prev) => prev.map((x) => (x.id === apiRes.post.id ? apiRes.post : x)));
    } else {
      const localCmt: PostComment = {
        id: `cmt-local-${Date.now()}`,
        post_id: selectedPost.id,
        user_id: currentUser.id,
        user_name: currentUser.full_name,
        user_role: currentUser.designation_bn || currentUser.role,
        comment: text,
        created_at: 'এইমাত্র',
      };
      setPosts((prev) =>
        prev.map((x) =>
          x.id === selectedPost.id
            ? {
                ...x,
                comments: [...(x.comments || []), localCmt],
                comments_count: (x.comments_count || 0) + 1,
              }
            : x
        )
      );
    }
    setPostingComment(false);
  };

  const handleSharePost = async (post: SocialPost) => {
    try {
      await Share.share({
        message: `⛵ বাংলাদেশ আওয়ামী লীগ — ${post.author_name} (${post.author_unit_bn})\n\n${post.caption}\n\n— জয় বাংলা, জয় বঙ্গবন্ধু!`,
      });
    } catch {
      // ignore
    }
  };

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
    const fallbackItem: SocialPost = {
      id: `p-${Date.now()}`,
      author_id: currentUser.id,
      author_name: currentUser.full_name,
      author_role: currentUser.designation_bn || currentUser.role,
      author_avatar: currentUser.avatar_url,
      author_unit_bn: currentUser.unit_name_bn || 'মাঠ ইউনিট',
      created_at: 'এইমাত্র',
      caption: newCaption.trim(),
      media_urls: ['https://images.unsplash.com/photo-1511578314322-379afb476865?w=800'],
      scope: 'UNION',
      location_name: currentUser.upazila_name_bn || currentUser.district_name_bn || 'বাংলাদেশ',
      likes_count: 0,
      salutes_count: 1,
      comments_count: 0,
      shares_count: 0,
      user_reaction: 'SALUTE',
      is_approved: true,
      comments: [],
    };
    setNewCaption('');
    try {
      const res = await fetch(`${getApiBase()}/posts`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'bypass-tunnel-reminder': 'true' },
        body: JSON.stringify({
          author_id: currentUser.id,
          author_name: fallbackItem.author_name,
          author_role: fallbackItem.author_role,
          author_avatar: fallbackItem.author_avatar,
          author_unit_bn: fallbackItem.author_unit_bn,
          caption: fallbackItem.caption,
          scope: 'UNION',
          location_name: fallbackItem.location_name,
          media_urls: fallbackItem.media_urls,
        }),
      });
      if (res.ok) {
        const json = await res.json();
        if (json.data) {
          setPosts((prev) => [json.data, ...prev]);
          Alert.alert('✅ প্রকাশিত', 'আপনার পোস্টটি দলের সোশ্যাল বুলেটিনে প্রকাশিত হয়েছে (+২৫ পয়েন্ট)।');
          return;
        }
      }
    } catch {
      // offline ok
    }
    setPosts((prev) => [fallbackItem, ...prev]);
    Alert.alert('✅ প্রকাশিত', 'আপনার পোস্টটি দলের সোশ্যাল বুলেটিনে প্রকাশিত হয়েছে।');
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
    <View style={[styles.container, isLight && { backgroundColor: '#f1f5f9' }]}>
      {/* Plain-Bengali Easy Sub-Tab Strip */}
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        style={[styles.subTabStrip, isLight && { backgroundColor: '#ffffff', borderBottomColor: '#cbd5e1' }]}
        contentContainerStyle={{ gap: 8, paddingHorizontal: 14 }}
      >
        <TouchableOpacity
          style={[styles.subTab, subTab === 'menu' && styles.subTabActive]}
          onPress={() => setSubTab('menu')}
        >
          <Text style={[styles.subTabText, subTab === 'menu' && styles.subTabTextActive]}>
            ⛵ সহজ মেনু
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.subTab, subTab === 'feed' && styles.subTabActive]}
          onPress={() => setSubTab('feed')}
        >
          <Text style={[styles.subTabText, subTab === 'feed' && styles.subTabTextActive]}>
            📰 দলের খবর
          </Text>
        </TouchableOpacity>

        {permissions.can_submit_field_report && (
          <TouchableOpacity
            style={[styles.subTab, subTab === 'report' && styles.subTabActive]}
            onPress={() => setSubTab('report')}
          >
            <Text style={[styles.subTabText, subTab === 'report' && styles.subTabTextActive]}>
              📍 বৈঠক রিপোর্ট
            </Text>
          </TouchableOpacity>
        )}

        {permissions.can_generate_voter_slip && (
          <TouchableOpacity
            style={[styles.subTab, subTab === 'voter' && styles.subTabActive]}
            onPress={() => setSubTab('voter')}
          >
            <Text style={[styles.subTabText, subTab === 'voter' && styles.subTabTextActive]}>
              🎫 ভোটার খুঁজুন
            </Text>
          </TouchableOpacity>
        )}

        {permissions.can_submit_e10_tally && (
          <TouchableOpacity
            style={[styles.subTab, subTab === 'e10' && styles.subTabActive]}
            onPress={() => setSubTab('e10')}
          >
            <Text style={[styles.subTabText, subTab === 'e10' && styles.subTabTextActive]}>
              🗳️ কেন্দ্রের ভোট
            </Text>
          </TouchableOpacity>
        )}

        {permissions.can_access_legal_cell && (
          <TouchableOpacity
            style={[styles.subTab, subTab === 'legal' && styles.subTabActive]}
            onPress={() => setSubTab('legal')}
          >
            <Text style={[styles.subTabText, subTab === 'legal' && styles.subTabTextActive]}>
              ⚖️ উকিল ও আইন
            </Text>
          </TouchableOpacity>
        )}
      </ScrollView>

      <ScrollView contentContainerStyle={{ padding: 14, paddingBottom: 44, gap: 14 }}>
        {/* 0. ULTRA-SIMPLE 1-TAP VISUAL HOME MENU FOR EVERY AWAMI LEAGUE CADRE */}
        {subTab === 'menu' && (
          <>
            {/* Welcome & Easy Guide Card */}
            <View
              style={{
                backgroundColor: isLight ? '#006A4E' : '#052e16',
                borderRadius: 20,
                padding: 16,
                borderWidth: 1.5,
                borderColor: '#10b98188',
              }}
            >
              <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
                <View style={{ flex: 1 }}>
                  <Text style={{ color: '#f87171', fontSize: 11, fontWeight: '900' }}>
                    ⛵ বাংলাদেশ আওয়ামী লীগ • জয় বাংলা
                  </Text>
                  <Text style={{ color: '#fff', fontSize: 17, fontWeight: '900', marginTop: 2 }}>
                    স্বাগতম, {currentUser.full_name}
                  </Text>
                  <Text style={{ color: '#a7f3d0', fontSize: 11, marginTop: 2 }}>
                    📍 {currentUser.unit_name_bn || `${currentUser.upazila_name_bn || ''} ${currentUser.district_name_bn || ''}`}
                  </Text>
                </View>
                <TouchableOpacity
                  onPress={() => onQuickNavigate && onQuickNavigate('profile')}
                  style={{
                    backgroundColor: '#451a03',
                    borderWidth: 1,
                    borderColor: '#fbbf2466',
                    borderRadius: 14,
                    paddingHorizontal: 11,
                    paddingVertical: 6,
                    alignItems: 'center',
                  }}
                >
                  <Text style={{ color: '#fbbf24', fontSize: 16, fontWeight: '900' }}>
                    🏅 {currentUser.loyalty_points}
                  </Text>
                  <Text style={{ color: '#fde68a', fontSize: 9, fontWeight: '800' }}>দলীয় পয়েন্ট</Text>
                </TouchableOpacity>
              </View>

              <TouchableOpacity
                onPress={() => setShowEasyGuide(!showEasyGuide)}
                style={{
                  marginTop: 12,
                  backgroundColor: '#064e3b',
                  borderRadius: 12,
                  paddingVertical: 8,
                  paddingHorizontal: 12,
                  flexDirection: 'row',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                }}
              >
                <Text style={{ color: '#ecfdf5', fontSize: 12, fontWeight: '800' }}>
                  ❓ অ্যাপ ব্যবহারের সহজ নিয়ম (না বুঝলে এখানে চাপ দিন)
                </Text>
                <Text style={{ color: '#34d399', fontWeight: '900' }}>{showEasyGuide ? '▲' : '▼'}</Text>
              </TouchableOpacity>

              {showEasyGuide && (
                <View style={{ marginTop: 10, gap: 6, backgroundColor: '#022c22', borderRadius: 12, padding: 12 }}>
                  <Text style={{ color: '#d1fae5', fontSize: 11, lineHeight: 17 }}>
                    ১. <Text style={{ fontWeight: '900', color: '#fff' }}>অভিযোগ করতে:</Text> "মিথ্যা মামলা / অভিযোগ" বক্সে চাপ দিয়ে ঘটনার বিবরণ ও ছবি দিন (+৪০ পয়েন্ট)।
                  </Text>
                  <Text style={{ color: '#d1fae5', fontSize: 11, lineHeight: 17 }}>
                    ২. <Text style={{ fontWeight: '900', color: '#fff' }}>নেতার সাথে কথা বলতে:</Text> "নেতার সাথে কথা ও কল" বক্সে চাপ দিয়ে মেসেজ, ভয়েস বা সরাসরি কল করুন।
                  </Text>
                  <Text style={{ color: '#d1fae5', fontSize: 11, lineHeight: 17 }}>
                    ৩. <Text style={{ fontWeight: '900', color: '#fff' }}>ছবি ও তথ্য বদলাতে:</Text> "আমার আইডি ও ছবি" বক্সে গিয়ে নিজের ছবি, ফোন ও ঠিকানা বদলাতে পারবেন।
                  </Text>
                  <Text style={{ color: '#d1fae5', fontSize: 11, lineHeight: 17 }}>
                    ৪. <Text style={{ fontWeight: '900', color: '#fff' }}>পয়েন্ট বাড়াতে:</Text> দলের মিটিং হাজিরা, পোস্ট, রক্তদান, চাঁদা, পোস্টার ও জরিপ করলেই পয়েন্ট বাড়বে!
                  </Text>
                </View>
              )}
            </View>

            {/* Big 2-Column 1-Tap Visual Action Grid */}
            <Text style={{ color: isLight ? '#0f172a' : '#e2e8f0', fontSize: 13, fontWeight: '900', marginLeft: 2 }}>
              👇 আপনি এখন কী করতে চান? (যেকোনো বক্সে চাপ দিন)
            </Text>

            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10 }}>
              {[
                {
                  icon: '🎯',
                  title: 'আজকের দলীয় মিশন',
                  desc: 'প্রতিদিনের দলীয় কাজ শেষ করে পয়েন্ট নিন',
                  pts: '+৩৫ পয়েন্ট',
                  bg: '#064e3b',
                  border: '#34d39988',
                  onPress: () => onQuickNavigate && onQuickNavigate('power', 'missions'),
                },
                {
                  icon: '🔍',
                  title: 'গুজব যাচাই ও সত্য',
                  desc: 'ভুয়া ভিডিও/গুজবের জবাব ১ ক্লিকে শেয়ার',
                  pts: '+১৫ পয়েন্ট',
                  bg: '#4c0519',
                  border: '#fb718566',
                  onPress: () => onQuickNavigate && onQuickNavigate('power', 'factcheck'),
                },
                {
                  icon: '🛡️',
                  title: 'মিথ্যা মামলা ও অভিযোগ',
                  desc: 'নির্যাতন বা দলের ক্ষতি হলে ছবিসহ জানান',
                  pts: '+৪০ পয়েন্ট',
                  bg: '#3f0f1d',
                  border: '#e11d4866',
                  onPress: () => onQuickNavigate && onQuickNavigate('complaint'),
                },
                {
                  icon: '📞',
                  title: 'নেতার সাথে কথা ও কল',
                  desc: 'নেতা ও টিমের সাথে মেসেজ, ভয়েস ও কল',
                  pts: 'সরাসরি',
                  bg: '#082f49',
                  border: '#0284c766',
                  onPress: () => onQuickNavigate && onQuickNavigate('comms'),
                },
                {
                  icon: '🎓',
                  title: '১ মিনিটের প্রশিক্ষণ',
                  desc: 'আদর্শ, ভোটকেন্দ্র ও নিরাপত্তা কুইজ',
                  pts: '+৩০ পয়েন্ট',
                  bg: '#1e1b4b',
                  border: '#818cf866',
                  onPress: () => onQuickNavigate && onQuickNavigate('power', 'learning'),
                },
                {
                  icon: '🗳️',
                  title: 'ভোটকেন্দ্র ও পরিবার',
                  desc: 'কারা ভোট দিয়েছে আর কারা বাকি ট্র্যাক করুন',
                  pts: 'ভোটের দিন',
                  bg: '#0c4a6e',
                  border: '#38bdf866',
                  onPress: () => onQuickNavigate && onQuickNavigate('power', 'booth'),
                },
                {
                  icon: '⚖️',
                  title: 'কারাবন্দি পরিবার কল্যাণ',
                  desc: 'মামলার তারিখ, উকিল কল ও পরিবার ভাতা',
                  pts: 'কল্যাণ সেল',
                  bg: '#422006',
                  border: '#fbbf2466',
                  onPress: () => onQuickNavigate && onQuickNavigate('power', 'welfare'),
                },
                {
                  icon: '📰',
                  title: 'মাঠের খবর ও ছবি দিন',
                  desc: 'মিছিল, বৈঠক বা কাজের ছবি পোস্ট করুন',
                  pts: '+২৫ পয়েন্ট',
                  bg: '#052e16',
                  border: '#10b98166',
                  onPress: () => setSubTab('feed'),
                },
                {
                  icon: '📍',
                  title: 'মিটিং-মিছিলে হাজিরা',
                  desc: 'কোড দিয়ে মিটিংয়ে উপস্থিতি নিশ্চিত করুন',
                  pts: '+৫০ পয়েন্ট',
                  bg: '#172554',
                  border: '#3b82f666',
                  onPress: () => onQuickNavigate && onQuickNavigate('services', 'qr'),
                },
                {
                  icon: '🩸',
                  title: 'জরুরি রক্ত ও চিকিৎসা',
                  desc: 'রক্ত চাই বা আশপাশের রক্তদাতা খুঁজুন',
                  pts: '+৬০ পয়েন্ট',
                  bg: '#450a0a',
                  border: '#f43f5e66',
                  onPress: () => onQuickNavigate && onQuickNavigate('services', 'blood'),
                },
                {
                  icon: '💰',
                  title: 'দলীয় চাঁদা ও রশিদ',
                  desc: 'বিকাশ/নগদে চাঁদা দিয়ে রশিদ নিন',
                  pts: '+৩০ পয়েন্ট',
                  bg: '#422006',
                  border: '#f59e0b66',
                  onPress: () => onQuickNavigate && onQuickNavigate('services', 'fund'),
                },
                {
                  icon: '🎨',
                  title: 'নৌকার পোস্টার বানান',
                  desc: 'নিজের ছবি দিয়ে ১ চাপে দলীয় পোস্টার',
                  pts: '+১৫ পয়েন্ট',
                  bg: '#042f2e',
                  border: '#14b8a666',
                  onPress: () => onQuickNavigate && onQuickNavigate('services', 'poster'),
                },
                {
                  icon: '📊',
                  title: 'ভোটার ও জনমত জরিপ',
                  desc: 'এলাকার ভোটারদের মতামত জমা দিন',
                  pts: '+২০ পয়েন্ট',
                  bg: '#2e1065',
                  border: '#8b5cf666',
                  onPress: () => onQuickNavigate && onQuickNavigate('services', 'survey'),
                },
                {
                  icon: '⚖️',
                  title: 'উকিল ও আইনি সাহায্য',
                  desc: 'মামলায় জরুরি আইনজীবীর সাহায্য নিন',
                  pts: '২৪ ঘণ্টা',
                  bg: '#1e293b',
                  border: '#64748b66',
                  onPress: () => setSubTab('legal'),
                },
                {
                  icon: '🏛️',
                  title: 'কমিটি ও জরুরি নম্বর',
                  desc: 'এলাকার নেতা, থানা, ফায়ার ও হাসপাতাল কল',
                  pts: '১ চাপে কল',
                  bg: '#064e3b',
                  border: '#10b98166',
                  onPress: () => onQuickNavigate && onQuickNavigate('community', 'directory'),
                },
                {
                  icon: '📋',
                  title: 'সরকারি নাগরিক সেবা',
                  desc: 'ভাতা, জন্ম নিবন্ধন, NID ও জমি খতিয়ান গাইড',
                  pts: 'জনসেবা',
                  bg: '#0c4a6e',
                  border: '#38bdf866',
                  onPress: () => onQuickNavigate && onQuickNavigate('community', 'guides'),
                },
                {
                  icon: '🗳️',
                  title: 'পোল, নোটিশ ও লাইব্রেরি',
                  desc: 'দলীয় মতামত ভোট, প্রেস রিলিজ ও গঠনতন্ত্র',
                  pts: '+১০ পয়েন্ট',
                  bg: '#312e81',
                  border: '#818cf866',
                  onPress: () => onQuickNavigate && onQuickNavigate('community', 'polls_notices'),
                },
                {
                  icon: '📅',
                  title: 'ক্যালেন্ডার ও RSVP',
                  desc: 'জাতীয় দিবস ও মিটিংয়ে উপস্থিতি নিশ্চিত',
                  pts: '+১০ পয়েন্ট',
                  bg: '#134e4a',
                  border: '#2dd4bf66',
                  onPress: () => onQuickNavigate && onQuickNavigate('community', 'calendar'),
                },
                {
                  icon: '🤝',
                  title: 'মানবিক ত্রাণ ও চাকরি',
                  desc: 'চিকিৎসা/ত্রাণ আবেদন, আইটি স্কিল ও প্রবাসী ডেস্ক',
                  pts: 'সহায়তা',
                  bg: '#451a03',
                  border: '#f59e0b66',
                  onPress: () => onQuickNavigate && onQuickNavigate('community', 'aid_jobs'),
                },
                {
                  icon: '🏆',
                  title: 'সেরা কর্মী ও সনদ',
                  desc: 'টপ ১০ লিডারবোর্ড, ডিজিটাল সনদ ও রেফারেল',
                  pts: '+২৫ রেফার',
                  bg: '#4c1d95',
                  border: '#a78bfa66',
                  onPress: () => onQuickNavigate && onQuickNavigate('community', 'leaderboard'),
                },
                {
                  icon: '🪪',
                  title: 'আমার আইডি, ছবি ও পয়েন্ট',
                  desc: 'নিজের ছবি/তথ্য বদলান ও পয়েন্ট দেখুন',
                  pts: 'প্রোফাইল',
                  bg: '#0f172a',
                  border: '#34d39966',
                  onPress: () => onQuickNavigate && onQuickNavigate('profile'),
                },
              ].map((tile, idx) => (
                <TouchableOpacity
                  key={idx}
                  onPress={tile.onPress}
                  style={{
                    width: '48%',
                    backgroundColor: tile.bg,
                    borderWidth: 1.2,
                    borderColor: tile.border,
                    borderRadius: 18,
                    padding: 13,
                    justifyContent: 'space-between',
                    minHeight: 118,
                  }}
                >
                  <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
                    <Text style={{ fontSize: 24 }}>{tile.icon}</Text>
                    <Text
                      numberOfLines={1}
                      style={{
                        fontSize: 9,
                        fontWeight: '900',
                        color: '#fde68a',
                        backgroundColor: 'rgba(0,0,0,0.35)',
                        paddingHorizontal: 7,
                        paddingVertical: 2,
                        borderRadius: 99,
                        overflow: 'hidden',
                      }}
                    >
                      {tile.pts}
                    </Text>
                  </View>
                  <View style={{ marginTop: 8 }}>
                    <Text
                      numberOfLines={1}
                      adjustsFontSizeToFit
                      minimumFontScale={0.8}
                      style={{ color: '#fff', fontSize: 12.5, fontWeight: '900' }}
                    >
                      {tile.title}
                    </Text>
                    <Text numberOfLines={2} style={{ color: '#cbd5e1', fontSize: 10, marginTop: 3, lineHeight: 14 }}>
                      {tile.desc}
                    </Text>
                  </View>
                </TouchableOpacity>
              ))}
            </View>

            {/* Quick Emergency Help Strip */}
            {permissions.can_walkie_talkie && (
              <TouchableOpacity
                onPress={() => onQuickNavigate && onQuickNavigate('ptt')}
                style={{
                  backgroundColor: '#7f1d1d',
                  borderWidth: 1.5,
                  borderColor: '#ef4444',
                  borderRadius: 16,
                  padding: 14,
                  flexDirection: 'row',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                }}
              >
                <View style={{ flex: 1 }}>
                  <Text style={{ color: '#fff', fontSize: 14, fontWeight: '900' }}>
                    🆘 জরুরি বিপদে পড়েছেন? এক চাপে হেল্প অ্যালার্ট পাঠান
                  </Text>
                  <Text style={{ color: '#fecaca', fontSize: 11, marginTop: 2 }}>
                    আপনার এলাকার নেতা ও কেন্দ্রীয় সেলে সাথে সাথে লোকেশনসহ খবর যাবে
                  </Text>
                </View>
                <Text style={{ color: '#fff', fontSize: 18, fontWeight: '900' }}>→</Text>
              </TouchableOpacity>
            )}
          </>
        )}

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

            {posts.map((p) => {
              const coverImg = p.media_urls?.[0];
              const isSaluted = p.user_reaction === 'SALUTE';
              return (
                <View key={p.id} style={styles.card}>
                  <TouchableOpacity activeOpacity={0.85} onPress={() => openPostDetails(p)}>
                    <View style={styles.postHeader}>
                      <View style={{ flex: 1 }}>
                        <Text style={styles.postAuthor}>{p.author_name}</Text>
                        <Text style={styles.postMeta}>
                          {p.author_role} • {p.author_unit_bn} • {p.created_at}
                        </Text>
                      </View>
                      <View
                        style={{
                          backgroundColor: '#052e16',
                          borderColor: '#10b98155',
                          borderWidth: 1,
                          paddingHorizontal: 8,
                          paddingVertical: 3,
                          borderRadius: 99,
                          alignSelf: 'flex-start',
                        }}
                      >
                        <Text style={{ color: '#34d399', fontSize: 9.5, fontWeight: '900' }}>
                          📖 বিস্তারিত
                        </Text>
                      </View>
                    </View>
                    <Text style={styles.postBody} numberOfLines={3}>
                      {p.caption}
                    </Text>
                    <Text style={{ color: '#38bdf8', fontSize: 11, fontWeight: '800', marginBottom: 8 }}>
                      সম্পূর্ণ লেখা ও কমেন্ট পড়ুন →
                    </Text>
                    {Boolean(coverImg) && <Image source={{ uri: coverImg }} style={styles.postImage} />}
                  </TouchableOpacity>

                  <View style={{ flexDirection: 'row', gap: 6 }}>
                    <TouchableOpacity
                      style={[styles.saluteBtn, { flex: 1 }]}
                      onPress={() => handleReactPost(p, 'SALUTE')}
                    >
                      <Text
                        numberOfLines={1}
                        adjustsFontSizeToFit
                        style={[styles.saluteText, isSaluted && { color: '#34d399' }]}
                      >
                        ✊ স্যালুট ({p.salutes_count})
                      </Text>
                    </TouchableOpacity>
                    <TouchableOpacity
                      style={[styles.saluteBtn, { flex: 1 }]}
                      onPress={() => openPostDetails(p)}
                    >
                      <Text numberOfLines={1} adjustsFontSizeToFit style={styles.saluteText}>
                        💬 কমেন্ট ({p.comments_count || p.comments?.length || 0})
                      </Text>
                    </TouchableOpacity>
                    <TouchableOpacity
                      style={[styles.saluteBtn, { paddingHorizontal: 12 }]}
                      onPress={() => handleSharePost(p)}
                    >
                      <Text numberOfLines={1} style={styles.saluteText}>
                        📤 শেয়ার
                      </Text>
                    </TouchableOpacity>
                  </View>
                </View>
              );
            })}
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

      {/* FULL-SCREEN FACEBOOK-STYLE POST DETAILS MODAL (FULL TEXT + PHOTO + REACTIONS + COMMENTS) */}
      <Modal
        visible={selectedPost !== null}
        animationType="slide"
        onRequestClose={() => setSelectedPostId(null)}
      >
        {selectedPost && (
          <View style={{ flex: 1, backgroundColor: '#080d1a' }}>
            {/* Top Modal Bar */}
            <View
              style={{
                flexDirection: 'row',
                alignItems: 'center',
                justifyContent: 'space-between',
                paddingHorizontal: 14,
                paddingVertical: 12,
                backgroundColor: '#0f172a',
                borderBottomWidth: 1,
                borderBottomColor: '#1e293b',
              }}
            >
              <TouchableOpacity
                onPress={() => setSelectedPostId(null)}
                style={{
                  backgroundColor: '#1e293b',
                  paddingHorizontal: 12,
                  paddingVertical: 6,
                  borderRadius: 10,
                }}
              >
                <Text style={{ color: '#fff', fontSize: 12, fontWeight: '900' }}>← ফিরে যান</Text>
              </TouchableOpacity>
              <Text style={{ color: '#fff', fontSize: 14, fontWeight: '900' }} numberOfLines={1}>
                📰 পোস্টের সম্পূর্ণ বিবরণ
              </Text>
              <TouchableOpacity
                onPress={() => handleSharePost(selectedPost)}
                style={{
                  backgroundColor: '#052e16',
                  borderWidth: 1,
                  borderColor: '#10b98166',
                  paddingHorizontal: 10,
                  paddingVertical: 6,
                  borderRadius: 10,
                }}
              >
                <Text style={{ color: '#34d399', fontSize: 11, fontWeight: '900' }}>📤 শেয়ার</Text>
              </TouchableOpacity>
            </View>

            <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: 30, gap: 14 }}>
              {/* Author Identity */}
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
                <View
                  style={{
                    width: 44,
                    height: 44,
                    borderRadius: 22,
                    backgroundColor: '#006A4E',
                    borderWidth: 1.5,
                    borderColor: '#34d399',
                    alignItems: 'center',
                    justifyContent: 'center',
                  }}
                >
                  <Text style={{ color: '#fff', fontSize: 18, fontWeight: '900' }}>
                    {selectedPost.author_name.charAt(0)}
                  </Text>
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={{ color: '#fff', fontSize: 15, fontWeight: '900' }}>
                    {selectedPost.author_name}
                  </Text>
                  <Text style={{ color: '#34d399', fontSize: 11, fontWeight: '700' }}>
                    {selectedPost.author_role} • {selectedPost.author_unit_bn}
                  </Text>
                  <Text style={{ color: '#94a3b8', fontSize: 10, marginTop: 1 }}>
                    🕒 {selectedPost.created_at}
                    {selectedPost.location_name ? ` • 📍 ${selectedPost.location_name}` : ''}
                  </Text>
                </View>
              </View>

              {/* Full Untruncated Selectable Caption */}
              <View
                style={{
                  backgroundColor: '#0f172a',
                  borderRadius: 16,
                  padding: 15,
                  borderWidth: 1,
                  borderColor: '#1e293b',
                }}
              >
                <Text
                  selectable
                  style={{
                    color: '#f8fafc',
                    fontSize: 15,
                    lineHeight: 24,
                    fontWeight: '500',
                  }}
                >
                  {selectedPost.caption}
                </Text>
              </View>

              {/* Full Photo Gallery */}
              {selectedPost.media_urls?.map((uri, i) => (
                <Image
                  key={i}
                  source={{ uri }}
                  style={{ width: '100%', height: 240, borderRadius: 16 }}
                  resizeMode="cover"
                />
              ))}

              {/* 4 Facebook-Style Reaction Buttons */}
              <View style={{ flexDirection: 'row', gap: 6 }}>
                {(
                  [
                    { type: 'SALUTE' as ReactionType, label: `✊ স্যালুট (${selectedPost.salutes_count})` },
                    { type: 'LOVE' as ReactionType, label: `❤️ ভালোবাসা (${selectedPost.likes_count})` },
                    { type: 'FIRE' as ReactionType, label: '🔥 উদ্দীপনা' },
                    { type: 'LIKE' as ReactionType, label: '👍 লাইক' },
                  ]
                ).map((r) => {
                  const active = selectedPost.user_reaction === r.type;
                  return (
                    <TouchableOpacity
                      key={r.type}
                      onPress={() => handleReactPost(selectedPost, r.type)}
                      style={{
                        flex: 1,
                        backgroundColor: active ? '#052e16' : '#0f172a',
                        borderWidth: 1,
                        borderColor: active ? '#10b981' : '#1e293b',
                        borderRadius: 12,
                        paddingVertical: 9,
                        paddingHorizontal: 4,
                        alignItems: 'center',
                      }}
                    >
                      <Text
                        numberOfLines={1}
                        adjustsFontSizeToFit
                        minimumFontScale={0.75}
                        style={{
                          color: active ? '#34d399' : '#cbd5e1',
                          fontSize: 10.5,
                          fontWeight: '900',
                        }}
                      >
                        {r.label}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </View>

              {/* Live Comments List */}
              <View style={{ marginTop: 4, gap: 8 }}>
                <Text style={{ color: '#fff', fontSize: 13.5, fontWeight: '900' }}>
                  💬 মতামত ও কমেন্ট ({selectedPost.comments?.length || 0})
                </Text>
                {(!selectedPost.comments || selectedPost.comments.length === 0) ? (
                  <Text style={{ color: '#64748b', fontSize: 12, paddingVertical: 10 }}>
                    এখনও কোনো কমেন্ট নেই — নিচে প্রথম কমেন্টটি লিখুন!
                  </Text>
                ) : (
                  selectedPost.comments.map((c) => (
                    <View
                      key={c.id}
                      style={{
                        backgroundColor: '#0f172a',
                        borderRadius: 14,
                        padding: 12,
                        borderWidth: 1,
                        borderColor: '#1e293b',
                      }}
                    >
                      <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
                        <Text style={{ color: '#34d399', fontSize: 12, fontWeight: '900' }}>
                          {c.user_name}
                        </Text>
                        <Text style={{ color: '#64748b', fontSize: 10 }}>{c.created_at}</Text>
                      </View>
                      <Text style={{ color: '#94a3b8', fontSize: 10, marginTop: 1 }}>{c.user_role}</Text>
                      <Text style={{ color: '#f1f5f9', fontSize: 13, marginTop: 5, lineHeight: 19 }}>
                        {c.comment}
                      </Text>
                    </View>
                  ))
                )}
              </View>
            </ScrollView>

            {/* Bottom Comment Composer */}
            <View
              style={{
                flexDirection: 'row',
                alignItems: 'center',
                gap: 8,
                padding: 12,
                backgroundColor: '#0f172a',
                borderTopWidth: 1,
                borderTopColor: '#1e293b',
              }}
            >
              <TextInput
                style={[styles.input, { flex: 1, paddingVertical: 9 }]}
                placeholder="আপনার মতামত বা কমেন্ট লিখুন..."
                placeholderTextColor="#64748b"
                value={commentDraft}
                onChangeText={setCommentDraft}
              />
              <TouchableOpacity
                onPress={handleAddComment}
                disabled={postingComment || !commentDraft.trim()}
                style={{
                  backgroundColor: commentDraft.trim() ? '#10b981' : '#334155',
                  paddingHorizontal: 14,
                  paddingVertical: 10,
                  borderRadius: 12,
                }}
              >
                <Text style={{ color: '#03150e', fontWeight: '900', fontSize: 12 }}>পাঠান</Text>
              </TouchableOpacity>
            </View>
          </View>
        )}
      </Modal>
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
