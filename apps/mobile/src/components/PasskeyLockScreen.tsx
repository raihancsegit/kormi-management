import React, { useState, useEffect, useCallback, useMemo } from 'react';
import {
  StyleSheet,
  Text,
  View,
  TouchableOpacity,
  SafeAreaView,
  StatusBar,
  Vibration,
  Alert,
  Modal,
  TextInput,
  ScrollView,
  Image,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import * as LocalAuthentication from 'expo-local-authentication';
import { hashPasskey, PasskeyConfig, savePasskeyConfig } from '../utils/offlineQueue';
import { adaptStylesForTheme, useTheme } from '../context/ThemeContext';

interface PasskeyLockScreenProps {
  userName: string;
  config: PasskeyConfig;
  onUnlock: () => void;
  onDuressTrigger?: () => void;
  onLogoutReset: () => void;
}

export const PasskeyLockScreen: React.FC<PasskeyLockScreenProps> = ({
  userName,
  config,
  onUnlock,
  onDuressTrigger,
  onLogoutReset,
}) => {
  const theme = useTheme();
  const styles = useMemo(() => adaptStylesForTheme(baseStyles, theme.isLight), [theme.isLight]);
  const [entered, setEntered] = useState('');
  const [errorMsg, setErrorMsg] = useState('');
  const [failedAttempts, setFailedAttempts] = useState(0);
  const [cooldownSec, setCooldownSec] = useState(0);
  const [biometricAvailable, setBiometricAvailable] = useState(false);

  const targetLen = Math.max(4, Math.min(6, config.passkeyLength || 4));

  const triggerBiometric = useCallback(async () => {
    if (!config.biometricEnabled || cooldownSec > 0) return;
    try {
      const hasHardware = await LocalAuthentication.hasHardwareAsync();
      const isEnrolled = await LocalAuthentication.isEnrolledAsync();
      if (!hasHardware || !isEnrolled) {
        setBiometricAvailable(false);
        return;
      }
      setBiometricAvailable(true);
      const res = await LocalAuthentication.authenticateAsync({
        promptMessage: 'আওয়ামী লীগ কর্মী অ্যাপ আনলক করুন',
        cancelLabel: 'পাসকি দিয়ে খুলুন',
        fallbackLabel: 'পাসকি ব্যবহার করুন',
        disableDeviceFallback: false,
      });
      if (res.success) {
        onUnlock();
      }
    } catch {
      // fallback to numeric passkey pad
    }
  }, [config.biometricEnabled, cooldownSec, onUnlock]);

  useEffect(() => {
    (async () => {
      try {
        const hw = await LocalAuthentication.hasHardwareAsync();
        const enrolled = await LocalAuthentication.isEnrolledAsync();
        setBiometricAvailable(hw && enrolled);
        if (hw && enrolled && config.biometricEnabled) {
          triggerBiometric();
        }
      } catch {}
    })();
  }, []);

  useEffect(() => {
    if (cooldownSec <= 0) return;
    const t = setInterval(() => {
      setCooldownSec((s) => (s <= 1 ? 0 : s - 1));
    }, 1000);
    return () => clearInterval(t);
  }, [cooldownSec]);

  const verifyPin = (candidate: string) => {
    const hashed = hashPasskey(candidate);
    // Secret Duress / Decoy PIN -> Silently wipes local data, sends GPS SOS, switches to Calculator!
    if (config.duressHash && hashed === config.duressHash && onDuressTrigger) {
      setEntered('');
      setErrorMsg('');
      setFailedAttempts(0);
      onDuressTrigger();
      return;
    }
    if (hashed === config.passkeyHash) {
      setEntered('');
      setErrorMsg('');
      setFailedAttempts(0);
      onUnlock();
    } else {
      try {
        Vibration.vibrate([0, 90, 60, 90]);
      } catch {}
      const nextFails = failedAttempts + 1;
      setFailedAttempts(nextFails);
      setEntered('');
      if (nextFails >= 5) {
        setCooldownSec(30);
        setFailedAttempts(0);
        setErrorMsg('অনেকবার ভুল পাসকি দেওয়া হয়েছে! নিরাপত্তার জন্য ৩০ সেকেন্ড অপেক্ষা করুন।');
      } else {
        setErrorMsg(`ভুল পাসকি! আরও ${5 - nextFails} বার চেষ্টা করতে পারবেন।`);
      }
    }
  };

  const handleDigit = (d: string) => {
    if (cooldownSec > 0) return;
    if (entered.length >= targetLen) return;
    const next = entered + d;
    setEntered(next);
    setErrorMsg('');
    if (next.length === targetLen) {
      setTimeout(() => verifyPin(next), 90);
    }
  };

  const handleBackspace = () => {
    if (entered.length > 0) setEntered((p) => p.slice(0, -1));
  };

  const handleForgot = () => {
    Alert.alert(
      'পাসকি ভুলে গেছেন?',
      'নিরাপত্তার স্বার্থে পাসকি রিসেট করতে হলে বর্তমান একাউন্ট থেকে লগআউট হয়ে পুনরায় লগইন করতে হবে। আপনি কি লগআউট করতে চান?',
      [
        { text: 'না', style: 'cancel' },
        { text: 'লগআউট ও রিসেট', style: 'destructive', onPress: onLogoutReset },
      ]
    );
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <StatusBar barStyle="light-content" backgroundColor="#051a14" />
      <View style={styles.container}>
        <View
          style={{
            width: 78,
            height: 78,
            borderRadius: 39,
            backgroundColor: '#FFFFFF',
            borderWidth: 2.5,
            borderColor: '#F42A41',
            alignItems: 'center',
            justifyContent: 'center',
            marginBottom: 10,
          }}
        >
          <Image
            source={require('../../assets/al-logo.png')}
            style={{ width: 68, height: 68, borderRadius: 34 }}
            resizeMode="contain"
          />
        </View>
        <Text style={styles.brand}>বাংলাদেশ আওয়ামী লীগ কর্মী অ্যাপ</Text>
        <Text style={styles.heading}>অ্যাপ পাসকি দিয়ে সুরক্ষিত</Text>
        <Text style={styles.subUser} numberOfLines={1}>
          {userName} • আনলক করতে {targetLen}-সংখ্যার পাসকি দিন
        </Text>

        {/* Passkey Dots */}
        <View style={styles.dotsRow}>
          {Array.from({ length: targetLen }).map((_, i) => {
            const filled = i < entered.length;
            return (
              <View
                key={i}
                style={[
                  styles.dot,
                  filled && styles.dotFilled,
                  Boolean(errorMsg) && styles.dotError,
                ]}
              />
            );
          })}
        </View>

        {cooldownSec > 0 ? (
          <Text style={styles.errorText}>⏳ {cooldownSec} সেকেন্ড পর আবার চেষ্টা করুন</Text>
        ) : errorMsg ? (
          <Text style={styles.errorText}>{errorMsg}</Text>
        ) : (
          <Text style={styles.hintText}>অন্য কেউ আপনার অনুমতি ছাড়া অ্যাপে ঢুকতে পারবে না</Text>
        )}

        {/* Number Keypad */}
        <View style={styles.keypad}>
          {[
            ['1', '2', '3'],
            ['4', '5', '6'],
            ['7', '8', '9'],
          ].map((row, rIdx) => (
            <View key={rIdx} style={styles.keyRow}>
              {row.map((num) => (
                <TouchableOpacity
                  key={num}
                  style={styles.keyBtn}
                  activeOpacity={0.65}
                  disabled={cooldownSec > 0}
                  onPress={() => handleDigit(num)}
                >
                  <Text style={styles.keyText}>{num}</Text>
                </TouchableOpacity>
              ))}
            </View>
          ))}
          <View style={styles.keyRow}>
            <TouchableOpacity
              style={[styles.keyBtn, { backgroundColor: '#052e16', borderColor: '#10b98166' }]}
              onPress={triggerBiometric}
              disabled={!biometricAvailable || cooldownSec > 0}
            >
              <Text style={{ fontSize: 22 }}>{biometricAvailable ? '👆' : '🔒'}</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={styles.keyBtn}
              activeOpacity={0.65}
              disabled={cooldownSec > 0}
              onPress={() => handleDigit('0')}
            >
              <Text style={styles.keyText}>0</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.keyBtn} onPress={handleBackspace}>
              <Text style={[styles.keyText, { fontSize: 18 }]}>⌫</Text>
            </TouchableOpacity>
          </View>
        </View>

        {biometricAvailable && config.biometricEnabled && (
          <TouchableOpacity style={styles.bioPill} onPress={triggerBiometric}>
            <Text style={styles.bioPillText}>👆 ফিঙ্গারপ্রিন্ট / ফেস পাসকি দিয়ে খুলুন</Text>
          </TouchableOpacity>
        )}

        <TouchableOpacity onPress={handleForgot} style={{ marginTop: 14 }}>
          <Text style={styles.forgotText}>পাসকি ভুলে গেছেন? লগআউট করে রিসেট করুন</Text>
        </TouchableOpacity>
      </View>
    </SafeAreaView>
  );
};

// =========================================================================
// EASY PASSKEY & BIOMETRIC APP LOCK SETUP MODAL (Used from Drawer & Profile!)
// =========================================================================
interface PasskeySetupModalProps {
  visible: boolean;
  config: PasskeyConfig;
  onClose: () => void;
  onSaved: (next: PasskeyConfig) => void;
  onLockNow?: () => void;
}

export const PasskeySetupModal: React.FC<PasskeySetupModalProps> = ({
  visible,
  config,
  onClose,
  onSaved,
  onLockNow,
}) => {
  const theme = useTheme();
  const styles = useMemo(() => adaptStylesForTheme(baseStyles, theme.isLight), [theme.isLight]);
  const [pin1, setPin1] = useState('');
  const [pin2, setPin2] = useState('');
  const [duressPin, setDuressPin] = useState('');
  const [currentPin, setCurrentPin] = useState('');
  const [biometricOn, setBiometricOn] = useState(config.biometricEnabled);
  const [autoLockSec, setAutoLockSec] = useState(config.autoLockSeconds);

  useEffect(() => {
    if (visible) {
      setPin1('');
      setPin2('');
      setDuressPin('');
      setCurrentPin('');
      setBiometricOn(config.biometricEnabled);
      setAutoLockSec(config.autoLockSeconds);
    }
  }, [visible, config]);

  const handleSaveEnable = async () => {
    if (config.enabled && config.passkeyHash && hashPasskey(currentPin) !== config.passkeyHash) {
      Alert.alert('ভুল পাসকি', 'পরিবর্তন করার জন্য আগে আপনার বর্তমান পাসকিটি সঠিকভাবে লিখুন।');
      return;
    }

    // If already enabled and user only changed biometric/timer/duress without typing a new PIN
    if (config.enabled && !pin1 && !pin2) {
      let nextDuressHash = config.duressHash || '';
      if (duressPin.trim()) {
        if (duressPin.trim().length !== config.passkeyLength || !/^\d+$/.test(duressPin.trim())) {
          Alert.alert('সঠিক ডিকয় পিন দিন', `ডিকয় পিনটি আপনার পাসকির মতোই ${config.passkeyLength} সংখ্যার হতে হবে।`);
          return;
        }
        if (hashPasskey(duressPin.trim()) === config.passkeyHash) {
          Alert.alert('ভিন্ন পিন দিন', 'ডিকয় পিনটি আসল পাসকি থেকে ভিন্ন হতে হবে।');
          return;
        }
        nextDuressHash = hashPasskey(duressPin.trim());
      }
      const next: PasskeyConfig = {
        ...config,
        duressHash: nextDuressHash,
        biometricEnabled: biometricOn,
        autoLockSeconds: autoLockSec,
      };
      await savePasskeyConfig(next);
      onSaved(next);
      onClose();
      Alert.alert('✅ পাসকি সেটিংস আপডেট হয়েছে', 'আপনার অ্যাপ লক ও ডিকয় পিন নিরাপত্তা সংরক্ষিত হয়েছে।');
      return;
    }

    if (!/^\d{4,6}$/.test(pin1)) {
      Alert.alert('সঠিক পাসকি দিন', '৪ থেকে ৬ সংখ্যার গোপন পাসকি (শুধু সংখ্যা) লিখুন।');
      return;
    }
    if (pin1 !== pin2) {
      Alert.alert('মিলছে না', 'নতুন পাসকি এবং নিশ্চিতকরণ পাসকি হুবহু একই হতে হবে।');
      return;
    }
    let nextDuressHash = config.duressHash || '';
    if (duressPin.trim()) {
      if (duressPin.trim().length !== pin1.length || !/^\d+$/.test(duressPin.trim())) {
        Alert.alert('সঠিক ডিকয় পিন দিন', `ডিকয় পিনটি আসল পাসকির মতোই ${pin1.length} সংখ্যার হতে হবে।`);
        return;
      }
      if (duressPin.trim() === pin1) {
        Alert.alert('ভিন্ন পিন দিন', 'জরুরি ডিকয় পিন আসল পাসকি থেকে আলাদা হতে হবে।');
        return;
      }
      nextDuressHash = hashPasskey(duressPin.trim());
    }

    const next: PasskeyConfig = {
      enabled: true,
      passkeyHash: hashPasskey(pin1),
      passkeyLength: pin1.length,
      duressHash: nextDuressHash,
      biometricEnabled: biometricOn,
      autoLockSeconds: autoLockSec,
    };
    await savePasskeyConfig(next);
    onSaved(next);
    onClose();
    Alert.alert(
      '🔐 পাসকি সুরক্ষা চালু হয়েছে!',
      'এখন থেকে আপনার পাসকি বা ফিঙ্গারপ্রিন্ট ছাড়া কেউ এই অ্যাপে ঢুকতে পারবে না।'
    );
  };

  const handleDisable = async () => {
    if (config.passkeyHash && hashPasskey(currentPin) !== config.passkeyHash) {
      Alert.alert('বর্তমান পাসকি দিন', 'পাসকি লক বন্ধ করতে হলে ওপরে বর্তমান পাসকিটি লিখুন।');
      return;
    }
    const next: PasskeyConfig = {
      enabled: false,
      passkeyHash: '',
      passkeyLength: 4,
      biometricEnabled: true,
      autoLockSeconds: 0,
    };
    await savePasskeyConfig(next);
    onSaved(next);
    onClose();
    Alert.alert('🔓 পাসকি লক বন্ধ করা হয়েছে', 'আপনি চাইলে যেকোনো সময় আবার চালু করতে পারবেন।');
  };

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <KeyboardAvoidingView
        style={styles.modalOverlay}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      >
        <View style={[styles.modalBox, { maxHeight: '88%' }]}>
          <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ gap: 10, paddingBottom: 24 }}>
            <Text style={styles.modalTitle}>🔐 পাসকি ও বায়োমেট্রিক অ্যাপ লক</Text>
            <Text style={styles.modalSub}>
              পাসকি চালু রাখলে আপনার ফোন অন্য কারো হাতে গেলেও সে আপনার অনুমতি ছাড়া অ্যাপে ঢুকতে পারবে না।
            </Text>

            <View style={styles.statusBanner}>
              <Text style={{ color: config.enabled ? '#34d399' : '#fbbf24', fontSize: 12, fontWeight: '900' }}>
                স্ট্যাটাস: {config.enabled ? '🟢 পাসকি লক সক্রিয় আছে' : '⚪ বর্তমানে বন্ধ আছে'}
              </Text>
            </View>

            {config.enabled && (
              <View>
                <Text style={styles.inputLbl}>বর্তমান পাসকি *</Text>
                <TextInput
                  style={styles.input}
                  secureTextEntry
                  keyboardType="number-pad"
                  maxLength={6}
                  placeholder="বর্তমান পাসকি লিখুন"
                  placeholderTextColor="#64748b"
                  value={currentPin}
                  onChangeText={setCurrentPin}
                />
              </View>
            )}

            <View>
              <Text style={styles.inputLbl}>
                {config.enabled ? 'নতুন পাসকি (ঐচ্ছিক, ৪-৬ সংখ্যা)' : 'নতুন গোপন পাসকি (৪-৬ সংখ্যা) *'}
              </Text>
              <TextInput
                style={styles.input}
                secureTextEntry
                keyboardType="number-pad"
                maxLength={6}
                placeholder="যেমন: 2026 বা 197152"
                placeholderTextColor="#64748b"
                value={pin1}
                onChangeText={setPin1}
              />
            </View>

            <View>
              <Text style={styles.inputLbl}>পাসকি পুনরায় লিখুন (নিশ্চিতকরণ)</Text>
              <TextInput
                style={styles.input}
                secureTextEntry
                keyboardType="number-pad"
                maxLength={6}
                placeholder="একই পাসকি আবার লিখুন"
                placeholderTextColor="#64748b"
                value={pin2}
                onChangeText={setPin2}
              />
            </View>

            <View>
              <Text style={[styles.inputLbl, { color: '#f43f5e' }]}>
                🚨 জরুরি ডিকয় পিন / Duress PIN (ঐচ্ছিক, আসল পাসকির সমান দৈর্ঘ্য)
              </Text>
              <TextInput
                style={styles.input}
                secureTextEntry
                keyboardType="number-pad"
                maxLength={6}
                placeholder={config.duressHash ? 'ডিকয় পিন সেট আছে (বদলাতে নতুন পিন দিন)' : 'কেউ জোর করে খুললে এই পিন দিলে সব মুছে যাবে + SOS যাবে'}
                placeholderTextColor="#64748b"
                value={duressPin}
                onChangeText={setDuressPin}
              />
            </View>

            {/* Biometric Passkey Toggle */}
            <TouchableOpacity
              onPress={() => setBiometricOn((b) => !b)}
              style={[styles.toggleRow, biometricOn && styles.toggleRowActive]}
            >
              <Text style={{ color: '#fff', fontSize: 12, fontWeight: '800', flex: 1 }}>
                👆 ফিঙ্গারপ্রিন্ট / ফেস পাসকি আনলক
              </Text>
              <Text style={{ color: biometricOn ? '#34d399' : '#94a3b8', fontSize: 11, fontWeight: '900' }}>
                {biometricOn ? 'চালু ✓' : 'বন্ধ'}
              </Text>
            </TouchableOpacity>

            {/* Auto-Lock Timer Selector */}
            <Text style={styles.inputLbl}>অটো-লক সময় (অ্যাপ থেকে বের হলে)</Text>
            <View style={{ flexDirection: 'row', gap: 6 }}>
              {[
                { sec: 0, label: 'তৎক্ষণাৎ' },
                { sec: 60, label: '১ মিনিট পর' },
                { sec: 300, label: '৫ মিনিট পর' },
              ].map((opt) => (
                <TouchableOpacity
                  key={opt.sec}
                  onPress={() => setAutoLockSec(opt.sec)}
                  style={[styles.timerChip, autoLockSec === opt.sec && styles.timerChipActive]}
                >
                  <Text
                    numberOfLines={1}
                    style={{
                      color: autoLockSec === opt.sec ? '#34d399' : '#94a3b8',
                      fontSize: 11,
                      fontWeight: '900',
                    }}
                  >
                    {opt.label}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>

            <TouchableOpacity style={styles.saveBtn} onPress={handleSaveEnable}>
              <Text style={styles.saveBtnText}>
                {config.enabled ? '💾 পাসকি সেটিংস সংরক্ষণ করুন' : '🔐 পাসকি সুরক্ষা চালু করুন'}
              </Text>
            </TouchableOpacity>

            {config.enabled && (
              <View style={{ flexDirection: 'row', gap: 8 }}>
                {onLockNow && (
                  <TouchableOpacity
                    style={[styles.secondaryBtn, { flex: 1, borderColor: '#10b98166' }]}
                    onPress={() => {
                      onClose();
                      onLockNow();
                    }}
                  >
                    <Text style={{ color: '#34d399', fontSize: 11.5, fontWeight: '900' }}>
                      🔒 এখনই লক করুন
                    </Text>
                  </TouchableOpacity>
                )}
                <TouchableOpacity
                  style={[styles.secondaryBtn, { flex: 1, borderColor: '#e11d4866' }]}
                  onPress={handleDisable}
                >
                  <Text style={{ color: '#fda4af', fontSize: 11.5, fontWeight: '900' }}>
                    🔓 পাসকি বন্ধ করুন
                  </Text>
                </TouchableOpacity>
              </View>
            )}

            <TouchableOpacity style={styles.closeBtn} onPress={onClose}>
              <Text style={{ color: '#cbd5e1', fontSize: 12, fontWeight: '800' }}>বন্ধ করুন</Text>
            </TouchableOpacity>
          </ScrollView>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
};

const baseStyles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: '#051a14' },
  container: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 24,
  },
  shieldCircle: {
    width: 72,
    height: 72,
    borderRadius: 36,
    backgroundColor: '#006A4E',
    borderWidth: 2,
    borderColor: '#DC143C',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 12,
  },
  brand: { color: '#34d399', fontSize: 12, fontWeight: '900' },
  heading: { color: '#fff', fontSize: 20, fontWeight: '900', marginTop: 4 },
  subUser: { color: '#cbd5e1', fontSize: 12, marginTop: 4, textAlign: 'center' },
  dotsRow: { flexDirection: 'row', gap: 14, marginTop: 22, marginBottom: 12 },
  dot: {
    width: 16,
    height: 16,
    borderRadius: 8,
    borderWidth: 2,
    borderColor: '#34d399',
    backgroundColor: 'transparent',
  },
  dotFilled: { backgroundColor: '#34d399' },
  dotError: { borderColor: '#f43f5e' },
  hintText: { color: '#94a3b8', fontSize: 11, textAlign: 'center', marginBottom: 18 },
  errorText: { color: '#fda4af', fontSize: 11.5, fontWeight: '800', textAlign: 'center', marginBottom: 18 },
  keypad: { width: '100%', maxWidth: 280, gap: 12 },
  keyRow: { flexDirection: 'row', justifyContent: 'space-between', gap: 12 },
  keyBtn: {
    flex: 1,
    height: 60,
    borderRadius: 18,
    backgroundColor: '#0f172a',
    borderWidth: 1,
    borderColor: '#1e293b',
    alignItems: 'center',
    justifyContent: 'center',
  },
  keyText: { color: '#fff', fontSize: 22, fontWeight: '900' },
  bioPill: {
    marginTop: 18,
    backgroundColor: '#064e3b',
    borderWidth: 1,
    borderColor: '#10b98166',
    paddingHorizontal: 18,
    paddingVertical: 10,
    borderRadius: 99,
  },
  bioPillText: { color: '#ecfdf5', fontSize: 12, fontWeight: '900' },
  forgotText: { color: '#94a3b8', fontSize: 11, fontWeight: '700', textDecorationLine: 'underline' },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(2,6,23,0.88)',
    justifyContent: 'center',
    padding: 16,
  },
  modalBox: {
    backgroundColor: '#0f172a',
    borderRadius: 22,
    padding: 18,
    borderWidth: 1,
    borderColor: '#334155',
    maxHeight: '86%',
  },
  modalTitle: { color: '#fff', fontSize: 16, fontWeight: '900' },
  modalSub: { color: '#94a3b8', fontSize: 11.5, lineHeight: 17 },
  statusBanner: {
    backgroundColor: '#080d1a',
    borderWidth: 1,
    borderColor: '#1e293b',
    borderRadius: 12,
    padding: 10,
  },
  inputLbl: { color: '#cbd5e1', fontSize: 11, fontWeight: '800', marginBottom: 4 },
  input: {
    backgroundColor: '#080d1a',
    borderWidth: 1,
    borderColor: '#334155',
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 10,
    color: '#fff',
    fontSize: 14,
  },
  toggleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#080d1a',
    borderWidth: 1,
    borderColor: '#1e293b',
    borderRadius: 12,
    padding: 12,
  },
  toggleRowActive: { backgroundColor: '#052e16', borderColor: '#10b98166' },
  timerChip: {
    flex: 1,
    paddingVertical: 8,
    borderRadius: 10,
    backgroundColor: '#080d1a',
    borderWidth: 1,
    borderColor: '#334155',
    alignItems: 'center',
  },
  timerChipActive: { backgroundColor: '#052e16', borderColor: '#10b981' },
  saveBtn: {
    backgroundColor: '#10b981',
    borderRadius: 12,
    paddingVertical: 12,
    alignItems: 'center',
    marginTop: 4,
  },
  saveBtnText: { color: '#03150e', fontSize: 13, fontWeight: '900' },
  secondaryBtn: {
    backgroundColor: '#080d1a',
    borderWidth: 1,
    borderRadius: 12,
    paddingVertical: 10,
    alignItems: 'center',
  },
  closeBtn: {
    backgroundColor: '#1e293b',
    borderRadius: 12,
    paddingVertical: 10,
    alignItems: 'center',
  },
});
