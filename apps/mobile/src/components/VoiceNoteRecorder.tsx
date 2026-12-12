import React, { useState, useRef, useEffect } from 'react';
import { View, Text, TouchableOpacity, Alert, StyleSheet } from 'react-native';
import { Audio } from 'expo-av';
import * as FileSystem from 'expo-file-system';
import { useTheme } from '../context/ThemeContext';

interface VoiceNoteRecorderProps {
  value: { dataUrl: string; durationSec: number } | null;
  onChange: (next: { dataUrl: string; durationSec: number } | null) => void;
  onTranscriptBn?: (text: string) => void;
  labelBn?: string;
}

export const VoiceNoteRecorder: React.FC<VoiceNoteRecorderProps> = ({
  value,
  onChange,
  onTranscriptBn,
  labelBn = '🎙️ টাইপ করতে না চাইলে মুখে বলে ভয়েস রেকর্ড করুন',
}) => {
  const { isLight } = useTheme();
  const [recording, setRecording] = useState<Audio.Recording | null>(null);
  const [seconds, setSeconds] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [liveTranscript, setLiveTranscript] = useState('');
  const soundRef = useRef<Audio.Sound | null>(null);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const speechRef = useRef<any>(null);

  useEffect(() => {
    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
      if (soundRef.current) {
        soundRef.current.unloadAsync().catch(() => {});
      }
    };
  }, []);

  const startRecording = async () => {
    try {
      const perm = await Audio.requestPermissionsAsync();
      if (!perm.granted) {
        Alert.alert('মাইক্রোফোন অনুমতি প্রয়োজন', 'ভয়েস রেকর্ড করতে অনুগ্রহ করে মাইক্রোফোনের অনুমতি দিন।');
        return;
      }
      await Audio.setAudioModeAsync({
        allowsRecordingIOS: true,
        playsInSilentModeIOS: true,
      });
      const { recording: rec } = await Audio.Recording.createAsync(
        Audio.RecordingOptionsPresets.LOW_QUALITY
      );
      setRecording(rec);
      setSeconds(0);
      setLiveTranscript('');
      // Start Bengali (bn-BD) live Speech-to-Text when SpeechRecognition is available
      try {
        const g: any = typeof globalThis !== 'undefined' ? globalThis : {};
        const SpeechRec = g.SpeechRecognition || g.webkitSpeechRecognition;
        if (SpeechRec) {
          const sr = new SpeechRec();
          sr.lang = 'bn-BD';
          sr.continuous = true;
          sr.interimResults = true;
          sr.onresult = (ev: any) => {
            let txt = '';
            for (let i = 0; i < ev.results.length; i++) {
              txt += ev.results[i][0].transcript + ' ';
            }
            const clean = txt.trim();
            setLiveTranscript(clean);
            if (clean && onTranscriptBn) onTranscriptBn(clean);
          };
          sr.start();
          speechRef.current = sr;
        }
      } catch {}
      timerRef.current = setInterval(() => {
        setSeconds((s) => {
          if (s >= 59) {
            stopRecording(rec, 60);
            return 60;
          }
          return s + 1;
        });
      }, 1000);
    } catch {
      Alert.alert('ত্রুটি', 'মাইক্রোফোন চালু করা যায়নি। আবার চেষ্টা করুন।');
    }
  };

  const stopRecording = async (activeRec?: Audio.Recording, forcedDuration?: number) => {
    const rec = activeRec || recording;
    if (!rec) return;
    if (timerRef.current) {
      clearInterval(timerRef.current);
      timerRef.current = null;
    }
    if (speechRef.current) {
      try {
        speechRef.current.stop();
      } catch {}
      speechRef.current = null;
    }
    setRecording(null);
    try {
      await rec.stopAndUnloadAsync();
      const uri = rec.getURI();
      if (!uri) return;
      const b64 = await FileSystem.readAsStringAsync(uri, {
        encoding: FileSystem.EncodingType.Base64,
      });
      if (!b64 || b64.length > 3_800_000) {
        Alert.alert('অডিও অনেক বড়', 'অনুগ্রহ করে ১ মিনিটের মধ্যে সংক্ষিপ্ত ভয়েস রেকর্ড করুন।');
        return;
      }
      const dur = forcedDuration ?? Math.max(1, seconds);
      onChange({
        dataUrl: `data:audio/mp4;base64,${b64}`,
        durationSec: dur,
      });
    } catch {
      Alert.alert('ত্রুটি', 'ভয়েস ফাইল সংরক্ষণ করা যায়নি।');
    }
  };

  const togglePlay = async () => {
    if (!value?.dataUrl) return;
    try {
      if (playing && soundRef.current) {
        await soundRef.current.stopAsync();
        setPlaying(false);
        return;
      }
      if (soundRef.current) {
        await soundRef.current.unloadAsync();
      }
      const { sound } = await Audio.Sound.createAsync(
        { uri: value.dataUrl },
        { shouldPlay: true }
      );
      soundRef.current = sound;
      setPlaying(true);
      sound.setOnPlaybackStatusUpdate((st: any) => {
        if (st?.didJustFinish) setPlaying(false);
      });
    } catch {
      setPlaying(false);
    }
  };

  return (
    <View
      style={[
        styles.box,
        {
          backgroundColor: isLight ? '#f0fdf4' : '#052e16',
          borderColor: recording ? '#ef4444' : isLight ? '#86efac' : '#10b98166',
        },
      ]}
    >
      <Text style={[styles.label, { color: isLight ? '#065f46' : '#a7f3d0' }]}>
        {labelBn}
      </Text>

      {Boolean(liveTranscript) && (
        <View style={{ backgroundColor: '#0f172a', borderRadius: 8, padding: 8, borderWidth: 1, borderColor: '#38bdf844' }}>
          <Text style={{ color: '#bae6fd', fontSize: 10.5, fontWeight: '700' }}>
            📝 বাংলা ভয়েস-টু-টেক্সট: {liveTranscript}
          </Text>
        </View>
      )}

      {recording ? (
        <TouchableOpacity
          onPress={() => stopRecording()}
          style={[styles.btn, { backgroundColor: '#dc2626' }]}
        >
          <Text style={styles.btnText}>
            ⏹️ রেকর্ড থামান (🔴 00:{String(seconds).padStart(2, '0')} / সর্বোচ্চ ৬০ সেকেন্ড)
          </Text>
        </TouchableOpacity>
      ) : value ? (
        <View style={{ flexDirection: 'row', gap: 8, alignItems: 'center' }}>
          <TouchableOpacity
            onPress={togglePlay}
            style={[styles.btn, { flex: 1, backgroundColor: '#0284c7' }]}
          >
            <Text style={styles.btnText}>
              {playing ? '⏸️ থামান' : `▶️ শুনুন (${value.durationSec} সেকেন্ড)`}
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            onPress={() => onChange(null)}
            style={[styles.btn, { backgroundColor: '#be123c', paddingHorizontal: 14 }]}
          >
            <Text style={styles.btnText}>✕ মুছুন</Text>
          </TouchableOpacity>
        </View>
      ) : (
        <TouchableOpacity
          onPress={startRecording}
          style={[styles.btn, { backgroundColor: '#059669' }]}
        >
          <Text style={styles.btnText}>🎙️ ভয়েস রেকর্ড শুরু করুন</Text>
        </TouchableOpacity>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  box: {
    borderRadius: 14,
    borderWidth: 1.2,
    padding: 12,
    gap: 8,
    marginVertical: 6,
  },
  label: {
    fontSize: 11.5,
    fontWeight: '800',
  },
  btn: {
    paddingVertical: 10,
    paddingHorizontal: 12,
    borderRadius: 11,
    alignItems: 'center',
  },
  btnText: {
    color: '#ffffff',
    fontSize: 12,
    fontWeight: '900',
  },
});
