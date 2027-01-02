'use client';

export const dynamic = 'force-dynamic';

import React, { useState, useEffect } from 'react';
import { dbStore } from '@kormi/database';
import {
  AdverseDossier,
  AppNotificationItem,
  CadreUser,
  CaseStatus,
  MessageConversationSummary,
  SocialPost,
  TeamMessage
} from '@kormi/shared-types';
import { api } from '@/lib/api';
import { AuthProvider, useAuth } from '@/context/AuthContext';
import { AuthScreen } from '@/components/Auth/AuthScreen';
import { PublicLandingPage } from '@/components/PublicLandingPage';
import { Header } from '@/components/Header';
import { MiniChatPopup } from '@/components/MiniChatPopup';
import { Sidebar, WebTabType } from '@/components/Sidebar';
import { OverviewCockpit } from '@/components/OverviewCockpit';
import { CommandOpsCenter } from '@/components/CommandOpsCenter';
import { CadreDirectory } from '@/components/CadreDirectory';
import { VigilanceKanban } from '@/components/VigilanceKanban';
import { TeamCommandComms } from '@/components/TeamCommandComms';
import { SocialFeed } from '@/components/SocialFeed';
import { GisWarRoom } from '@/components/GisWarRoom';
import { WalkieTalkieBroadcast } from '@/components/WalkieTalkieBroadcast';
import { PublicMediaShield } from '@/components/PublicMediaShield';
import { ElectionNightTally } from '@/components/ElectionNightTally';
import { VoterSlipDesk } from '@/components/VoterSlipDesk';
import { LegalDefenseCell } from '@/components/LegalDefenseCell';
import { DetentionRegistry } from '@/components/DetentionRegistry';
import { MartyrRegistry } from '@/components/MartyrRegistry';
import { SecurityAuditCenter } from '@/components/SecurityAuditCenter';
import { PartyOperationsControl } from '@/components/PartyOperationsControl';
import { AwamiLeagueHub } from '@/components/AwamiLeagueHub';
import { PublicServicesAdmin } from '@/components/PublicServicesAdmin';
import { RolePermissionManager } from '@/components/RolePermissionManager';
import { SystemSettings } from '@/components/SystemSettings';
import {
  supabaseGetCadres,
  supabaseInsertCadre,
  supabaseInsertDossier,
  supabaseUpdateCadre
} from '@/lib/supabase';
import { Shield } from 'lucide-react';

function DashboardInner() {
  const { user, isAuthenticated, isLoading, logout, supabaseConfig } = useAuth();
  const [activeTab, setActiveTab] = useState<WebTabType>('overview');
  const [showAuthGate, setShowAuthGate] = useState(false);
  const [viewPublicLanding, setViewPublicLanding] = useState(false);
  const [selectedDossierId, setSelectedDossierId] = useState<string | null>(null);
  const [themeMode, setThemeMode] = useState<'dark' | 'light'>('light');

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const saved = localStorage.getItem('kormi_web_theme_v1');
    const initial: 'dark' | 'light' = saved === 'dark' ? 'dark' : 'light';
    setThemeMode(initial);
    document.documentElement.classList.toggle('light-theme', initial === 'light');
  }, []);

  const handleToggleTheme = () => {
    setThemeMode((prev) => {
      const next: 'dark' | 'light' = prev === 'dark' ? 'light' : 'dark';
      if (typeof window !== 'undefined') {
        localStorage.setItem('kormi_web_theme_v1', next);
        document.documentElement.classList.toggle('light-theme', next === 'light');
      }
      return next;
    });
  };

  // Live telemetry state
  const [kpis, setKpis] = useState(dbStore.getKPIs());
  const [cadres, setCadres] = useState(dbStore.getUsers());
  const [dossiers, setDossiers] = useState(dbStore.getDossiers());
  const [divisions, setDivisions] = useState(dbStore.getDivisions());
  const [districts, setDistricts] = useState(dbStore.districts);
  const [fieldTasks, setFieldTasks] = useState(dbStore.fieldTasks);
  const [posts, setPosts] = useState<SocialPost[]>(dbStore.posts);

  // Facebook-style Bell Notifications + Messenger Inbox + Mini-Chat Popup state
  const [notifications, setNotifications] = useState<AppNotificationItem[]>([]);
  const [unreadNotiCount, setUnreadNotiCount] = useState(0);
  const [inboxConversations, setInboxConversations] = useState<MessageConversationSummary[]>([]);
  const [unreadMsgCount, setUnreadMsgCount] = useState(0);
  const [teamMessages, setTeamMessages] = useState<TeamMessage[]>([]);
  const [miniChatPeerId, setMiniChatPeerId] = useState<string | null>(null);
  const [messengerTargetId, setMessengerTargetId] = useState<string | null>(null);
  const [liveToast, setLiveToast] = useState<AppNotificationItem | null>(null);
  const seenNotiIdsRef = React.useRef<Set<string>>(new Set());
  const firstNotiLoadRef = React.useRef(true);

  const loadNotificationsAndInbox = React.useCallback(async (uid: string) => {
    try {
      const [notiRes, inboxRes, allMsgs] = await Promise.all([
        api.getNotifications(uid),
        api.getMessageInbox(uid),
        api.getTeamMessages()
      ]);
      setNotifications(notiRes.items);
      setUnreadNotiCount(notiRes.unreadCount);
      setInboxConversations(inboxRes.conversations);
      setUnreadMsgCount(inboxRes.total_unread);
      setTeamMessages(allMsgs);

      // Show a Facebook-style live toast popup for brand-new unread notifications
      if (firstNotiLoadRef.current) {
        notiRes.items.forEach((n) => seenNotiIdsRef.current.add(n.id));
        firstNotiLoadRef.current = false;
      } else {
        const brandNew = notiRes.items.find(
          (n) => !n.is_read && !seenNotiIdsRef.current.has(n.id)
        );
        notiRes.items.forEach((n) => seenNotiIdsRef.current.add(n.id));
        if (brandNew) {
          setLiveToast(brandNew);
          setTimeout(() => {
            setLiveToast((prev) => (prev?.id === brandNew.id ? null : prev));
          }, 5000);
        }
      }
    } catch {
      // ignore poll errors
    }
  }, []);

  useEffect(() => {
    if (!user?.id) return;
    firstNotiLoadRef.current = true;
    seenNotiIdsRef.current = new Set();
    loadNotificationsAndInbox(user.id);
    const t = setInterval(() => loadNotificationsAndInbox(user.id), 5000);
    return () => clearInterval(t);
  }, [user?.id, loadNotificationsAndInbox]);

  // On mount, fetch live data from API
  useEffect(() => {
    async function loadLiveData() {
      try {
        const [liveKpis, liveCadres, liveDossiers, liveDivs, liveDistricts, liveTasks, livePosts] =
          await Promise.all([
            api.getKPIs(),
            api.getCadres(),
            api.getDossiers(),
            api.getDivisions(),
            api.getDistricts(),
            api.getFieldTasks(),
            api.getPosts()
          ]);
        if (liveKpis) setKpis(liveKpis);

        // Merge Backend API cadres + Supabase Cloud cadres so mobile signups appear live!
        const sbCadres = await supabaseGetCadres();
        const combinedMap = new Map<string, CadreUser>();
        (liveCadres || []).forEach((c) => combinedMap.set(c.id, c));
        (sbCadres || []).forEach((c) => {
          if (!combinedMap.has(c.id)) combinedMap.set(c.id, c);
        });
        if (combinedMap.size > 0) setCadres(Array.from(combinedMap.values()));

        // Merge live dossiers with locally persisted custom complaints
        let mergedDossiers = liveDossiers?.length ? liveDossiers : dbStore.getDossiers();
        if (typeof window !== 'undefined') {
          const savedRaw = localStorage.getItem('kormi_custom_dossiers_v1');
          if (savedRaw) {
            try {
              const savedCustom = JSON.parse(savedRaw) as AdverseDossier[];
              const existingIds = new Set(mergedDossiers.map((d) => d.id));
              const extra = savedCustom.filter((d) => !existingIds.has(d.id));
              if (extra.length > 0) mergedDossiers = [...extra, ...mergedDossiers];
            } catch {
              // ignore
            }
          }
        }
        setDossiers(mergedDossiers);

        if (liveDivs?.length) setDivisions(liveDivs);
        if (liveDistricts?.length) setDistricts(liveDistricts);
        if (liveTasks?.length) setFieldTasks(liveTasks);
        if (livePosts?.length) setPosts(livePosts);
      } catch (e) {
        // Fallback already handled
      }
    }
    loadLiveData();

    // Auto-poll every 6 seconds so KPIs, Division counts, registrations, pending approvals & complaints show up live!
    const pollTimer = setInterval(async () => {
      try {
        const [liveKpis, liveDivs, liveCadres, sbCadres, liveDossiers] = await Promise.all([
          api.getKPIs(),
          api.getDivisions(),
          api.getCadres(),
          supabaseGetCadres(),
          api.getDossiers()
        ]);
        if (liveKpis) setKpis(liveKpis);
        if (liveDivs?.length) setDivisions(liveDivs);
        const combinedMap = new Map<string, CadreUser>();
        (liveCadres || []).forEach((c) => combinedMap.set(c.id, c));
        (sbCadres || []).forEach((c) => {
          if (!combinedMap.has(c.id)) combinedMap.set(c.id, c);
        });
        if (combinedMap.size > 0) setCadres(Array.from(combinedMap.values()));

        if (liveDossiers && liveDossiers.length > 0) {
          setDossiers((prev) => {
            const existingIds = new Set(liveDossiers.map((d) => d.id));
            const localOnly = prev.filter((d) => !existingIds.has(d.id) && d.id.startsWith('dos-local-'));
            return [...localOnly, ...liveDossiers];
          });
        }
      } catch {
        // ignore poll error
      }
    }, 6000);

    return () => clearInterval(pollTimer);
  }, []);

  // 1. Loading State
  if (isLoading) {
    return (
      <div className="min-h-screen bg-obsidian-950 flex flex-col items-center justify-center text-slate-200">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src="/al-logo.png"
          alt="বাংলাদেশ আওয়ামী লীগ"
          className="w-16 h-16 rounded-full bg-white p-1 ring-4 ring-emerald-600/60 shadow-xl shadow-emerald-600/30 animate-pulse mb-4 object-contain"
        />
        <p className="text-sm font-bold text-white flex items-center gap-2">
          <Shield className="w-4 h-4 text-emerald-400 animate-spin" />
          <span>কর্মীশক্তি ওএস এনক্রিপশন ও সেশন যাচাই হচ্ছে...</span>
        </p>
      </div>
    );
  }

  // 2. Unauthenticated State -> Show Animated Public Landing Page or Login Gate
  if (!isAuthenticated || !user) {
    if (showAuthGate) {
      return <AuthScreen onBack={() => setShowAuthGate(false)} />;
    }
    return <PublicLandingPage onOpenLogin={() => setShowAuthGate(true)} />;
  }

  if (isAuthenticated && user && viewPublicLanding) {
    return (
      <PublicLandingPage
        isAuthenticated
        onBackToDashboard={() => setViewPublicLanding(false)}
        onOpenLogin={() => setViewPublicLanding(false)}
      />
    );
  }

  // 3. Authenticated State -> Load Command Center for Logged-In Cadre
  const handleRefresh = async () => {
    try {
      const [liveKpis, liveCadres, liveDossiers, livePosts] = await Promise.all([
        api.getKPIs(),
        api.getCadres(),
        api.getDossiers(),
        api.getPosts()
      ]);
      setKpis(liveKpis);
      setCadres([...liveCadres]);
      setDossiers([...liveDossiers]);
      setPosts([...livePosts]);
    } catch (e) {
      setKpis(dbStore.getKPIs());
      setCadres([...dbStore.getUsers()]);
      setDossiers([...dbStore.getDossiers()]);
      setPosts([...dbStore.posts]);
    }
  };

  const handleAddCadre = async (newCadreData: Omit<CadreUser, 'id' | 'qr_code_token' | 'joined_at'>) => {
    const apiCreated = await api.register({
      ...newCadreData,
      nid_number: newCadreData.nid_number || `199${Math.floor(1000000000 + Math.random() * 9000000000)}`
    });
    let finalCadre: CadreUser;
    if (apiCreated) {
      const approved = await api.approveOrRejectCadre(apiCreated.id, {
        status: 'APPROVED',
        approver_id: user.id,
        approver_name: user.full_name,
        approver_role: user.designation_bn || user.role,
        approver_unit: user.unit_name_bn || 'কেন্দ্রীয় অ্যাডমিনিস্ট্রেশন',
        approval_note: 'অ্যাডমিন ড্যাশবোর্ড থেকে সরাসরি নিবন্ধিত ও অনুমোদিত।'
      });
      finalCadre = approved || apiCreated;
    } else {
      finalCadre = {
        ...newCadreData,
        id: `user-${Date.now()}`,
        approval_status: 'APPROVED',
        approved_by_id: user.id,
        approved_by_name: user.full_name,
        approved_by_role: user.designation_bn || user.role,
        approved_by_unit: user.unit_name_bn || 'কেন্দ্রীয় অ্যাডমিনিস্ট্রেশন',
        approved_at: new Date().toISOString().replace('T', ' ').slice(0, 16),
        qr_code_token: `QR-KS-${Math.floor(10000 + Math.random() * 90000)}-REG`,
        joined_at: new Date().toISOString().split('T')[0]
      };
      dbStore.users.unshift(finalCadre);
    }
    await supabaseInsertCadre(finalCadre);
    setCadres((prev) => [finalCadre, ...prev.filter((c) => c.id !== finalCadre.id)]);
    setKpis((prev) => ({ ...prev, total_cadres: prev.total_cadres + 1 }));
  };

  const handleUpdateCadreStatus = async (id: string, updates: Partial<CadreUser>) => {
    await api.updateCadre(id, updates);
    setCadres((prev) => prev.map((c) => (c.id === id ? { ...c, ...updates } : c)));
  };

  const handleAssignSupervisor = async (cadreId: string, supervisorId: string) => {
    await handleUpdateCadreStatus(cadreId, { supervisor_id: supervisorId });
  };

  const handleApproveOrRejectCadre = async (
    cadreId: string,
    status: 'APPROVED' | 'REJECTED',
    note?: string
  ) => {
    const updated = await api.approveOrRejectCadre(cadreId, {
      status,
      approver_id: user.id,
      approver_name: user.full_name,
      approver_role: user.designation_bn || user.role,
      approver_unit: user.unit_name_bn || 'কেন্দ্রীয় অ্যাডমিনিস্ট্রেশন',
      approval_note: note
    });
    if (updated) {
      await supabaseUpdateCadre(cadreId, {
        approval_status: updated.approval_status,
        is_verified: updated.is_verified,
        is_active: updated.is_active,
        approved_by_id: updated.approved_by_id,
        approved_by_name: updated.approved_by_name,
        approved_by_role: updated.approved_by_role,
        approved_by_unit: updated.approved_by_unit,
        approved_at: updated.approved_at,
        approval_note: updated.approval_note
      });
      setCadres((prev) => prev.map((c) => (c.id === cadreId ? updated : c)));
    }
  };

  const handleCreateDossier = async (
    data: Omit<AdverseDossier, 'id' | 'case_number' | 'status' | 'created_at'>
  ) => {
    const created = await api.createDossier(data);
    await supabaseInsertDossier(created);

    setDossiers((prev) => {
      const next = [created, ...prev.filter((d) => d.id !== created.id)];
      if (typeof window !== 'undefined') {
        try {
          const existingCustom = JSON.parse(localStorage.getItem('kormi_custom_dossiers_v1') || '[]') as AdverseDossier[];
          localStorage.setItem('kormi_custom_dossiers_v1', JSON.stringify([created, ...existingCustom].slice(0, 30)));
        } catch {
          // quota ignore
        }
      }
      return next;
    });

    setKpis((prev) => ({
      ...prev,
      pending_dossiers: prev.pending_dossiers + 1,
      critical_red_alerts:
        created.severity === 'CRITICAL_EMERGENCY' ? prev.critical_red_alerts + 1 : prev.critical_red_alerts,
    }));
  };

  const handleUpdateDossierStatus = async (id: string, status: CaseStatus, notes?: string) => {
    await api.updateDossierStatus(id, status, notes);
    setDossiers((prev) =>
      prev.map((d) =>
        d.id === id ? { ...d, status, internal_notes: notes || d.internal_notes } : d
      )
    );
    setKpis({ ...dbStore.getKPIs() });
  };

  const handleNavigateToDossier = (dossierId: string) => {
    setSelectedDossierId(dossierId);
    setActiveTab('dossiers');
  };

  // Facebook-style Bell Notification Click -> Mark Read + Smart Route or Open Mini-Chat
  const handleNotificationClick = async (noti: AppNotificationItem) => {
    if (!noti.is_read) {
      setNotifications((prev) => prev.map((x) => (x.id === noti.id ? { ...x, is_read: true } : x)));
      setUnreadNotiCount((c) => Math.max(0, c - 1));
      await api.markNotificationRead(noti.id, user.id);
    }
    if (noti.category === 'MESSAGE' || noti.link_tab === 'comms') {
      const peerId = noti.link_id || noti.sender_id || 'GROUP_ALL';
      await handleOpenMiniChat(peerId);
      return;
    }
    if (noti.link_tab === 'detention') {
      setActiveTab('detention');
    } else if (noti.link_tab === 'security_audit') {
      setActiveTab('security_audit');
    } else if (noti.link_tab === 'cadres' || noti.category === 'APPROVAL') {
      setActiveTab('cadres');
    } else if (noti.link_tab === 'dossiers' || noti.category === 'EMERGENCY') {
      setActiveTab('dossiers');
    } else if (noti.link_tab === 'social_feed' || noti.category === 'POST_REACTION') {
      setActiveTab('feed');
    } else if (noti.link_tab === 'party_ops') {
      setActiveTab('partyops');
    } else if (
      noti.category === 'MISSION' ||
      noti.category === 'FACT_CHECK' ||
      noti.category === 'WELFARE'
    ) {
      setActiveTab('alhub');
    } else {
      setActiveTab('overview');
    }
  };

  const handleMarkAllNotisRead = async () => {
    setNotifications((prev) => prev.map((x) => ({ ...x, is_read: true })));
    setUnreadNotiCount(0);
    await api.markAllNotificationsRead(user.id);
  };

  const handleOpenMiniChat = async (peerId: string) => {
    setMiniChatPeerId(peerId);
    await api.markMessageThreadRead(user.id, peerId);
    await loadNotificationsAndInbox(user.id);
  };

  const handleSendMiniChatMessage = async (
    text: string,
    peerId: string,
    peerName: string,
    isBroadcast: boolean
  ) => {
    const created = await api.sendTeamMessage({
      sender_id: user.id,
      sender_name: user.full_name,
      sender_role: user.designation_bn || user.role,
      sender_avatar: user.avatar_url,
      receiver_id: peerId,
      receiver_name: peerName,
      is_broadcast: isBroadcast,
      text
    });
    setTeamMessages((prev) => [...prev, created]);
    await loadNotificationsAndInbox(user.id);
  };

  const pendingDossierCount = dossiers.filter(
    (d) => d.status === 'NEW' || d.status === 'UNDER_INVESTIGATION'
  ).length;

  const pendingApprovalCount = cadres.filter(
    (c) => c.approval_status === 'PENDING'
  ).length;

  return (
    <div className="min-h-screen flex flex-col bg-obsidian-950 text-slate-100 relative overflow-hidden">
      {/* Subtle Steganographic Anti-Leak Watermark bound to current user */}
      <div className="fixed inset-0 pointer-events-none z-50 opacity-[0.018] select-none flex flex-wrap gap-20 p-8 text-[11px] font-mono rotate-[-18deg] text-emerald-400">
        {Array.from({ length: 40 }).map((_, i) => (
          <div key={i} className="whitespace-nowrap">
            KORMISHAKTI-OS // {user.role} // {user.phone} // {user.full_name} // 2026-11-30
          </div>
        ))}
      </div>

      {/* Top Global Command Header — Facebook-Style Bell + Messenger */}
      <Header
        currentUser={user}
        cadres={cadres}
        onlineCount={kpis.online_cadres_count}
        criticalAlerts={kpis.critical_red_alerts}
        onRefresh={() => {
          handleRefresh();
          loadNotificationsAndInbox(user.id);
        }}
        onLogout={logout}
        isSupabaseSynced={supabaseConfig.isConfigured}
        notifications={notifications}
        unreadNotificationCount={unreadNotiCount}
        onNotificationClick={handleNotificationClick}
        onMarkAllNotificationsRead={handleMarkAllNotisRead}
        messageConversations={inboxConversations}
        unreadMessageCount={unreadMsgCount}
        onOpenChat={handleOpenMiniChat}
        onOpenFullMessenger={() => setActiveTab('teamcomms')}
        themeMode={themeMode}
        onToggleTheme={handleToggleTheme}
        onOpenLandingPage={() => setViewPublicLanding(true)}
      />

      {/* Main Command Workspace */}
      <div className="flex-1 flex overflow-hidden">
        {/* Left 8-Tab Navigation Sidebar */}
        <Sidebar
          activeTab={activeTab}
          onTabChange={(tab) => {
            setActiveTab(tab);
            if (tab !== 'dossiers') setSelectedDossierId(null);
          }}
          pendingDossierCount={pendingDossierCount}
          pendingApprovalCount={pendingApprovalCount}
          currentUser={user}
        />

        {/* Center / Right Content Panel */}
        <main className="flex-1 p-6 overflow-y-auto no-scrollbar">
          {activeTab === 'overview' && (
            <OverviewCockpit
              kpis={kpis}
              divisions={divisions}
              recentDossiers={dossiers}
              fieldTasks={fieldTasks}
              pendingApprovalCount={pendingApprovalCount}
              currentUser={user}
              onNavigateToDossier={handleNavigateToDossier}
              onNavigateToCadres={() => setActiveTab('cadres')}
              onNavigateTab={setActiveTab}
            />
          )}

          {activeTab === 'command_ops' && (
            <CommandOpsCenter currentUser={user} onNavigateTab={setActiveTab} />
          )}

          {activeTab === 'cadres' && (
            <CadreDirectory
              cadres={cadres}
              divisions={divisions}
              currentUser={user}
              onUpdateStatus={handleUpdateCadreStatus}
              onAddCadre={handleAddCadre}
              onApproveOrReject={handleApproveOrRejectCadre}
            />
          )}

          {activeTab === 'dossiers' && (
            <VigilanceKanban
              dossiers={dossiers}
              currentUser={user}
              divisions={divisions}
              districts={districts}
              selectedDossierId={selectedDossierId}
              onUpdateStatus={handleUpdateDossierStatus}
              onCreateDossier={handleCreateDossier}
            />
          )}

          {activeTab === 'teamcomms' && (
            <TeamCommandComms
              currentUser={user}
              cadres={cadres}
              initialTargetId={messengerTargetId}
              onAddCadre={handleAddCadre}
              onAssignSupervisor={handleAssignSupervisor}
              onMessagesRead={() => loadNotificationsAndInbox(user.id)}
            />
          )}

          {activeTab === 'feed' && (
            <SocialFeed
              currentUser={user}
              posts={posts}
              onRefreshPosts={handleRefresh}
            />
          )}

          {activeTab === 'gismap' && (
            <GisWarRoom districts={districts} divisions={divisions} />
          )}

          {activeTab === 'radio' && (
            <WalkieTalkieBroadcast
              currentUser={user}
              onlineCount={kpis.online_cadres_count}
            />
          )}

          {activeTab === 'media' && <PublicMediaShield />}

          {activeTab === 'tally' && (
            <ElectionNightTally currentUser={user} />
          )}

          {activeTab === 'voters' && (
            <VoterSlipDesk currentUser={user} />
          )}

          {activeTab === 'detention' && (
            <DetentionRegistry currentUser={user} />
          )}

          {activeTab === 'martyrs' && (
            <MartyrRegistry currentUser={user} />
          )}

          {activeTab === 'legal' && (
            <LegalDefenseCell currentUser={user} />
          )}

          {activeTab === 'security_audit' && (
            <SecurityAuditCenter currentUser={user} cadres={cadres} />
          )}

          {activeTab === 'partyops' && (
            <PartyOperationsControl currentUser={user} cadres={cadres} />
          )}

          {activeTab === 'alhub' && (
            <AwamiLeagueHub currentUser={user} cadres={cadres} />
          )}

          {activeTab === 'public_services' && (
            <PublicServicesAdmin currentUser={user} />
          )}

          {activeTab === 'permissions' && <RolePermissionManager />}

          {activeTab === 'settings' && <SystemSettings />}
        </main>
      </div>

      {/* Facebook-Style Floating Mini-Chat Window (Bottom-Right) */}
      {miniChatPeerId && (
        <MiniChatPopup
          currentUser={user}
          peerId={miniChatPeerId}
          peerUser={
            miniChatPeerId === 'GROUP_ALL'
              ? null
              : cadres.find((c) => c.id === miniChatPeerId) || null
          }
          messages={teamMessages}
          onSendMessage={handleSendMiniChatMessage}
          onClose={() => setMiniChatPeerId(null)}
          onExpandFullMessenger={(peerId) => {
            setMiniChatPeerId(null);
            setMessengerTargetId(peerId);
            setActiveTab('teamcomms');
          }}
        />
      )}

      {/* Facebook-Style Live Notification Toast (Bottom-Left) */}
      {liveToast && (
        <div
          onClick={() => {
            const target = liveToast;
            setLiveToast(null);
            handleNotificationClick(target);
          }}
          className="fixed bottom-5 left-5 z-50 w-[330px] max-w-[90vw] bg-slate-900/95 border border-emerald-500/50 rounded-2xl p-3.5 shadow-2xl shadow-black/70 flex items-start gap-3 cursor-pointer hover:bg-slate-800/95 transition-all backdrop-blur-xl"
        >
          <div className="w-10 h-10 rounded-full bg-emerald-600/25 border border-emerald-500/40 flex items-center justify-center text-lg shrink-0">
            {liveToast.category === 'MESSAGE' ? '💬' : '🔔'}
          </div>
          <div className="flex-1 min-w-0">
            <div className="text-[10px] font-black text-emerald-400 uppercase tracking-wide">
              নতুন নোটিফিকেশন • এখনই
            </div>
            <div className="text-xs font-extrabold text-white mt-0.5 line-clamp-1">
              {liveToast.title_bn}
            </div>
            <div className="text-[11px] text-slate-300 mt-0.5 line-clamp-2">
              {liveToast.body_bn}
            </div>
          </div>
          <button
            onClick={(e) => {
              e.stopPropagation();
              setLiveToast(null);
            }}
            className="text-slate-400 hover:text-white text-xs font-bold px-1"
          >
            ✕
          </button>
        </div>
      )}
    </div>
  );
}

export default function WebCommandDashboard() {
  return (
    <AuthProvider>
      <DashboardInner />
    </AuthProvider>
  );
}
