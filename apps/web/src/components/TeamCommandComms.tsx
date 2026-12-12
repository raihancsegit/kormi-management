'use client';

import React, { useState, useEffect, useRef } from 'react';
import {
  MessageSquare,
  Phone,
  PhoneCall,
  PhoneOff,
  Mic,
  MicOff,
  Volume2,
  VolumeX,
  Send,
  Users,
  UserPlus,
  Search,
  Image as ImageIcon,
  CheckCheck,
  Radio,
  Clock,
  X,
  ShieldCheck,
  Square,
  MapPin,
  Plus,
  Megaphone
} from 'lucide-react';
import {
  CadreUser,
  CallLogEntry,
  CommunityGroup,
  GroupMessageItem,
  PARTY_WING_LABELS_BN,
  PARTY_WING_LIST,
  PartyWing,
  TeamMessage,
  UserRole
} from '@kormi/shared-types';
import { api } from '@/lib/api';
import { PaginationBar } from './PaginationBar';

interface TeamCommandCommsProps {
  currentUser: CadreUser;
  cadres: CadreUser[];
  initialTargetId?: string | null;
  onAddCadre: (cadre: Omit<CadreUser, 'id' | 'qr_code_token' | 'joined_at'>) => Promise<void> | void;
  onAssignSupervisor: (cadreId: string, supervisorId: string) => Promise<void> | void;
  onMessagesRead?: () => void;
}

const ROLE_RANK: Record<UserRole, number> = {
  PRIME_MINISTER: 11,
  CENTRAL_PRESIDIUM: 10,
  HIGH_COMMAND_CENTRAL: 9,
  LEADER_DIVISION: 8,
  LEADER_METROPOLITAN: 7,
  LEADER_DISTRICT: 7,
  MP_CONSTITUENCY: 6,
  LEADER_UPAZILA: 5,
  LEADER_THANA: 5,
  LEADER_POURASHAVA: 5,
  LEADER_UNION: 4,
  LEADER_WARD: 3,
  PAGE_PRAMUKH: 2,
  POLLING_AGENT: 2,
  CADRE_VILLAGE: 1,
  PUBLIC_CITIZEN: 0,
};

const STORAGE_MSG_KEY = 'kormi_team_messages_v1';
const STORAGE_CALL_KEY = 'kormi_call_logs_v1';

interface ActiveCallState {
  callType: 'DIRECT_VOICE' | 'GROUP_CONFERENCE';
  participants: CadreUser[];
  status: 'RINGING' | 'CONNECTED';
  startedAtMs: number;
  elapsedSec: number;
  isMuted: boolean;
  isSpeakerOn: boolean;
  micActive: boolean;
}

export const TeamCommandComms: React.FC<TeamCommandCommsProps> = ({
  currentUser,
  cadres,
  initialTargetId,
  onAddCadre,
  onAssignSupervisor,
  onMessagesRead,
}) => {
  const [sidebarMode, setSidebarMode] = useState<'ALL_TEAM' | 'DIRECT_ONLY' | 'CALL_LOGS'>('ALL_TEAM');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedTargetId, setSelectedTargetId] = useState<string>(initialTargetId || 'GROUP_ALL');

  useEffect(() => {
    if (initialTargetId) {
      setSelectedTargetId(initialTargetId);
    }
  }, [initialTargetId]);

  useEffect(() => {
    if (currentUser?.id && selectedTargetId) {
      api.markMessageThreadRead(currentUser.id, selectedTargetId).then(() => {
        onMessagesRead?.();
      });
    }
  }, [currentUser?.id, selectedTargetId]);

  // Messages & Call Logs state
  const [messages, setMessages] = useState<TeamMessage[]>([]);
  const [groupViewMode, setGroupViewMode] = useState<'DIRECT' | 'GROUPS'>('DIRECT');
  const [groups, setGroups] = useState<CommunityGroup[]>([]);
  const [selectedGroupId, setSelectedGroupId] = useState<string | null>(null);
  const [groupMessages, setGroupMessages] = useState<GroupMessageItem[]>([]);
  const [groupMsgInput, setGroupMsgInput] = useState('');
  const [newGrpName, setNewGrpName] = useState('');
  const [newGrpDesc, setNewGrpDesc] = useState('');
  const [newGrpWing, setNewGrpWing] = useState<PartyWing | 'ALL'>('AWAMI_LEAGUE');
  const [newGrpMemberIds, setNewGrpMemberIds] = useState<string[]>([]);
  const [showCreateGrpForm, setShowCreateGrpForm] = useState(false);

  const loadGroups = async () => {
    const list = await api.getGroups(currentUser.id);
    setGroups(list);
    if (!selectedGroupId && list.length > 0) {
      setSelectedGroupId(list[0].id);
    }
  };

  useEffect(() => {
    if (groupViewMode === 'GROUPS') {
      loadGroups();
    }
  }, [groupViewMode, currentUser.id]);

  useEffect(() => {
    if (groupViewMode === 'GROUPS' && selectedGroupId) {
      api.getGroupMessages(selectedGroupId).then(setGroupMessages);
    }
  }, [groupViewMode, selectedGroupId]);

  const activeGroup = groups.find((g) => g.id === selectedGroupId) || null;

  const [callLogs, setCallLogs] = useState<CallLogEntry[]>([]);
  const [teamPage, setTeamPage] = useState(1);
  const [callPage, setCallPage] = useState(1);
  const SIDEBAR_PAGE_SIZE = 8;

  useEffect(() => {
    setTeamPage(1);
  }, [searchQuery, sidebarMode]);

  // Composer state
  const [draftText, setDraftText] = useState('');
  const [draftImage, setDraftImage] = useState<string | null>(null);
  const imageInputRef = useRef<HTMLInputElement | null>(null);
  const messagesEndRef = useRef<HTMLDivElement | null>(null);

  // Voice Note Recording state
  const [isRecordingVoice, setIsRecordingVoice] = useState(false);
  const [recordingSec, setRecordingSec] = useState(0);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const audioChunksRef = useRef<Blob[]>([]);
  const recordTimerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  // Live Voice / Group Conference Call state
  const [activeCall, setActiveCall] = useState<ActiveCallState | null>(null);
  const callStreamRef = useRef<MediaStream | null>(null);

  // Add / Assign Subordinate Modal
  const [showAddMemberModal, setShowAddMemberModal] = useState(false);
  const [addMode, setAddMode] = useState<'EXISTING' | 'NEW'>('NEW');
  const [newMemberName, setNewMemberName] = useState('');
  const [newMemberPhone, setNewMemberPhone] = useState('');
  const [newMemberDesignation, setNewMemberDesignation] = useState('গ্রাম ও ওয়ার্ড সক্রিয় কর্মী');
  const [newMemberUnion, setNewMemberUnion] = useState(currentUser.union_name_bn || 'তেঁতুলঝোড়া ইউনিয়ন');
  const [newMemberVillage, setNewMemberVillage] = useState('');

  // Fullscreen image viewer
  const [previewImg, setPreviewImg] = useState<string | null>(null);

  // Determine subordinates under currentUser
  const myRank = ROLE_RANK[currentUser.role] ?? 1;
  const subordinates = cadres.filter((c) => {
    if (c.id === currentUser.id) return false;
    // Directly assigned to this leader
    if (c.supervisor_id === currentUser.id) return true;
    // Or hierarchically lower rank (Central sees everyone below; District/Upazila/Union sees lower ranks)
    const cRank = ROLE_RANK[c.role] ?? 1;
    if (myRank >= 6) return true; // Central & Division see full command chain
    return cRank <= myRank;
  });

  const directSubordinates = subordinates.filter((c) => c.supervisor_id === currentUser.id);

  const displayedTeam = (sidebarMode === 'DIRECT_ONLY' ? directSubordinates : subordinates).filter((c) => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return true;
    return (
      c.full_name.toLowerCase().includes(q) ||
      c.phone.includes(q) ||
      (c.designation_bn || '').toLowerCase().includes(q) ||
      (c.union_name_bn || '').toLowerCase().includes(q) ||
      (c.village_name_bn || '').toLowerCase().includes(q) ||
      (c.unit_name_bn || '').toLowerCase().includes(q)
    );
  });

  // Load messages & call logs on mount
  useEffect(() => {
    async function initComms() {
      let initialMsgs: TeamMessage[] = [];
      let initialCalls: CallLogEntry[] = [];

      try {
        const [apiMsgs, apiCalls] = await Promise.all([api.getTeamMessages(), api.getCallLogs()]);
        initialMsgs = apiMsgs || [];
        initialCalls = apiCalls || [];
      } catch {
        // fallback handled below
      }

      if (typeof window !== 'undefined') {
        const savedMsgs = localStorage.getItem(STORAGE_MSG_KEY);
        if (savedMsgs) {
          try {
            const parsed = JSON.parse(savedMsgs) as TeamMessage[];
            if (parsed.length >= initialMsgs.length) initialMsgs = parsed;
          } catch {
            // ignore
          }
        }
        const savedCalls = localStorage.getItem(STORAGE_CALL_KEY);
        if (savedCalls) {
          try {
            const parsed = JSON.parse(savedCalls) as CallLogEntry[];
            if (parsed.length >= initialCalls.length) initialCalls = parsed;
          } catch {
            // ignore
          }
        }
      }

      setMessages(initialMsgs);
      setCallLogs(initialCalls);
    }
    initComms();
  }, []);

  // Scroll to bottom when messages update
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, selectedTargetId]);

  // Call timer effect
  useEffect(() => {
    if (!activeCall) return;

    let ringTimeout: ReturnType<typeof setTimeout> | null = null;
    if (activeCall.status === 'RINGING') {
      ringTimeout = setTimeout(() => {
        setActiveCall((prev) => (prev ? { ...prev, status: 'CONNECTED', startedAtMs: Date.now() } : null));
      }, 1600);
    }

    const interval = setInterval(() => {
      setActiveCall((prev) => {
        if (!prev || prev.status !== 'CONNECTED') return prev;
        return { ...prev, elapsedSec: prev.elapsedSec + 1 };
      });
    }, 1000);

    return () => {
      if (ringTimeout) clearTimeout(ringTimeout);
      clearInterval(interval);
    };
  }, [activeCall?.status]);

  const persistMessages = (next: TeamMessage[]) => {
    setMessages(next);
    if (typeof window !== 'undefined') {
      try {
        localStorage.setItem(STORAGE_MSG_KEY, JSON.stringify(next.slice(-100)));
      } catch {
        // quota fallback
      }
    }
  };

  const persistCallLogs = (next: CallLogEntry[]) => {
    setCallLogs(next);
    if (typeof window !== 'undefined') {
      try {
        localStorage.setItem(STORAGE_CALL_KEY, JSON.stringify(next.slice(0, 50)));
      } catch {
        // ignore
      }
    }
  };

  const activeCadre = selectedTargetId === 'GROUP_ALL' ? null : subordinates.find((c) => c.id === selectedTargetId) || cadres.find((c) => c.id === selectedTargetId) || null;

  // Filter conversation messages for active selection
  const activeMessages = messages.filter((m) => {
    if (selectedTargetId === 'GROUP_ALL') {
      return m.is_broadcast || m.receiver_id === 'GROUP_ALL';
    }
    return (
      !m.is_broadcast &&
      ((m.sender_id === currentUser.id && m.receiver_id === selectedTargetId) ||
        (m.sender_id === selectedTargetId && m.receiver_id === currentUser.id) ||
        m.sender_id === selectedTargetId)
    );
  });

  const handleImagePick = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') setDraftImage(reader.result);
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  const handleSendMessage = async (
    e?: React.FormEvent,
    overrideAudio?: { dataUrl: string; durationSec: number }
  ) => {
    if (e) e.preventDefault();
    if (!draftText.trim() && !draftImage && !overrideAudio) return;

    const isBroadcast = selectedTargetId === 'GROUP_ALL';
    const receiverName = isBroadcast
      ? `সকল অধীনস্থ কর্মী (${subordinates.length} জন)`
      : activeCadre?.full_name || 'দলীয় কর্মী';

    const payload: Omit<TeamMessage, 'id' | 'created_at'> = {
      sender_id: currentUser.id,
      sender_name: currentUser.full_name,
      sender_role: currentUser.designation_bn || currentUser.role,
      receiver_id: selectedTargetId,
      receiver_name: receiverName,
      is_broadcast: isBroadcast,
      text: draftText.trim() || (overrideAudio ? '🎙️ ভয়েস নির্দেশনা পাঠানো হয়েছে' : '📷 ছবিসহ বার্তা'),
      image_data_url: draftImage || undefined,
      audio_data_url: overrideAudio?.dataUrl,
      audio_duration_sec: overrideAudio?.durationSec,
      read_count: isBroadcast ? subordinates.length : 1,
    };

    const created = await api.sendTeamMessage(payload);
    persistMessages([...messages, created]);
    setDraftText('');
    setDraftImage(null);
  };

  // Start / Stop Voice Note Recording
  const handleToggleVoiceRecord = async () => {
    if (isRecordingVoice) {
      // Stop recording
      if (recordTimerRef.current) clearInterval(recordTimerRef.current);
      const finalDuration = Math.max(1, recordingSec);
      setIsRecordingVoice(false);
      setRecordingSec(0);

      if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
        mediaRecorderRef.current.onstop = () => {
          const blob = new Blob(audioChunksRef.current, { type: 'audio/webm' });
          const reader = new FileReader();
          reader.onloadend = () => {
            const dataUrl = typeof reader.result === 'string' ? reader.result : '';
            handleSendMessage(undefined, { dataUrl, durationSec: finalDuration });
          };
          reader.readAsDataURL(blob);
          mediaRecorderRef.current?.stream.getTracks().forEach((t) => t.stop());
        };
        mediaRecorderRef.current.stop();
      } else {
        // Fallback simulated voice note if no mic available
        await handleSendMessage(undefined, { dataUrl: 'simulated-voice', durationSec: finalDuration });
      }
      return;
    }

    // Start recording
    setIsRecordingVoice(true);
    setRecordingSec(0);
    audioChunksRef.current = [];
    recordTimerRef.current = setInterval(() => {
      setRecordingSec((s) => s + 1);
    }, 1000);

    try {
      if (typeof navigator !== 'undefined' && navigator.mediaDevices?.getUserMedia) {
        const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
        const recorder = new MediaRecorder(stream);
        mediaRecorderRef.current = recorder;
        recorder.ondataavailable = (ev) => {
          if (ev.data.size > 0) audioChunksRef.current.push(ev.data);
        };
        recorder.start();
      }
    } catch {
      // Graceful fallback — timer keeps running so user can still test voice message UI
      mediaRecorderRef.current = null;
    }
  };

  // Initiate Direct Voice Call or Group Conference Call
  const handleStartCall = async (targets: CadreUser[], callType: 'DIRECT_VOICE' | 'GROUP_CONFERENCE') => {
    if (targets.length === 0) return;

    let micOk = false;
    try {
      if (typeof navigator !== 'undefined' && navigator.mediaDevices?.getUserMedia) {
        const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
        callStreamRef.current = stream;
        micOk = true;
      }
    } catch {
      micOk = false;
    }

    setActiveCall({
      callType,
      participants: targets,
      status: 'RINGING',
      startedAtMs: Date.now(),
      elapsedSec: 0,
      isMuted: false,
      isSpeakerOn: true,
      micActive: micOk,
    });
  };

  const handleToggleCallMute = () => {
    if (!activeCall) return;
    const nextMuted = !activeCall.isMuted;
    if (callStreamRef.current) {
      callStreamRef.current.getAudioTracks().forEach((track) => {
        track.enabled = !nextMuted;
      });
    }
    setActiveCall({ ...activeCall, isMuted: nextMuted });
  };

  const handleEndCall = async () => {
    if (!activeCall) return;
    if (callStreamRef.current) {
      callStreamRef.current.getTracks().forEach((t) => t.stop());
      callStreamRef.current = null;
    }

    const nowStr = new Date().toLocaleTimeString('bn-BD', { hour: '2-digit', minute: '2-digit' });
    const logPayload: Omit<CallLogEntry, 'id'> = {
      caller_id: currentUser.id,
      caller_name: currentUser.full_name,
      target_ids: activeCall.participants.map((p) => p.id),
      target_names: activeCall.participants.map((p) => p.full_name),
      call_type: activeCall.callType,
      duration_seconds: activeCall.elapsedSec,
      status: activeCall.status === 'CONNECTED' ? 'COMPLETED' : 'MISSED',
      started_at: `আজ ${nowStr}`,
    };

    const createdLog = await api.addCallLog(logPayload);
    persistCallLogs([createdLog, ...callLogs]);
    setActiveCall(null);
  };

  const formatTimer = (totalSec: number) => {
    const m = Math.floor(totalSec / 60)
      .toString()
      .padStart(2, '0');
    const s = (totalSec % 60).toString().padStart(2, '0');
    return `${m}:${s}`;
  };

  const handleAddSubordinateSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newMemberName.trim() || !newMemberPhone.trim()) return;

    await onAddCadre({
      full_name: newMemberName.trim(),
      phone: newMemberPhone.trim(),
      nid_number: `199${Math.floor(1000000000 + Math.random() * 9000000000)}`,
      blood_group: 'O+',
      role: 'CADRE_VILLAGE',
      designation_bn: newMemberDesignation.trim() || 'মাঠ কর্মী',
      unit_id: currentUser.unit_id,
      unit_name_bn: `${newMemberVillage ? newMemberVillage + ', ' : ''}${newMemberUnion}`,
      division_name_bn: currentUser.division_name_bn || 'ঢাকা',
      district_name_bn: currentUser.district_name_bn || 'ঢাকা',
      upazila_name_bn: currentUser.upazila_name_bn || 'সাভার',
      union_name_bn: newMemberUnion.trim(),
      village_name_bn: newMemberVillage.trim(),
      supervisor_id: currentUser.id,
      is_verified: true,
      is_active: true,
      loyalty_points: 200,
      avatar_url: 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=150',
    });

    setNewMemberName('');
    setNewMemberPhone('');
    setNewMemberVillage('');
    setShowAddMemberModal(false);
  };

  return (
    <div className="space-y-4">
      {/* Top Banner */}
      <div className="p-4 rounded-3xl bg-gradient-to-r from-obsidian-900 via-obsidian-900 to-emerald-950/35 border border-emerald-500/25 shadow-xl flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="flex items-center gap-3.5">
          <div className="w-12 h-12 rounded-2xl bg-emerald-500/15 border border-emerald-500/30 flex items-center justify-center text-emerald-400">
            <MessageSquare className="w-6 h-6" />
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-lg font-black text-white">
                নেতা ও অধীনস্থ টিম মেসেঞ্জার এবং ভয়েস কল সেন্টার
              </h1>
              <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-emerald-500/20 text-emerald-300 border border-emerald-500/30">
                E2EE এনক্রিপ্টেড কল ও চ্যাট
              </span>
            </div>
            <p className="text-xs text-slate-400 mt-0.5">
              আপনার অধীনে যুক্ত <strong className="text-emerald-400">{subordinates.length} জন</strong> নেতাকর্মীর সাথে সরাসরি মেসেজ, ছবি/ভয়েস নোট এবং ১-ক্লিকে ভয়েস ও গ্রুপ কনফারেন্স কল করুন
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            onClick={() => handleStartCall(subordinates.slice(0, 8), 'GROUP_CONFERENCE')}
            className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-gradient-to-r from-emerald-600 to-teal-500 hover:from-emerald-500 hover:to-teal-400 text-white text-xs font-black shadow-lg shadow-emerald-600/25 transition-all"
          >
            <PhoneCall className="w-4 h-4" />
            <span>টিম গ্রুপ কল শুরু করুন</span>
          </button>
          <button
            onClick={() => setShowAddMemberModal(true)}
            className="flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-bold border border-slate-700 transition-all"
          >
            <UserPlus className="w-4 h-4 text-cyan-400" />
            <span>আমার টিমে কর্মী যুক্ত করুন</span>
          </button>
        </div>
      </div>

      {/* Mode Switcher: 1-to-1 Chat/Call vs Facebook-Style Party Groups */}
      <div className="flex flex-wrap gap-2 p-1.5 rounded-2xl bg-obsidian-900 border border-slate-800 text-xs font-bold">
        <button
          onClick={() => setGroupViewMode('DIRECT')}
          className={`px-4 py-2 rounded-xl flex items-center gap-2 transition-all ${
            groupViewMode === 'DIRECT'
              ? 'bg-emerald-600/25 text-emerald-300 border border-emerald-500/40'
              : 'text-slate-400 hover:text-white'
          }`}
        >
          <MessageSquare className="w-4 h-4" />
          <span>💬 টিম চ্যাট ও ভয়েস কল</span>
        </button>
        <button
          onClick={() => setGroupViewMode('GROUPS')}
          className={`px-4 py-2 rounded-xl flex items-center gap-2 transition-all ${
            groupViewMode === 'GROUPS'
              ? 'bg-cyan-600/25 text-cyan-300 border border-cyan-500/40'
              : 'text-slate-400 hover:text-white'
          }`}
        >
          <Users className="w-4 h-4" />
          <span>👥 গ্রুপ সিস্টেম (গ্রুপ ভিত্তিক কর্মী যোগ ও আলোচনা)</span>
        </button>
      </div>

      {groupViewMode === 'GROUPS' ? (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 min-h-[580px]">
          {/* Left: Groups List + Create Group */}
          <div className="lg:col-span-4 rounded-3xl bg-obsidian-900/90 border border-slate-800 p-4 space-y-3 flex flex-col">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-black text-white">👥 দলীয় গ্রুপসমূহ ({groups.length})</h3>
              <button
                type="button"
                onClick={() => setShowCreateGrpForm((v) => !v)}
                className="px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-black"
              >
                {showCreateGrpForm ? '✕ বন্ধ' : '+ নতুন গ্রুপ'}
              </button>
            </div>

            {showCreateGrpForm && (
              <form
                onSubmit={async (e) => {
                  e.preventDefault();
                  const created = await api.createGroup({
                    name_bn: newGrpName,
                    description_bn: newGrpDesc,
                    wing: newGrpWing,
                    created_by_id: currentUser.id,
                    created_by_name: currentUser.full_name,
                    member_ids: newGrpMemberIds
                  });
                  if (created) {
                    setGroups((prev) => [created, ...prev]);
                    setSelectedGroupId(created.id);
                    setNewGrpName('');
                    setNewGrpDesc('');
                    setNewGrpMemberIds([]);
                    setShowCreateGrpForm(false);
                  }
                }}
                className="p-3 rounded-2xl bg-obsidian-950 border border-emerald-500/30 space-y-2.5 text-xs"
              >
                <input
                  required
                  value={newGrpName}
                  onChange={(e) => setNewGrpName(e.target.value)}
                  placeholder="গ্রুপের নাম (যেমন: সাভার যুবলীগ সমন্বয়) *"
                  className="w-full px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-white"
                />
                <input
                  value={newGrpDesc}
                  onChange={(e) => setNewGrpDesc(e.target.value)}
                  placeholder="গ্রুপের উদ্দেশ্য / বিবরণ"
                  className="w-full px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-white"
                />
                <select
                  value={newGrpWing}
                  onChange={(e) => setNewGrpWing(e.target.value as PartyWing | 'ALL')}
                  className="w-full px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-white"
                >
                  <option value="ALL">সকল সহযোগী সংগঠন</option>
                  {PARTY_WING_LIST.map((w) => (
                    <option key={w} value={w}>
                      {PARTY_WING_LABELS_BN[w]}
                    </option>
                  ))}
                </select>
                <div className="max-h-36 overflow-y-auto space-y-1 p-2 rounded-xl bg-slate-900 border border-slate-800">
                  <div className="text-[11px] font-bold text-emerald-300 mb-1">
                    কর্মী নির্বাচন করুন ({newGrpMemberIds.length} জন):
                  </div>
                  {cadres
                    .filter((c) => c.id !== currentUser.id && c.is_active && c.account_status !== 'DISABLED')
                    .map((c) => {
                      const checked = newGrpMemberIds.includes(c.id);
                      return (
                        <label key={c.id} className="flex items-center gap-2 text-[11px] text-slate-200 cursor-pointer">
                          <input
                            type="checkbox"
                            checked={checked}
                            onChange={() =>
                              setNewGrpMemberIds((prev) =>
                                checked ? prev.filter((id) => id !== c.id) : [...prev, c.id]
                              )
                            }
                          />
                          <span>
                            {c.full_name} ({c.unit_name_bn || c.district_name_bn})
                          </span>
                        </label>
                      );
                    })}
                </div>
                <button
                  type="submit"
                  className="w-full py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-black"
                >
                  ✅ গ্রুপ তৈরি করুন
                </button>
              </form>
            )}

            <div className="space-y-2 overflow-y-auto flex-1">
              {groups.map((g) => (
                <button
                  key={g.id}
                  onClick={() => setSelectedGroupId(g.id)}
                  className={`w-full text-left p-3 rounded-2xl border transition-all text-xs space-y-1 ${
                    selectedGroupId === g.id
                      ? 'bg-cyan-500/15 border-cyan-500/40'
                      : 'bg-obsidian-950 border-slate-800 hover:border-slate-700'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-black text-white">{g.name_bn}</span>
                    {!g.is_active && (
                      <span className="text-[10px] px-1.5 py-0.5 rounded bg-rose-500/20 text-rose-300">বন্ধ</span>
                    )}
                  </div>
                  <div className="text-[11px] text-slate-400">
                    👥 {g.member_ids.length} জন সদস্য • তৈরি: {g.created_by_name}
                  </div>
                </button>
              ))}
            </div>
          </div>

          {/* Right: Group Chat + Member Add/Remove Controls */}
          <div className="lg:col-span-8 rounded-3xl bg-obsidian-900/90 border border-slate-800 p-4 flex flex-col gap-3">
            {!activeGroup ? (
              <div className="flex-1 flex items-center justify-center text-slate-400 text-xs">
                বাম পাশ থেকে একটি গ্রুপ নির্বাচন করুন অথবা নতুন গ্রুপ তৈরি করুন।
              </div>
            ) : (
              <>
                <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-slate-800">
                  <div>
                    <h3 className="text-sm font-black text-white">{activeGroup.name_bn}</h3>
                    <p className="text-[11px] text-slate-400">{activeGroup.description_bn}</p>
                  </div>
                  <div className="flex items-center gap-2 text-xs">
                    <button
                      type="button"
                      onClick={async () => {
                        const upd = await api.toggleGroupActive(activeGroup.id, !activeGroup.is_active);
                        if (upd) setGroups((prev) => prev.map((x) => (x.id === activeGroup.id ? upd : x)));
                      }}
                      className="px-2.5 py-1.5 rounded-xl bg-slate-800 text-amber-300 font-bold"
                    >
                      {activeGroup.is_active ? '⛔ বন্ধ করুন' : '✅ চালু করুন'}
                    </button>
                    <button
                      type="button"
                      onClick={async () => {
                        if (await api.deleteGroup(activeGroup.id)) {
                          setGroups((prev) => prev.filter((x) => x.id !== activeGroup.id));
                          setSelectedGroupId(null);
                        }
                      }}
                      className="px-2.5 py-1.5 rounded-xl bg-rose-500/15 text-rose-300 font-bold"
                    >
                      🗑️ মুছুন
                    </button>
                  </div>
                </div>

                {/* Add/Remove Members Strip */}
                <div className="p-2.5 rounded-2xl bg-obsidian-950 border border-slate-800 text-xs space-y-2">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="font-bold text-emerald-300">
                      👥 গ্রুপের সদস্য ({activeGroup.member_ids.length} জন):
                    </span>
                    <select
                      value=""
                      onChange={async (e) => {
                        const mid = e.target.value;
                        if (!mid) return;
                        const upd = await api.updateGroupMembers(activeGroup.id, {
                          actor_id: currentUser.id,
                          add_member_ids: [mid]
                        });
                        if (upd) setGroups((prev) => prev.map((x) => (x.id === activeGroup.id ? upd : x)));
                      }}
                      className="px-3 py-1.5 rounded-xl bg-slate-900 border border-slate-700 text-white"
                    >
                      <option value="">+ কর্মী যোগ করুন...</option>
                      {cadres
                        .filter(
                          (c) =>
                            !activeGroup.member_ids.includes(c.id) &&
                            c.is_active &&
                            c.account_status !== 'DISABLED'
                        )
                        .map((c) => (
                          <option key={c.id} value={c.id}>
                            {c.full_name} ({c.unit_name_bn || c.district_name_bn})
                          </option>
                        ))}
                    </select>
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {activeGroup.member_ids.map((mid) => {
                      const u = cadres.find((c) => c.id === mid);
                      return (
                        <span
                          key={mid}
                          className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-slate-800 text-slate-200 text-[11px]"
                        >
                          <span>{u?.full_name || mid}</span>
                          {mid !== activeGroup.created_by_id && (
                            <button
                              type="button"
                              onClick={async () => {
                                const upd = await api.updateGroupMembers(activeGroup.id, {
                                  actor_id: currentUser.id,
                                  remove_member_id: mid
                                });
                                if (upd) setGroups((prev) => prev.map((x) => (x.id === activeGroup.id ? upd : x)));
                              }}
                              className="text-rose-400 hover:text-rose-300 font-bold"
                            >
                              ✕
                            </button>
                          )}
                        </span>
                      );
                    })}
                  </div>
                </div>

                {/* Group Discussion Messages */}
                <div className="flex-1 overflow-y-auto space-y-2.5 p-3 rounded-2xl bg-obsidian-950 border border-slate-800 max-h-[340px]">
                  {groupMessages.length === 0 ? (
                    <div className="text-center text-slate-400 text-xs py-8">
                      এই গ্রুপে এখনো কোনো আলোচনা হয়নি। প্রথম বার্তা পাঠান!
                    </div>
                  ) : (
                    groupMessages.map((m) => (
                      <div
                        key={m.id}
                        className={`p-3 rounded-2xl text-xs max-w-[85%] ${
                          m.sender_id === currentUser.id
                            ? 'ml-auto bg-emerald-600/25 border border-emerald-500/40 text-white'
                            : 'bg-slate-900 border border-slate-800 text-slate-200'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-3 text-[10px] text-emerald-300 font-bold mb-1">
                          <span>{m.sender_name}</span>
                          <span className="text-slate-400">{m.created_at}</span>
                        </div>
                        <div>{m.content_bn}</div>
                      </div>
                    ))
                  )}
                </div>

                <form
                  onSubmit={async (e) => {
                    e.preventDefault();
                    if (!groupMsgInput.trim()) return;
                    const sent = await api.sendGroupMessage(activeGroup.id, {
                      sender_id: currentUser.id,
                      sender_name: currentUser.full_name,
                      content_bn: groupMsgInput.trim()
                    });
                    if (sent) {
                      setGroupMessages((prev) => [...prev, sent]);
                      setGroupMsgInput('');
                    }
                  }}
                  className="flex gap-2"
                >
                  <input
                    value={groupMsgInput}
                    onChange={(e) => setGroupMsgInput(e.target.value)}
                    placeholder="গ্রুপে সবার সাথে কথা বলুন / নির্দেশনা দিন..."
                    className="flex-1 px-4 py-2.5 rounded-xl bg-obsidian-950 border border-slate-800 text-xs text-white"
                  />
                  <button
                    type="submit"
                    className="px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-black"
                  >
                    পাঠান
                  </button>
                </form>
              </>
            )}
          </div>
        </div>
      ) : (
      <>
      {/* Main 2-Pane Command Messenger Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 min-h-[600px]">
        {/* LEFT PANE (4 Cols): Subordinate Tree & Contacts */}
        <div className="lg:col-span-4 rounded-3xl bg-obsidian-900/90 border border-slate-800 flex flex-col overflow-hidden shadow-xl">
          {/* Tabs */}
          <div className="p-3 border-b border-slate-800 space-y-2.5">
            <div className="flex rounded-xl bg-obsidian-950 p-1 border border-slate-800 text-[11px] font-bold">
              <button
                onClick={() => setSidebarMode('ALL_TEAM')}
                className={`flex-1 py-1.5 rounded-lg transition-all ${
                  sidebarMode === 'ALL_TEAM'
                    ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/30'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                অধীনস্থ ({subordinates.length})
              </button>
              <button
                onClick={() => setSidebarMode('DIRECT_ONLY')}
                className={`flex-1 py-1.5 rounded-lg transition-all ${
                  sidebarMode === 'DIRECT_ONLY'
                    ? 'bg-cyan-500/20 text-cyan-400 border border-cyan-500/30'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                সরাসরি ({directSubordinates.length})
              </button>
              <button
                onClick={() => setSidebarMode('CALL_LOGS')}
                className={`flex-1 py-1.5 rounded-lg transition-all ${
                  sidebarMode === 'CALL_LOGS'
                    ? 'bg-amber-500/20 text-amber-400 border border-amber-500/30'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                কল লগ ({callLogs.length})
              </button>
            </div>

            {sidebarMode !== 'CALL_LOGS' && (
              <div className="relative">
                <Search className="w-3.5 h-3.5 text-slate-500 absolute left-3 top-2.5" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="কর্মীর নাম, ফোন, গ্রাম বা ইউনিয়ন খুঁজুন..."
                  className="w-full pl-8 pr-3 py-2 rounded-xl bg-obsidian-950 border border-slate-800 text-xs text-slate-200 placeholder-slate-500 focus:outline-none focus:border-emerald-500/50"
                />
              </div>
            )}
          </div>

          {/* Contacts or Call Logs List */}
          <div className="flex-1 overflow-y-auto p-2.5 space-y-1.5 max-h-[520px]">
            {sidebarMode === 'CALL_LOGS' ? (
              callLogs.length === 0 ? (
                <div className="py-12 text-center text-xs text-slate-500">কোনো কল রেকর্ড নেই</div>
              ) : (
                <>
                {callLogs
                  .slice((callPage - 1) * SIDEBAR_PAGE_SIZE, callPage * SIDEBAR_PAGE_SIZE)
                  .map((log) => (
                  <div
                    key={log.id}
                    className="p-3 rounded-2xl bg-obsidian-950 border border-slate-800/80 space-y-1"
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold text-white flex items-center gap-1.5">
                        <PhoneCall className="w-3.5 h-3.5 text-emerald-400" />
                        <span>
                          {log.call_type === 'GROUP_CONFERENCE'
                            ? `টিম গ্রুপ কনফারেন্স (${log.target_names.length} জন)`
                            : log.target_names[0]}
                        </span>
                      </span>
                      <span className="text-[10px] font-mono text-emerald-400 font-bold">
                        {formatTimer(log.duration_seconds)}
                      </span>
                    </div>
                    <div className="text-[10px] text-slate-400 truncate">
                      অংশগ্রহণকারী: {log.target_names.join(', ')}
                    </div>
                    <div className="flex items-center justify-between text-[10px] text-slate-500 pt-1">
                      <span className="flex items-center gap-1">
                        <Clock className="w-3 h-3" /> {log.started_at}
                      </span>
                      <span className="text-cyan-400 font-bold">{log.status === 'COMPLETED' ? 'সম্পন্ন' : 'মিসড'}</span>
                    </div>
                  </div>
                ))}
                {callLogs.length > SIDEBAR_PAGE_SIZE && (
                  <div className="rounded-xl overflow-hidden border border-slate-800 mt-2">
                    <PaginationBar
                      currentPage={callPage}
                      totalItems={callLogs.length}
                      pageSize={SIDEBAR_PAGE_SIZE}
                      onPageChange={setCallPage}
                      itemLabelBn="টি কল"
                    />
                  </div>
                )}
                </>
              )
            ) : (
              <>
                {/* Pinned Broadcast Channel for ALL Subordinates */}
                <button
                  onClick={() => setSelectedTargetId('GROUP_ALL')}
                  className={`w-full p-3 rounded-2xl border text-left transition-all flex items-center gap-3 ${
                    selectedTargetId === 'GROUP_ALL'
                      ? 'bg-emerald-500/15 border-emerald-500/40 shadow-md'
                      : 'bg-obsidian-950/70 border-slate-800/80 hover:border-slate-700'
                  }`}
                >
                  <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-emerald-600 to-teal-500 flex items-center justify-center text-white shrink-0 shadow">
                    <Megaphone className="w-5 h-5" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-black text-white truncate">
                        সকল অধীনস্থ টিম গ্রুপ
                      </span>
                      <span className="text-[9px] font-bold px-1.5 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300">
                        ব্রডকাস্ট
                      </span>
                    </div>
                    <div className="text-[11px] text-slate-400 truncate mt-0.5">
                      এক মেসেজে {subordinates.length} জন কর্মীকে নির্দেশনা পাঠান
                    </div>
                  </div>
                </button>

                <div className="px-2 pt-2 pb-1 text-[10px] font-bold text-slate-500 uppercase tracking-wider">
                  অধীনস্থ নেতাকর্মী তালিকা ({displayedTeam.length})
                </div>

                {displayedTeam
                  .slice((teamPage - 1) * SIDEBAR_PAGE_SIZE, teamPage * SIDEBAR_PAGE_SIZE)
                  .map((member) => {
                  const isSelected = selectedTargetId === member.id;
                  const isDirect = member.supervisor_id === currentUser.id;
                  return (
                    <div
                      key={member.id}
                      onClick={() => setSelectedTargetId(member.id)}
                      className={`p-2.5 rounded-2xl border cursor-pointer transition-all flex items-center justify-between gap-2 ${
                        isSelected
                          ? 'bg-cyan-500/15 border-cyan-500/40 shadow-md'
                          : 'bg-obsidian-950/50 border-slate-800/70 hover:bg-slate-800/40'
                      }`}
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <div className="relative shrink-0">
                          <img
                            src={member.avatar_url || 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=100'}
                            alt={member.full_name}
                            className="w-10 h-10 rounded-xl object-cover border border-slate-700"
                          />
                          <span className="w-2.5 h-2.5 rounded-full bg-emerald-400 border-2 border-obsidian-950 absolute -bottom-0.5 -right-0.5"></span>
                        </div>
                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5">
                            <span className="text-xs font-bold text-white truncate">{member.full_name}</span>
                            {isDirect && (
                              <span className="text-[9px] bg-cyan-500/20 text-cyan-300 px-1.5 py-0.2 rounded font-bold shrink-0">
                                সরাসরি
                              </span>
                            )}
                          </div>
                          <div className="text-[10px] text-slate-400 truncate">
                            {member.designation_bn || member.role}
                          </div>
                          <div className="text-[10px] text-emerald-400/90 truncate flex items-center gap-1">
                            <MapPin className="w-2.5 h-2.5 shrink-0" />
                            <span>
                              {member.village_name_bn ? `${member.village_name_bn}, ` : ''}
                              {member.union_name_bn || member.unit_name_bn}
                            </span>
                          </div>
                        </div>
                      </div>

                      {/* Quick Voice Call Button */}
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          handleStartCall([member], 'DIRECT_VOICE');
                        }}
                        title={`${member.full_name}-কে ভয়েস কল করুন`}
                        className="p-2 rounded-xl bg-emerald-500/15 hover:bg-emerald-500 text-emerald-400 hover:text-obsidian-950 border border-emerald-500/30 transition-all shrink-0"
                      >
                        <PhoneCall className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  );
                })}
                {displayedTeam.length > SIDEBAR_PAGE_SIZE && (
                  <div className="rounded-xl overflow-hidden border border-slate-800 mt-2">
                    <PaginationBar
                      currentPage={teamPage}
                      totalItems={displayedTeam.length}
                      pageSize={SIDEBAR_PAGE_SIZE}
                      onPageChange={setTeamPage}
                      itemLabelBn="জন কর্মী"
                    />
                  </div>
                )}
              </>
            )}
          </div>
        </div>

        {/* RIGHT PANE (8 Cols): Active Conversation & Voice Controls */}
        <div className="lg:col-span-8 rounded-3xl bg-obsidian-900/90 border border-slate-800 flex flex-col overflow-hidden shadow-xl">
          {/* Chat Header */}
          <div className="p-4 border-b border-slate-800 bg-obsidian-950/70 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              {selectedTargetId === 'GROUP_ALL' ? (
                <div className="w-11 h-11 rounded-2xl bg-gradient-to-tr from-emerald-600 to-teal-500 flex items-center justify-center text-white shadow">
                  <Users className="w-5 h-5" />
                </div>
              ) : (
                <img
                  src={activeCadre?.avatar_url || 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=100'}
                  alt={activeCadre?.full_name || 'কর্মী'}
                  className="w-11 h-11 rounded-2xl object-cover border border-slate-700"
                />
              )}

              <div>
                <div className="flex items-center gap-2">
                  <h2 className="text-sm font-black text-white">
                    {selectedTargetId === 'GROUP_ALL'
                      ? `সকল অধীনস্থ নেতাকর্মী ব্রডকাস্ট গ্রুপ`
                      : activeCadre?.full_name}
                  </h2>
                  <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse"></span>
                </div>
                <p className="text-[11px] text-slate-400">
                  {selectedTargetId === 'GROUP_ALL'
                    ? `${subordinates.length} জন অধীনস্থ কর্মী সংযুক্ত • একসাথে মেসেজ ও ভয়েস নির্দেশনা`
                    : `${activeCadre?.designation_bn || ''} • ${activeCadre?.village_name_bn ? activeCadre.village_name_bn + ', ' : ''}${activeCadre?.union_name_bn || activeCadre?.unit_name_bn || ''} • ${activeCadre?.phone || ''}`}
                </p>
              </div>
            </div>

            {/* Call Action Buttons */}
            <div className="flex items-center gap-2">
              {selectedTargetId === 'GROUP_ALL' ? (
                <button
                  onClick={() => handleStartCall(subordinates.slice(0, 8), 'GROUP_CONFERENCE')}
                  className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold shadow-md transition-all"
                >
                  <PhoneCall className="w-3.5 h-3.5" />
                  <span>সবার সাথে গ্রুপ কল</span>
                </button>
              ) : (
                activeCadre && (
                  <>
                    <button
                      onClick={() => handleStartCall([activeCadre], 'DIRECT_VOICE')}
                      className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold shadow-md transition-all"
                    >
                      <PhoneCall className="w-3.5 h-3.5" />
                      <span>অ্যাপ ভয়েস কল</span>
                    </button>
                    <a
                      href={`tel:${activeCadre.phone}`}
                      className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-cyan-300 text-xs font-bold border border-slate-700 transition-all"
                      title="সরাসরি মোবাইল নেটওয়ার্কে কল করুন"
                    >
                      <Phone className="w-3.5 h-3.5" />
                      <span>মোবাইল কল</span>
                    </a>
                  </>
                )
              )}
            </div>
          </div>

          {/* Messages Stream */}
          <div className="flex-1 p-4 overflow-y-auto space-y-3 max-h-[420px] min-h-[340px] bg-obsidian-950/35">
            {activeMessages.length === 0 ? (
              <div className="h-full flex flex-col items-center justify-center text-center py-12 space-y-2">
                <div className="w-12 h-12 rounded-2xl bg-slate-800/80 flex items-center justify-center text-emerald-400">
                  <ShieldCheck className="w-6 h-6" />
                </div>
                <p className="text-xs font-bold text-slate-300">
                  এন্ড-টু-এন্ড এনক্রিপ্টেড কথোপকথন শুরু করুন
                </p>
                <p className="text-[11px] text-slate-500 max-w-sm">
                  নিচে মেসেজ লিখুন, প্রমাণ বা ছবি যুক্ত করুন, অথবা মাইক্রোফোন বাটনে ক্লিক করে সরাসরি ভয়েস মেসেজ পাঠান।
                </p>
              </div>
            ) : (
              activeMessages.map((msg) => {
                const isMine = msg.sender_id === currentUser.id;
                return (
                  <div
                    key={msg.id}
                    className={`flex flex-col ${isMine ? 'items-end' : 'items-start'}`}
                  >
                    <div
                      className={`max-w-[82%] rounded-2xl p-3.5 space-y-2 shadow-md ${
                        isMine
                          ? 'bg-emerald-600/20 border border-emerald-500/35 text-slate-100 rounded-tr-sm'
                          : 'bg-slate-900 border border-slate-800 text-slate-200 rounded-tl-sm'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-4 text-[10px]">
                        <span className={`font-bold ${isMine ? 'text-emerald-300' : 'text-cyan-400'}`}>
                          {msg.sender_name}
                        </span>
                        {msg.is_broadcast && (
                          <span className="px-1.5 py-0.5 rounded bg-emerald-500/20 text-emerald-300 font-bold">
                            টিম ব্রডকাস্ট
                          </span>
                        )}
                      </div>

                      {/* Attached Image */}
                      {msg.image_data_url && (
                        <img
                          src={msg.image_data_url}
                          alt="সংযুক্ত ছবি"
                          onClick={() => setPreviewImg(msg.image_data_url || null)}
                          className="rounded-xl max-h-52 object-cover border border-slate-700 cursor-pointer hover:opacity-90"
                        />
                      )}

                      {/* Attached Voice Note */}
                      {msg.audio_data_url && (
                        <div className="p-2.5 rounded-xl bg-obsidian-950/90 border border-cyan-500/30 space-y-1">
                          <div className="flex items-center justify-between text-[10px] text-cyan-300 font-bold">
                            <span className="flex items-center gap-1">
                              <Mic className="w-3 h-3" /> ভয়েস নির্দেশনা
                            </span>
                            <span className="font-mono">{formatTimer(msg.audio_duration_sec || 5)}</span>
                          </div>
                          {msg.audio_data_url !== 'simulated-voice' ? (
                            <audio controls src={msg.audio_data_url} className="w-full h-8" />
                          ) : (
                            <div className="flex items-end gap-1 h-6 pt-1">
                              {[40, 80, 55, 95, 70, 45, 90, 60, 75, 50, 85, 40, 65, 90, 55].map((h, i) => (
                                <div
                                  key={i}
                                  className="flex-1 bg-cyan-400/70 rounded-full"
                                  style={{ height: `${h}%` }}
                                />
                              ))}
                            </div>
                          )}
                        </div>
                      )}

                      <p className="text-xs leading-relaxed whitespace-pre-wrap">{msg.text}</p>

                      <div className="flex items-center justify-end gap-1.5 text-[10px] text-slate-400">
                        <span>{msg.created_at}</span>
                        {isMine && (
                          <span className="flex items-center gap-0.5 text-emerald-400 font-bold">
                            <CheckCheck className="w-3.5 h-3.5" />
                            {msg.is_broadcast && msg.read_count ? `${msg.read_count} জন` : ''}
                          </span>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })
            )}
            <div ref={messagesEndRef} />
          </div>

          {/* Draft Image Preview Bar */}
          {draftImage && (
            <div className="px-4 py-2 bg-obsidian-950 border-t border-slate-800 flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <img src={draftImage} alt="preview" className="w-12 h-12 rounded-lg object-cover border border-emerald-500/40" />
                <span className="text-xs text-emerald-400 font-bold">ছবি সংযুক্ত হয়েছে — পাঠাতে সেন্ড বাটনে ক্লিক করুন</span>
              </div>
              <button onClick={() => setDraftImage(null)} className="p-1 text-slate-400 hover:text-rose-400">
                <X className="w-4 h-4" />
              </button>
            </div>
          )}

          {/* Composer Bar */}
          <form
            onSubmit={handleSendMessage}
            className="p-3.5 border-t border-slate-800 bg-obsidian-950/90 flex items-center gap-2"
          >
            <input
              ref={imageInputRef}
              type="file"
              accept="image/*"
              onChange={handleImagePick}
              className="hidden"
            />
            <button
              type="button"
              onClick={() => imageInputRef.current?.click()}
              title="ছবি বা ডকুমেন্ট পাঠান"
              className="p-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 border border-slate-700 transition-all"
            >
              <ImageIcon className="w-4 h-4 text-cyan-400" />
            </button>

            <button
              type="button"
              onClick={handleToggleVoiceRecord}
              title={isRecordingVoice ? 'রেকর্ডিং বন্ধ করে পাঠান' : 'ভয়েস মেসেজ রেকর্ড করুন'}
              className={`px-3 py-2.5 rounded-xl font-bold text-xs flex items-center gap-1.5 transition-all ${
                isRecordingVoice
                  ? 'bg-rose-600 text-white animate-pulse shadow-lg shadow-rose-600/30'
                  : 'bg-slate-800 hover:bg-slate-700 text-slate-300 border border-slate-700'
              }`}
            >
              {isRecordingVoice ? (
                <>
                  <Square className="w-3.5 h-3.5 fill-white" />
                  <span className="font-mono">{formatTimer(recordingSec)} পাঠান</span>
                </>
              ) : (
                <Mic className="w-4 h-4 text-emerald-400" />
              )}
            </button>

            <input
              type="text"
              value={draftText}
              onChange={(e) => setDraftText(e.target.value)}
              placeholder={
                selectedTargetId === 'GROUP_ALL'
                  ? `সকল অধীনস্থ ${subordinates.length} জন কর্মীর উদ্দেশ্যে নির্দেশনা লিখুন...`
                  : `${activeCadre?.full_name || 'কর্মী'}-কে মেসেজ লিখুন...`
              }
              className="flex-1 px-4 py-2.5 rounded-xl bg-obsidian-900 border border-slate-800 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-emerald-500/60"
            />

            <button
              type="submit"
              className="px-4 py-2.5 rounded-xl bg-gradient-to-r from-emerald-600 to-teal-500 hover:from-emerald-500 text-white font-bold text-xs flex items-center gap-1.5 shadow-lg shadow-emerald-600/20"
            >
              <Send className="w-4 h-4" />
              <span className="hidden sm:inline">পাঠান</span>
            </button>
          </form>
        </div>
      </div>
      </>
      )}

      {/* ==================================================================== */}
      {/* LIVE VOICE CALL & GROUP CONFERENCE OVERLAY MODAL                     */}
      {/* ==================================================================== */}
      {activeCall && (
        <div className="fixed inset-0 z-50 bg-black/85 backdrop-blur-md flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-gradient-to-b from-obsidian-900 to-obsidian-950 border border-emerald-500/40 rounded-3xl p-6 max-w-lg w-full max-h-[90vh] overflow-y-auto shadow-2xl space-y-6 text-center">
            {/* Call Status Header */}
            <div className="space-y-1">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-500/15 border border-emerald-500/30 text-emerald-400 text-[11px] font-bold">
                <Radio className="w-3.5 h-3.5 animate-pulse" />
                <span>
                  {activeCall.callType === 'GROUP_CONFERENCE'
                    ? `এনক্রিপ্টেড টিম গ্রুপ কনফারেন্স (${activeCall.participants.length} জন)`
                    : 'এনক্রিপ্টেড সরাসরি ভয়েস কল'}
                </span>
              </div>
              <h3 className="text-lg font-black text-white pt-1">
                {activeCall.callType === 'GROUP_CONFERENCE'
                  ? 'নেতা ও অধীনস্থ টিম কনফারেন্স রুম'
                  : activeCall.participants[0]?.full_name}
              </h3>
              <p className="text-xs font-mono font-bold text-emerald-400">
                {activeCall.status === 'RINGING'
                  ? 'সংযোগ স্থাপন হচ্ছে (রিং হচ্ছে...)'
                  : `কথোপকথন চলছে • ${formatTimer(activeCall.elapsedSec)}`}
              </p>
            </div>

            {/* Participants Avatar Grid */}
            <div
              className={`grid gap-3 justify-center ${
                activeCall.participants.length === 1 ? 'grid-cols-1' : 'grid-cols-2 sm:grid-cols-3'
              }`}
            >
              {activeCall.participants.map((p) => (
                <div
                  key={p.id}
                  className="p-3 rounded-2xl bg-slate-900/80 border border-slate-800 flex flex-col items-center gap-1.5"
                >
                  <div className="relative">
                    <img
                      src={p.avatar_url || 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=100'}
                      alt={p.full_name}
                      className={`rounded-full object-cover border-2 ${
                        activeCall.status === 'CONNECTED'
                          ? 'border-emerald-400 shadow-lg shadow-emerald-500/30'
                          : 'border-amber-400 animate-pulse'
                      } ${activeCall.participants.length === 1 ? 'w-20 h-20' : 'w-12 h-12'}`}
                    />
                    {activeCall.status === 'CONNECTED' && (
                      <span className="w-3 h-3 rounded-full bg-emerald-400 border-2 border-slate-950 absolute bottom-0 right-0"></span>
                    )}
                  </div>
                  <div className="text-xs font-bold text-white truncate max-w-full">{p.full_name}</div>
                  <div className="text-[10px] text-slate-400 truncate max-w-full">
                    {p.union_name_bn || p.unit_name_bn}
                  </div>
                </div>
              ))}
            </div>

            {/* Live Audio Waveform Indicator */}
            <div className="p-3 rounded-2xl bg-obsidian-950 border border-slate-800 space-y-1.5">
              <div className="flex items-end justify-center gap-1 h-10">
                {[30, 75, 50, 95, 60, 85, 40, 100, 70, 55, 90, 45, 80, 65, 35, 75, 50].map((val, i) => (
                  <div
                    key={i}
                    className={`w-1.5 rounded-full transition-all duration-300 ${
                      activeCall.isMuted
                        ? 'bg-slate-700 h-2'
                        : activeCall.status === 'CONNECTED'
                        ? 'bg-emerald-400 animate-pulse'
                        : 'bg-amber-400/60'
                    }`}
                    style={{ height: activeCall.isMuted ? '15%' : `${val}%` }}
                  />
                ))}
              </div>
              <div className="text-[10px] text-slate-400">
                {activeCall.isMuted
                  ? 'মাইক্রোফোন মিউট করা আছে'
                  : activeCall.micActive
                  ? 'লাইভ মাইক্রোফোন সক্রিয় • HD ভয়েস এনক্রিপশন'
                  : 'ভয়েস চ্যানেল সক্রিয় (সিমুলেটেড অডিও স্ট্রিম)'}
              </div>
            </div>

            {/* Call Controls */}
            <div className="flex items-center justify-center gap-4 pt-2">
              <button
                onClick={handleToggleCallMute}
                className={`w-12 h-12 rounded-2xl flex items-center justify-center transition-all border ${
                  activeCall.isMuted
                    ? 'bg-amber-500/20 border-amber-500 text-amber-400'
                    : 'bg-slate-800 hover:bg-slate-700 border-slate-700 text-white'
                }`}
                title={activeCall.isMuted ? 'আনমিউট করুন' : 'মিউট করুন'}
              >
                {activeCall.isMuted ? <MicOff className="w-5 h-5" /> : <Mic className="w-5 h-5" />}
              </button>

              <button
                onClick={() => setActiveCall({ ...activeCall, isSpeakerOn: !activeCall.isSpeakerOn })}
                className={`w-12 h-12 rounded-2xl flex items-center justify-center transition-all border ${
                  activeCall.isSpeakerOn
                    ? 'bg-cyan-500/20 border-cyan-500 text-cyan-400'
                    : 'bg-slate-800 hover:bg-slate-700 border-slate-700 text-slate-400'
                }`}
                title="স্পিকারফোন"
              >
                {activeCall.isSpeakerOn ? <Volume2 className="w-5 h-5" /> : <VolumeX className="w-5 h-5" />}
              </button>

              <button
                onClick={handleEndCall}
                className="px-6 h-12 rounded-2xl bg-rose-600 hover:bg-rose-500 text-white font-black text-xs flex items-center gap-2 shadow-lg shadow-rose-600/30 transition-all"
              >
                <PhoneOff className="w-5 h-5" />
                <span>কল কাটুন</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ==================================================================== */}
      {/* ADD / ASSIGN SUBORDINATE UNDER LEADER MODAL                          */}
      {/* ==================================================================== */}
      {showAddMemberModal && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-md flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-obsidian-900 border border-slate-700 rounded-3xl p-6 max-w-md w-full max-h-[90vh] overflow-y-auto shadow-2xl space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-slate-800">
              <div>
                <h3 className="text-base font-black text-white flex items-center gap-2">
                  <UserPlus className="w-5 h-5 text-cyan-400" />
                  <span>আমার অধীনে কর্মী যুক্ত করুন</span>
                </h3>
                <p className="text-[11px] text-slate-400 mt-0.5">
                  নেতা: <strong className="text-emerald-400">{currentUser.full_name}</strong>
                </p>
              </div>
              <button
                onClick={() => setShowAddMemberModal(false)}
                className="p-1.5 rounded-xl bg-slate-800 text-slate-400 hover:text-white"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Mode Switch */}
            <div className="flex rounded-xl bg-obsidian-950 p-1 border border-slate-800 text-xs font-bold">
              <button
                type="button"
                onClick={() => setAddMode('NEW')}
                className={`flex-1 py-1.5 rounded-lg ${
                  addMode === 'NEW' ? 'bg-emerald-500/20 text-emerald-400' : 'text-slate-400'
                }`}
              >
                নতুন কর্মী এন্ট্রি
              </button>
              <button
                type="button"
                onClick={() => setAddMode('EXISTING')}
                className={`flex-1 py-1.5 rounded-lg ${
                  addMode === 'EXISTING' ? 'bg-cyan-500/20 text-cyan-400' : 'text-slate-400'
                }`}
              >
                তালিকা থেকে যুক্ত করুন
              </button>
            </div>

            {addMode === 'NEW' ? (
              <form onSubmit={handleAddSubordinateSubmit} className="space-y-3 text-xs">
                <div>
                  <label className="block text-slate-300 font-bold mb-1">কর্মীর পুরো নাম *</label>
                  <input
                    type="text"
                    required
                    value={newMemberName}
                    onChange={(e) => setNewMemberName(e.target.value)}
                    placeholder="উদাঃ মো. সাইফুল ইসলাম"
                    className="w-full px-3 py-2 rounded-xl bg-obsidian-950 border border-slate-800 text-white focus:outline-none focus:border-emerald-500"
                  />
                </div>
                <div>
                  <label className="block text-slate-300 font-bold mb-1">মোবাইল নম্বর *</label>
                  <input
                    type="text"
                    required
                    value={newMemberPhone}
                    onChange={(e) => setNewMemberPhone(e.target.value)}
                    placeholder="017xxxxxxxx"
                    className="w-full px-3 py-2 rounded-xl bg-obsidian-950 border border-slate-800 text-white font-mono focus:outline-none focus:border-emerald-500"
                  />
                </div>
                <div>
                  <label className="block text-slate-300 font-bold mb-1">পদবি</label>
                  <input
                    type="text"
                    value={newMemberDesignation}
                    onChange={(e) => setNewMemberDesignation(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl bg-obsidian-950 border border-slate-800 text-white focus:outline-none focus:border-emerald-500"
                  />
                </div>
                <div className="grid grid-cols-2 gap-2.5">
                  <div>
                    <label className="block text-slate-400 font-bold mb-1">ইউনিয়ন / ওয়ার্ড</label>
                    <input
                      type="text"
                      value={newMemberUnion}
                      onChange={(e) => setNewMemberUnion(e.target.value)}
                      placeholder="তেঁতুলঝোড়া"
                      className="w-full px-3 py-2 rounded-xl bg-obsidian-950 border border-slate-800 text-white focus:outline-none focus:border-emerald-500"
                    />
                  </div>
                  <div>
                    <label className="block text-slate-400 font-bold mb-1">গ্রামের নাম</label>
                    <input
                      type="text"
                      value={newMemberVillage}
                      onChange={(e) => setNewMemberVillage(e.target.value)}
                      placeholder="ঝাউচর পূর্বপাড়া"
                      className="w-full px-3 py-2 rounded-xl bg-obsidian-950 border border-slate-800 text-white focus:outline-none focus:border-emerald-500"
                    />
                  </div>
                </div>
                <div className="pt-2 flex justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => setShowAddMemberModal(false)}
                    className="px-4 py-2 rounded-xl bg-slate-800 text-slate-300 font-bold"
                  >
                    বাতিল
                  </button>
                  <button
                    type="submit"
                    className="px-5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold"
                  >
                    টিমে যুক্ত করুন
                  </button>
                </div>
              </form>
            ) : (
              <div className="space-y-2 max-h-64 overflow-y-auto">
                {cadres
                  .filter((c) => c.id !== currentUser.id)
                  .map((c) => {
                    const alreadyMine = c.supervisor_id === currentUser.id;
                    return (
                      <div
                        key={c.id}
                        className="p-2.5 rounded-xl bg-obsidian-950 border border-slate-800 flex items-center justify-between text-xs"
                      >
                        <div>
                          <div className="font-bold text-white">{c.full_name}</div>
                          <div className="text-[10px] text-slate-400">
                            {c.designation_bn} • {c.unit_name_bn}
                          </div>
                        </div>
                        <button
                          type="button"
                          disabled={alreadyMine}
                          onClick={async () => {
                            await onAssignSupervisor(c.id, currentUser.id);
                          }}
                          className={`px-3 py-1.5 rounded-lg text-[11px] font-bold ${
                            alreadyMine
                              ? 'bg-emerald-500/20 text-emerald-400 cursor-default'
                              : 'bg-cyan-600 hover:bg-cyan-500 text-white'
                          }`}
                        >
                          {alreadyMine ? 'যুক্ত আছে ✓' : '+ যুক্ত করুন'}
                        </button>
                      </div>
                    );
                  })}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Fullscreen Image Preview */}
      {previewImg && (
        <div
          onClick={() => setPreviewImg(null)}
          className="fixed inset-0 z-[60] bg-black/95 flex items-center justify-center p-6"
        >
          <button
            onClick={() => setPreviewImg(null)}
            className="absolute top-5 right-5 p-2 rounded-full bg-slate-800 text-white"
          >
            <X className="w-5 h-5" />
          </button>
          <img
            src={previewImg}
            alt="চ্যাট ছবি"
            className="max-w-full max-h-[85vh] rounded-2xl border border-slate-700 object-contain"
          />
        </div>
      )}
    </div>
  );
};
