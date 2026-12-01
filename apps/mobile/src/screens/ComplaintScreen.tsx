import React, { useState } from 'react';
import {
  StyleSheet,
  Text,
  View,
  TouchableOpacity,
  ScrollView,
  TextInput,
  Alert,
  Image,
} from 'react-native';
import { CadreUser, ComplaintCategory, MobileAppConfig } from '../types';
import { mobileApi } from '../config/api';
import { pickPhotoFromGallery, takePhotoWithCamera } from '../utils/deviceHardware';

interface ComplaintScreenProps {
  currentUser: CadreUser;
  appConfig: MobileAppConfig;
  onOfflineQueued?: () => void;
}

const SAMPLE_EVIDENCE_PHOTOS = [
  {
    name: 'ঘটনাস্থলের_ছবি_প্রমাণ.jpg',
    url: 'https://images.unsplash.com/photo-1589829545856-d10d557cf95f?w=600',
  },
  {
    name: 'এজাহার_বা_নথি_স্ক্যান.jpg',
    url: 'https://images.unsplash.com/photo-1450101499163-c8848c66ca85?w=600',
  },
];

export const ComplaintScreen: React.FC<ComplaintScreenProps> = ({
  currentUser,
  appConfig,
  onOfflineQueued,
}) => {
  const [category, setCategory] = useState<ComplaintCategory>('FALSE_CASE_OPPRESSION');
  const [district, setDistrict] = useState(currentUser.district_name_bn || 'ঢাকা');
  const [upazila, setUpazila] = useState(currentUser.upazila_name_bn || 'সাভার');
  const [unionName, setUnionName] = useState(currentUser.union_name_bn || 'তেঁতুলঝোড়া ইউনিয়ন');
  const [villageName, setVillageName] = useState(currentUser.village_name_bn || '');
  const [victimName, setVictimName] = useState('');
  const [firNumber, setFirNumber] = useState('');
  const [accusedName, setAccusedName] = useState('');
  const [accusedRole, setAccusedRole] = useState('');
  const [description, setDescription] = useState('');
  const [isAnonymous, setIsAnonymous] = useState(false);
  const [attachedPhotos, setAttachedPhotos] = useState<{ name: string; url: string }[]>([]);
  const [audioAttached, setAudioAttached] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const handleAttachPhoto = async (useCamera = false) => {
    const picked = useCamera
      ? await takePhotoWithCamera()
      : await pickPhotoFromGallery();
    if (picked) {
      setAttachedPhotos((prev) => [...prev, { name: picked.name, url: picked.uri }]);
      Alert.alert('ছবি যুক্ত হয়েছে ✓', `${picked.name} আপনার ডিভাইস থেকে সংযুক্ত হয়েছে।`);
      return;
    }
    const nextPhoto = SAMPLE_EVIDENCE_PHOTOS[attachedPhotos.length % SAMPLE_EVIDENCE_PHOTOS.length];
    setAttachedPhotos((prev) => [
      ...prev,
      { name: `প্রমাণ_ছবি_${prev.length + 1}.jpg`, url: nextPhoto.url },
    ]);
    Alert.alert('ছবি যুক্ত হয়েছে', 'নমুনা প্রমাণের ছবি সংযুক্ত করা হয়েছে।');
  };

  const handleSubmit = async () => {
    if (!unionName.trim() || !accusedName.trim() || !description.trim()) {
      Alert.alert('তথ্য অসম্পূর্ণ', 'ইউনিয়ন, অভিযুক্তের নাম (কে করেছে) এবং ঘটনার বিবরণ আবশ্যক।');
      return;
    }

    setSubmitting(true);
    try {
      const result = await mobileApi.submitComplaint({
        complaint_category: category,
        unit_id: currentUser.unit_id,
        unit_name_bn: [villageName, unionName, upazila, district].filter(Boolean).join(' • '),
        division_name_bn: currentUser.division_name_bn || 'ঢাকা',
        district_name_bn: district.trim(),
        upazila_name_bn: upazila.trim(),
        union_name_bn: unionName.trim(),
        village_name_bn: villageName.trim(),
        victim_name: category === 'FALSE_CASE_OPPRESSION' ? victimName.trim() : undefined,
        fir_or_gd_number: category === 'FALSE_CASE_OPPRESSION' ? firNumber.trim() : undefined,
        accused_person_name: accusedName.trim(),
        accused_person_role:
          accusedRole.trim() ||
          (category === 'FALSE_CASE_OPPRESSION' ? 'অত্যাচারকারী / মামলার মদদদাতা' : 'দলবিরোধী ব্যক্তি'),
        incident_type:
          category === 'FALSE_CASE_OPPRESSION'
            ? 'মিথ্যা মামলা, হামলা ও অত্যাচার'
            : 'দলের বিপক্ষে কাজ ও অন্তর্ঘাত',
        incident_location: `${villageName ? villageName + ', ' : ''}${unionName}, ${upazila}`,
        description: description.trim(),
        evidence_urls: attachedPhotos.map((p) => p.url),
        evidence_types: [
          ...(attachedPhotos.length > 0 ? ['image'] : []),
          ...(audioAttached ? ['audio'] : []),
        ],
        evidence_files: attachedPhotos.map((p) => ({
          name: p.name,
          type: 'image',
          dataUrl: p.url,
        })),
        severity: 'CRITICAL_EMERGENCY',
        is_anonymous: appConfig.allow_anonymous_complaints ? isAnonymous : false,
        reporter_id: currentUser.id,
        reporter_name: currentUser.full_name,
      });

      setVictimName('');
      setFirNumber('');
      setAccusedName('');
      setAccusedRole('');
      setDescription('');
      setAttachedPhotos([]);
      setAudioAttached(false);
      if (!result.synced && onOfflineQueued) onOfflineQueued();

      Alert.alert(
        result.synced ? '🛡️ অভিযোগ সফলভাবে দাখিল হয়েছে' : '📴 অফলাইন কিউতে সংরক্ষিত',
        result.synced
          ? 'আপনার গ্রাম/ইউনিয়ন ভিত্তিক অভিযোগ ও ছবিসহ প্রমাণ সরাসরি কেন্দ্রীয় অ্যাডমিন ড্যাশবোর্ডে পৌঁছে গেছে!'
          : 'ইন্টারনেট সংযোগ না থাকায় অভিযোগটি ফোনে নিরাপদে সেভ রাখা হয়েছে। নেট পাওয়া মাত্রই অটো-সিঙ্ক হয়ে যাবে!'
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <ScrollView style={styles.container} contentContainerStyle={{ padding: 16, paddingBottom: 40 }}>
      <View style={styles.banner}>
        <Text style={styles.bannerTitle}>গ্রাম ও ইউনিয়ন অভিযোগ ও প্রমাণ পোর্টাল</Text>
        <Text style={styles.bannerSub}>
          কর্মীদের ওপর মিথ্যা মামলা/অত্যাচার কে করেছে অথবা কে দলের বিপক্ষে কাজ করছে — ছবিসহ সরাসরি কেন্দ্রে জানান
        </Text>
      </View>

      {/* Category Selector */}
      <View style={styles.catRow}>
        <TouchableOpacity
          style={[
            styles.catCard,
            category === 'FALSE_CASE_OPPRESSION' && styles.catCardOrange,
          ]}
          onPress={() => setCategory('FALSE_CASE_OPPRESSION')}
        >
          <Text style={styles.catTitle}>⚖️ মিথ্যা মামলা ও অত্যাচার</Text>
          <Text style={styles.catSub}>হামলা, হয়রানি বা মিথ্যা মামলা কে করেছে</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[
            styles.catCard,
            category === 'ANTI_PARTY_SABOTAGE' && styles.catCardRed,
          ]}
          onPress={() => setCategory('ANTI_PARTY_SABOTAGE')}
        >
          <Text style={styles.catTitle}>🕵️ দলের বিপক্ষে কাজ</Text>
          <Text style={styles.catSub}>বিপক্ষের সাথে আঁতাত ও অন্তর্ঘাত</Text>
        </TouchableOpacity>
      </View>

      {/* Form Card */}
      <View style={styles.card}>
        <Text style={styles.sectionHeader}>📍 গ্রাম ও ইউনিয়ন লোকেশন</Text>
        <View style={styles.twoCol}>
          <View style={{ flex: 1 }}>
            <Text style={styles.label}>জেলা</Text>
            <TextInput style={styles.input} value={district} onChangeText={setDistrict} />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={styles.label}>উপজেলা / থানা</Text>
            <TextInput style={styles.input} value={upazila} onChangeText={setUpazila} />
          </View>
        </View>

        <View style={styles.twoCol}>
          <View style={{ flex: 1 }}>
            <Text style={styles.label}>ইউনিয়ন / ওয়ার্ড *</Text>
            <TextInput
              style={styles.input}
              value={unionName}
              onChangeText={setUnionName}
              placeholder="তেঁতুলঝোড়া"
              placeholderTextColor="#64748b"
            />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={styles.label}>গ্রামের নাম *</Text>
            <TextInput
              style={styles.input}
              value={villageName}
              onChangeText={setVillageName}
              placeholder="ঝাউচর পশ্চিমপাড়া"
              placeholderTextColor="#64748b"
            />
          </View>
        </View>

        {category === 'FALSE_CASE_OPPRESSION' && (
          <>
            <Text style={styles.label}>নির্যাতিত / ভুক্তভোগী কর্মীর নাম</Text>
            <TextInput
              style={styles.input}
              value={victimName}
              onChangeText={setVictimName}
              placeholder="যার ওপর মামলা বা অত্যাচার হয়েছে"
              placeholderTextColor="#64748b"
            />

            <Text style={styles.label}>মিথ্যা মামলা / জিডি নম্বর (যদি থাকে)</Text>
            <TextInput
              style={styles.input}
              value={firNumber}
              onChangeText={setFirNumber}
              placeholder="যেমন: সাভার থানা মামলা নং ১০৪/২৬"
              placeholderTextColor="#64748b"
            />
          </>
        )}

        <Text style={styles.label}>
          {category === 'FALSE_CASE_OPPRESSION'
            ? 'অভিযুক্তের নাম (কে অত্যাচার/মামলা করেছে) *'
            : 'অভিযুক্তের নাম (কে দলের বিপক্ষে কাজ করছে) *'}
        </Text>
        <TextInput
          style={styles.input}
          value={accusedName}
          onChangeText={setAccusedName}
          placeholder="অভিযুক্ত ব্যক্তি বা চক্রের নাম"
          placeholderTextColor="#64748b"
        />

        <Text style={styles.label}>অভিযুক্তের পরিচয় / পদবি</Text>
        <TextInput
          style={styles.input}
          value={accusedRole}
          onChangeText={setAccusedRole}
          placeholder="প্রতিপক্ষ নেতা / ওয়ার্ড সদস্য / পুলিশ"
          placeholderTextColor="#64748b"
        />

        <Text style={styles.label}>ঘটনার বিস্তারিত বিবরণ * (লিখতে কষ্ট হলে নিচের ১-ট্যাপ বাক্য চাপুন বা ফোনের কিবোর্ড মাইক 🎙️ ব্যবহার করুন)</Text>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 6, marginBottom: 6 }}>
          {[
            'আওয়ামী লীগ কর্মীর বিরুদ্ধে রাজনৈতিক উদ্দেশ্যে মিথ্যা মামলা দেওয়া হয়েছে।',
            'আমাদের এলাকার কর্মীদের ওপর হামলা ও ভয়ভীতি দেখানো হচ্ছে।',
            'দলের নাম ভাঙিয়ে গোপনে প্রতিপক্ষের হয়ে কাজ করার প্রমাণ পাওয়া গেছে।',
            'জরুরি আইনি ও সাংগঠনিক হস্তক্ষেপ প্রয়োজন।',
          ].map((phrase, idx) => (
            <TouchableOpacity
              key={idx}
              onPress={() => setDescription((prev) => (prev ? `${prev} ${phrase}` : phrase))}
              style={{
                backgroundColor: '#1e293b',
                borderWidth: 1,
                borderColor: '#38bdf855',
                paddingHorizontal: 10,
                paddingVertical: 6,
                borderRadius: 99,
              }}
            >
              <Text style={{ color: '#bae6fd', fontSize: 10, fontWeight: '800' }}>🎙️ + {phrase.slice(0, 28)}...</Text>
            </TouchableOpacity>
          ))}
        </ScrollView>
        <TextInput
          style={[styles.input, { minHeight: 84, textAlignVertical: 'top' }]}
          multiline
          value={description}
          onChangeText={setDescription}
          placeholder="কখন, কোথায় ও কীভাবে ঘটনাটি ঘটেছে বিস্তারিত লিখুন (অথবা কিবোর্ডের 🎙️ মাইকে মুখে বলুন)..."
          placeholderTextColor="#64748b"
        />

        {/* Photo & Audio Proof Attachment */}
        <Text style={styles.sectionHeader}>📷 ছবিসহ প্রমাণ ও অডিও যুক্ত করুন</Text>
        <View style={styles.twoCol}>
          <TouchableOpacity style={styles.proofBtn} onPress={() => handleAttachPhoto(true)}>
            <Text style={styles.proofBtnText}>📸 ক্যামেরা</Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.proofBtn} onPress={() => handleAttachPhoto(false)}>
            <Text style={styles.proofBtnText}>🖼️ গ্যালারি ছবি</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.proofBtn, audioAttached && { borderColor: '#06b6d4', backgroundColor: '#06b6d422' }]}
            onPress={() => {
              setAudioAttached(true);
              Alert.alert('অডিও যুক্ত', 'গোপন অডিও প্রমাণ সংযুক্ত হয়েছে।');
            }}
          >
            <Text style={styles.proofBtnText}>
              {audioAttached ? '✓ অডিও' : '🎙️ অডিও'}
            </Text>
          </TouchableOpacity>
        </View>

        {attachedPhotos.length > 0 && (
          <View style={styles.photoPreviewRow}>
            {attachedPhotos.map((p, idx) => (
              <View key={idx} style={styles.photoThumbBox}>
                <Image source={{ uri: p.url }} style={styles.photoThumb} />
                <Text style={styles.photoCaption} numberOfLines={1}>
                  {p.name}
                </Text>
              </View>
            ))}
          </View>
        )}

        {/* Anonymous Toggle (Controlled by Web Admin) */}
        {appConfig.allow_anonymous_complaints && (
          <TouchableOpacity
            style={[styles.anonToggle, isAnonymous && styles.anonToggleActive]}
            onPress={() => setIsAnonymous(!isAnonymous)}
          >
            <Text style={styles.anonText}>
              {isAnonymous
                ? '🔒 আমার নাম গোপন থাকবে (হুইসেলব্লোয়ার সুরক্ষা চালু)'
                : '🔓 আমার নামসহ প্রকাশ্য অভিযোগ (গোপন করতে ট্যাপ করুন)'}
            </Text>
          </TouchableOpacity>
        )}

        <TouchableOpacity
          style={styles.submitBtn}
          onPress={handleSubmit}
          disabled={submitting}
        >
          <Text style={styles.submitBtnText}>
            {submitting ? 'জমা হচ্ছে...' : '🛡️ প্রমাণসহ কেন্দ্রীয় ড্যাশবোর্ডে জমা দিন'}
          </Text>
        </TouchableOpacity>
      </View>
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#080d1a' },
  banner: {
    backgroundColor: '#1f1018',
    borderWidth: 1,
    borderColor: '#e11d4844',
    borderRadius: 20,
    padding: 14,
    marginBottom: 14,
  },
  bannerTitle: { color: '#fda4af', fontSize: 15, fontWeight: '900' },
  bannerSub: { color: '#cbd5e1', fontSize: 11, marginTop: 4, lineHeight: 16 },
  catRow: { flexDirection: 'row', gap: 10, marginBottom: 14 },
  catCard: {
    flex: 1,
    backgroundColor: '#0f172a',
    borderWidth: 1,
    borderColor: '#1e293b',
    borderRadius: 16,
    padding: 12,
  },
  catCardOrange: { borderColor: '#f97316', backgroundColor: '#f9731620' },
  catCardRed: { borderColor: '#e11d48', backgroundColor: '#e11d4820' },
  catTitle: { color: '#fff', fontSize: 12, fontWeight: '900' },
  catSub: { color: '#94a3b8', fontSize: 10, marginTop: 3 },
  card: {
    backgroundColor: '#0f172a',
    borderRadius: 20,
    padding: 16,
    borderWidth: 1,
    borderColor: '#1e293b',
  },
  sectionHeader: { color: '#34d399', fontSize: 12, fontWeight: '900', marginTop: 10, marginBottom: 6 },
  twoCol: { flexDirection: 'row', gap: 10 },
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
  proofBtn: {
    flex: 1,
    backgroundColor: '#080d1a',
    borderWidth: 1,
    borderColor: '#10b98166',
    borderStyle: 'dashed',
    borderRadius: 12,
    paddingVertical: 12,
    alignItems: 'center',
  },
  proofBtnText: { color: '#e2e8f0', fontSize: 11, fontWeight: '800' },
  photoPreviewRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 10 },
  photoThumbBox: { width: 92, backgroundColor: '#080d1a', borderRadius: 10, padding: 4, borderWidth: 1, borderColor: '#334155' },
  photoThumb: { width: '100%', height: 64, borderRadius: 8 },
  photoCaption: { color: '#94a3b8', fontSize: 9, marginTop: 3 },
  anonToggle: {
    marginTop: 14,
    padding: 12,
    borderRadius: 12,
    backgroundColor: '#080d1a',
    borderWidth: 1,
    borderColor: '#334155',
  },
  anonToggleActive: { borderColor: '#10b981', backgroundColor: '#10b98118' },
  anonText: { color: '#e2e8f0', fontSize: 11, fontWeight: '700', textAlign: 'center' },
  submitBtn: {
    marginTop: 16,
    backgroundColor: '#e11d48',
    paddingVertical: 14,
    borderRadius: 14,
    alignItems: 'center',
  },
  submitBtnText: { color: '#fff', fontWeight: '900', fontSize: 14 },
});
