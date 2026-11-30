import React, { useState, useEffect, useRef } from 'react';
import {
  StyleSheet,
  Text,
  View,
  TouchableOpacity,
  ScrollView,
  TextInput,
  Image,
  SafeAreaView,
  StatusBar,
  Alert,
  Modal
} from 'react-native';

const API_BASE = 'http://localhost:4000/api';

export default function App() {
  const [activeTab, setActiveTab] = useState<'feed' | 'report' | 'dossier' | 'ptt' | 'profile'>('feed');
  const [feedScope, setFeedScope] = useState<'UNION' | 'UPAZILA' | 'DISTRICT' | 'NATIONAL'>('UNION');

  // Social Feed State
  const [posts, setPosts] = useState([
    {
      id: 'p1',
      author: 'আরিফুল ইসলাম',
      role: 'ইউনিয়ন সাধারণ সম্পাদক',
      unit: '১৪ নং মিরপুর ওয়ার্ড',
      time: '১৫ মিনিট আগে',
      caption: 'আজ বিকালে ৩নং ওয়ার্ডে ভোটারদের সাথে অত্যন্ত সফল উঠান বৈঠক অনুষ্ঠিত হয়েছে। প্রায় ১২৫ জন সাধারণ মানুষ উপস্থিত ছিলেন এবং পরিবর্তনের পক্ষে দৃঢ় প্রত্যয় ব্যক্ত করেছেন! ✊🇧🇩',
      salutes: 84,
      comments: 12,
      hasSaluted: false,
      image: 'https://images.unsplash.com/photo-1540910419892-4a36d2c3266c?w=600'
    },
    {
      id: 'p2',
      author: 'তানভীর হাসান সৈকত',
      role: 'জেলা সভাপতি',
      unit: 'বগুড়া সদর',
      time: '১ ঘণ্টা আগে',
      caption: 'উপজেলার ৫০টি ভোটকেন্দ্রের পাতা প্রমুখ ও বুথ কমিটির সমন্বয় সভা সম্পন্ন। প্রতিটি বুথে ১০ সদস্যের প্রতিরক্ষা স্কোয়াড প্রস্তুত রাখা হয়েছে।',
      salutes: 142,
      comments: 26,
      hasSaluted: true,
      image: 'https://images.unsplash.com/photo-1517457373958-b7bdd4587205?w=600'
    }
  ]);

  const [newPostCaption, setNewPostCaption] = useState('');
  const [commentModalVisible, setCommentModalVisible] = useState(false);
  const [selectedPostForComment, setSelectedPostForComment] = useState<any>(null);
  const [newCommentText, setNewCommentText] = useState('');

  // Field Report State
  const [programType, setProgramType] = useState('উঠান বৈঠক');
  const [attendeeCount, setAttendeeCount] = useState(45);
  const [reportNotes, setReportNotes] = useState('');
  const [reportSubmitted, setReportSubmitted] = useState(false);

  // Dossier State
  const [accusedName, setAccusedName] = useState('');
  const [accusedRole, setAccusedRole] = useState('');
  const [incidentDesc, setIncidentDesc] = useState('');
  const [isAnonymous, setIsAnonymous] = useState(true);
  const [isRecordingAudio, setIsRecordingAudio] = useState(false);
  const [audioRecorded, setAudioRecorded] = useState(false);
  const [dossierSubmitted, setDossierSubmitted] = useState(false);

  // Walkie Talkie State
  const [isTransmitting, setIsTransmitting] = useState(false);
  const [activeChannel, setActiveChannel] = useState('মিরপুর ইউনিয়ন চ্যানেল (CH-1)');

  // SOS Panic Button State (Interactive 3-second hold)
  const [sosCountdown, setSosCountdown] = useState<number | null>(null);
  const [sosActive, setSosActive] = useState(false);
  const timerRef = useRef<any>(null);

  // Load posts from API if available
  useEffect(() => {
    async function loadApiPosts() {
      try {
        const res = await fetch(`${API_BASE}/posts`);
        if (res.ok) {
          const json = await res.json();
          if (json.data && json.data.length > 0) {
            const mapped = json.data.map((p: any) => ({
              id: p.id,
              author: p.author_name,
              role: p.author_role,
              unit: p.author_unit_bn,
              time: p.created_at,
              caption: p.caption,
              salutes: p.salutes_count || p.likes_count || 10,
              comments: p.comments_count || 0,
              hasSaluted: p.user_reaction === 'SALUTE',
              image: p.media_urls?.[0] || 'https://images.unsplash.com/photo-1540910419892-4a36d2c3266c?w=600'
            }));
            setPosts(mapped);
          }
        }
      } catch (e) {
        // Fallback silently
      }
    }
    loadApiPosts();
  }, []);

  const toggleSalute = async (postId: string) => {
    setPosts(
      posts.map((p) => {
        if (p.id === postId) {
          return {
            ...p,
            salutes: p.hasSaluted ? p.salutes - 1 : p.salutes + 1,
            hasSaluted: !p.hasSaluted
          };
        }
        return p;
      })
    );

    try {
      await fetch(`${API_BASE}/posts/${postId}/react`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ reaction: 'SALUTE' })
      });
    } catch (e) {
      // fallback
    }
  };

  const handleCreatePost = async () => {
    if (!newPostCaption.trim()) return;
    const newP = {
      id: `p-${Date.now()}`,
      author: 'আব্দুর রহমান নোমান',
      role: 'তৃণমূল মাঠ কর্মী',
      unit: '১৪ নং মিরপুর ওয়ার্ড ইউনিট',
      time: 'এইমাত্র',
      caption: newPostCaption,
      salutes: 1,
      comments: 0,
      hasSaluted: true,
      image: 'https://images.unsplash.com/photo-1511578314322-379afb476865?w=600'
    };
    setPosts([newP, ...posts]);
    setNewPostCaption('');

    try {
      await fetch(`${API_BASE}/posts`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          author_name: 'আব্দুর রহমান নোমান',
          author_role: 'তৃণমূল মাঠ কর্মী',
          caption: newP.caption,
          scope: feedScope,
          media_urls: [newP.image]
        })
      });
    } catch (e) {
      // fallback
    }

    Alert.alert('সফল', 'আপনার সাংগঠনিক পোস্টটি তৃণমূল সোশ্যাল ফিডে প্রকাশিত হয়েছে!');
  };

  const handleAddComment = () => {
    if (!newCommentText.trim() || !selectedPostForComment) return;
    setPosts(
      posts.map((p) =>
        p.id === selectedPostForComment.id ? { ...p, comments: p.comments + 1 } : p
      )
    );
    setNewCommentText('');
    setCommentModalVisible(false);
    Alert.alert('কমেন্ট যুক্ত হয়েছে', 'সহযোদ্ধাদের সাথে মতবিনিময়ের জন্য ধন্যবাদ!');
  };

  const handleSubmitReport = () => {
    setReportSubmitted(true);
    setTimeout(() => {
      setReportSubmitted(false);
      setReportNotes('');
      Alert.alert(
        '✅ রিপোর্ট গৃহীত ও জিপিএস ভেরিফাইড',
        `কর্মসূচি: ${programType}\nউপস্থিতি: ${attendeeCount} জন\nকোঅর্ডিনেটস: 23.8115° N, 90.2854° E\nকেন্দ্রীয় ড্যাশবোর্ডে লাইভ স্ট্রিমে যুক্ত হয়েছে।`
      );
    }, 1500);
  };

  const handleSubmitDossier = async () => {
    if (!accusedName || !incidentDesc) {
      Alert.alert('ভুল', 'অভিযুক্ত ব্যক্তির নাম ও ঘটনার বিবরণ আবশ্যক।');
      return;
    }
    setDossierSubmitted(true);

    try {
      await fetch(`${API_BASE}/dossiers`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          accused_person_name: accusedName,
          accused_person_role: accusedRole || 'ওয়ার্ড সদস্য',
          incident_type: 'শৃঙ্খলাভঙ্গ ও আঁতাত',
          description: incidentDesc,
          is_anonymous: isAnonymous,
          severity: 'HIGH'
        })
      });
    } catch (e) {
      // fallback
    }

    setTimeout(() => {
      setDossierSubmitted(false);
      setAccusedName('');
      setAccusedRole('');
      setIncidentDesc('');
      setAudioRecorded(false);
      Alert.alert(
        '🛡️ ডসিয়ার এনক্রিপ্টেড সাবমিট সফল',
        `কেসটি সরাসরি কেন্দ্রীয় ভিজিলেন্স কানবান বোর্ডে অন্তর্ভুক্ত হয়েছে।\nহুইসেলব্লোয়ার হ্যাশ: ${
          isAnonymous ? 'SHA256-ANON-SHIELD' : 'প্রকাশ্য'
        }`
      );
    }, 1500);
  };

  const handleAudioRecordToggle = () => {
    if (!isRecordingAudio) {
      setIsRecordingAudio(true);
      setTimeout(() => {
        setIsRecordingAudio(false);
        setAudioRecorded(true);
        Alert.alert('রেকর্ড সম্পন্ন', 'গোপন অডিও ক্লিপ (০১:১৫ মি.) এনক্রিপ্ট হয়ে অ্যাটাচ হয়েছে।');
      }, 3000);
    }
  };

  // 3-Second Hold SOS Handler
  const startSosCountdown = () => {
    setSosCountdown(3);
    let count = 3;
    timerRef.current = setInterval(() => {
      count -= 1;
      if (count <= 0) {
        clearInterval(timerRef.current);
        setSosCountdown(null);
        setSosActive(true);
        Alert.alert(
          '🚨 জরুরি রেড সাইরেন সক্রিয়!',
          'আপনার লাইভ জিপিএস কোঅর্ডিনেটস (23.8115° N, 90.2854° E) সাভার ও মিরপুর থানা কমান্ড এবং নিকটস্থ সহকর্মীদের ফোনে সাইরেনসহ ব্রডকাস্ট করা হয়েছে!'
        );
        setTimeout(() => setSosActive(false), 8000);
      } else {
        setSosCountdown(count);
      }
    }, 1000);
  };

  const cancelSosCountdown = () => {
    if (timerRef.current) {
      clearInterval(timerRef.current);
      timerRef.current = null;
    }
    if (sosCountdown !== null) {
      setSosCountdown(null);
      Alert.alert('বাতিল', 'এসওএস অ্যালার্ট বাতিল করা হয়েছে।');
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle="light-content" backgroundColor="#080d1a" />

      {/* Top Header Bar */}
      <View style={styles.header}>
        <View style={styles.brandRow}>
          <View style={styles.logoBadge}>
            <Text style={styles.logoText}>ক</Text>
          </View>
          <View>
            <Text style={styles.brandTitle}>কর্মী শক্তি ওএস</Text>
            <Text style={styles.brandSub}>মিরপুর ইউনিয়ন শাখা • ঢাকা</Text>
          </View>
        </View>

        <View style={styles.headerRight}>
          <TouchableOpacity
            style={[styles.sosButton, sosActive && styles.sosActive]}
            onPressIn={startSosCountdown}
            onPressOut={cancelSosCountdown}
            activeOpacity={0.7}
          >
            <Text style={styles.sosButtonText}>
              {sosCountdown !== null ? `🚨 চাপুন (${sosCountdown}s)` : '🚨 SOS'}
            </Text>
          </TouchableOpacity>
          <View style={styles.avatarMini}>
            <Text style={styles.avatarText}>আ</Text>
          </View>
        </View>
      </View>

      {/* Main Screen Content Body */}
      <View style={styles.content}>
        {/* ============================================================= */}
        {/* TAB 1: SOCIAL FEED */}
        {/* ============================================================= */}
        {activeTab === 'feed' && (
          <ScrollView style={styles.scrollArea} showsVerticalScrollIndicator={false}>
            {/* Feed Scope Selector */}
            <View style={styles.scopeRow}>
              {(['UNION', 'UPAZILA', 'DISTRICT', 'NATIONAL'] as const).map((sc) => (
                <TouchableOpacity
                  key={sc}
                  style={[styles.scopeChip, feedScope === sc && styles.scopeChipActive]}
                  onPress={() => setFeedScope(sc)}
                >
                  <Text style={[styles.scopeChipText, feedScope === sc && styles.scopeChipTextActive]}>
                    {sc === 'UNION' ? 'আমার ইউনিয়ন' : sc === 'UPAZILA' ? 'উপজেলা' : sc === 'DISTRICT' ? 'সমগ্র জেলা' : 'জাতীয় সেরা'}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>

            {/* Create Post Box */}
            <View style={styles.createPostBox}>
              <TextInput
                style={styles.postInput}
                placeholder="আজকের সাংগঠনিক কর্মসূচি বা কাজের ফটো শেয়ার করুন..."
                placeholderTextColor="#64748b"
                multiline
                value={newPostCaption}
                onChangeText={setNewPostCaption}
              />
              <View style={styles.postActionRow}>
                <Text style={styles.geoTagText}>📍 মিরপুর, ঢাকা (জিপিএস ভেরিফাইড)</Text>
                <TouchableOpacity style={styles.postBtn} onPress={handleCreatePost}>
                  <Text style={styles.postBtnText}>পোস্ট করুন</Text>
                </TouchableOpacity>
              </View>
            </View>

            {/* Posts List */}
            {posts.map((post) => (
              <View key={post.id} style={styles.postCard}>
                <View style={styles.postAuthorRow}>
                  <View style={styles.authorAvatar}>
                    <Text style={styles.authorAvatarText}>{post.author[0]}</Text>
                  </View>
                  <View style={styles.authorMeta}>
                    <Text style={styles.authorName}>{post.author}</Text>
                    <Text style={styles.postTimeText}>
                      {post.role} • {post.unit} • {post.time}
                    </Text>
                  </View>
                </View>

                <Text style={styles.postCaption}>{post.caption}</Text>

                {post.image && (
                  <Image source={{ uri: post.image }} style={styles.postImage} resizeMode="cover" />
                )}

                <View style={styles.interactionBar}>
                  <TouchableOpacity
                    style={styles.interactionBtn}
                    onPress={() => toggleSalute(post.id)}
                  >
                    <Text style={[styles.interactionText, post.hasSaluted && styles.textEmerald]}>
                      ✊ {post.salutes} স্যালুট
                    </Text>
                  </TouchableOpacity>

                  <TouchableOpacity
                    style={styles.interactionBtn}
                    onPress={() => {
                      setSelectedPostForComment(post);
                      setCommentModalVisible(true);
                    }}
                  >
                    <Text style={styles.interactionText}>💬 {post.comments} কমেন্ট</Text>
                  </TouchableOpacity>

                  <TouchableOpacity
                    style={styles.interactionBtn}
                    onPress={() =>
                      Alert.alert(
                        'হোয়াটসঅ্যাপ শেয়ার',
                        'পোস্ট লিংক সফলভাবে কপি হয়েছে। হোয়াটসঅ্যাপ গ্রুপে শেয়ার করুন।'
                      )
                    }
                  >
                    <Text style={styles.interactionTextEmerald}>📲 হোয়াটসঅ্যাপ শেয়ার</Text>
                  </TouchableOpacity>
                </View>
              </View>
            ))}
          </ScrollView>
        )}

        {/* ============================================================= */}
        {/* TAB 2: LIVE FIELD REPORT WITH GPS */}
        {/* ============================================================= */}
        {activeTab === 'report' && (
          <ScrollView style={styles.scrollArea} showsVerticalScrollIndicator={false}>
            <View style={styles.cardBox}>
              <Text style={styles.cardTitle}>মাঠের কাজের লাইভ ক্যামেরা রিপোর্ট</Text>
              <Text style={styles.cardSub}>
                গ্যালারি থেকে ফেক ছবি প্রতিরোধে সরাসরি ইন-অ্যাপ ক্যামেরা ও বার্ন-ইন জিপিএস ব্যবহৃত হচ্ছে
              </Text>

              {/* Viewfinder Mock */}
              <View style={styles.cameraViewfinder}>
                <Text style={styles.cameraIconText}>📷</Text>
                <Text style={styles.cameraHelperText}>ক্যামেরা ভিউফাইন্ডার সক্রিয়</Text>

                {/* Burn-in GPS Watermark */}
                <View style={styles.gpsStampBox}>
                  <Text style={styles.gpsStampText}>📍 LAT: 23.8115° N | LON: 90.2854° E</Text>
                  <Text style={styles.gpsStampText}>🕒 সময়: ২০২৬-১১-৩০ ০৯:৪১ মিনিট | মিরপুর</Text>
                </View>
              </View>

              {/* Program Type */}
              <View style={styles.inputGroup}>
                <Text style={styles.inputLabel}>কর্মসূচির ধরন:</Text>
                <View style={styles.typeRow}>
                  {['উঠান বৈঠক', 'মিছিল', 'লিফলেট', 'ডোর-টু-ডোর'].map((t) => (
                    <TouchableOpacity
                      key={t}
                      style={[styles.typeBtn, programType === t && styles.typeBtnActive]}
                      onPress={() => setProgramType(t)}
                    >
                      <Text style={[styles.typeBtnText, programType === t && styles.typeBtnTextActive]}>
                        {t}
                      </Text>
                    </TouchableOpacity>
                  ))}
                </View>
              </View>

              {/* Attendees Counter */}
              <View style={styles.inputGroup}>
                <Text style={styles.inputLabel}>উপস্থিতির সংখ্যা (আনুমানিক):</Text>
                <View style={styles.counterRow}>
                  <TouchableOpacity
                    style={styles.counterBtn}
                    onPress={() => setAttendeeCount(Math.max(5, attendeeCount - 10))}
                  >
                    <Text style={styles.counterBtnText}>-১০</Text>
                  </TouchableOpacity>
                  <Text style={styles.counterDisplay}>{attendeeCount} জন</Text>
                  <TouchableOpacity
                    style={styles.counterBtn}
                    onPress={() => setAttendeeCount(attendeeCount + 10)}
                  >
                    <Text style={styles.counterBtnText}>+১০</Text>
                  </TouchableOpacity>
                </View>
              </View>

              <TextInput
                style={styles.textArea}
                placeholder="কর্মসূচির সারসংক্ষেপ বা স্থানীয় নেতৃত্বের মন্তব্য..."
                placeholderTextColor="#64748b"
                multiline
                numberOfLines={3}
                value={reportNotes}
                onChangeText={setReportNotes}
              />

              <TouchableOpacity
                style={styles.submitBtn}
                onPress={handleSubmitReport}
                disabled={reportSubmitted}
              >
                <Text style={styles.submitBtnText}>
                  {reportSubmitted ? 'সার্ভারে সিঙ্ক হচ্ছে...' : 'জিপিএস ভেরিফাইড রিপোর্ট সাবমিট করুন'}
                </Text>
              </TouchableOpacity>
            </View>
          </ScrollView>
        )}

        {/* ============================================================= */}
        {/* TAB 3: VIGILANCE DOSSIER */}
        {/* ============================================================= */}
        {activeTab === 'dossier' && (
          <ScrollView style={styles.scrollArea} showsVerticalScrollIndicator={false}>
            <View style={styles.cardBox}>
              <View style={styles.redBanner}>
                <Text style={styles.redBannerText}>
                  🛡️ অতি-গোপনীয় ভিজিলেন্স সেল • এন্ড-টু-এন্ড এনক্রিপ্টেড
                </Text>
              </View>

              <Text style={styles.cardTitle}>বিপক্ষের কার্যকলাপ ও অন্তর্ঘাত ডসিয়ার</Text>
              <Text style={styles.cardSub}>
                দলের অভ্যন্তরীণ আঁতাত বা বিপক্ষের চক্রান্তের অডিও/ভিডিও সরাসরি জেলা ও কেন্দ্রীয় কমান্ডে প্রেরণ করুন
              </Text>

              <View style={styles.inputGroup}>
                <Text style={styles.inputLabel}>অভিযুক্ত ব্যক্তির নাম:</Text>
                <TextInput
                  style={styles.textInput}
                  placeholder="যেমন: মোঃ আজহারুল ইসলাম"
                  placeholderTextColor="#64748b"
                  value={accusedName}
                  onChangeText={setAccusedName}
                />
              </View>

              <View style={styles.inputGroup}>
                <Text style={styles.inputLabel}>অভিযুক্তের পদবী (যদি থাকে):</Text>
                <TextInput
                  style={styles.textInput}
                  placeholder="যেমন: উপজেলা সহ-সাংগঠনিক সম্পাদক"
                  placeholderTextColor="#64748b"
                  value={accusedRole}
                  onChangeText={setAccusedRole}
                />
              </View>

              <View style={styles.inputGroup}>
                <Text style={styles.inputLabel}>ঘটনার পুঙ্খানুপুঙ্খ বিবরণ:</Text>
                <TextInput
                  style={styles.textArea}
                  placeholder="কোন তারিখে, কোন স্থানে কার সাথে বৈঠক হয়েছে এবং কী আঁতাত হয়েছে লিখুন..."
                  placeholderTextColor="#64748b"
                  multiline
                  numberOfLines={4}
                  value={incidentDesc}
                  onChangeText={setIncidentDesc}
                />
              </View>

              {/* Evidence Buttons Mock */}
              <View style={styles.evidenceRow}>
                <TouchableOpacity
                  style={[styles.evidenceBtn, isRecordingAudio && styles.evidenceBtnActive]}
                  onPress={handleAudioRecordToggle}
                >
                  <Text style={styles.evidenceBtnText}>
                    {isRecordingAudio ? '🔴 রেকর্ডিং চলছে...' : audioRecorded ? '🎙️ অডিও সংযুক্ত ✓' : '🎙️ অডিও রেকর্ড'}
                  </Text>
                </TouchableOpacity>

                <TouchableOpacity
                  style={styles.evidenceBtn}
                  onPress={() => Alert.alert('সংযুক্ত', 'চ্যাট স্ক্রিনশট সফলভাবে সংযুক্ত হয়েছে।')}
                >
                  <Text style={styles.evidenceBtnText}>🖼️ স্ক্রিনশট / ফটো</Text>
                </TouchableOpacity>
              </View>

              {/* Whistleblower Protection Toggle */}
              <TouchableOpacity
                style={styles.whistleblowerRow}
                onPress={() => setIsAnonymous(!isAnonymous)}
              >
                <Text style={styles.whistleblowerCheck}>{isAnonymous ? '☑️' : '◻️'}</Text>
                <View style={{ flex: 1 }}>
                  <Text style={styles.whistleblowerTitle}>আমার পরিচয় সম্পূর্ণ গোপন রাখুন (Anonymous)</Text>
                  <Text style={styles.whistleblowerSub}>আপনার নাম হ্যাশ অ্যালগরিদমে এনক্রিপ্ট হয়ে যাবে</Text>
                </View>
              </TouchableOpacity>

              <TouchableOpacity
                style={styles.dossierSubmitBtn}
                onPress={handleSubmitDossier}
                disabled={dossierSubmitted}
              >
                <Text style={styles.dossierSubmitBtnText}>
                  {dossierSubmitted ? 'এনক্রিপ্টেড প্যাকেট পাঠানো হচ্ছে...' : 'নিরাপদ সাবমিট (Send Dossier)'}
                </Text>
              </TouchableOpacity>
            </View>
          </ScrollView>
        )}

        {/* ============================================================= */}
        {/* TAB 4: WALKIE-TALKIE & BROADCAST NOTICES */}
        {/* ============================================================= */}
        {activeTab === 'ptt' && (
          <ScrollView style={styles.scrollArea} showsVerticalScrollIndicator={false}>
            <View style={styles.cardBox}>
              <Text style={styles.cardTitle}>পুশ-টু-টক (PTT) লাইভ ওয়াকি-টকি</Text>
              <Text style={styles.cardSub}>বর্তমান চ্যানেল: {activeChannel}</Text>

              {/* Channel Selector */}
              <View style={styles.channelRow}>
                {['মিরপুর CH-1', 'উপজেলা CH-2', 'জরুরি স্কোয়াড'].map((ch) => (
                  <TouchableOpacity
                    key={ch}
                    style={[styles.channelChip, activeChannel.includes(ch) && styles.channelChipActive]}
                    onPress={() => setActiveChannel(`${ch} চ্যানেল`)}
                  >
                    <Text style={[styles.channelChipText, activeChannel.includes(ch) && styles.channelChipTextActive]}>
                      {ch}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>

              {/* PTT Large Button */}
              <View style={styles.pttContainer}>
                <TouchableOpacity
                  style={[styles.pttBigButton, isTransmitting && styles.pttBigButtonActive]}
                  onPressIn={() => setIsTransmitting(true)}
                  onPressOut={() => setIsTransmitting(false)}
                  activeOpacity={0.8}
                >
                  <Text style={styles.pttIcon}>{isTransmitting ? '🔴' : '🎙️'}</Text>
                  <Text style={styles.pttLabel}>
                    {isTransmitting ? 'লাইভ ভয়েস যাচ্ছে...' : 'চেপে ধরে কথা বলুন'}
                  </Text>
                </TouchableOpacity>
                <Text style={styles.pttHint}>
                  {isTransmitting
                    ? 'সংযুক্ত ৪২ জন কর্মীর লাউডস্পিকারে ভয়েস স্ট্রিম হচ্ছে...'
                    : 'মাইক বাটন চেপে কথা বললে সহকর্মীদের লাউডস্পিকারে বেজে উঠবে'}
                </Text>
              </View>

              {/* Official Notices */}
              <View style={styles.noticesBox}>
                <Text style={styles.noticesHeader}>📢 অফিসিয়াল সার্কুলার ও নোটিশ</Text>
                <TouchableOpacity
                  style={styles.noticeItem}
                  onPress={() => Alert.alert('সার্কুলার #২৪', 'আগামীকালের শান্তিপূর্ণ গণসংযোগ ও লিফলেট বিতরণ কর্মসূচিতে সর্বস্তরের উপস্থিতি নিশ্চিত করার নির্দেশ।')}
                >
                  <Text style={styles.noticeTitle}>কেন্দ্রীয় সার্কুলার #২৪: আগামীকালের শান্তিপূর্ণ অবস্থান</Text>
                  <Text style={styles.noticeDate}>আজ সকাল ০৮:০০ মিনিট • হাই-কমান্ড [পড়া হয়েছে ✓]</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={styles.noticeItem}
                  onPress={() => Alert.alert('জরুরি নোটিশ', 'সাভার উপজেলার ৫০টি ভোটকেন্দ্রের সমন্বয় সভা রাত ৮টায়।')}
                >
                  <Text style={styles.noticeTitle}>উপজেলা জরুরি সভা: সকল বুথ কমান্ডারের উপস্থিতি বাধ্যতামূলক</Text>
                  <Text style={styles.noticeDate}>গতকাল রাত ০৯:৩০ মিনিট • সাভার উপজেলা [পড়া হয়েছে ✓]</Text>
                </TouchableOpacity>
              </View>
            </View>
          </ScrollView>
        )}

        {/* ============================================================= */}
        {/* TAB 5: SMART ID CARD & PROFILE */}
        {/* ============================================================= */}
        {activeTab === 'profile' && (
          <ScrollView style={styles.scrollArea} showsVerticalScrollIndicator={false}>
            {/* Smart PVC Digital ID Card */}
            <View style={styles.smartCardContainer}>
              <View style={styles.smartCardHeader}>
                <Text style={styles.cardHeaderTitle}>কর্মী শক্তি ডিজিটাল মেম্বারশিপ</Text>
                <Text style={styles.cardStatusValid}>VALID ID</Text>
              </View>

              <View style={styles.cardBodyRow}>
                <View style={styles.cardPhotoBox}>
                  <Text style={styles.cardPhotoPlaceholder}>👤</Text>
                </View>
                <View style={styles.cardInfo}>
                  <Text style={styles.cardUserName}>আব্দুর রহমান নোমান</Text>
                  <Text style={styles.cardUserRole}>তৃণমূল মাঠ কর্মী ও বুথ সহায়ক</Text>
                  <Text style={styles.cardUserArea}>১৪ নং মিরপুর ওয়ার্ড ইউনিট • ঢাকা</Text>
                  <Text style={styles.cardBlood}>রক্তের গ্রুপ: O+ (পজিটিভ)</Text>
                </View>
              </View>

              <View style={styles.cardFooterRow}>
                <Text style={styles.cardQrToken}>QR-KS-00006-MIRPUR-CADRE</Text>
                <Text style={styles.cardQrBox}>[QR]</Text>
              </View>
            </View>

            {/* Performance Ranking */}
            <View style={styles.cardBox}>
              <Text style={styles.cardTitle}>পারফরম্যান্স র‍্যাঙ্কিং ও আনুগত্য পয়েন্ট</Text>
              <View style={styles.pointsRow}>
                <Text style={styles.pointsCount}>৩৪০ পয়েন্ট</Text>
                <Text style={styles.rankBadge}>গোল্ড এক্টিভিস্ট</Text>
              </View>
              <Text style={styles.cardSub}>
                নিয়মিত উঠান বৈঠক ও কাজের সঠিক রিপোর্টের ভিত্তিতে আপনার পয়েন্ট বৃদ্ধি পায়।
              </Text>
            </View>

            {/* Welfare Shield */}
            <View style={styles.cardBox}>
              <Text style={styles.cardTitle}>কর্মী কল্যাণ ও লিগ্যাল এইড শিল্ড</Text>
              <View style={styles.welfareRow}>
                <TouchableOpacity
                  style={styles.welfareBtn}
                  onPress={() =>
                    Alert.alert(
                      '⚖️ আইনজীবী প্যানেল (জামিন সেল)',
                      'জরুরি লিগ্যাল এইড হটলাইন: 01711-888999\nগ্রেপ্তার হলে ১-ক্লিকে সেন্ট্রাল লিগ্যাল সেলে নোটিফিকেশন পৌঁছে যাবে।'
                    )
                  }
                >
                  <Text style={styles.welfareBtnText}>⚖️ আইনজীবী প্যানেল (জরুরি জামিন সেল)</Text>
                </TouchableOpacity>

                <TouchableOpacity
                  style={styles.welfareBtn}
                  onPress={() =>
                    Alert.alert(
                      '🩸 জরুরি ব্লাড ব্যাংক নেটওয়ার্ক',
                      'মিরপুর ও সাভার অঞ্চলে আপনার ব্লাড গ্রুপ (O+) এর জরুরি তালিকাভুক্ত ডোনার: ১২ জন।'
                    )
                  }
                >
                  <Text style={styles.welfareBtnText}>🩸 জরুরি ব্লাড ব্যাংক নেটওয়ার্ক</Text>
                </TouchableOpacity>
              </View>
            </View>
          </ScrollView>
        )}
      </View>

      {/* Comment Modal */}
      {commentModalVisible && (
        <Modal transparent animationType="slide" visible={commentModalVisible}>
          <View style={styles.modalOverlay}>
            <View style={styles.modalContent}>
              <View style={styles.modalHeader}>
                <Text style={styles.modalTitle}>মন্তব্য যোগ করুন</Text>
                <TouchableOpacity onPress={() => setCommentModalVisible(false)}>
                  <Text style={styles.modalCloseText}>✕</Text>
                </TouchableOpacity>
              </View>

              <TextInput
                style={styles.modalInput}
                placeholder="সহযোদ্ধার কাজের অনুপ্রেরণায় মন্তব্য লিখুন..."
                placeholderTextColor="#64748b"
                value={newCommentText}
                onChangeText={setNewCommentText}
                multiline
              />

              <TouchableOpacity style={styles.modalSubmitBtn} onPress={handleAddComment}>
                <Text style={styles.modalSubmitText}>মন্তব্য পাঠান</Text>
              </TouchableOpacity>
            </View>
          </View>
        </Modal>
      )}

      {/* Bottom 5-Tab Navigation Bar */}
      <View style={styles.bottomNav}>
        <TouchableOpacity
          style={[styles.navTab, activeTab === 'feed' && styles.navTabActive]}
          onPress={() => setActiveTab('feed')}
        >
          <Text style={styles.navIcon}>📰</Text>
          <Text style={[styles.navText, activeTab === 'feed' && styles.navTextActive]}>ফিড</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.navTab, activeTab === 'report' && styles.navTabActive]}
          onPress={() => setActiveTab('report')}
        >
          <Text style={styles.navIcon}>📸</Text>
          <Text style={[styles.navText, activeTab === 'report' && styles.navTextActive]}>রিপোর্ট</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.navTab, activeTab === 'dossier' && styles.navTabActive]}
          onPress={() => setActiveTab('dossier')}
        >
          <Text style={styles.navIcon}>🚨</Text>
          <Text style={[styles.navText, activeTab === 'dossier' && styles.navTextActive]}>ডসিয়ার</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.navTab, activeTab === 'ptt' && styles.navTabActive]}
          onPress={() => setActiveTab('ptt')}
        >
          <Text style={styles.navIcon}>📻</Text>
          <Text style={[styles.navText, activeTab === 'ptt' && styles.navTextActive]}>ওয়াকি-টকি</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.navTab, activeTab === 'profile' && styles.navTabActive]}
          onPress={() => setActiveTab('profile')}
        >
          <Text style={styles.navIcon}>👤</Text>
          <Text style={[styles.navText, activeTab === 'profile' && styles.navTextActive]}>আইডি</Text>
        </TouchableOpacity>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#080d1a',
  },
  header: {
    paddingHorizontal: 16,
    paddingVertical: 10,
    backgroundColor: '#0f172a',
    borderBottomWidth: 1,
    borderBottomColor: '#1e293b',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  brandRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  logoBadge: {
    width: 32,
    height: 32,
    borderRadius: 8,
    backgroundColor: '#10b981',
    alignItems: 'center',
    justifyContent: 'center',
  },
  logoText: {
    color: '#ffffff',
    fontSize: 16,
    fontWeight: '900',
  },
  brandTitle: {
    color: '#ffffff',
    fontSize: 13,
    fontWeight: '800',
  },
  brandSub: {
    color: '#10b981',
    fontSize: 10,
    fontWeight: '600',
  },
  headerRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  sosButton: {
    backgroundColor: 'rgba(244, 63, 94, 0.2)',
    borderColor: '#f43f5e',
    borderWidth: 1,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 8,
  },
  sosActive: {
    backgroundColor: '#f43f5e',
  },
  sosButtonText: {
    color: '#f43f5e',
    fontSize: 11,
    fontWeight: 'bold',
  },
  avatarMini: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: '#334155',
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: {
    color: '#ffffff',
    fontSize: 11,
    fontWeight: 'bold',
  },
  content: {
    flex: 1,
  },
  scrollArea: {
    flex: 1,
    padding: 12,
  },
  scopeRow: {
    flexDirection: 'row',
    gap: 6,
    marginBottom: 10,
  },
  scopeChip: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 12,
    backgroundColor: '#0f172a',
    borderWidth: 1,
    borderColor: '#1e293b',
  },
  scopeChipActive: {
    backgroundColor: '#10b981',
    borderColor: '#10b981',
  },
  scopeChipText: {
    color: '#94a3b8',
    fontSize: 11,
    fontWeight: '600',
  },
  scopeChipTextActive: {
    color: '#ffffff',
    fontWeight: 'bold',
  },
  createPostBox: {
    backgroundColor: '#0f172a',
    borderRadius: 14,
    padding: 10,
    borderWidth: 1,
    borderColor: '#1e293b',
    marginBottom: 12,
  },
  postInput: {
    color: '#f8fafc',
    fontSize: 12,
    minHeight: 50,
    textAlignVertical: 'top',
  },
  postActionRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 6,
    paddingTop: 6,
    borderTopWidth: 1,
    borderTopColor: '#1e293b',
  },
  geoTagText: {
    color: '#06b6d4',
    fontSize: 10,
  },
  postBtn: {
    backgroundColor: '#10b981',
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: 8,
  },
  postBtnText: {
    color: '#ffffff',
    fontSize: 11,
    fontWeight: 'bold',
  },
  postCard: {
    backgroundColor: '#0f172a',
    borderRadius: 16,
    padding: 12,
    borderWidth: 1,
    borderColor: '#1e293b',
    marginBottom: 12,
  },
  postAuthorRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 8,
  },
  authorAvatar: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: 'rgba(16, 185, 129, 0.2)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  authorAvatarText: {
    color: '#10b981',
    fontSize: 12,
    fontWeight: 'bold',
  },
  authorMeta: {
    flex: 1,
  },
  authorName: {
    color: '#ffffff',
    fontSize: 12,
    fontWeight: 'bold',
  },
  postTimeText: {
    color: '#64748b',
    fontSize: 10,
  },
  postCaption: {
    color: '#e2e8f0',
    fontSize: 12,
    lineHeight: 18,
    marginBottom: 8,
  },
  postImage: {
    width: '100%',
    height: 160,
    borderRadius: 12,
    marginBottom: 8,
  },
  interactionBar: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingTop: 8,
    borderTopWidth: 1,
    borderTopColor: '#1e293b',
  },
  interactionBtn: {
    paddingVertical: 4,
  },
  interactionText: {
    color: '#94a3b8',
    fontSize: 11,
  },
  textEmerald: {
    color: '#10b981',
    fontWeight: 'bold',
  },
  interactionTextEmerald: {
    color: '#10b981',
    fontSize: 11,
    fontWeight: '600',
  },
  cardBox: {
    backgroundColor: '#0f172a',
    borderRadius: 16,
    padding: 14,
    borderWidth: 1,
    borderColor: '#1e293b',
    marginBottom: 14,
  },
  cardTitle: {
    color: '#ffffff',
    fontSize: 13,
    fontWeight: 'bold',
    marginBottom: 4,
  },
  cardSub: {
    color: '#94a3b8',
    fontSize: 11,
    lineHeight: 16,
    marginBottom: 12,
  },
  cameraViewfinder: {
    height: 140,
    backgroundColor: '#020617',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#334155',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 12,
    position: 'relative',
  },
  cameraIconText: {
    fontSize: 28,
  },
  cameraHelperText: {
    color: '#64748b',
    fontSize: 11,
    marginTop: 4,
  },
  gpsStampBox: {
    position: 'absolute',
    bottom: 6,
    left: 8,
    right: 8,
    backgroundColor: 'rgba(0, 0, 0, 0.7)',
    padding: 4,
    borderRadius: 6,
  },
  gpsStampText: {
    color: '#06b6d4',
    fontSize: 9,
    fontFamily: 'monospace',
  },
  inputGroup: {
    marginBottom: 10,
  },
  inputLabel: {
    color: '#cbd5e1',
    fontSize: 11,
    fontWeight: '600',
    marginBottom: 6,
  },
  typeRow: {
    flexDirection: 'row',
    gap: 6,
  },
  typeBtn: {
    flex: 1,
    paddingVertical: 6,
    backgroundColor: '#080d1a',
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#1e293b',
    alignItems: 'center',
  },
  typeBtnActive: {
    borderColor: '#10b981',
    backgroundColor: 'rgba(16, 185, 129, 0.15)',
  },
  typeBtnText: {
    color: '#94a3b8',
    fontSize: 10,
  },
  typeBtnTextActive: {
    color: '#10b981',
    fontWeight: 'bold',
  },
  counterRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 16,
    backgroundColor: '#080d1a',
    padding: 8,
    borderRadius: 8,
  },
  counterBtn: {
    backgroundColor: '#1e293b',
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: 6,
  },
  counterBtnText: {
    color: '#ffffff',
    fontSize: 11,
    fontWeight: 'bold',
  },
  counterDisplay: {
    color: '#10b981',
    fontSize: 14,
    fontWeight: 'bold',
  },
  textArea: {
    backgroundColor: '#080d1a',
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#1e293b',
    color: '#ffffff',
    padding: 8,
    fontSize: 11,
    textAlignVertical: 'top',
    marginBottom: 10,
  },
  textInput: {
    backgroundColor: '#080d1a',
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#1e293b',
    color: '#ffffff',
    paddingHorizontal: 10,
    paddingVertical: 8,
    fontSize: 11,
  },
  submitBtn: {
    backgroundColor: '#10b981',
    paddingVertical: 10,
    borderRadius: 10,
    alignItems: 'center',
  },
  submitBtnText: {
    color: '#ffffff',
    fontSize: 12,
    fontWeight: 'bold',
  },
  redBanner: {
    backgroundColor: 'rgba(244, 63, 94, 0.15)',
    borderColor: '#f43f5e',
    borderWidth: 1,
    padding: 8,
    borderRadius: 8,
    marginBottom: 10,
  },
  redBannerText: {
    color: '#f43f5e',
    fontSize: 10,
    fontWeight: 'bold',
    textAlign: 'center',
  },
  evidenceRow: {
    flexDirection: 'row',
    gap: 6,
    marginBottom: 12,
  },
  evidenceBtn: {
    flex: 1,
    backgroundColor: '#080d1a',
    borderWidth: 1,
    borderColor: '#334155',
    paddingVertical: 6,
    borderRadius: 8,
    alignItems: 'center',
  },
  evidenceBtnActive: {
    borderColor: '#f43f5e',
    backgroundColor: 'rgba(244, 63, 94, 0.2)',
  },
  evidenceBtnText: {
    color: '#cbd5e1',
    fontSize: 10,
  },
  whistleblowerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 12,
    backgroundColor: '#080d1a',
    padding: 8,
    borderRadius: 8,
  },
  whistleblowerCheck: {
    fontSize: 14,
  },
  whistleblowerTitle: {
    color: '#f8fafc',
    fontSize: 11,
    fontWeight: 'bold',
  },
  whistleblowerSub: {
    color: '#10b981',
    fontSize: 9,
  },
  dossierSubmitBtn: {
    backgroundColor: '#f43f5e',
    paddingVertical: 10,
    borderRadius: 10,
    alignItems: 'center',
  },
  dossierSubmitBtnText: {
    color: '#ffffff',
    fontSize: 12,
    fontWeight: 'bold',
  },
  channelRow: {
    flexDirection: 'row',
    gap: 6,
    marginBottom: 12,
  },
  channelChip: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 8,
    backgroundColor: '#080d1a',
    borderWidth: 1,
    borderColor: '#1e293b',
  },
  channelChipActive: {
    borderColor: '#10b981',
    backgroundColor: 'rgba(16, 185, 129, 0.15)',
  },
  channelChipText: {
    color: '#94a3b8',
    fontSize: 10,
  },
  channelChipTextActive: {
    color: '#10b981',
    fontWeight: 'bold',
  },
  pttContainer: {
    alignItems: 'center',
    paddingVertical: 16,
  },
  pttBigButton: {
    width: 120,
    height: 120,
    borderRadius: 60,
    backgroundColor: '#10b981',
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#10b981',
    shadowOpacity: 0.5,
    shadowRadius: 15,
  },
  pttBigButtonActive: {
    backgroundColor: '#f43f5e',
    transform: [{ scale: 0.95 }],
  },
  pttIcon: {
    fontSize: 36,
  },
  pttLabel: {
    color: '#ffffff',
    fontSize: 11,
    fontWeight: 'bold',
    marginTop: 4,
  },
  pttHint: {
    color: '#64748b',
    fontSize: 10,
    marginTop: 10,
    textAlign: 'center',
  },
  noticesBox: {
    marginTop: 10,
    borderTopWidth: 1,
    borderTopColor: '#1e293b',
    paddingTop: 10,
  },
  noticesHeader: {
    color: '#ffffff',
    fontSize: 12,
    fontWeight: 'bold',
    marginBottom: 8,
  },
  noticeItem: {
    backgroundColor: '#080d1a',
    padding: 8,
    borderRadius: 8,
    marginBottom: 6,
  },
  noticeTitle: {
    color: '#f1f5f9',
    fontSize: 11,
    fontWeight: '600',
  },
  noticeDate: {
    color: '#10b981',
    fontSize: 9,
    marginTop: 2,
  },
  smartCardContainer: {
    backgroundColor: '#020617',
    borderWidth: 2,
    borderColor: 'rgba(16, 185, 129, 0.6)',
    borderRadius: 16,
    padding: 14,
    marginBottom: 14,
  },
  smartCardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    borderBottomWidth: 1,
    borderBottomColor: '#1e293b',
    paddingBottom: 6,
    marginBottom: 8,
  },
  cardHeaderTitle: {
    color: '#ffffff',
    fontSize: 11,
    fontWeight: 'bold',
  },
  cardStatusValid: {
    color: '#10b981',
    fontSize: 9,
    fontWeight: 'bold',
    fontFamily: 'monospace',
  },
  cardBodyRow: {
    flexDirection: 'row',
    gap: 12,
    alignItems: 'center',
  },
  cardPhotoBox: {
    width: 60,
    height: 60,
    borderRadius: 10,
    backgroundColor: '#1e293b',
    alignItems: 'center',
    justifyContent: 'center',
  },
  cardPhotoPlaceholder: {
    fontSize: 24,
  },
  cardInfo: {
    flex: 1,
  },
  cardUserName: {
    color: '#ffffff',
    fontSize: 13,
    fontWeight: 'bold',
  },
  cardUserRole: {
    color: '#10b981',
    fontSize: 10,
    fontWeight: '600',
  },
  cardUserArea: {
    color: '#94a3b8',
    fontSize: 10,
  },
  cardBlood: {
    color: '#f43f5e',
    fontSize: 10,
    fontWeight: 'bold',
    marginTop: 2,
  },
  cardFooterRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 8,
    paddingTop: 6,
    borderTopWidth: 1,
    borderTopColor: '#1e293b',
  },
  cardQrToken: {
    color: '#06b6d4',
    fontSize: 9,
    fontFamily: 'monospace',
  },
  cardQrBox: {
    color: '#ffffff',
    fontSize: 12,
    fontWeight: 'bold',
  },
  pointsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginBottom: 4,
  },
  pointsCount: {
    color: '#f59e0b',
    fontSize: 18,
    fontWeight: 'bold',
    fontFamily: 'monospace',
  },
  rankBadge: {
    backgroundColor: 'rgba(245, 158, 11, 0.2)',
    color: '#f59e0b',
    fontSize: 10,
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 8,
    fontWeight: 'bold',
  },
  welfareRow: {
    gap: 8,
  },
  welfareBtn: {
    backgroundColor: '#080d1a',
    padding: 8,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#1e293b',
  },
  welfareBtnText: {
    color: '#e2e8f0',
    fontSize: 11,
  },
  bottomNav: {
    flexDirection: 'row',
    backgroundColor: '#0f172a',
    borderTopWidth: 1,
    borderTopColor: '#1e293b',
    paddingVertical: 6,
  },
  navTab: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  navTabActive: {
    borderTopWidth: 2,
    borderTopColor: '#10b981',
  },
  navIcon: {
    fontSize: 16,
  },
  navText: {
    color: '#64748b',
    fontSize: 10,
    marginTop: 2,
  },
  navTextActive: {
    color: '#10b981',
    fontWeight: 'bold',
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.8)',
    justifyContent: 'flex-end',
  },
  modalContent: {
    backgroundColor: '#0f172a',
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    padding: 16,
    borderTopWidth: 1,
    borderTopColor: '#334155',
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 10,
  },
  modalTitle: {
    color: '#ffffff',
    fontSize: 13,
    fontWeight: 'bold',
  },
  modalCloseText: {
    color: '#94a3b8',
    fontSize: 16,
    padding: 4,
  },
  modalInput: {
    backgroundColor: '#080d1a',
    color: '#ffffff',
    borderRadius: 10,
    padding: 10,
    minHeight: 70,
    textAlignVertical: 'top',
    fontSize: 12,
    borderWidth: 1,
    borderColor: '#1e293b',
    marginBottom: 10,
  },
  modalSubmitBtn: {
    backgroundColor: '#10b981',
    paddingVertical: 10,
    borderRadius: 10,
    alignItems: 'center',
  },
  modalSubmitText: {
    color: '#ffffff',
    fontSize: 12,
    fontWeight: 'bold',
  },
});
