import { ArrowLeft } from 'lucide-react';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { Avatar } from './components/Avatar';
import { CalendarAndChat } from './components/CalendarAndChat';
import { CelebrationBurst } from './components/CelebrationBurst';
import { CursorEffects } from './components/CursorEffects';
import { EmployerDashboard } from './components/EmployerDashboard';
import { HeroOverview } from './components/HeroOverview';
import { JobmateLogo } from './components/JobmateLogo';
import { JointApplicationBuilder } from './components/JointApplicationBuilder';
import { Navbar } from './components/Navbar';
import { PartnerFinder } from './components/PartnerFinder';
import { ProfileModal } from './components/ProfileModal';
import { VacanciesBoard } from './components/VacanciesBoard';
import {
  SEED_APPLICATIONS,
  SEED_CALENDAR_SHIFTS,
  SEED_CANDIDATES,
  SEED_CHAT_MESSAGES,
  SEED_VACANCIES,
} from './data/seedData';
import {
  ActiveUserMode,
  ApplicationStatus,
  CalendarShift,
  CandidateProfile,
  ChatMessage,
  DayOfWeek,
  JointApplication,
  Vacancy,
  WORK_WEEK_DAYS,
  WorkspaceTab,
} from './types/jobmate';
import { rankPartnerMatches } from './utils/matching';
import {
  deriveUserModeForTab,
  popTabHistory,
  pushTabHistory,
  shouldHandleBackspaceNavigation,
} from './utils/navigation';

const STORAGE_KEY = 'jobmate_workspace_v1';

interface PersistedWorkspace {
  currentSeeker: CandidateProfile;
  candidates: CandidateProfile[];
  vacancies: Vacancy[];
  applications: JointApplication[];
  selectedPartnerId: string | null;
  messages: ChatMessage[];
  shifts: CalendarShift[];
}

function loadInitialState(): PersistedWorkspace {
  const defaultSeeker = SEED_CANDIDATES[0];
  const fallback: PersistedWorkspace = {
    currentSeeker: defaultSeeker,
    candidates: SEED_CANDIDATES,
    vacancies: SEED_VACANCIES,
    applications: SEED_APPLICATIONS,
    selectedPartnerId: SEED_CANDIDATES[1].id,
    messages: SEED_CHAT_MESSAGES,
    shifts: SEED_CALENDAR_SHIFTS,
  };

  if (typeof window === 'undefined') return fallback;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw) as Partial<PersistedWorkspace>;
    if (!parsed.currentSeeker || !Array.isArray(parsed.vacancies)) {
      return fallback;
    }
    const parsedCandidates = (parsed.candidates ?? SEED_CANDIDATES).map((c) => {
      if (c.avatarUrl) return c;
      const seeded = SEED_CANDIDATES.find((s) => s.id === c.id);
      return seeded?.avatarUrl ? { ...c, avatarUrl: seeded.avatarUrl } : c;
    });
    const existingCandIds = new Set(parsedCandidates.map((c) => c.id));
    const hydratedCandidates = [
      ...parsedCandidates,
      ...SEED_CANDIDATES.filter((s) => !existingCandIds.has(s.id)),
    ];
    const existingVacIds = new Set(parsed.vacancies.map((v) => v.id));
    const hydratedVacancies = [
      ...parsed.vacancies,
      ...SEED_VACANCIES.filter((v) => !existingVacIds.has(v.id)),
    ];
    const hydratedSeeker =
      parsed.currentSeeker.avatarUrl
        ? parsed.currentSeeker
        : {
            ...parsed.currentSeeker,
            avatarUrl: SEED_CANDIDATES.find((s) => s.id === parsed.currentSeeker?.id)?.avatarUrl,
          };
    return {
      currentSeeker: hydratedSeeker,
      candidates: hydratedCandidates,
      vacancies: hydratedVacancies,
      applications: parsed.applications ?? SEED_APPLICATIONS,
      selectedPartnerId:
        parsed.selectedPartnerId !== undefined
          ? parsed.selectedPartnerId
          : SEED_CANDIDATES[1].id,
      messages: parsed.messages ?? SEED_CHAT_MESSAGES,
      shifts: parsed.shifts ?? SEED_CALENDAR_SHIFTS,
    };
  } catch {
    return fallback;
  }
}

export default function App() {
  const [initial] = useState<PersistedWorkspace>(() => loadInitialState());
  const [currentSeeker, setCurrentSeeker] = useState<CandidateProfile>(
    initial.currentSeeker
  );
  const [candidates, setCandidates] = useState<CandidateProfile[]>(
    initial.candidates
  );
  const [vacancies, setVacancies] = useState<Vacancy[]>(initial.vacancies);
  const [applications, setApplications] = useState<JointApplication[]>(
    initial.applications
  );
  const [selectedPartnerId, setSelectedPartnerId] = useState<string | null>(
    initial.selectedPartnerId
  );
  const [messages, setMessages] = useState<ChatMessage[]>(initial.messages);
  const [shifts, setShifts] = useState<CalendarShift[]>(initial.shifts);

  const [initialTab] = useState<WorkspaceTab>(() => {
    if (typeof window === 'undefined') return 'overview';
    const params = new URLSearchParams(window.location.search);
    if (params.get('autostart') === '1') return 'partners';
    const tabParam = params.get('tab') as WorkspaceTab | null;
    if (
      tabParam &&
      ['overview', 'partners', 'vacancies', 'joint-resume', 'calendar-chat', 'employer'].includes(
        tabParam
      )
    ) {
      return tabParam;
    }
    return 'overview';
  });

  const [activeTab, setActiveTab] = useState<WorkspaceTab>(initialTab);
  const [tabHistory, setTabHistory] = useState<WorkspaceTab[]>(() =>
    initialTab === 'overview' ? ['overview'] : ['overview', initialTab]
  );

  const [userMode, setUserMode] = useState<ActiveUserMode>(() =>
    deriveUserModeForTab(initialTab, 'seeker')
  );
  const [selectedVacancyId, setSelectedVacancyId] = useState<string | null>(
    initial.vacancies[0]?.id ?? null
  );
  const [profileModalOpen, setProfileModalOpen] = useState(false);
  const [celebrationKey, setCelebrationKey] = useState(0);

  const triggerCelebration = () => {
    setCelebrationKey((prev) => prev + 1);
  };

  useEffect(() => {
    try {
      const payload: PersistedWorkspace = {
        currentSeeker,
        candidates,
        vacancies,
        applications,
        selectedPartnerId,
        messages,
        shifts,
      };
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
    } catch {
      // Ignore storage quota errors gracefully
    }
  }, [
    currentSeeker,
    candidates,
    vacancies,
    applications,
    selectedPartnerId,
    messages,
    shifts,
  ]);

  const activePartner = useMemo(
    () => candidates.find((c) => c.id === selectedPartnerId) ?? null,
    [candidates, selectedPartnerId]
  );

  const compatiblePartnersCount = useMemo(
    () =>
      rankPartnerMatches(currentSeeker, candidates, { minScore: 60 }).length,
    [currentSeeker, candidates]
  );

  const syncUrlTab = useCallback((tab: WorkspaceTab) => {
    if (typeof window === 'undefined') return;
    const url = new URL(window.location.href);
    url.searchParams.delete('autostart');
    if (tab === 'overview') {
      url.searchParams.delete('tab');
    } else {
      url.searchParams.set('tab', tab);
    }
    window.history.pushState({ tab }, '', url.toString());
  }, []);

  const handleSelectTab = useCallback(
    (tab: WorkspaceTab) => {
      setActiveTab(tab);
      setTabHistory((prev) => pushTabHistory(prev, tab));
      setUserMode((prev) => deriveUserModeForTab(tab, prev));
      syncUrlTab(tab);
    },
    [syncUrlTab]
  );

  const handleGoBack = useCallback(() => {
    setTabHistory((prev) => {
      const { nextTab, nextHistory } = popTabHistory(prev);
      setActiveTab(nextTab);
      setUserMode((mode) => deriveUserModeForTab(nextTab, mode));
      syncUrlTab(nextTab);
      return nextHistory;
    });
  }, [syncUrlTab]);

  const canShowBackButton = activeTab !== 'overview' || tabHistory.length > 1;

  useEffect(() => {
    if (typeof window === 'undefined') return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Backspace') {
        if (!canShowBackButton) return;
        const hasModifier = e.altKey || e.ctrlKey || e.metaKey;
        if (!shouldHandleBackspaceNavigation(e.target as HTMLElement | null, profileModalOpen, hasModifier)) {
          return;
        }
        e.preventDefault();
        handleGoBack();
      } else if (e.altKey && e.key === 'ArrowLeft') {
        if (!canShowBackButton || profileModalOpen) return;
        e.preventDefault();
        handleGoBack();
      }
    };

    const handlePopState = () => {
      const params = new URLSearchParams(window.location.search);
      const tabParam = (params.get('tab') as WorkspaceTab | null) ?? 'overview';
      const validTabs: WorkspaceTab[] = [
        'overview',
        'partners',
        'vacancies',
        'joint-resume',
        'calendar-chat',
        'employer',
      ];
      const nextTab = validTabs.includes(tabParam) ? tabParam : 'overview';
      setActiveTab(nextTab);
      setUserMode((prev) => deriveUserModeForTab(nextTab, prev));
      setTabHistory((prev) => {
        if (prev.length > 1 && prev[prev.length - 2] === nextTab) {
          return prev.slice(0, -1);
        }
        return pushTabHistory(prev, nextTab);
      });
    };

    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('popstate', handlePopState);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('popstate', handlePopState);
    };
  }, [canShowBackButton, handleGoBack, profileModalOpen]);

  const handleToggleSeekerDay = (day: DayOfWeek) => {
    setCurrentSeeker((prev) => {
      const exists = prev.preferredDays.includes(day);
      const nextDays = exists
        ? prev.preferredDays.filter((d) => d !== day)
        : WORK_WEEK_DAYS.filter(
            (d) => prev.preferredDays.includes(d) || d === day
          );
      return {
        ...prev,
        preferredDays: nextDays.length > 0 ? nextDays : [day],
      };
    });
  };

  const handleSaveProfile = (updated: CandidateProfile) => {
    setCurrentSeeker(updated);
    setCandidates((prev) =>
      prev.map((c) => (c.id === updated.id ? updated : c))
    );
  };

  const syncCalendarForPartner = (partner: CandidateProfile) => {
    setShifts((prev) =>
      WORK_WEEK_DAYS.map((day) => {
        const existing = prev.find((s) => s.day === day);
        const isSeeker = currentSeeker.preferredDays.includes(day);
        const assignee = isSeeker ? currentSeeker : partner;
        return {
          day,
          assignedCandidateId: assignee.id,
          assignedCandidateName: assignee.name,
          hours: assignee.preferredHours,
          handoverNote: isSeeker
            ? `${currentSeeker.name.split(' ')[0]} primary shift coverage`
            : `${partner.name.split(' ')[0]} shift coverage & end-of-day log`,
          reminderEnabled: existing?.reminderEnabled ?? false,
          reminderLeadMinutes: existing?.reminderLeadMinutes ?? 15,
        };
      })
    );
  };

  const handleSelectPartner = (partnerId: string) => {
    setSelectedPartnerId(partnerId);
    const partner = candidates.find((c) => c.id === partnerId);
    if (partner) {
      syncCalendarForPartner(partner);
    }
  };

  const handleClearPartner = () => {
    setSelectedPartnerId(null);
  };

  const handleOpenChatWithPartner = (partnerId: string) => {
    setSelectedPartnerId(partnerId);
    const partner = candidates.find((c) => c.id === partnerId);
    if (partner) {
      syncCalendarForPartner(partner);
    }
    handleSelectTab('calendar-chat');
  };

  const handleOpenJointResume = (partnerId: string) => {
    setSelectedPartnerId(partnerId);
    const partner = candidates.find((c) => c.id === partnerId);
    if (partner) {
      syncCalendarForPartner(partner);
    }
    handleSelectTab('joint-resume');
  };

  const handleApplyAsPair = (vacancy: Vacancy) => {
    setSelectedVacancyId(vacancy.id);
    handleSelectTab('joint-resume');
  };

  const handleSubmitApplication = (app: JointApplication) => {
    setApplications((prev) => [app, ...prev]);
  };

  const handleCancelApplication = (appId: string) => {
    setApplications((prev) =>
      prev.map((app) => (app.id === appId ? { ...app, status: 'Cancelled' } : app))
    );
  };

  const handlePublishVacancy = (vacancy: Vacancy) => {
    setVacancies((prev) => [vacancy, ...prev]);
  };

  const handleUpdateApplicationStatus = (
    appId: string,
    status: ApplicationStatus
  ) => {
    setApplications((prev) =>
      prev.map((app) => (app.id === appId ? { ...app, status } : app))
    );
  };

  const handleUpdateShiftNote = (day: DayOfWeek, note: string) => {
    setShifts((prev) =>
      prev.map((s) => (s.day === day ? { ...s, handoverNote: note } : s))
    );
  };

  const handleSwapShiftDay = (day: DayOfWeek) => {
    if (!activePartner) return;
    setShifts((prev) =>
      prev.map((s) => {
        if (s.day !== day) return s;
        const nextIsSeeker = s.assignedCandidateId !== currentSeeker.id;
        const assignee = nextIsSeeker ? currentSeeker : activePartner;
        return {
          ...s,
          assignedCandidateId: assignee.id,
          assignedCandidateName: assignee.name,
        };
      })
    );
  };

  const handleToggleShiftReminder = (
    day: DayOfWeek,
    enabled: boolean,
    leadMinutes = 15
  ) => {
    setShifts((prev) =>
      prev.map((s) =>
        s.day === day
          ? {
              ...s,
              reminderEnabled: enabled,
              reminderLeadMinutes: leadMinutes,
            }
          : s
      )
    );
  };

  const handleSendMessage = (text: string) => {
    if (!activePartner) return;
    const pairKey = [currentSeeker.id, activePartner.id].sort().join('::');
    const newMsg: ChatMessage = {
      id: `msg-${Date.now()}`,
      pairKey,
      senderId: currentSeeker.id,
      senderName: currentSeeker.name,
      text,
      sentAt: new Date().toLocaleTimeString([], {
        hour: '2-digit',
        minute: '2-digit',
      }),
    };
    setMessages((prev) => [...prev, newMsg]);
  };

  const handleReplacePartner = (newPartnerId: string) => {
    const newPartner = candidates.find((c) => c.id === newPartnerId);
    if (!newPartner) return;
    setSelectedPartnerId(newPartnerId);
    syncCalendarForPartner(newPartner);
    triggerCelebration();
    const pairKey = [currentSeeker.id, newPartnerId].sort().join('::');
    setMessages((prev) => [
      ...prev,
      {
        id: `msg-rep-${Date.now()}`,
        pairKey,
        senderId: currentSeeker.id,
        senderName: currentSeeker.name,
        text: `Hi ${newPartner.name.split(' ')[0]}, I selected you as my replacement partner for ${newPartner.preferredDays.join(', ')} shifts.`,
        sentAt: 'Just now',
      },
    ]);
  };

  const primaryActionLabel =
    activeTab === 'employer' || userMode === 'employer'
      ? 'Post Shared Job'
      : 'Edit Profile';

  const handleNavbarPrimaryAction = () => {
    if (activeTab === 'employer' || userMode === 'employer') {
      setActiveTab('employer');
      setUserMode('employer');
      window.setTimeout(() => {
        const input = document.getElementById('emp-title');
        input?.focus();
        input?.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }, 50);
    } else {
      setProfileModalOpen(true);
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-gradient-to-br from-amber-50/60 via-white to-sky-50/70 text-slate-900">
      <Navbar
        activeTab={activeTab}
        onSelectTab={handleSelectTab}
        onPrimaryAction={handleNavbarPrimaryAction}
        primaryActionLabel={primaryActionLabel}
      />

      {/* Contextual Workspace Strip (below header, per Top Bar Contract) */}
      <div className="bg-gradient-to-r from-indigo-50/90 via-white to-emerald-50/90 border-b border-indigo-100">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-2.5 flex flex-wrap items-center justify-between gap-3 text-xs">
          <div className="flex flex-wrap items-center gap-2.5 text-slate-700">
            {canShowBackButton && (
              <>
                <button
                  type="button"
                  onClick={handleGoBack}
                  aria-label="Go back"
                  title="Go back (Backspace)"
                  className="inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-semibold text-indigo-800 bg-white border border-indigo-200 hover:bg-indigo-50 rounded-md transition-colors whitespace-nowrap shrink-0"
                >
                  <ArrowLeft className="w-3.5 h-3.5" />
                  <span>Back</span>
                </button>
                <span aria-hidden="true" className="text-indigo-200">|</span>
              </>
            )}
            <Avatar name={currentSeeker.name} src={currentSeeker.avatarUrl} size="xs" />
            <span className="font-semibold text-indigo-950">{currentSeeker.name}</span>
            <span aria-hidden="true" className="text-indigo-300">·</span>
            <span>{currentSeeker.preferredDays.join(', ')}</span>
            {activePartner && (
              <>
                <span aria-hidden="true" className="text-indigo-300">·</span>
                <span className="inline-flex items-center gap-1.5">
                  <span>Paired with</span>
                  <Avatar name={activePartner.name} src={activePartner.avatarUrl} size="xs" />
                  <strong className="text-emerald-700">{activePartner.name}</strong>
                </span>
              </>
            )}
          </div>

          <div className="flex items-center gap-1 p-0.5 bg-indigo-100/70 rounded-lg" role="group" aria-label="Workspace mode">
            <button
              type="button"
              onClick={() => {
                setUserMode('seeker');
                if (activeTab === 'employer') handleSelectTab('partners');
              }}
              className={`px-3 py-1 text-xs font-semibold rounded-md transition-colors whitespace-nowrap ${
                userMode === 'seeker'
                  ? 'bg-indigo-600 text-white shadow-xs'
                  : 'text-indigo-900 hover:bg-white/70'
              }`}
            >
              Job Seeker View
            </button>
            <button
              type="button"
              onClick={() => {
                handleSelectTab('employer');
              }}
              className={`px-3 py-1 text-xs font-semibold rounded-md transition-colors whitespace-nowrap ${
                userMode === 'employer'
                  ? 'bg-orange-600 text-white shadow-xs'
                  : 'text-indigo-900 hover:bg-white/70'
              }`}
            >
              Employer View
            </button>
          </div>
        </div>
      </div>

      {/* Main Content */}
      <main className="flex-1 max-w-6xl w-full mx-auto px-4 sm:px-6 py-8">
        {activeTab === 'overview' && (
          <HeroOverview
            onNavigate={handleSelectTab}
            onSelectEmployerMode={() => {
              handleSelectTab('employer');
            }}
            matchedCount={compatiblePartnersCount}
            vacancyCount={vacancies.length}
            applicationCount={applications.filter((a) => a.status !== 'Cancelled').length}
          />
        )}

        {activeTab === 'partners' && (
          <PartnerFinder
            currentSeeker={currentSeeker}
            candidates={candidates}
            selectedPartnerId={selectedPartnerId}
            onToggleSeekerDay={handleToggleSeekerDay}
            onSelectPartner={handleSelectPartner}
            onClearPartner={handleClearPartner}
            onOpenChatWithPartner={handleOpenChatWithPartner}
            onOpenJointResume={handleOpenJointResume}
            triggerCelebration={triggerCelebration}
          />
        )}

        {activeTab === 'vacancies' && (
          <VacanciesBoard
            vacancies={vacancies}
            activePartner={activePartner}
            appliedVacancyIds={applications
              .filter((a) => a.status !== 'Cancelled')
              .map((a) => a.vacancyId)}
            onApplyAsPair={handleApplyAsPair}
            onFindPartnerFirst={() => handleSelectTab('partners')}
          />
        )}

        {activeTab === 'joint-resume' && (
          <JointApplicationBuilder
            currentSeeker={currentSeeker}
            partner={activePartner}
            vacancies={vacancies}
            selectedVacancyId={selectedVacancyId}
            applications={applications}
            onSelectVacancyId={setSelectedVacancyId}
            onChoosePartner={() => handleSelectTab('partners')}
            onSubmitApplication={handleSubmitApplication}
            onCancelApplication={handleCancelApplication}
            onCancel={handleGoBack}
            triggerCelebration={triggerCelebration}
          />
        )}

        {activeTab === 'calendar-chat' && (
          <CalendarAndChat
            currentSeeker={currentSeeker}
            partner={activePartner}
            allCandidates={candidates}
            shifts={shifts}
            messages={messages}
            onUpdateShiftNote={handleUpdateShiftNote}
            onSwapShiftDay={handleSwapShiftDay}
            onToggleShiftReminder={handleToggleShiftReminder}
            onSendMessage={handleSendMessage}
            onReplacePartner={handleReplacePartner}
            onFindPartner={() => handleSelectTab('partners')}
          />
        )}

        {activeTab === 'employer' && (
          <EmployerDashboard
            vacancies={vacancies}
            applications={applications}
            candidates={candidates}
            onPublishVacancy={handlePublishVacancy}
            onUpdateApplicationStatus={handleUpdateApplicationStatus}
          />
        )}
      </main>

      {/* Quiet Footer */}
      <footer className="border-t border-indigo-100 bg-white/90">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-6 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-slate-600">
          <div className="flex items-center gap-2.5">
            <JobmateLogo size={24} />
            <p>
              <strong className="font-display text-indigo-700">JOBMATE</strong> · Two People, One Job · All-India Network (North · West · South · East)
            </p>
          </div>
          <p>
            All job-sharing schedules and salary splits require explicit employer approval.
          </p>
        </div>
      </footer>

      <ProfileModal
        open={profileModalOpen}
        profile={currentSeeker}
        onClose={() => setProfileModalOpen(false)}
        onSave={handleSaveProfile}
      />
      <CelebrationBurst burstKey={celebrationKey} />
      <CursorEffects />
    </div>
  );
}
