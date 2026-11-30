'use client';

export const dynamic = 'force-dynamic';

import React, { useState, useEffect } from 'react';
import { dbStore } from '@kormi/database';
import { CadreUser, AdverseDossier, CaseStatus } from '@kormi/shared-types';
import { api } from '@/lib/api';
import { Header } from '@/components/Header';
import { Sidebar, WebTabType } from '@/components/Sidebar';
import { OverviewCockpit } from '@/components/OverviewCockpit';
import { CadreDirectory } from '@/components/CadreDirectory';
import { VigilanceKanban } from '@/components/VigilanceKanban';
import { GisWarRoom } from '@/components/GisWarRoom';
import { PublicMediaShield } from '@/components/PublicMediaShield';
import { SystemSettings } from '@/components/SystemSettings';

export default function WebCommandDashboard() {
  const [activeTab, setActiveTab] = useState<WebTabType>('overview');
  const [selectedDossierId, setSelectedDossierId] = useState<string | null>(null);

  // Live state from store & API
  const [kpis, setKpis] = useState(dbStore.getKPIs());
  const [cadres, setCadres] = useState(dbStore.getUsers());
  const [dossiers, setDossiers] = useState(dbStore.getDossiers());
  const [divisions, setDivisions] = useState(dbStore.getDivisions());
  const [districts, setDistricts] = useState(dbStore.districts);
  const [fieldTasks, setFieldTasks] = useState(dbStore.fieldTasks);

  // On mount, fetch live data from API
  useEffect(() => {
    async function loadLiveData() {
      try {
        const [liveKpis, liveCadres, liveDossiers, liveDivs, liveDistricts, liveTasks] = await Promise.all([
          api.getKPIs(),
          api.getCadres(),
          api.getDossiers(),
          api.getDivisions(),
          api.getDistricts(),
          api.getFieldTasks()
        ]);
        if (liveKpis) setKpis(liveKpis);
        if (liveCadres?.length) setCadres(liveCadres);
        if (liveDossiers?.length) setDossiers(liveDossiers);
        if (liveDivs?.length) setDivisions(liveDivs);
        if (liveDistricts?.length) setDistricts(liveDistricts);
        if (liveTasks?.length) setFieldTasks(liveTasks);
      } catch (e) {
        // Fallback already handled
      }
    }
    loadLiveData();
  }, []);

  // Current logged in High Command leader
  const currentUser: CadreUser = cadres[0] || {
    id: 'user-001',
    full_name: 'মির্জা ফখরুল ইসলাম',
    phone: '01711000001',
    role: 'HIGH_COMMAND_CENTRAL',
    designation_bn: 'মহাসচিব ও কেন্দ্রীয় কোঅর্ডিনেটর',
    unit_id: 'div-dhaka',
    unit_name_bn: 'কেন্দ্রীয় হাই-কমান্ড • ঢাকা',
    is_verified: true,
    is_active: true,
    loyalty_points: 980
  };

  const handleRefresh = async () => {
    try {
      const [liveKpis, liveCadres, liveDossiers] = await Promise.all([
        api.getKPIs(),
        api.getCadres(),
        api.getDossiers()
      ]);
      setKpis(liveKpis);
      setCadres([...liveCadres]);
      setDossiers([...liveDossiers]);
    } catch (e) {
      setKpis(dbStore.getKPIs());
      setCadres([...dbStore.getUsers()]);
      setDossiers([...dbStore.getDossiers()]);
    }
  };

  const handleAddCadre = (newCadreData: Omit<CadreUser, 'id' | 'qr_code_token' | 'joined_at'>) => {
    const newCadre: CadreUser = {
      ...newCadreData,
      id: `user-${Date.now()}`,
      qr_code_token: `QR-KS-${Math.floor(10000 + Math.random() * 90000)}-REG`,
      joined_at: new Date().toISOString().split('T')[0]
    };
    dbStore.users.unshift(newCadre);
    setCadres([newCadre, ...cadres]);
    setKpis((prev) => ({ ...prev, total_cadres: prev.total_cadres + 1 }));
  };

  const handleUpdateCadreStatus = async (id: string, updates: Partial<CadreUser>) => {
    await api.updateCadre(id, updates);
    setCadres([...dbStore.getUsers()]);
  };

  const handleUpdateDossierStatus = async (id: string, status: CaseStatus, notes?: string) => {
    await api.updateDossierStatus(id, status, notes);
    setDossiers([...dbStore.getDossiers()]);
    setKpis({ ...dbStore.getKPIs() });
  };

  const handleNavigateToDossier = (dossierId: string) => {
    setSelectedDossierId(dossierId);
    setActiveTab('dossiers');
  };

  const pendingDossierCount = dossiers.filter(
    (d) => d.status === 'NEW' || d.status === 'UNDER_INVESTIGATION'
  ).length;

  return (
    <div className="min-h-screen flex flex-col bg-obsidian-950 text-slate-100 relative overflow-hidden">
      {/* Subtle Steganographic Anti-Leak Background Watermark */}
      <div className="fixed inset-0 pointer-events-none z-50 opacity-[0.018] select-none flex flex-wrap gap-20 p-8 text-[11px] font-mono rotate-[-18deg] text-emerald-400">
        {Array.from({ length: 40 }).map((_, i) => (
          <div key={i} className="whitespace-nowrap">
            KORMISHAKTI-OS // HIGH_COMMAND // {currentUser.phone} // 2026-11-30
          </div>
        ))}
      </div>

      {/* Top Global Command Header */}
      <Header
        currentUser={currentUser}
        onlineCount={kpis.online_cadres_count}
        criticalAlerts={kpis.critical_red_alerts}
        onRefresh={handleRefresh}
      />

      {/* Main Command Workspace */}
      <div className="flex-1 flex overflow-hidden">
        {/* Left 6-Tab Navigation Sidebar */}
        <Sidebar
          activeTab={activeTab}
          onTabChange={(tab) => {
            setActiveTab(tab);
            if (tab !== 'dossiers') setSelectedDossierId(null);
          }}
          pendingDossierCount={pendingDossierCount}
        />

        {/* Center / Right Content Panel */}
        <main className="flex-1 p-6 overflow-y-auto no-scrollbar">
          {activeTab === 'overview' && (
            <OverviewCockpit
              kpis={kpis}
              divisions={divisions}
              recentDossiers={dossiers.slice(0, 3)}
              fieldTasks={fieldTasks}
              onNavigateToDossier={handleNavigateToDossier}
              onNavigateToCadres={() => setActiveTab('cadres')}
            />
          )}

          {activeTab === 'cadres' && (
            <CadreDirectory
              cadres={cadres}
              divisions={divisions}
              onUpdateStatus={handleUpdateCadreStatus}
              onAddCadre={handleAddCadre}
            />
          )}

          {activeTab === 'dossiers' && (
            <VigilanceKanban
              dossiers={dossiers}
              selectedDossierId={selectedDossierId}
              onUpdateStatus={handleUpdateDossierStatus}
            />
          )}

          {activeTab === 'gismap' && (
            <GisWarRoom districts={districts} divisions={divisions} />
          )}

          {activeTab === 'media' && <PublicMediaShield />}

          {activeTab === 'settings' && <SystemSettings />}
        </main>
      </div>
    </div>
  );
}
