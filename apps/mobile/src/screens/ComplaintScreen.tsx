import React, { useState, useMemo, useEffect, useCallback } from 'react';
import {
  StyleSheet,
  Text,
  View,
  TouchableOpacity,
  ScrollView,
  TextInput,
  Alert,
  Image,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import { CadreUser, ComplaintCategory, MobileAppConfig } from '../types';
import { mobileApi } from '../config/api';
import { pickPhotoFromGalleryDetailed, takePhotoWithCameraDetailed } from '../utils/deviceHardware';
import { BdAddressPicker } from '../components/BdAddressPicker';
import { VoiceNoteRecorder } from '../components/VoiceNoteRecorder';
import { adaptStylesForTheme, useTheme } from '../context/ThemeContext';

interface ComplaintScreenProps {
  currentUser: CadreUser;
  appConfig: MobileAppConfig;
  onOfflineQueued?: () => void;
}

export const ComplaintScreen: React.FC<ComplaintScreenProps> = ({
  currentUser,
  appConfig,
  onOfflineQueued,
}) => {
  const theme = useTheme();
  const styles = useMemo(() => adaptStylesForTheme(baseStyles, theme.isLight), [theme.isLight]);
  const [step, setStep] = useState<1 | 2>(1);
  const [showAreaPicker, setShowAreaPicker] = useState(false);
  const [myComplaints, setMyComplaints] = useState<any[]>([]);
  const loadMyComplaints = useCallback(async () => {
    const items = await mobileApi.getMyComplaints(currentUser.id);
    setMyComplaints(items);
  }, [currentUser.id]);

  useEffect(() => {
    loadMyComplaints();
  }, [loadMyComplaints]);
  const [category, setCategory] = useState<ComplaintCategory>('FALSE_CASE_OPPRESSION');
  const [division, setDivision] = useState(currentUser.division_name_bn || 'ঢাকা');
  const [district, setDistrict] = useState(currentUser.district_name_bn || 'ঢাকা');
  const [upazila, setUpazila] = useState(currentUser.upazila_name_bn || 'সাভার');
  const [unionName, setUnionName] = useState(currentUser.union_name_bn || 'তেঁতুলঝোড়া');
  const [villageName, setVillageName] = useState(currentUser.village_name_bn || '');
  const [victimName, setVictimName] = useState('');
  const [firNumber, setFirNumber] = useState('');
  const [accusedName, setAccusedName] = useState('');
  const [accusedRole, setAccusedRole] = useState('');
  const [description, setDescription] = useState('');
  const [isAnonymous, setIsAnonymous] = useState(false);
  const [attachedPhotos, setAttachedPhotos] = useState<{ name: string; url: string }[]>([]);
  const [voiceNote, setVoiceNote] = useState<{ dataUrl: string; durationSec: number } | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const handleAttachPhoto = async (useCamera = false) => {
    const outcome = useCamera
      ? await takePhotoWithCameraDetailed()
      : await pickPhotoFromGalleryDetailed();
    if (outcome.status === 'ok') {
      setAttachedPhotos((prev) => [
        ...prev,
        { name: outcome.photo.name, url: outcome.photo.uri },
      ]);
      Alert.alert('ছবি যুক্ত হয়েছে ✓', `${outcome.photo.name} আপনার ডিভাইস থেকে সংযুক্ত হয়েছে।`);
    }
  };

  const handleSubmit = async () => {
    if (!unionName.trim() || !accusedName.trim() || (!description.trim() && !voiceNote)) {
      Alert.alert('তথ্য অসম্পূর্ণ', 'ইউনিয়ন, অভিযুক্তের নাম (কে করেছে) এবং ঘটনার বিবরণ অথবা ভয়েস নোট আবশ্যক।');
      return;
    }

    setSubmitting(true);
    try {
      const result = await mobileApi.submitComplaint({
        complaint_category: category,
        unit_id: currentUser.unit_id,
        unit_name_bn: [villageName, unionName, upazila, district].filter(Boolean).join(' • '),
        division_name_bn: division.trim() || currentUser.division_name_bn || 'ঢাকা',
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
        description:
          description.trim() ||
          `🎙️ ভয়েস অভিযোগ সংযুক্ত (${voiceNote?.durationSec || 1} সেকেন্ড)`,
        voice_note_data_url: voiceNote?.dataUrl,
        voice_note_duration_sec: voiceNote?.durationSec,
        evidence_urls: attachedPhotos.map((p) => p.url),
        evidence_types: [
          ...(attachedPhotos.length > 0 ? ['image'] : []),
          ...(voiceNote ? ['audio'] : []),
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
      setVoiceNote(null);
      setStep(1);
      setShowAreaPicker(false);
      if (!result.synced && onOfflineQueued) onOfflineQueued();
      if (result.synced) {
        loadMyComplaints();
      }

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
    <KeyboardAvoidingView
      style={{ flex: 1 }}
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
    >
    <ScrollView
      style={styles.container}
      keyboardShouldPersistTaps="handled"
      contentContainerStyle={{ padding: 16, paddingBottom: 100 }}
    >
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

      {/* Guided 2-Step Easy Form Card */}
      <View style={styles.card}>
        <View style={{ flexDirection: 'row', gap: 8, marginBottom: 12 }}>
          <TouchableOpacity
            onPress={() => setStep(1)}
            style={{
              flex: 1,
              paddingVertical: 8,
              paddingHorizontal: 10,
              borderRadius: 10,
              backgroundColor: step === 1 ? '#006A4E' : theme.isLight ? '#e2e8f0' : '#1e293b',
              alignItems: 'center',
            }}
          >
            <Text style={{ color: step === 1 ? '#fff' : theme.isLight ? '#334155' : '#94a3b8', fontSize: 11.5, fontWeight: '900' }}>
              ধাপ ১/২: কার বিরুদ্ধে *
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            onPress={() => {
              if (!accusedName.trim()) {
                Alert.alert('তথ্য দিন', 'আগে কার বিরুদ্ধে অভিযোগ তার নাম লিখুন।');
                return;
              }
              setStep(2);
            }}
            style={{
              flex: 1,
              paddingVertical: 8,
              paddingHorizontal: 10,
              borderRadius: 10,
              backgroundColor: step === 2 ? '#006A4E' : theme.isLight ? '#e2e8f0' : '#1e293b',
              alignItems: 'center',
            }}
          >
            <Text style={{ color: step === 2 ? '#fff' : theme.isLight ? '#334155' : '#94a3b8', fontSize: 11.5, fontWeight: '900' }}>
              ধাপ ২/২: ভয়েস / বিবরণ / ছবি
            </Text>
          </TouchableOpacity>
        </View>

        {step === 1 ? (
          <>
            <View
              style={{
                backgroundColor: theme.isLight ? '#ecfdf5' : '#052e16',
                borderRadius: 12,
                padding: 10,
                borderWidth: 1,
                borderColor: '#10b98144',
                marginBottom: 10,
              }}
            >
              <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
                <Text style={{ color: theme.isLight ? '#047857' : '#6ee7b7', fontSize: 11, fontWeight: '800', flex: 1 }}>
                  📍 এলাকা: {[villageName, unionName, upazila, district].filter(Boolean).join(', ')}
                </Text>
                <TouchableOpacity
                  onPress={() => setShowAreaPicker((v) => !v)}
                  style={{ backgroundColor: '#006A4E', paddingHorizontal: 10, paddingVertical: 5, borderRadius: 8 }}
                >
                  <Text style={{ color: '#fff', fontSize: 10.5, fontWeight: '800' }}>
                    {showAreaPicker ? 'বন্ধ' : 'বদলান'}
                  </Text>
                </TouchableOpacity>
              </View>
              {showAreaPicker && (
                <View style={{ marginTop: 10 }}>
                  <BdAddressPicker
                    value={{
                      division,
                      district,
                      upazila,
                      union: unionName,
                      village: villageName,
                    }}
                    onChange={(next) => {
                      setDivision(next.division);
                      setDistrict(next.district);
                      setUpazila(next.upazila);
                      setUnionName(next.union);
                      setVillageName(next.village);
                    }}
                  />
                </View>
              )}
            </View>

            <Text style={styles.label}>
              {category === 'FALSE_CASE_OPPRESSION'
                ? 'কার বিরুদ্ধে অভিযোগ? (কে অত্যাচার/মামলা করেছে) *'
                : 'কার বিরুদ্ধে অভিযোগ? (কে দলের বিপক্ষে কাজ করছে) *'}
            </Text>
            <TextInput
              style={styles.input}
              value={accusedName}
              onChangeText={setAccusedName}
              placeholder="অভিযুক্ত ব্যক্তি বা চক্রের নাম লিখুন *"
              placeholderTextColor="#64748b"
            />

            {category === 'FALSE_CASE_OPPRESSION' && (
              <>
                <Text style={styles.label}>ভুক্তভোগী কর্মীর নাম (জানা থাকলে)</Text>
                <TextInput
                  style={styles.input}
                  value={victimName}
                  onChangeText={setVictimName}
                  placeholder="যার ওপর মামলা বা অত্যাচার হয়েছে"
                  placeholderTextColor="#64748b"
                />

                <Text style={styles.label}>মামলা / জিডি নম্বর (থাকলে)</Text>
                <TextInput
                  style={styles.input}
                  value={firNumber}
                  onChangeText={setFirNumber}
                  placeholder="যেমন: সাভার থানা মামলা নং ১০৪/২৬"
                  placeholderTextColor="#64748b"
                />
              </>
            )}

            <Text style={styles.label}>অভিযুক্তের পরিচয় / পদবি (ঐচ্ছিক)</Text>
            <TextInput
              style={styles.input}
              value={accusedRole}
              onChangeText={setAccusedRole}
              placeholder="প্রতিপক্ষ নেতা / ওয়ার্ড সদস্য / পুলিশ"
              placeholderTextColor="#64748b"
            />

            <TouchableOpacity
              style={[styles.submitBtn, { marginTop: 12 }]}
              onPress={() => {
                if (!accusedName.trim()) {
                  Alert.alert('তথ্য দিন', 'আগে অভিযুক্তের নাম লিখুন।');
                  return;
                }
                setStep(2);
              }}
            >
              <Text style={styles.submitBtnText}>পরবর্তী ধাপ (ভয়েস / বিবরণ / ছবি) →</Text>
            </TouchableOpacity>
          </>
        ) : (
          <>
            <Text style={styles.sectionHeader}>🎙️ লিখতে কষ্ট হলে মুখে বলুন (১-ট্যাপ ভয়েস)</Text>
            <VoiceNoteRecorder
              value={voiceNote}
              onChange={setVoiceNote}
              labelBn="🎙️ মুখে বলে ঘটনার বিবরণ রেকর্ড করুন (সর্বোচ্চ ৬০ সেকেন্ড)"
            />

            <Text style={styles.label}>অথবা লিখে বিবরণ দিন (ভয়েস দিলে না লিখলেও চলবে)</Text>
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
              placeholder="কখন, কোথায় ও কীভাবে ঘটনাটি ঘটেছে লিখুন..."
              placeholderTextColor="#64748b"
            />

            <Text style={styles.sectionHeader}>📷 ছবিসহ প্রমাণ যুক্ত করুন (ঐচ্ছিক)</Text>
            <View style={styles.twoCol}>
              <TouchableOpacity style={styles.proofBtn} onPress={() => handleAttachPhoto(true)}>
                <Text style={styles.proofBtnText}>📸 ক্যামেরা ছবি</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.proofBtn} onPress={() => handleAttachPhoto(false)}>
                <Text style={styles.proofBtnText}>🖼️ গ্যালারি ছবি</Text>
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

            <View style={{ flexDirection: 'row', gap: 10, marginTop: 10 }}>
              <TouchableOpacity
                style={[styles.proofBtn, { flex: 0.7 }]}
                onPress={() => setStep(1)}
              >
                <Text style={styles.proofBtnText}>← পেছনে</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.submitBtn, { flex: 1.6, marginTop: 0 }]}
                onPress={handleSubmit}
                disabled={submitting}
              >
                <Text style={styles.submitBtnText}>
                  {submitting ? 'জমা হচ্ছে...' : '🛡️ প্রমাণসহ জমা দিন'}
                </Text>
              </TouchableOpacity>
            </View>
          </>
        )}
      </View>

      {/* My Submitted Complaints / Dossiers List */}
      <View style={[styles.card, { marginTop: 14 }]}>
        <Text style={styles.sectionHeader}>
          📋 আমার জমাকৃত অভিযোগ ও ডসিয়ার ({myComplaints.length}টি)
        </Text>
        {myComplaints.length === 0 ? (
          <Text style={styles.bannerSub}>
            আপনি এখনো কোনো অভিযোগ জমা দেননি। উপরে তথ্য দিয়ে জমা দিলে এখানে আপনার তালিকা দেখাবে।
          </Text>
        ) : (
          <View style={{ gap: 10, marginTop: 8 }}>
            {myComplaints.map((item) => (
              <View
                key={item.id}
                style={{
                  backgroundColor: theme.isLight ? '#f8fafc' : '#080d1a',
                  borderRadius: 14,
                  padding: 12,
                  borderWidth: 1,
                  borderColor: theme.isLight ? '#cbd5e1' : '#1e293b',
                  gap: 4,
                }}
              >
                <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
                  <Text style={{ color: '#fbbf24', fontSize: 11, fontWeight: '900' }}>
                    #{item.case_number || item.id}
                  </Text>
                  <Text
                    style={{
                      color: '#34d399',
                      fontSize: 10,
                      fontWeight: '900',
                      backgroundColor: '#052e16',
                      paddingHorizontal: 8,
                      paddingVertical: 2,
                      borderRadius: 8,
                    }}
                  >
                    {item.status || 'SUBMITTED'}
                  </Text>
                </View>
                <Text style={{ color: theme.isLight ? '#0f172a' : '#fff', fontSize: 13, fontWeight: '900' }}>
                  অভিযুক্ত: {item.accused_person_name}
                </Text>
                <Text style={{ color: theme.isLight ? '#475569' : '#94a3b8', fontSize: 11 }}>
                  📍 {item.unit_name_bn || item.incident_location} • {item.incident_date}
                </Text>
                <Text style={{ color: theme.isLight ? '#334155' : '#cbd5e1', fontSize: 12 }} numberOfLines={3}>
                  {item.description}
                </Text>
              </View>
            ))}
          </View>
        )}
      </View>
    </ScrollView>
    </KeyboardAvoidingView>
  );
};

const baseStyles = StyleSheet.create({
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
