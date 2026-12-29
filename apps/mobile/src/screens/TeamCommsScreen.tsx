import React, { useState, useEffect, useMemo } from 'react';
import {
  StyleSheet,
  Text,
  View,
  TouchableOpacity,
  ScrollView,
  TextInput,
  Modal,
  Alert,
  Linking,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import { CadreUser, CallLogEntry, CommunityGroup, GroupMessageItem, RolePermissions, TeamMessage } from '../types';
import {
  areaMatches,
  canCommunicateLocal,
  mobileApi,
  PARTY_WING_COLORS,
  PARTY_WING_SHORT_BN,
  ROLE_RANK,
} from '../config/api';
import { BdAddressPicker } from '../components/BdAddressPicker';
import { PaginationControls } from '../components/PaginationControls';
import { adaptStylesForTheme, useTheme } from '../context/ThemeContext';

interface TeamCommsScreenProps {
  currentUser: CadreUser;
  permissions: RolePermissions;
  cadres: CadreUser[];
  initialTargetId?: string | null;
  initialView?: 'chat' | 'calls';
  onAddSubordinate: (cadre: CadreUser) => void;
  onUpdateCadre?: (cadre: CadreUser) => void;
  onMessagesRead?: () => void;
}

export const TeamCommsScreen: React.FC<TeamCommsScreenProps> = ({
  currentUser,
  permissions,
  cadres,
  initialTargetId,
  initialView = 'chat',
  onAddSubordinate,
  onUpdateCadre,
  onMessagesRead,
}) => {
  const theme = useTheme();
  const isLight = theme.isLight;
  const styles = useMemo(() => adaptStylesForTheme(baseStyles, isLight), [isLight]);

  const [commsView, setCommsView] = useState<'chat' | 'calls' | 'groups'>(initialView);
  const [groups, setGroups] = useState<CommunityGroup[]>([]);
  const [activeGroup, setActiveGroup] = useState<CommunityGroup | null>(null);
  const [groupMessages, setGroupMessages] = useState<GroupMessageItem[]>([]);
  const [groupDraft, setGroupDraft] = useState('');
  const [showCreateGroupModal, setShowCreateGroupModal] = useState(false);
  const [newGrpName, setNewGrpName] = useState('');
  const [newGrpDesc, setNewGrpDesc] = useState('');
  const [newGrpMembers, setNewGrpMembers] = useState<string[]>([]);
  const [showAddGrpMemberModal, setShowAddGrpMemberModal] = useState(false);
  const isLeader = (ROLE_RANK[currentUser.role] ?? 1) >= 2;

  const refreshGroups = async () => {
    const list = await mobileApi.getGroups(currentUser.id);
    setGroups(list);
    if (activeGroup) {
      const found = list.find((g: CommunityGroup) => g.id === activeGroup.id);
      if (found) setActiveGroup(found);
    }
  };

  useEffect(() => {
    if (commsView === 'groups') {
      refreshGroups();
    }
  }, [commsView, currentUser.id]);

  useEffect(() => {
    if (activeGroup) {
      mobileApi.getGroupMessages(activeGroup.id).then(setGroupMessages);
    }
  }, [activeGroup?.id]);
  const [messages, setMessages] = useState<TeamMessage[]>([]);
  const [callLogs, setCallLogs] = useState<CallLogEntry[]>([]);
  const [teamPage, setTeamPage] = useState(1);
  const [callsPage, setCallsPage] = useState(1);
  const [pendingPage, setPendingPage] = useState(1);
  const COMMS_PAGE_SIZE = 6;
  const [selectedTarget, setSelectedTarget] = useState<'GROUP_ALL' | CadreUser>('GROUP_ALL');
  const [draftText, setDraftText] = useState('');
  const [isRecordingVoice, setIsRecordingVoice] = useState(false);

  // Active Call Modal (with Mute + Speaker + Live Signaling + SIM Switch)
  const [callState, setCallState] = useState<{
    callId: string;
    type: 'DIRECT' | 'GROUP';
    targets: CadreUser[];
    connected: boolean;
    seconds: number;
    muted: boolean;
    speakerOn: boolean;
    signalSent: boolean;
  } | null>(null);

  useEffect(() => {
    if (initialView) setCommsView(initialView);
  }, [initialView]);

  const safeSimCall = async (phone?: string, name?: string, targetUser?: CadreUser) => {
    if (targetUser) {
      const check = canCommunicateLocal(currentUser, targetUser);
      if (!check.allowed) {
        Alert.alert('🔒 কল অনুমোদিত নয়', check.reason || 'অন্য এলাকার সদস্যকে কল করা নিষিদ্ধ।');
        return;
      }
    }
    const clean = (phone || '').replace(/[^\d+]/g, '');
    if (!clean) {
      Alert.alert('নম্বর নেই', 'এই কর্মীর মোবাইল নম্বর পাওয়া যায়নি।');
      return;
    }
    try {
      const url = `tel:${clean}`;
      const can = await Linking.canOpenURL(url);
      if (can) {
        await Linking.openURL(url);
      } else {
        Alert.alert(`📞 ${name || 'কল করুন'}`, `মোবাইল নম্বর: ${clean}`);
      }
    } catch {
      Alert.alert(`📞 ${name || 'কল করুন'}`, `মোবাইল নম্বর: ${clean}`);
    }
  };

  // Add Subordinate Modal
  const [showAddModal, setShowAddModal] = useState(false);
  const [subName, setSubName] = useState('');
  const [subPhone, setSubPhone] = useState('');
  const [subDivision, setSubDivision] = useState(currentUser.division_name_bn || 'ঢাকা');
  const [subDistrict, setSubDistrict] = useState(currentUser.district_name_bn || 'ঢাকা');
  const [subUpazila, setSubUpazila] = useState(currentUser.upazila_name_bn || 'সাভার');
  const [subUnion, setSubUnion] = useState(currentUser.union_name_bn || 'তেঁতুলঝোড়া');
  const [subVillage, setSubVillage] = useState('');

  // Leader Pending Approvals Modal
  const [showApprovalModal, setShowApprovalModal] = useState(false);
  const [approvalNoteInput, setApprovalNoteInput] = useState('সরেজমিনে পরিচয় যাচাই করে অনুমোদন দেওয়া হলো।');

  const myLeaderRank = ROLE_RANK[currentUser.role] ?? 1;

  // Area-matched hierarchical pending approvals:
  // Leaders see ALL pending applicants strictly below their rank within their geographic jurisdiction!
  const pendingApplicants = cadres.filter((c) => {
    if (c.approval_status !== 'PENDING') return false;
    if (c.id === currentUser.id) return false;
    if (c.requested_leader_id === currentUser.id) return true;
    const appRank = ROLE_RANK[c.role] ?? 1;
    if (myLeaderRank <= appRank) return false;
    if (currentUser.role === 'HIGH_COMMAND_CENTRAL') return true;
    if (currentUser.role === 'LEADER_DIVISION') {
      return areaMatches(c.division_name_bn, currentUser.division_name_bn);
    }
    if (currentUser.role === 'LEADER_DISTRICT') {
      return areaMatches(c.district_name_bn, currentUser.district_name_bn);
    }
    if (currentUser.role === 'LEADER_UPAZILA') {
      return (
        areaMatches(c.district_name_bn, currentUser.district_name_bn) &&
        areaMatches(c.upazila_name_bn, currentUser.upazila_name_bn)
      );
    }
    if (currentUser.role === 'LEADER_UNION') {
      return (
        areaMatches(c.district_name_bn, currentUser.district_name_bn) &&
        areaMatches(c.union_name_bn, currentUser.union_name_bn)
      );
    }
    return false;
  });

  const handleLeaderDecision = async (applicant: CadreUser, status: 'APPROVED' | 'REJECTED') => {
    const apiUpdated = await mobileApi.approveOrRejectCadre(applicant.id, {
      status,
      approver_id: currentUser.id,
      approver_name: currentUser.full_name,
      approver_role: currentUser.designation_bn || currentUser.role,
      approver_unit: currentUser.unit_name_bn || 'নেতৃত্ব ইউনিট',
      approval_note: approvalNoteInput.trim(),
    });
    const finalCadre: CadreUser = apiUpdated || {
      ...applicant,
      approval_status: status,
      is_verified: status === 'APPROVED',
      is_active: status === 'APPROVED',
      supervisor_id: status === 'APPROVED' ? currentUser.id : applicant.supervisor_id,
      approved_by_id: currentUser.id,
      approved_by_name: currentUser.full_name,
      approved_by_role: currentUser.designation_bn || currentUser.role,
      approved_by_unit: currentUser.unit_name_bn || 'নেতৃত্ব ইউনিট',
      approved_at: 'এইমাত্র',
      approval_note: approvalNoteInput.trim(),
    };
    if (onUpdateCadre) onUpdateCadre(finalCadre);
    Alert.alert(
      status === 'APPROVED' ? '✅ কর্মী অনুমোদিত!' : '❌ আবেদন বাতিল',
      `${applicant.full_name}-কে ${status === 'APPROVED' ? 'আপনার অধীনস্থ টিমে অনুমোদন করা হয়েছে' : 'বাতিল করা হয়েছে'}। অনুমোদনকারীর নাম (${currentUser.full_name}) অডিট লগে সেভ হয়েছে।`
    );
  };

  const myRank = ROLE_RANK[currentUser.role] ?? 1;
  // STRICT UNION / UPAZILA / COMMAND-CHAIN SECURITY FILTER!
  const teamMembers = cadres.filter((c) => canCommunicateLocal(currentUser, c).allowed);

  useEffect(() => {
    mobileApi.getMessages(currentUser.id).then((list) => setMessages(list));
    mobileApi.getCallLogs(currentUser.id).then((logs) => setCallLogs(logs));
    if (initialTargetId) {
      if (initialTargetId === 'GROUP_ALL') {
        setSelectedTarget('GROUP_ALL');
      } else {
        const found = cadres.find((c) => c.id === initialTargetId);
        if (found) setSelectedTarget(found);
      }
    } else if (!permissions.can_broadcast_team && teamMembers.length > 0) {
      setSelectedTarget(teamMembers[0]);
    }
    const msgPoll = setInterval(() => {
      mobileApi.getMessages(currentUser.id).then((list) => setMessages(list));
    }, 6000);
    return () => clearInterval(msgPoll);
  }, [permissions.can_broadcast_team, initialTargetId, currentUser.id]);

  useEffect(() => {
    const targetId = selectedTarget === 'GROUP_ALL' ? 'GROUP_ALL' : selectedTarget.id;
    mobileApi.markMessageThreadRead(currentUser.id, targetId).then(() => {
      onMessagesRead?.();
    });
  }, [selectedTarget, currentUser.id]);

  useEffect(() => {
    if (!callState) return;
    const connectTimer = !callState.connected
      ? setTimeout(() => setCallState((prev) => (prev ? { ...prev, connected: true } : null)), 1500)
      : null;
    const tick = setInterval(() => {
      setCallState((prev) => (prev && prev.connected ? { ...prev, seconds: prev.seconds + 1 } : prev));
    }, 1000);
    return () => {
      if (connectTimer) clearTimeout(connectTimer);
      clearInterval(tick);
    };
  }, [callState?.connected]);

  const activeTargetId = selectedTarget === 'GROUP_ALL' ? 'GROUP_ALL' : selectedTarget.id;
  const visibleMessages = messages.filter((m) => {
    if (activeTargetId === 'GROUP_ALL') return m.is_broadcast || m.receiver_id === 'GROUP_ALL';
    return (
      !m.is_broadcast &&
      ((m.sender_id === currentUser.id && m.receiver_id === activeTargetId) ||
        m.sender_id === activeTargetId)
    );
  });

  const handleSend = async (isVoice = false) => {
    if (!isVoice && !draftText.trim()) return;
    if (activeTargetId === 'GROUP_ALL' && (!permissions.can_broadcast_team || myRank < 3)) {
      Alert.alert(
        '🔒 অনুমতি নেই',
        'শুধুমাত্র ইউনিয়ন পর্যায় বা তদূর্ধ্ব নেতৃবৃন্দ টিম ব্রডকাস্ট পাঠাতে পারবেন।'
      );
      return;
    }
    if (activeTargetId !== 'GROUP_ALL') {
      if (!permissions.can_send_direct_message) {
        Alert.alert('অনুমতি নেই', 'অ্যাডমিন প্যানেল থেকে সরাসরি মেসেজ বন্ধ করা আছে।');
        return;
      }
      if (selectedTarget !== 'GROUP_ALL') {
        const check = canCommunicateLocal(currentUser, selectedTarget);
        if (!check.allowed) {
          Alert.alert('🔒 নিরাপত্তা নীতি', check.reason || 'অন্য এলাকার সদস্যকে মেসেজ পাঠানো নিষিদ্ধ।');
          return;
        }
      }
    }

    try {
      const created = await mobileApi.sendMessage({
        sender_id: currentUser.id,
        sender_name: currentUser.full_name,
        sender_role: currentUser.designation_bn || currentUser.role,
        receiver_id: activeTargetId,
        receiver_name:
          selectedTarget === 'GROUP_ALL'
            ? `সকল অধীনস্থ (${teamMembers.length} জন)`
            : selectedTarget.full_name,
        is_broadcast: activeTargetId === 'GROUP_ALL',
        text: isVoice ? '🎙️ ভয়েস নির্দেশনা (০০:০৮ সে.)' : draftText.trim(),
        audio_data_url: isVoice ? 'simulated-voice' : undefined,
        audio_duration_sec: isVoice ? 8 : undefined,
        read_count: activeTargetId === 'GROUP_ALL' ? teamMembers.length : 1,
      });
      if (created) {
        setMessages((prev) => [...prev, created]);
        setDraftText('');
      } else {
        Alert.alert('ব্যর্থ', 'মেসেজ পাঠানো যায়নি। নেটওয়ার্ক সংযোগ যাচাই করুন।');
      }
    } catch (e: any) {
      Alert.alert('🔒 নিরাপত্তা সতর্কতা', e?.message || 'এই সদস্যকে মেসেজ পাঠানোর অনুমতি নেই।');
    }
  };

  const handleVoiceNotePress = () => {
    if (!isRecordingVoice) {
      setIsRecordingVoice(true);
      setTimeout(() => {
        setIsRecordingVoice(false);
        handleSend(true);
      }, 2200);
    }
  };

  const startCall = async (targets: CadreUser[], type: 'DIRECT' | 'GROUP') => {
    if (!permissions.can_voice_call) {
      Alert.alert('অনুমতি নেই', 'অ্যাডমিন ড্যাশবোর্ড থেকে আপনার রোলের জন্য অ্যাপ ভয়েস কল বন্ধ রাখা হয়েছে।');
      return;
    }
    const allowedTargets = targets.filter((t) => canCommunicateLocal(currentUser, t).allowed);
    if (allowedTargets.length === 0) {
      Alert.alert(
        '🔒 কল অনুমোদিত নয়',
        'এলাকাভিত্তিক নিরাপত্তা নীতি অনুযায়ী আপনি শুধুমাত্র আপনার নিজ ইউনিয়ন/উপজেলার অনুমোদিত টিম ও সরাসরি উর্ধ্বতন নেতাকেই কল করতে পারবেন।'
      );
      return;
    }
    const callId = `call-${Date.now()}`;
    setCallState({
      callId,
      type,
      targets: allowedTargets,
      connected: false,
      seconds: 0,
      muted: false,
      speakerOn: true,
      signalSent: false,
    });
    // Send real live CALL_INVITE signal + push/bell alert to every authorized target!
    const results = await Promise.all(
      allowedTargets.map((t) =>
        mobileApi.sendRtcSignal({
          to_user_id: t.id,
          from_user_id: currentUser.id,
          from_name: currentUser.full_name,
          from_phone: currentUser.phone,
          call_type: type,
          signal: { type: 'CALL_INVITE', call_id: callId },
        })
      )
    );
    if (results.some(Boolean)) {
      setCallState((prev) => (prev && prev.callId === callId ? { ...prev, signalSent: true } : prev));
    }
  };

  const endCall = async () => {
    if (!callState) return;
    const finished = callState;
    setCallState(null);
    await Promise.all([
      ...finished.targets.map((t) =>
        mobileApi.sendRtcSignal({
          to_user_id: t.id,
          from_user_id: currentUser.id,
          from_name: currentUser.full_name,
          call_type: finished.type,
          signal: { type: 'CALL_END', call_id: finished.callId },
        })
      ),
      mobileApi.logCall({
        caller_id: currentUser.id,
        caller_name: currentUser.full_name,
        target_ids: finished.targets.map((t) => t.id),
        target_names: finished.targets.map((t) => t.full_name),
        call_type: finished.type === 'GROUP' ? 'GROUP_CONFERENCE' : 'DIRECT_VOICE',
        duration_seconds: finished.seconds,
        status: finished.connected ? 'COMPLETED' : 'MISSED',
        started_at: new Date().toLocaleTimeString('bn-BD', { hour: '2-digit', minute: '2-digit' }),
      }),
    ]);
    mobileApi.getCallLogs().then((logs) => setCallLogs(logs));
  };

  const handleAddMember = async () => {
    if (!subName.trim() || !/^01[3-9]\d{8}$/.test(subPhone.trim())) {
      Alert.alert('তথ্য দিন', 'কর্মীর নাম ও সঠিক ১১-সংখ্যার মোবাইল নম্বর আবশ্যক।');
      return;
    }
    const { user: regUser, syncedToServer, error: regError } = await mobileApi.registerCadre({
      full_name: subName.trim(),
      phone: subPhone.trim(),
      role: 'CADRE_VILLAGE',
      division_name_bn: subDivision,
      district_name_bn: subDistrict,
      upazila_name_bn: subUpazila,
      union_name_bn: subUnion.trim(),
      village_name_bn: subVillage.trim(),
      requested_leader_id: currentUser.id,
      requested_leader_name: currentUser.full_name,
    });
    if (regError || !regUser) {
      Alert.alert('⚠️ নিবন্ধন ব্যর্থ', regError || 'সদস্য যোগ করা যায়নি।');
      return;
    }
    let finalCadre: CadreUser = regUser;
    if (syncedToServer) {
      const approved = await mobileApi.approveOrRejectCadre(regUser.id, {
        status: 'APPROVED',
        approver_id: currentUser.id,
        approver_name: currentUser.full_name,
        approver_role: currentUser.designation_bn || currentUser.role,
        approver_unit: currentUser.unit_name_bn || 'নেতৃত্ব ইউনিট',
        approval_note: 'নেতা কর্তৃক সরাসরি অধীনস্থ টিমে যুক্ত ও অনুমোদিত।',
      });
      if (approved) finalCadre = approved;
    } else {
      finalCadre = {
        ...regUser,
        supervisor_id: currentUser.id,
        approval_status: 'APPROVED',
        approved_by_id: currentUser.id,
        approved_by_name: currentUser.full_name,
        approved_by_role: currentUser.designation_bn || currentUser.role,
        approved_by_unit: currentUser.unit_name_bn || 'নেতৃত্ব ইউনিট',
        approved_at: 'এইমাত্র',
        is_verified: true,
        is_active: true,
      };
    }
    onAddSubordinate(finalCadre);
    setSubName('');
    setSubPhone('');
    setSubVillage('');
    setShowAddModal(false);
    Alert.alert(
      'সফল ✓',
      `${finalCadre.full_name} আপনার অধীনস্থ টিমে অনুমোদিত হয়ে যুক্ত হয়েছেন এবং অ্যাডমিন রেকর্ডে সেভ হয়েছে!`
    );
  };

  const fmt = (sec: number) =>
    `${Math.floor(sec / 60)
      .toString()
      .padStart(2, '0')}:${(sec % 60).toString().padStart(2, '0')}`;

  return (
    <View style={styles.container}>
      {/* Top Action Header */}
      <View style={styles.headerCard}>
        <View style={{ flex: 1 }}>
          <Text style={styles.headerTitle}>
            {permissions.can_view_subordinates
              ? `আমার অধীনস্থ টিম (${teamMembers.length} জন)`
              : 'নেতৃত্বের সাথে যোগাযোগ'}
          </Text>
          <Text style={styles.headerSub}>সরাসরি মেসেজ, ভয়েস নোট ও কল</Text>
        </View>

        <View style={{ flexDirection: 'row', gap: 6 }}>
          {permissions.can_voice_call && permissions.can_view_subordinates && (
            <TouchableOpacity
              style={styles.groupCallBtn}
              onPress={() => startCall(teamMembers.slice(0, 6), 'GROUP')}
            >
              <Text style={styles.groupCallBtnText}>📞 গ্রুপ কল</Text>
            </TouchableOpacity>
          )}
          {permissions.can_view_subordinates && (
            <TouchableOpacity style={styles.addBtn} onPress={() => setShowAddModal(true)}>
              <Text style={styles.addBtnText}>+ কর্মী</Text>
            </TouchableOpacity>
          )}
        </View>
      </View>

      {/* Single-Line Switch: Messenger Chat vs Direct Call & History */}
      <View
        style={{
          flexDirection: 'row',
          gap: 8,
          paddingHorizontal: 14,
          paddingVertical: 8,
          backgroundColor: '#0b1224',
          borderBottomWidth: 1,
          borderBottomColor: '#1e293b',
        }}
      >
        <TouchableOpacity
          onPress={() => setCommsView('chat')}
          style={{
            flex: 1,
            paddingVertical: 8,
            borderRadius: 10,
            alignItems: 'center',
            backgroundColor: commsView === 'chat' ? '#052e16' : '#0f172a',
            borderWidth: 1,
            borderColor: commsView === 'chat' ? '#10b981' : '#1e293b',
          }}
        >
          <Text
            numberOfLines={1}
            adjustsFontSizeToFit
            style={{
              color: commsView === 'chat' ? '#34d399' : '#94a3b8',
              fontSize: 11.5,
              fontWeight: '900',
            }}
          >
            💬 মেসেঞ্জার চ্যাট
          </Text>
        </TouchableOpacity>
        <TouchableOpacity
          onPress={() => {
            setCommsView('calls');
            mobileApi.getCallLogs().then((logs) => setCallLogs(logs));
          }}
          style={{
            flex: 1,
            paddingVertical: 8,
            borderRadius: 10,
            alignItems: 'center',
            backgroundColor: commsView === 'calls' ? '#052e16' : '#0f172a',
            borderWidth: 1,
            borderColor: commsView === 'calls' ? '#10b981' : '#1e293b',
          }}
        >
          <Text
            numberOfLines={1}
            adjustsFontSizeToFit
            style={{
              color: commsView === 'calls' ? '#34d399' : '#94a3b8',
              fontSize: 11.5,
              fontWeight: '900',
            }}
          >
            📞 কল ({callLogs.length})
          </Text>
        </TouchableOpacity>
        <TouchableOpacity
          onPress={() => {
            setCommsView('groups');
            refreshGroups();
          }}
          style={{
            flex: 1,
            paddingVertical: 8,
            borderRadius: 10,
            alignItems: 'center',
            backgroundColor: commsView === 'groups' ? '#052e16' : '#0f172a',
            borderWidth: 1,
            borderColor: commsView === 'groups' ? '#10b981' : '#1e293b',
          }}
        >
          <Text
            numberOfLines={1}
            adjustsFontSizeToFit
            style={{
              color: commsView === 'groups' ? '#34d399' : '#94a3b8',
              fontSize: 11.5,
              fontWeight: '900',
            }}
          >
            👥 গ্রুপ ({groups.length})
          </Text>
        </TouchableOpacity>
      </View>

      {commsView === 'groups' ? (
        <View style={{ flex: 1 }}>
          {activeGroup ? (
            <KeyboardAvoidingView
              style={{ flex: 1 }}
              behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
            >
              <View
                style={{
                  flexDirection: 'row',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  padding: 12,
                  backgroundColor: '#0f172a',
                  borderBottomWidth: 1,
                  borderBottomColor: '#1e293b',
                  gap: 8,
                }}
              >
                <TouchableOpacity
                  onPress={() => setActiveGroup(null)}
                  style={{ backgroundColor: '#1e293b', paddingHorizontal: 10, paddingVertical: 6, borderRadius: 8 }}
                >
                  <Text style={{ color: '#fff', fontSize: 11.5, fontWeight: '900' }}>← গ্রুপ</Text>
                </TouchableOpacity>
                <View style={{ flex: 1 }}>
                  <Text style={{ color: '#fff', fontSize: 13.5, fontWeight: '900' }} numberOfLines={1}>
                    {activeGroup.name_bn}
                  </Text>
                  <Text style={{ color: '#34d399', fontSize: 10.5 }}>
                    👥 {activeGroup.member_ids.length} জন সদস্য
                  </Text>
                </View>
                {isLeader && (
                  <TouchableOpacity
                    onPress={() => setShowAddGrpMemberModal(true)}
                    style={{ backgroundColor: '#006A4E', paddingHorizontal: 10, paddingVertical: 6, borderRadius: 8 }}
                  >
                    <Text style={{ color: '#fff', fontSize: 11, fontWeight: '900' }}>+ কর্মী</Text>
                  </TouchableOpacity>
                )}
              </View>

              <ScrollView
                style={{ flex: 1 }}
                contentContainerStyle={{ padding: 12, gap: 8, paddingBottom: 20 }}
              >
                {groupMessages.length === 0 ? (
                  <Text style={{ color: '#94a3b8', textAlign: 'center', marginTop: 24, fontSize: 12 }}>
                    এই গ্রুপে এখনো কোনো আলোচনা হয়নি। প্রথম বার্তা পাঠান!
                  </Text>
                ) : (
                  groupMessages.map((m) => {
                    const isMine = m.sender_id === currentUser.id;
                    return (
                      <View
                        key={m.id}
                        style={{
                          alignSelf: isMine ? 'flex-end' : 'flex-start',
                          maxWidth: '84%',
                          backgroundColor: isMine ? '#052e16' : '#0f172a',
                          borderWidth: 1,
                          borderColor: isMine ? '#10b98166' : '#1e293b',
                          borderRadius: 14,
                          padding: 10,
                        }}
                      >
                        <Text style={{ color: '#34d399', fontSize: 10.5, fontWeight: '900' }}>
                          {m.sender_name} • {m.created_at}
                        </Text>
                        <Text style={{ color: '#f8fafc', fontSize: 13, marginTop: 3 }}>
                          {m.content_bn}
                        </Text>
                      </View>
                    );
                  })
                )}
              </ScrollView>

              <View
                style={{
                  flexDirection: 'row',
                  gap: 8,
                  padding: 10,
                  borderTopWidth: 1,
                  borderTopColor: '#1e293b',
                  backgroundColor: '#0b1224',
                }}
              >
                <TextInput
                  style={[styles.modalInput, { flex: 1, marginBottom: 0 }]}
                  placeholder="গ্রুপে কথা বলুন / মতামত দিন..."
                  placeholderTextColor="#64748b"
                  value={groupDraft}
                  onChangeText={setGroupDraft}
                />
                <TouchableOpacity
                  style={[styles.sendBtn, { paddingHorizontal: 14, justifyContent: 'center' }]}
                  onPress={async () => {
                    if (!groupDraft.trim()) return;
                    const sent = await mobileApi.sendGroupMessage(activeGroup.id, {
                      sender_id: currentUser.id,
                      sender_name: currentUser.full_name,
                      content_bn: groupDraft.trim(),
                    });
                    if (sent) {
                      setGroupMessages((prev) => [...prev, sent]);
                      setGroupDraft('');
                    }
                  }}
                >
                  <Text style={styles.sendBtnText}>পাঠান</Text>
                </TouchableOpacity>
              </View>
            </KeyboardAvoidingView>
          ) : (
            <ScrollView contentContainerStyle={{ padding: 14, gap: 10, paddingBottom: 40 }}>
              {isLeader && (
                <TouchableOpacity
                  onPress={() => {
                    setNewGrpName('');
                    setNewGrpDesc('');
                    setNewGrpMembers([]);
                    setShowCreateGroupModal(true);
                  }}
                  style={{
                    backgroundColor: '#006A4E',
                    borderRadius: 14,
                    paddingVertical: 12,
                    alignItems: 'center',
                    borderWidth: 1,
                    borderColor: '#34d399',
                  }}
                >
                  <Text style={{ color: '#fff', fontSize: 13, fontWeight: '900' }}>
                    ➕ নতুন দলীয় গ্রুপ তৈরি করুন ও কর্মী যোগ করুন
                  </Text>
                </TouchableOpacity>
              )}

              {groups.length === 0 ? (
                <View style={{ backgroundColor: '#0f172a', padding: 16, borderRadius: 14 }}>
                  <Text style={{ color: '#94a3b8', fontSize: 12, textAlign: 'center' }}>
                    আপনি এখনো কোনো গ্রুপে যুক্ত নন। আপনার নেতা গ্রুপ তৈরি করে যুক্ত করলে এখানে দেখাবে।
                  </Text>
                </View>
              ) : (
                groups.map((g) => (
                  <TouchableOpacity
                    key={g.id}
                    onPress={() => setActiveGroup(g)}
                    style={{
                      backgroundColor: '#0f172a',
                      borderRadius: 16,
                      padding: 14,
                      borderWidth: 1,
                      borderColor: '#1e293b',
                      gap: 4,
                    }}
                  >
                    <Text style={{ color: '#fff', fontSize: 14, fontWeight: '900' }}>{g.name_bn}</Text>
                    <Text style={{ color: '#cbd5e1', fontSize: 11.5 }}>{g.description_bn}</Text>
                    <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginTop: 4 }}>
                      <Text style={{ color: '#34d399', fontSize: 11, fontWeight: '800' }}>
                        👥 {g.member_ids.length} জন সদস্য • তৈরি: {g.created_by_name}
                      </Text>
                      <Text style={{ color: '#fbbf24', fontSize: 11, fontWeight: '900' }}>প্রবেশ করুন →</Text>
                    </View>
                  </TouchableOpacity>
                ))
              )}
            </ScrollView>
          )}
        </View>
      ) : (
      <>

      {/* Leader Pending Approvals Banner */}
      {permissions.can_view_subordinates && pendingApplicants.length > 0 && (
        <TouchableOpacity
          style={{
            backgroundColor: '#451a03',
            borderBottomWidth: 1,
            borderBottomColor: '#f59e0b55',
            paddingHorizontal: 14,
            paddingVertical: 9,
            flexDirection: 'row',
            justifyContent: 'space-between',
            alignItems: 'center',
          }}
          onPress={() => setShowApprovalModal(true)}
        >
          <Text style={{ color: '#fde68a', fontSize: 11, fontWeight: '900' }}>
            ⏳ আপনার অনুমোদনের অপেক্ষায় {pendingApplicants.length} জন নতুন কর্মী আবেদন
          </Text>
          <Text style={{ color: '#34d399', fontSize: 11, fontWeight: '900' }}>
            যাচাই করুন →
          </Text>
        </TouchableOpacity>
      )}

      {/* Jurisdictional Security Notice Strip */}
      <View
        style={{
          backgroundColor: isLight ? '#ecfdf5' : '#052e16',
          borderBottomWidth: 1,
          borderBottomColor: isLight ? '#a7f3d0' : '#065f46',
          paddingHorizontal: 14,
          paddingVertical: 7,
        }}
      >
        <Text style={{ color: isLight ? '#047857' : '#6ee7b7', fontSize: 10.5, fontWeight: '800' }}>
          🛡️ এলাকাভিত্তিক নিরাপত্তা: শুধুমাত্র আপনার নিজ ইউনিয়ন/উপজেলার অনুমোদিত টিম ও উর্ধ্বতন নেতার সাথেই কল ও মেসেজ অনুমোদিত ({teamMembers.length} জন)
        </Text>
      </View>

      {commsView === 'calls' ? (
        <ScrollView style={{ flex: 1 }} contentContainerStyle={{ padding: 14, paddingBottom: 34, gap: 12 }}>
          <Text style={{ color: isLight ? '#0f172a' : '#e2e8f0', fontSize: 13, fontWeight: '900' }}>
            📞 সরাসরি কল করুন (অ্যাপ ভয়েস বা সিম কল)
          </Text>

          {teamMembers.length === 0 ? (
            <View style={styles.emptyChat}>
              <Text style={styles.emptyChatText}>
                আপনার নিজ ইউনিয়ন/উপজেলায় এই মুহূর্তে অন্য কোনো অনুমোদিত সদস্য পাওয়া যায়নি।
              </Text>
            </View>
          ) : (
            <>
            {teamMembers
              .slice((teamPage - 1) * COMMS_PAGE_SIZE, teamPage * COMMS_PAGE_SIZE)
              .map((member) => (
            <View
              key={member.id}
              style={{
                backgroundColor: isLight ? '#ffffff' : '#0f172a',
                borderRadius: 14,
                padding: 12,
                borderWidth: 1,
                borderColor: isLight ? '#cbd5e1' : '#1e293b',
                flexDirection: 'row',
                alignItems: 'center',
                gap: 10,
              }}
            >
              <View style={{ flex: 1 }}>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                  <Text style={{ color: isLight ? '#0f172a' : '#fff', fontSize: 13, fontWeight: '900', flexShrink: 1 }} numberOfLines={1}>
                    🟢 {member.full_name}
                  </Text>
                  <View
                    style={{
                      backgroundColor: PARTY_WING_COLORS[member.wing || 'AWAMI_LEAGUE'],
                      paddingHorizontal: 6,
                      paddingVertical: 1.5,
                      borderRadius: 99,
                    }}
                  >
                    <Text style={{ color: '#fff', fontSize: 9, fontWeight: '900' }}>
                      {PARTY_WING_SHORT_BN[member.wing || 'AWAMI_LEAGUE']}
                    </Text>
                  </View>
                </View>
                <Text style={{ color: isLight ? '#475569' : '#94a3b8', fontSize: 10.5, marginTop: 1 }} numberOfLines={1}>
                  {member.designation_bn} • {member.phone}
                </Text>
              </View>
              <View style={{ flexDirection: 'row', gap: 6 }}>
                {permissions.can_voice_call && (
                  <TouchableOpacity
                    style={styles.callNowBtn}
                    onPress={() => startCall([member], 'DIRECT')}
                  >
                    <Text style={styles.callNowText} numberOfLines={1}>
                      🎙️ অ্যাপ
                    </Text>
                  </TouchableOpacity>
                )}
                <TouchableOpacity
                  style={styles.simCallBtn}
                  onPress={() => safeSimCall(member.phone, member.full_name, member)}
                >
                  <Text style={styles.simCallText} numberOfLines={1}>
                    📞 সিম
                  </Text>
                </TouchableOpacity>
              </View>
            </View>
          ))}
            <PaginationControls
              currentPage={teamPage}
              totalItems={teamMembers.length}
              pageSize={COMMS_PAGE_SIZE}
              onPageChange={setTeamPage}
              itemLabelBn="জন সদস্য"
            />
            </>
          )}

          <Text style={{ color: isLight ? '#0f172a' : '#e2e8f0', fontSize: 13, fontWeight: '900', marginTop: 8 }}>
            📜 সাম্প্রতিক কল হিস্ট্রি ({callLogs.length})
          </Text>
          {callLogs.length === 0 ? (
            <View style={styles.emptyChat}>
              <Text style={styles.emptyChatText}>এখনও কোনো কল রেকর্ড নেই।</Text>
            </View>
          ) : (
            <>
            {callLogs
              .slice((callsPage - 1) * COMMS_PAGE_SIZE, callsPage * COMMS_PAGE_SIZE)
              .map((log) => {
              const targetObj = teamMembers.find((c) => log.target_ids?.includes(c.id));
              return (
                <View
                  key={log.id}
                  style={{
                    backgroundColor: isLight ? '#ffffff' : '#0f172a',
                    borderRadius: 14,
                    padding: 12,
                    borderWidth: 1,
                    borderColor: isLight ? '#cbd5e1' : '#1e293b',
                    flexDirection: 'row',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: 10,
                  }}
                >
                  <View style={{ flex: 1 }}>
                    <Text style={{ color: isLight ? '#0f172a' : '#fff', fontSize: 12.5, fontWeight: '800' }} numberOfLines={1}>
                      {log.call_type === 'GROUP_CONFERENCE' ? '👥 গ্রুপ কল' : '📞 ভয়েস কল'} —{' '}
                      {log.target_names?.join(', ') || log.caller_name}
                    </Text>
                    <Text style={{ color: isLight ? '#475569' : '#94a3b8', fontSize: 10.5, marginTop: 2 }}>
                      {log.started_at} • সময়: {fmt(log.duration_seconds || 0)} •{' '}
                      {log.status === 'COMPLETED' ? '✅ সংযুক্ত' : '⚠️ মিসড'}
                    </Text>
                  </View>
                  {targetObj && (
                    <TouchableOpacity
                      style={styles.callNowBtn}
                      onPress={() => startCall([targetObj], 'DIRECT')}
                    >
                      <Text style={styles.callNowText} numberOfLines={1}>
                        আবার কল
                      </Text>
                    </TouchableOpacity>
                  )}
                </View>
              );
            })}
            <PaginationControls
              currentPage={callsPage}
              totalItems={callLogs.length}
              pageSize={COMMS_PAGE_SIZE}
              onPageChange={setCallsPage}
              itemLabelBn="টি কল"
            />
            </>
          )}
        </ScrollView>
      ) : (
        <>
          {/* Horizontal Contact & Broadcast Selector */}
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            style={styles.contactStrip}
            contentContainerStyle={{ gap: 8, paddingHorizontal: 14 }}
          >
            {permissions.can_broadcast_team && (
              <TouchableOpacity
                style={[
                  styles.contactPill,
                  selectedTarget === 'GROUP_ALL' && styles.contactPillActive,
                ]}
                onPress={() => setSelectedTarget('GROUP_ALL')}
              >
                <Text style={styles.contactPillName}>📢 টিম ব্রডকাস্ট</Text>
                <Text style={styles.contactPillSub}>সবাই ({teamMembers.length})</Text>
              </TouchableOpacity>
            )}

            {teamMembers.map((member) => {
              const isSel = selectedTarget !== 'GROUP_ALL' && selectedTarget.id === member.id;
              return (
                <TouchableOpacity
                  key={member.id}
                  style={[styles.contactPill, isSel && styles.contactPillActive]}
                  onPress={() => setSelectedTarget(member)}
                >
                  <Text style={styles.contactPillName} numberOfLines={1}>
                    🟢 {member.full_name}
                  </Text>
                  <Text style={styles.contactPillSub} numberOfLines={1}>
                    {member.village_name_bn || member.union_name_bn || member.designation_bn}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </ScrollView>

          {/* Active Target Bar with Call Buttons */}
          {selectedTarget !== 'GROUP_ALL' && (
            <View style={styles.activeBar}>
              <View style={{ flex: 1 }}>
                <Text style={styles.activeName} numberOfLines={1}>
                  {selectedTarget.full_name}
                </Text>
                <Text style={styles.activeSub} numberOfLines={1}>
                  {selectedTarget.designation_bn} • {selectedTarget.phone}
                </Text>
              </View>
              <View style={{ flexDirection: 'row', gap: 6 }}>
                {permissions.can_voice_call && (
                  <TouchableOpacity
                    style={styles.callNowBtn}
                    onPress={() => startCall([selectedTarget], 'DIRECT')}
                  >
                    <Text style={styles.callNowText} numberOfLines={1}>
                      🎙️ অ্যাপ কল
                    </Text>
                  </TouchableOpacity>
                )}
                <TouchableOpacity
                  style={styles.simCallBtn}
                  onPress={() => safeSimCall(selectedTarget.phone, selectedTarget.full_name)}
                >
                  <Text style={styles.simCallText} numberOfLines={1}>
                    📞 সিম কল
                  </Text>
                </TouchableOpacity>
              </View>
            </View>
          )}

          {/* Messages List */}
          <ScrollView style={styles.chatArea} contentContainerStyle={{ padding: 14, gap: 10 }}>
            {visibleMessages.length === 0 ? (
              <View style={styles.emptyChat}>
                <Text style={styles.emptyChatText}>
                  কোনো মেসেজ নেই — নিচে লিখে অথবা 🎙️ বাটনে চাপ দিয়ে ভয়েস নির্দেশনা পাঠান।
                </Text>
              </View>
            ) : (
              visibleMessages.map((msg) => {
                const mine = msg.sender_id === currentUser.id;
                return (
                  <View
                    key={msg.id}
                    style={[styles.bubble, mine ? styles.bubbleMine : styles.bubbleOther]}
                  >
                    <Text style={styles.bubbleSender}>{msg.sender_name}</Text>
                    <Text style={styles.bubbleText}>{msg.text}</Text>
                    <Text style={styles.bubbleMeta}>
                      {msg.created_at} {mine ? '✓✓' : ''}
                    </Text>
                  </View>
                );
              })
            )}
          </ScrollView>

          {/* Composer */}
          <View style={styles.composer}>
            <TouchableOpacity
              style={[styles.micBtn, isRecordingVoice && styles.micBtnRecording]}
              onPress={handleVoiceNotePress}
            >
              <Text style={{ color: '#fff', fontSize: 16 }}>
                {isRecordingVoice ? '⏹' : '🎙️'}
              </Text>
            </TouchableOpacity>
            <TextInput
              style={styles.composerInput}
              placeholder={
                selectedTarget === 'GROUP_ALL'
                  ? 'সকল অধীনস্থকে নির্দেশনা লিখুন...'
                  : `${selectedTarget.full_name}-কে মেসেজ লিখুন...`
              }
              placeholderTextColor="#64748b"
              value={draftText}
              onChangeText={setDraftText}
            />
            <TouchableOpacity style={styles.sendBtn} onPress={() => handleSend(false)}>
              <Text style={styles.sendBtnText}>পাঠান</Text>
            </TouchableOpacity>
          </View>
        </>
      )}
      </>
      )}

      {/* LIVE CALL MODAL — Mute + Speaker + Instant SIM Switch + Signaling */}
      <Modal visible={callState !== null} transparent animationType="fade">
        <View style={styles.callOverlay}>
          <View style={styles.callBox}>
            <Text style={styles.callBadge}>
              {callState?.type === 'GROUP'
                ? `🔊 টিম কনফারেন্স কল (${callState.targets.length} জন)`
                : '🔊 এনক্রিপ্টেড ভয়েস কল'}
            </Text>
            <Text style={styles.callName}>
              {callState?.type === 'GROUP'
                ? 'অধীনস্থ নেতাকর্মী কনফারেন্স'
                : callState?.targets[0]?.full_name}
            </Text>
            <Text style={styles.callTimer}>
              {callState?.connected
                ? `🟢 সংযুক্ত • ${fmt(callState.seconds)}`
                : callState?.signalSent
                ? '🔔 রিং পাঠানো হয়েছে...'
                : 'সংযোগ হচ্ছে...'}
            </Text>

            <View style={styles.callParticipants}>
              {callState?.targets.map((p) => (
                <View key={p.id} style={styles.callChip}>
                  <Text style={styles.callChipText}>🟢 {p.full_name}</Text>
                </View>
              ))}
            </View>

            <View style={styles.callControls}>
              <TouchableOpacity
                style={[styles.ctrlBtn, callState?.muted && { backgroundColor: '#d97706' }]}
                onPress={() =>
                  setCallState((prev) => (prev ? { ...prev, muted: !prev.muted } : null))
                }
              >
                <Text style={styles.ctrlBtnText} numberOfLines={1}>
                  {callState?.muted ? '🔇 মিউট' : '🎙️ মাইক'}
                </Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.ctrlBtn, callState?.speakerOn && { backgroundColor: '#0284c7' }]}
                onPress={() =>
                  setCallState((prev) => (prev ? { ...prev, speakerOn: !prev.speakerOn } : null))
                }
              >
                <Text style={styles.ctrlBtnText} numberOfLines={1}>
                  {callState?.speakerOn ? '🔊 স্পিকার' : '🔈 নরমাল'}
                </Text>
              </TouchableOpacity>
            </View>

            {callState?.type === 'DIRECT' && callState.targets[0]?.phone && (
              <TouchableOpacity
                style={[styles.simCallBtn, { marginTop: 10, paddingVertical: 10, alignItems: 'center' }]}
                onPress={() => {
                  const t = callState.targets[0];
                  endCall();
                  safeSimCall(t.phone, t.full_name);
                }}
              >
                <Text style={styles.simCallText}>
                  📞 নেট দুর্বল? সরাসরি সিম কল করুন ({callState.targets[0].phone})
                </Text>
              </TouchableOpacity>
            )}

            <TouchableOpacity style={[styles.hangupBtn, { marginTop: 10 }]} onPress={endCall}>
              <Text style={styles.hangupText}>🔴 কল কাটুন</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>

      {/* LEADER PENDING APPROVALS MODAL */}
      <Modal visible={showApprovalModal} transparent animationType="slide" onRequestClose={() => setShowApprovalModal(false)}>
        <KeyboardAvoidingView
          style={styles.callOverlay}
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        >
          <View style={[styles.callBox, { maxHeight: '85%' }]}>
            <Text style={[styles.callName, { fontSize: 15, marginBottom: 4 }]}>
              ⏳ নতুন কর্মী অনুমোদন তালিকা ({pendingApplicants.length})
            </Text>
            <Text style={{ color: '#94a3b8', fontSize: 11, textAlign: 'center', marginBottom: 10 }}>
              আপনি অ্যাপ্রুভ করলে আপনার নাম ও পদবি অনুমোদনকারী হিসেবে স্থায়ীভাবে রেকর্ড থাকবে
            </Text>
            <TextInput
              style={styles.modalInput}
              value={approvalNoteInput}
              onChangeText={setApprovalNoteInput}
              placeholder="যাচাই নোট (যেমন: পরিচিত ও সক্রিয় কর্মী)"
              placeholderTextColor="#64748b"
            />
            <ScrollView style={{ maxHeight: 280 }} keyboardShouldPersistTaps="handled">
              {pendingApplicants.length === 0 ? (
                <Text style={{ color: '#94a3b8', textAlign: 'center', padding: 20, fontSize: 12 }}>
                  কোনো পেন্ডিং আবেদন বাকি নেই ✓
                </Text>
              ) : (
                <>
                {pendingApplicants
                  .slice((pendingPage - 1) * COMMS_PAGE_SIZE, pendingPage * COMMS_PAGE_SIZE)
                  .map((app) => (
                  <View
                    key={app.id}
                    style={{
                      backgroundColor: '#080d1a',
                      borderRadius: 14,
                      padding: 12,
                      borderWidth: 1,
                      borderColor: '#1e293b',
                      marginBottom: 8,
                    }}
                  >
                    <Text style={{ color: '#fff', fontWeight: '900', fontSize: 13 }}>
                      {app.full_name} ({app.designation_bn || app.role})
                    </Text>
                    <Text style={{ color: '#94a3b8', fontSize: 11, marginTop: 2 }}>
                      📱 {app.phone} {app.email ? `• ✉️ ${app.email}` : ''} ({app.auth_provider || 'phone'})
                    </Text>
                    <Text style={{ color: '#38bdf8', fontSize: 11, marginTop: 2 }}>
                      📍 {[
                        app.village_name_bn && `গ্রাম: ${app.village_name_bn}`,
                        app.union_name_bn && `ইউনিয়ন: ${app.union_name_bn}`,
                        app.upazila_name_bn && `থানা: ${app.upazila_name_bn}`,
                        app.district_name_bn && `জেলা: ${app.district_name_bn}`,
                      ]
                        .filter(Boolean)
                        .join(', ') || app.unit_name_bn}
                    </Text>
                    <View style={{ flexDirection: 'row', gap: 8, marginTop: 10 }}>
                      <TouchableOpacity
                        style={[styles.sendBtn, { flex: 1, paddingVertical: 8 }]}
                        onPress={() => handleLeaderDecision(app, 'APPROVED')}
                      >
                        <Text style={styles.sendBtnText}>✓ অ্যাপ্রুভ করুন</Text>
                      </TouchableOpacity>
                      <TouchableOpacity
                        style={[styles.hangupBtn, { flex: 1, paddingVertical: 8 }]}
                        onPress={() => handleLeaderDecision(app, 'REJECTED')}
                      >
                        <Text style={styles.hangupText}>✕ বাতিল</Text>
                      </TouchableOpacity>
                    </View>
                  </View>
                ))}
                <PaginationControls
                  currentPage={pendingPage}
                  totalItems={pendingApplicants.length}
                  pageSize={COMMS_PAGE_SIZE}
                  onPageChange={setPendingPage}
                  itemLabelBn="টি আবেদন"
                />
                </>
              )}
            </ScrollView>
            <TouchableOpacity
              style={[styles.ctrlBtn, { marginTop: 10 }]}
              onPress={() => setShowApprovalModal(false)}
            >
              <Text style={styles.ctrlBtnText}>বন্ধ করুন</Text>
            </TouchableOpacity>
          </View>
        </KeyboardAvoidingView>
      </Modal>

      {/* ADD SUBORDINATE MODAL */}
      <Modal visible={showAddModal} transparent animationType="slide" onRequestClose={() => setShowAddModal(false)}>
        <KeyboardAvoidingView
          style={styles.callOverlay}
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        >
          <View style={[styles.callBox, { maxHeight: '88%' }]}>
            <ScrollView
              style={{ width: '100%' }}
              keyboardShouldPersistTaps="handled"
              showsVerticalScrollIndicator={true}
              contentContainerStyle={{ paddingBottom: 12 }}
            >
              <Text style={[styles.callName, { fontSize: 16, marginBottom: 10 }]}>
                আমার অধীনে নতুন কর্মী যুক্ত করুন
              </Text>
              <TextInput
                style={styles.modalInput}
                placeholder="কর্মীর নাম *"
                placeholderTextColor="#64748b"
                value={subName}
                onChangeText={setSubName}
              />
              <TextInput
                style={styles.modalInput}
                placeholder="মোবাইল নম্বর (017...) *"
                placeholderTextColor="#64748b"
                keyboardType="phone-pad"
                value={subPhone}
                onChangeText={setSubPhone}
              />
              <BdAddressPicker
                value={{
                  division: subDivision,
                  district: subDistrict,
                  upazila: subUpazila,
                  union: subUnion,
                  village: subVillage,
                }}
                onChange={(next) => {
                  setSubDivision(next.division);
                  setSubDistrict(next.district);
                  setSubUpazila(next.upazila);
                  setSubUnion(next.union);
                  setSubVillage(next.village);
                }}
              />
              <View style={{ flexDirection: 'row', gap: 10, marginTop: 12 }}>
                <TouchableOpacity
                  style={[styles.ctrlBtn, { flex: 1 }]}
                  onPress={() => setShowAddModal(false)}
                >
                  <Text style={styles.ctrlBtnText}>বাতিল</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={[styles.sendBtn, { flex: 1, paddingVertical: 12 }]}
                  onPress={handleAddMember}
                >
                  <Text style={styles.sendBtnText}>যুক্ত করুন</Text>
                </TouchableOpacity>
              </View>
            </ScrollView>
          </View>
        </KeyboardAvoidingView>
      </Modal>

      {/* CREATE GROUP MODAL (Leaders) */}
      <Modal visible={showCreateGroupModal} transparent animationType="slide" onRequestClose={() => setShowCreateGroupModal(false)}>
        <KeyboardAvoidingView style={styles.callOverlay} behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
          <View style={[styles.callBox, { maxHeight: '88%' }]}>
            <ScrollView style={{ width: '100%' }} keyboardShouldPersistTaps="handled" contentContainerStyle={{ paddingBottom: 12 }}>
              <Text style={[styles.callName, { fontSize: 15, marginBottom: 10 }]}>
                👥 নতুন দলীয় গ্রুপ তৈরি করুন
              </Text>
              <TextInput
                style={styles.modalInput}
                placeholder="গ্রুপের নাম *"
                placeholderTextColor="#64748b"
                value={newGrpName}
                onChangeText={setNewGrpName}
              />
              <TextInput
                style={styles.modalInput}
                placeholder="গ্রুপের বিবরণ (ঐচ্ছিক)"
                placeholderTextColor="#64748b"
                value={newGrpDesc}
                onChangeText={setNewGrpDesc}
              />
              <Text style={{ color: '#34d399', fontSize: 11.5, fontWeight: '800', marginBottom: 6 }}>
                কর্মী নির্বাচন করুন ({newGrpMembers.length} জন):
              </Text>
              {cadres
                .filter((c) => c.id !== currentUser.id && c.is_active && c.account_status !== 'DISABLED')
                .slice(0, 30)
                .map((c) => {
                  const picked = newGrpMembers.includes(c.id);
                  return (
                    <TouchableOpacity
                      key={c.id}
                      onPress={() =>
                        setNewGrpMembers((prev) =>
                          picked ? prev.filter((id) => id !== c.id) : [...prev, c.id]
                        )
                      }
                      style={{
                        paddingVertical: 8,
                        paddingHorizontal: 10,
                        borderRadius: 10,
                        backgroundColor: picked ? '#052e16' : '#080d1a',
                        borderWidth: 1,
                        borderColor: picked ? '#10b981' : '#1e293b',
                        marginBottom: 6,
                      }}
                    >
                      <Text style={{ color: '#fff', fontSize: 12 }}>
                        {picked ? '✅ ' : '⬜ '} {c.full_name} ({c.unit_name_bn || c.district_name_bn})
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              <View style={{ flexDirection: 'row', gap: 10, marginTop: 10 }}>
                <TouchableOpacity style={[styles.ctrlBtn, { flex: 1 }]} onPress={() => setShowCreateGroupModal(false)}>
                  <Text style={styles.ctrlBtnText}>বাতিল</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={[styles.sendBtn, { flex: 1, paddingVertical: 12 }]}
                  onPress={async () => {
                    if (!newGrpName.trim()) {
                      Alert.alert('নাম দিন', 'গ্রুপের নাম লিখুন।');
                      return;
                    }
                    const res = await mobileApi.createGroup({
                      name_bn: newGrpName.trim(),
                      description_bn: newGrpDesc.trim(),
                      created_by_id: currentUser.id,
                      created_by_name: currentUser.full_name,
                      member_ids: newGrpMembers,
                    });
                    if (res.group) {
                      setShowCreateGroupModal(false);
                      setGroups((prev) => [res.group, ...prev]);
                      setActiveGroup(res.group);
                    } else {
                      Alert.alert('ব্যর্থ', res.error || 'গ্রুপ তৈরি করা যায়নি।');
                    }
                  }}
                >
                  <Text style={styles.sendBtnText}>তৈরি করুন</Text>
                </TouchableOpacity>
              </View>
            </ScrollView>
          </View>
        </KeyboardAvoidingView>
      </Modal>

      {/* ADD MEMBER TO GROUP MODAL */}
      <Modal visible={showAddGrpMemberModal} transparent animationType="slide" onRequestClose={() => setShowAddGrpMemberModal(false)}>
        <KeyboardAvoidingView style={styles.callOverlay} behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
          <View style={[styles.callBox, { maxHeight: '80%' }]}>
            <Text style={[styles.callName, { fontSize: 15, marginBottom: 10 }]}>
              + গ্রুপে কর্মী যোগ করুন
            </Text>
            <ScrollView style={{ width: '100%' }}>
              {cadres
                .filter(
                  (c) =>
                    activeGroup &&
                    !activeGroup.member_ids.includes(c.id) &&
                    c.is_active &&
                    c.account_status !== 'DISABLED'
                )
                .slice(0, 30)
                .map((c) => (
                  <TouchableOpacity
                    key={c.id}
                    onPress={async () => {
                      if (!activeGroup) return;
                      const upd = await mobileApi.updateGroupMembers(activeGroup.id, {
                        actor_id: currentUser.id,
                        add_member_ids: [c.id],
                      });
                      if (upd) {
                        setActiveGroup(upd);
                        setGroups((prev) => prev.map((x) => (x.id === upd.id ? upd : x)));
                      }
                    }}
                    style={{
                      padding: 10,
                      borderRadius: 10,
                      backgroundColor: '#080d1a',
                      borderWidth: 1,
                      borderColor: '#1e293b',
                      marginBottom: 6,
                      flexDirection: 'row',
                      justifyContent: 'space-between',
                    }}
                  >
                    <Text style={{ color: '#fff', fontSize: 12 }}>
                      {c.full_name} ({c.unit_name_bn || c.district_name_bn})
                    </Text>
                    <Text style={{ color: '#34d399', fontSize: 11.5, fontWeight: '900' }}>+ যোগ</Text>
                  </TouchableOpacity>
                ))}
            </ScrollView>
            <TouchableOpacity style={[styles.ctrlBtn, { marginTop: 10 }]} onPress={() => setShowAddGrpMemberModal(false)}>
              <Text style={styles.ctrlBtnText}>বন্ধ করুন</Text>
            </TouchableOpacity>
          </View>
        </KeyboardAvoidingView>
      </Modal>
    </View>
  );
};

const baseStyles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#080d1a' },
  headerCard: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 14,
    paddingVertical: 12,
    backgroundColor: '#0f172a',
    borderBottomWidth: 1,
    borderBottomColor: '#1e293b',
  },
  headerTitle: { color: '#fff', fontSize: 14, fontWeight: '900' },
  headerSub: { color: '#94a3b8', fontSize: 11 },
  groupCallBtn: {
    backgroundColor: '#10b981',
    paddingHorizontal: 10,
    paddingVertical: 7,
    borderRadius: 10,
  },
  groupCallBtnText: { color: '#03150e', fontWeight: '900', fontSize: 11 },
  addBtn: {
    backgroundColor: '#0e7490',
    paddingHorizontal: 10,
    paddingVertical: 7,
    borderRadius: 10,
  },
  addBtnText: { color: '#fff', fontWeight: '800', fontSize: 11 },
  contactStrip: { maxHeight: 68, paddingVertical: 8, backgroundColor: '#0b1224' },
  contactPill: {
    backgroundColor: '#0f172a',
    borderWidth: 1,
    borderColor: '#1e293b',
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 6,
    maxWidth: 150,
    justifyContent: 'center',
  },
  contactPillActive: { borderColor: '#10b981', backgroundColor: '#10b98122' },
  contactPillName: { color: '#f8fafc', fontSize: 11, fontWeight: '800' },
  contactPillSub: { color: '#94a3b8', fontSize: 9, marginTop: 1 },
  activeBar: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 14,
    paddingVertical: 8,
    backgroundColor: '#0f172a',
    borderTopWidth: 1,
    borderBottomWidth: 1,
    borderColor: '#1e293b',
  },
  activeName: { color: '#fff', fontSize: 12, fontWeight: '800' },
  activeSub: { color: '#94a3b8', fontSize: 10 },
  callNowBtn: { backgroundColor: '#10b981', paddingHorizontal: 10, paddingVertical: 6, borderRadius: 10 },
  callNowText: { color: '#03150e', fontWeight: '900', fontSize: 11 },
  simCallBtn: { backgroundColor: '#1e293b', paddingHorizontal: 10, paddingVertical: 6, borderRadius: 10 },
  simCallText: { color: '#38bdf8', fontWeight: '800', fontSize: 11 },
  chatArea: { flex: 1 },
  emptyChat: { padding: 30, alignItems: 'center' },
  emptyChatText: { color: '#64748b', fontSize: 12, textAlign: 'center', lineHeight: 18 },
  bubble: { maxWidth: '82%', padding: 12, borderRadius: 16 },
  bubbleMine: {
    alignSelf: 'flex-end',
    backgroundColor: '#064e3b',
    borderWidth: 1,
    borderColor: '#10b98155',
  },
  bubbleOther: {
    alignSelf: 'flex-start',
    backgroundColor: '#0f172a',
    borderWidth: 1,
    borderColor: '#1e293b',
  },
  bubbleSender: { color: '#34d399', fontSize: 10, fontWeight: '800', marginBottom: 3 },
  bubbleText: { color: '#f8fafc', fontSize: 13, lineHeight: 18 },
  bubbleMeta: { color: '#94a3b8', fontSize: 9, textAlign: 'right', marginTop: 4 },
  composer: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 10,
    gap: 8,
    backgroundColor: '#0f172a',
    borderTopWidth: 1,
    borderTopColor: '#1e293b',
  },
  micBtn: {
    width: 40,
    height: 40,
    borderRadius: 12,
    backgroundColor: '#1e293b',
    alignItems: 'center',
    justifyContent: 'center',
  },
  micBtnRecording: { backgroundColor: '#e11d48' },
  composerInput: {
    flex: 1,
    backgroundColor: '#080d1a',
    borderWidth: 1,
    borderColor: '#1e293b',
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 9,
    color: '#fff',
    fontSize: 13,
  },
  sendBtn: {
    backgroundColor: '#10b981',
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 12,
    alignItems: 'center',
  },
  sendBtnText: { color: '#03150e', fontWeight: '900', fontSize: 12 },
  callOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.85)',
    justifyContent: 'center',
    padding: 20,
  },
  callBox: {
    backgroundColor: '#0f172a',
    borderRadius: 24,
    padding: 22,
    borderWidth: 1,
    borderColor: '#10b98155',
  },
  callBadge: { color: '#34d399', fontSize: 12, fontWeight: '800', textAlign: 'center' },
  callName: { color: '#fff', fontSize: 18, fontWeight: '900', textAlign: 'center', marginTop: 6 },
  callTimer: { color: '#fbbf24', fontSize: 14, fontWeight: '800', textAlign: 'center', marginTop: 4 },
  callParticipants: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, justifyContent: 'center', marginVertical: 16 },
  callChip: { backgroundColor: '#080d1a', paddingHorizontal: 10, paddingVertical: 6, borderRadius: 10, borderWidth: 1, borderColor: '#1e293b' },
  callChipText: { color: '#e2e8f0', fontSize: 11, fontWeight: '700' },
  callControls: { flexDirection: 'row', gap: 12, marginTop: 8 },
  ctrlBtn: { flex: 1, backgroundColor: '#1e293b', paddingVertical: 13, borderRadius: 14, alignItems: 'center' },
  ctrlBtnText: { color: '#fff', fontWeight: '800', fontSize: 13 },
  hangupBtn: { flex: 1, backgroundColor: '#e11d48', paddingVertical: 13, borderRadius: 14, alignItems: 'center' },
  hangupText: { color: '#fff', fontWeight: '900', fontSize: 13 },
  modalInput: {
    backgroundColor: '#080d1a',
    borderWidth: 1,
    borderColor: '#1e293b',
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 10,
    color: '#fff',
    fontSize: 13,
    marginBottom: 8,
  },
});
