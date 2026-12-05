import React, { useState } from 'react';
import {
  Modal,
  View,
  Text,
  TouchableOpacity,
  ScrollView,
  TextInput,
  Image,
  Share,
  Alert,
  SafeAreaView,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import { CadreUser } from '../types';
import { mobileApi, PARTY_WING_LABELS_BN } from '../config/api';
import { pickPhotoFromGalleryDetailed, takePhotoWithCameraDetailed } from '../utils/deviceHardware';

const AL_LOGO = require('../../assets/al-logo.png');

export interface BannerTemplate {
  id: string;
  title_bn: string;
  headline_bn: string;
  subline_bn: string;
  theme_id: 'victory_green' | 'struggle_red' | 'royal_gold' | 'briefing_white';
}

interface AwamiBannerMakerModalProps {
  visible: boolean;
  onClose: () => void;
  currentUser: CadreUser;
  templates: BannerTemplate[];
  defaultSlogan?: string;
  onSharedPoints?: (pts: number) => void;
}

const THEME_STYLES: Record<
  BannerTemplate['theme_id'],
  {
    bgTop: string;
    bgMain: string;
    accent: string;
    gold: string;
    textMain: string;
    textSub: string;
    ribbonBg: string;
    badgeBg: string;
  }
> = {
  victory_green: {
    bgTop: '#F42A41',
    bgMain: '#006A4E',
    accent: '#F42A41',
    gold: '#fbbf24',
    textMain: '#ffffff',
    textSub: '#d1fae5',
    ribbonBg: '#032b20',
    badgeBg: '#052e16',
  },
  struggle_red: {
    bgTop: '#006A4E',
    bgMain: '#881337',
    accent: '#F42A41',
    gold: '#fde047',
    textMain: '#ffffff',
    textSub: '#ffe4e6',
    ribbonBg: '#4c0519',
    badgeBg: '#7f1d1d',
  },
  royal_gold: {
    bgTop: '#006A4E',
    bgMain: '#03140f',
    accent: '#d4af37',
    gold: '#fbbf24',
    textMain: '#ffffff',
    textSub: '#a7f3d0',
    ribbonBg: '#062c20',
    badgeBg: '#022c22',
  },
  briefing_white: {
    bgTop: '#006A4E',
    bgMain: '#f8fafc',
    accent: '#F42A41',
    gold: '#006A4E',
    textMain: '#0f172a',
    textSub: '#334155',
    ribbonBg: '#006A4E',
    badgeBg: '#e2e8f0',
  },
};

export const AwamiBannerMakerModal: React.FC<AwamiBannerMakerModalProps> = ({
  visible,
  onClose,
  currentUser,
  templates,
  defaultSlogan,
  onSharedPoints,
}) => {
  const [selectedTheme, setSelectedTheme] = useState<BannerTemplate['theme_id']>('victory_green');
  const [headline, setHeadline] = useState('জয় বাংলা • জয় বঙ্গবন্ধু');
  const [slogan, setSlogan] = useState(
    defaultSlogan || 'গণতন্ত্র ও উন্নয়নের প্রতীক নৌকা — তৃণমূলই আমাদের শক্তি'
  );
  const [displayName, setDisplayName] = useState(currentUser.full_name);
  const [displayDesignation, setDisplayDesignation] = useState(
    currentUser.designation_bn || PARTY_WING_LABELS_BN[currentUser.wing || 'AWAMI_LEAGUE']
  );
  const [photoUri, setPhotoUri] = useState<string | undefined>(currentUser.avatar_url);
  const [fullscreenPreview, setFullscreenPreview] = useState(false);

  const pal = THEME_STYLES[selectedTheme];
  const wingLabel = PARTY_WING_LABELS_BN[currentUser.wing || 'AWAMI_LEAGUE'];
  const areaLabel =
    [currentUser.union_name_bn, currentUser.upazila_name_bn, currentUser.district_name_bn]
      .filter(Boolean)
      .join(', ') || currentUser.unit_name_bn || 'বাংলাদেশ';

  const handlePickPhoto = async (useCamera: boolean) => {
    const out = useCamera
      ? await takePhotoWithCameraDetailed()
      : await pickPhotoFromGalleryDetailed();
    if (out.status === 'ok') {
      setPhotoUri(out.photo.uri);
    }
  };

  const handleShareBanner = async () => {
    try {
      await Share.share({
        message: `⛵ বাংলাদেশ আওয়ামী লীগ\n"${headline}"\n\n${slogan}\n\n— ${displayName}\n${displayDesignation} (${wingLabel})\n📍 ${areaLabel}\n\nজয় বাংলা, জয় বঙ্গবন্ধু!`,
      });
      const pts = await mobileApi.recordBannerShare(currentUser.id);
      if (pts > 0) {
        onSharedPoints?.(pts);
        Alert.alert('🎉 পোস্টার শেয়ার সফল!', `আপনি +${pts} সাংগঠনিক পয়েন্ট অর্জন করেছেন।`);
      }
    } catch {}
  };

  const renderPhotocard = (large?: boolean) => (
    <View
      style={{
        backgroundColor: pal.bgMain,
        borderRadius: large ? 22 : 18,
        overflow: 'hidden',
        borderWidth: 2.5,
        borderColor: pal.gold,
      }}
    >
      {/* Top Bangladesh Flag Ribbon + Leadership Tribute */}
      <View
        style={{
          backgroundColor: pal.bgTop,
          paddingHorizontal: 12,
          paddingVertical: 8,
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'space-between',
        }}
      >
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, flex: 1 }}>
          <Image
            source={AL_LOGO}
            style={{ width: 28, height: 28, borderRadius: 14, backgroundColor: '#fff' }}
            resizeMode="contain"
          />
          <View style={{ flex: 1 }}>
            <Text style={{ color: '#ffffff', fontSize: 12, fontWeight: '900' }} numberOfLines={1}>
              বাংলাদেশ আওয়ামী লীগ
            </Text>
            <Text style={{ color: '#fef08a', fontSize: 9.5, fontWeight: '800' }} numberOfLines={1}>
              বঙ্গবন্ধু ও জননেত্রী শেখ হাসিনার আদর্শে
            </Text>
          </View>
        </View>
        <View
          style={{
            backgroundColor: 'rgba(0,0,0,0.3)',
            paddingHorizontal: 8,
            paddingVertical: 4,
            borderRadius: 99,
            borderWidth: 1,
            borderColor: '#fbbf24',
          }}
        >
          <Text style={{ color: '#fde047', fontSize: 10, fontWeight: '900' }}>⛵ নৌকা</Text>
        </View>
      </View>

      {/* Main Photocard Body: Headline + Large Framed Portrait + Slogan */}
      <View style={{ padding: large ? 18 : 14, alignItems: 'center', gap: 10 }}>
        <View
          style={{
            backgroundColor: pal.badgeBg,
            paddingHorizontal: 12,
            paddingVertical: 4,
            borderRadius: 99,
            borderWidth: 1,
            borderColor: pal.gold,
          }}
        >
          <Text
            style={{
              color: selectedTheme === 'briefing_white' ? '#006A4E' : pal.gold,
              fontSize: large ? 13 : 11.5,
              fontWeight: '900',
              textAlign: 'center',
            }}
          >
            {headline}
          </Text>
        </View>

        {/* Worker Portrait Cutout Circle with Gold-Red Ring */}
        <View
          style={{
            width: large ? 156 : 122,
            height: large ? 156 : 122,
            borderRadius: 999,
            borderWidth: 4,
            borderColor: pal.gold,
            backgroundColor: '#0f172a',
            alignItems: 'center',
            justifyContent: 'center',
            overflow: 'hidden',
          }}
        >
          {photoUri ? (
            <Image
              source={{ uri: photoUri }}
              style={{ width: '100%', height: '100%' }}
              resizeMode="cover"
            />
          ) : (
            <View style={{ alignItems: 'center', padding: 10 }}>
              <Text style={{ fontSize: 36 }}>👤</Text>
              <Text style={{ color: '#94a3b8', fontSize: 10, fontWeight: '800', textAlign: 'center' }}>
                নিচের বাটনে ছবি দিন
              </Text>
            </View>
          )}
        </View>

        {/* Campaign / Briefing Slogan */}
        <Text
          style={{
            color: pal.textMain,
            fontSize: large ? 16 : 14,
            fontWeight: '900',
            textAlign: 'center',
            lineHeight: large ? 24 : 21,
          }}
        >
          “{slogan}”
        </Text>
      </View>

      {/* Lower-Third Solid Banner Strip (Name, Designation, Unit & Boat Symbol) */}
      <View
        style={{
          backgroundColor: pal.ribbonBg,
          borderTopWidth: 2,
          borderTopColor: pal.gold,
          paddingHorizontal: 14,
          paddingVertical: 11,
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 10,
        }}
      >
        <View style={{ flex: 1 }}>
          <Text style={{ color: '#fde047', fontSize: large ? 17 : 15, fontWeight: '900' }}>
            {displayName || currentUser.full_name}
          </Text>
          <Text style={{ color: '#ffffff', fontSize: 11.5, fontWeight: '800', marginTop: 1 }}>
            {displayDesignation} • {wingLabel}
          </Text>
          <Text style={{ color: '#a7f3d0', fontSize: 10.5, fontWeight: '700', marginTop: 1 }}>
            📍 সৌজন্যে: {areaLabel}
          </Text>
        </View>
        <View
          style={{
            width: 44,
            height: 44,
            borderRadius: 12,
            backgroundColor: '#F42A41',
            borderWidth: 1.5,
            borderColor: '#fde047',
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          <Text style={{ fontSize: 22 }}>⛵</Text>
        </View>
      </View>
    </View>
  );

  return (
    <Modal visible={visible} animationType="slide" onRequestClose={onClose}>
      <SafeAreaView style={{ flex: 1, backgroundColor: '#050b16' }}>
        {fullscreenPreview ? (
          <View style={{ flex: 1, justifyContent: 'center', padding: 16, backgroundColor: '#020617' }}>
            {renderPhotocard(true)}
            <Text style={{ color: '#94a3b8', fontSize: 11, textAlign: 'center', marginTop: 14 }}>
              📸 এখন ফোনের স্ক্রিনশট নিয়ে সরাসরি Facebook বা WhatsApp-এ পোস্ট করতে পারেন!
            </Text>
            <View style={{ flexDirection: 'row', gap: 10, marginTop: 14 }}>
              <TouchableOpacity
                onPress={() => setFullscreenPreview(false)}
                style={{
                  flex: 1,
                  backgroundColor: '#1e293b',
                  paddingVertical: 12,
                  borderRadius: 12,
                  alignItems: 'center',
                }}
              >
                <Text style={{ color: '#fff', fontWeight: '900', fontSize: 12.5 }}>← এডিটে ফিরুন</Text>
              </TouchableOpacity>
              <TouchableOpacity
                onPress={handleShareBanner}
                style={{
                  flex: 1.3,
                  backgroundColor: '#006A4E',
                  paddingVertical: 12,
                  borderRadius: 12,
                  alignItems: 'center',
                }}
              >
                <Text style={{ color: '#fff', fontWeight: '900', fontSize: 12.5 }}>📤 শেয়ার (+১০ পয়েন্ট)</Text>
              </TouchableOpacity>
            </View>
          </View>
        ) : (
          <KeyboardAvoidingView
            style={{ flex: 1 }}
            behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
          >
            {/* Header */}
            <View
              style={{
                flexDirection: 'row',
                justifyContent: 'space-between',
                alignItems: 'center',
                paddingHorizontal: 14,
                paddingVertical: 12,
                borderBottomWidth: 1,
                borderBottomColor: '#1e293b',
              }}
            >
              <View style={{ flex: 1 }}>
                <Text style={{ color: '#fff', fontSize: 15, fontWeight: '900' }}>
                  🎨 ১-ট্যাপ আওয়ামী লীগ ব্যানার মেকার
                </Text>
                <Text style={{ color: '#34d399', fontSize: 10.5, fontWeight: '700' }}>
                  আপনার ছবি, নাম ও পদবিসহ পোস্টার তৈরি করে শেয়ার করুন
                </Text>
              </View>
              <TouchableOpacity onPress={onClose}>
                <Text style={{ color: '#f43f5e', fontWeight: '900', fontSize: 13 }}>✕ বন্ধ</Text>
              </TouchableOpacity>
            </View>

            <ScrollView
              style={{ flex: 1 }}
              keyboardShouldPersistTaps="handled"
              contentContainerStyle={{ padding: 14, gap: 12, paddingBottom: 32 }}
            >
              {/* Live Photocard Preview */}
              {renderPhotocard(false)}

              {/* Photo Picker Buttons */}
              <View style={{ flexDirection: 'row', gap: 8 }}>
                <TouchableOpacity
                  onPress={() => handlePickPhoto(true)}
                  style={{
                    flex: 1,
                    backgroundColor: '#0f172a',
                    borderWidth: 1,
                    borderColor: '#10b98166',
                    borderRadius: 12,
                    paddingVertical: 10,
                    alignItems: 'center',
                  }}
                >
                  <Text style={{ color: '#34d399', fontSize: 12, fontWeight: '900' }}>📷 ক্যামেরা ছবি</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  onPress={() => handlePickPhoto(false)}
                  style={{
                    flex: 1,
                    backgroundColor: '#0f172a',
                    borderWidth: 1,
                    borderColor: '#38bdf866',
                    borderRadius: 12,
                    paddingVertical: 10,
                    alignItems: 'center',
                  }}
                >
                  <Text style={{ color: '#7dd3fc', fontSize: 12, fontWeight: '900' }}>🖼️ গ্যালারি ছবি</Text>
                </TouchableOpacity>
              </View>

              {/* Ready Template Presets */}
              <Text style={{ color: '#cbd5e1', fontSize: 12, fontWeight: '900' }}>
                ১. রেডিমেড ডিজাইন ও স্লোগান বাছুন:
              </Text>
              <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }}>
                {(templates.length > 0
                  ? templates
                  : [
                      {
                        id: 't1',
                        title_bn: '🟢 ক্লাসিক নৌকা',
                        headline_bn: 'জয় বাংলা • জয় বঙ্গবন্ধু',
                        subline_bn: 'গণতন্ত্র ও উন্নয়নের প্রতীক নৌকা — তৃণমূলই আমাদের শক্তি',
                        theme_id: 'victory_green' as const,
                      },
                      {
                        id: 't2',
                        title_bn: '🔴 সংগ্রামী লাল-সোনালী',
                        headline_bn: 'অন্যায়ের বিরুদ্ধে ঐক্যবদ্ধ প্রতিরোধ',
                        subline_bn: 'মিথ্যা মামলা ও নির্যাতনের বিরুদ্ধে আমরা একসাথে আছি',
                        theme_id: 'struggle_red' as const,
                      },
                      {
                        id: 't3',
                        title_bn: '🌙 রয়্যাল গোল্ড',
                        headline_bn: 'বঙ্গবন্ধুর আদর্শে অবিচল পথচলা',
                        subline_bn: 'শেখ হাসিনার নেতৃত্বে স্মার্ট বাংলাদেশ গড়ার অঙ্গীকার',
                        theme_id: 'royal_gold' as const,
                      },
                      {
                        id: 't4',
                        title_bn: '⬜ দলীয় ব্রিফিং',
                        headline_bn: 'জনগণের পাশে বাংলাদেশ আওয়ামী লীগ',
                        subline_bn: 'বিপদে-আপদে সর্বদা তৃণমূল মানুষের পাশে আমরা',
                        theme_id: 'briefing_white' as const,
                      },
                    ]
                ).map((tpl) => {
                  const active = selectedTheme === tpl.theme_id;
                  return (
                    <TouchableOpacity
                      key={tpl.id}
                      onPress={() => {
                        setSelectedTheme(tpl.theme_id);
                        setHeadline(tpl.headline_bn);
                        setSlogan(tpl.subline_bn);
                      }}
                      style={{
                        backgroundColor: active ? '#006A4E' : '#0f172a',
                        borderWidth: 1.5,
                        borderColor: active ? '#fbbf24' : '#1e293b',
                        borderRadius: 12,
                        paddingHorizontal: 12,
                        paddingVertical: 8,
                      }}
                    >
                      <Text style={{ color: '#fff', fontSize: 11.5, fontWeight: '900' }}>
                        {tpl.title_bn}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </ScrollView>

              <Text style={{ color: '#cbd5e1', fontSize: 12, fontWeight: '900' }}>
                ২. নিজের মতো লেখা পরিবর্তন করুন (ঐচ্ছিক):
              </Text>
              <TextInput
                style={{
                  backgroundColor: '#0f172a',
                  borderWidth: 1,
                  borderColor: '#1e293b',
                  borderRadius: 12,
                  paddingHorizontal: 12,
                  paddingVertical: 9,
                  color: '#fff',
                  fontSize: 12.5,
                }}
                value={headline}
                onChangeText={setHeadline}
                placeholder="উপরের শিরোনাম"
                placeholderTextColor="#64748b"
              />
              <TextInput
                style={{
                  backgroundColor: '#0f172a',
                  borderWidth: 1,
                  borderColor: '#1e293b',
                  borderRadius: 12,
                  paddingHorizontal: 12,
                  paddingVertical: 9,
                  color: '#fff',
                  fontSize: 12.5,
                  minHeight: 56,
                }}
                multiline
                value={slogan}
                onChangeText={setSlogan}
                placeholder="মূল বার্তা বা স্লোগান"
                placeholderTextColor="#64748b"
              />
              <View style={{ flexDirection: 'row', gap: 8 }}>
                <TextInput
                  style={{
                    flex: 1,
                    backgroundColor: '#0f172a',
                    borderWidth: 1,
                    borderColor: '#1e293b',
                    borderRadius: 12,
                    paddingHorizontal: 12,
                    paddingVertical: 9,
                    color: '#fff',
                    fontSize: 12,
                  }}
                  value={displayName}
                  onChangeText={setDisplayName}
                  placeholder="আপনার নাম"
                  placeholderTextColor="#64748b"
                />
                <TextInput
                  style={{
                    flex: 1,
                    backgroundColor: '#0f172a',
                    borderWidth: 1,
                    borderColor: '#1e293b',
                    borderRadius: 12,
                    paddingHorizontal: 12,
                    paddingVertical: 9,
                    color: '#fff',
                    fontSize: 12,
                  }}
                  value={displayDesignation}
                  onChangeText={setDisplayDesignation}
                  placeholder="পদবি"
                  placeholderTextColor="#64748b"
                />
              </View>
            </ScrollView>

            {/* Sticky Bottom Bar */}
            <View
              style={{
                flexDirection: 'row',
                gap: 8,
                padding: 12,
                borderTopWidth: 1,
                borderTopColor: '#1e293b',
                backgroundColor: '#080d1a',
              }}
            >
              <TouchableOpacity
                onPress={() => setFullscreenPreview(true)}
                style={{
                  flex: 1,
                  backgroundColor: '#1e293b',
                  paddingVertical: 12,
                  borderRadius: 12,
                  alignItems: 'center',
                }}
              >
                <Text style={{ color: '#fde047', fontWeight: '900', fontSize: 12 }}>🔍 ফুল-স্ক্রিন কার্ড</Text>
              </TouchableOpacity>
              <TouchableOpacity
                onPress={handleShareBanner}
                style={{
                  flex: 1.3,
                  backgroundColor: '#006A4E',
                  paddingVertical: 12,
                  borderRadius: 12,
                  alignItems: 'center',
                }}
              >
                <Text style={{ color: '#fff', fontWeight: '900', fontSize: 12.5 }}>📤 শেয়ার (+১০ পয়েন্ট)</Text>
              </TouchableOpacity>
            </View>
          </KeyboardAvoidingView>
        )}
      </SafeAreaView>
    </Modal>
  );
};
