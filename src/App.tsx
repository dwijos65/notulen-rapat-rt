/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useEffect, useMemo, useState } from 'react';
import { onAuthStateChanged, signOut, User } from 'firebase/auth';
import { Menu, Plus } from 'lucide-react';
import { DashboardView } from './components/DashboardView';
import { ErrorBoundary } from './components/ErrorBoundary';
import { LoginScreen } from './components/LoginScreen';
import { MeetingWorkspaceView } from './components/MeetingWorkspaceView';
import { MeetingsArchiveView } from './components/MeetingsArchiveView';
import { NewMeetingModal } from './components/NewMeetingModal';
import { OfficialPrintView } from './components/OfficialPrintView';
import { ProfileSettingsView } from './components/ProfileSettingsView';
import { PublicCitizenReportView } from './components/PublicCitizenReportView';
import { NavSection, Sidebar } from './components/Sidebar';
import { TreasuryOverviewView } from './components/TreasuryOverviewView';
import { auth, formatErrorDetail } from './lib/firebase';
import {
  buildDefaultProfile,
  createMeeting,
  deleteMeeting,
  loadRTProfile,
  publishCitizenReport,
  reopenMeeting,
  saveRTProfile,
  seedSampleMeetings,
  subscribeMeetings,
  unpublishCitizenReport,
  updateMeeting
} from './services/rtService';
import { Meeting, RTProfile } from './types/rt';

const SECTION_TITLES: Record<NavSection, string> = {
  dashboard: 'Ringkasan Sekretariat',
  meetings: 'Jadwal & Arsip Notulen',
  treasury: 'Rekap Kas Empat Bendahara',
  profile: 'Profil & Kop Surat RT'
};

function AuthenticatedApp({ user }: { user: User }) {
  const [activeSection, setActiveSection] = useState<NavSection>('dashboard');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const [profile, setProfile] = useState<RTProfile>(() =>
    buildDefaultProfile(user.uid, user.displayName)
  );
  const [hasStoredProfile, setHasStoredProfile] = useState(false);

  const [meetings, setMeetings] = useState<Meeting[]>([]);
  const [meetingsLoading, setMeetingsLoading] = useState(true);
  const [selectedMeetingId, setSelectedMeetingId] = useState<string | null>(null);
  const [printMode, setPrintMode] = useState(false);
  const [showNewModal, setShowNewModal] = useState(false);
  const [seeding, setSeeding] = useState(false);
  const [asyncError, setAsyncError] = useState<Error | null>(null);
  const [actionError, setActionError] = useState('');

  if (asyncError) {
    throw asyncError;
  }

  useEffect(() => {
    let cancelled = false;
    async function initProfile() {
      try {
        const existing = await loadRTProfile(user.uid);
        if (cancelled) return;
        if (existing) {
          setProfile(existing);
          setHasStoredProfile(true);
        } else {
          const def = buildDefaultProfile(user.uid, user.displayName);
          await saveRTProfile(user.uid, def, true);
          if (!cancelled) {
            setProfile(def);
            setHasStoredProfile(true);
          }
        }
      } catch (err) {
        if (!cancelled) {
          setAsyncError(err instanceof Error ? err : new Error(String(err)));
        }
      }
    }
    void initProfile();
    return () => {
      cancelled = true;
    };
  }, [user.uid, user.displayName]);

  useEffect(() => {
    setMeetingsLoading(true);
    const unsubscribe = subscribeMeetings(
      user.uid,
      (list) => {
        setMeetings(list);
        setMeetingsLoading(false);
      },
      (err) => {
        setMeetingsLoading(false);
        setAsyncError(err instanceof Error ? err : new Error(String(err)));
      }
    );
    return unsubscribe;
  }, [user.uid]);

  const selectedMeeting = useMemo(
    () => meetings.find((m) => m.id === selectedMeetingId) || null,
    [meetings, selectedMeetingId]
  );

  const latestMeeting = meetings[0] || null;

  async function handleCreateMeeting(
    draft: Omit<Meeting, 'id' | 'ownerId' | 'createdAt' | 'updatedAt'>
  ) {
    setActionError('');
    const newId = await createMeeting(user.uid, draft);
    setShowNewModal(false);
    setSelectedMeetingId(newId);
    setPrintMode(false);
  }

  async function handleSaveProfile(
    updated: Omit<RTProfile, 'ownerId' | 'createdAt' | 'updatedAt'>
  ) {
    setActionError('');
    try {
      const saved = await saveRTProfile(user.uid, updated, !hasStoredProfile);
      setProfile(saved);
      setHasStoredProfile(true);
    } catch (err) {
      setActionError(`Gagal: ${formatErrorDetail(err)}`);
      throw err;
    }
  }

  async function handleSeedSample() {
    setSeeding(true);
    setActionError('');
    try {
      await seedSampleMeetings(user.uid);
    } catch (err) {
      setActionError(`Gagal: ${formatErrorDetail(err)}`);
    } finally {
      setSeeding(false);
    }
  }

  function handleSelectSection(section: NavSection) {
    setActiveSection(section);
    setSelectedMeetingId(null);
    setPrintMode(false);
  }

  return (
    <div className="min-h-screen bg-[#F7F5EE] flex">
      <Sidebar
        activeSection={activeSection}
        onSelectSection={handleSelectSection}
        onNewMeeting={() => setShowNewModal(true)}
        onLogout={() => void signOut(auth)}
        profile={profile}
        userEmail={user.email || ''}
        mobileOpen={mobileMenuOpen}
        onCloseMobile={() => setMobileMenuOpen(false)}
      />

      <div className="flex-1 min-w-0 flex flex-col">
        {/* Top Bar Contract */}
        <header className="no-print bg-white border-b border-[#E2DDD2] px-4 sm:px-6 py-3.5 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              className="lg:hidden p-2 text-[#556157] hover:text-[#1A211C] rounded-lg"
              aria-label="Buka menu navigasi"
            >
              <Menu className="w-5 h-5" />
            </button>
            <h1 className="font-display text-base sm:text-lg font-bold text-[#1A211C] truncate">
              {selectedMeeting
                ? printMode
                  ? `Pratinjau PDF · ${selectedMeeting.title}`
                  : selectedMeeting.title
                : SECTION_TITLES[activeSection]}
            </h1>
          </div>

          <button
            type="button"
            onClick={() => setShowNewModal(true)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-[#166534] hover:bg-[#14532D] rounded-lg transition-colors whitespace-nowrap shrink-0"
          >
            <Plus className="w-3.5 h-3.5" />
            Rapat Baru
          </button>
        </header>

        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-7xl w-full mx-auto">
          {actionError && (
            <div
              role="alert"
              className="no-print mb-5 px-4 py-3 bg-[#FEF2F2] border border-[#FECACA] text-[#991B1B] rounded-xl text-xs sm:text-sm flex items-center justify-between gap-3"
            >
              <span>{actionError}</span>
              <button
                type="button"
                onClick={() => setActionError('')}
                className="font-semibold hover:underline shrink-0"
              >
                Tutup
              </button>
            </div>
          )}
          {selectedMeeting ? (
            printMode ? (
              <OfficialPrintView
                meeting={selectedMeeting}
                profile={profile}
                onBack={() => setPrintMode(false)}
              />
            ) : (
              <MeetingWorkspaceView
                key={selectedMeeting.id}
                meeting={selectedMeeting}
                profile={profile}
                onBack={() => setSelectedMeetingId(null)}
                onSave={(updated) => updateMeeting(updated)}
                onReopen={(id) => reopenMeeting(id)}
                onOpenPrint={() => setPrintMode(true)}
                onPublishShare={(m) => publishCitizenReport(user.uid, m, profile)}
                onUnpublishShare={(mId, shareId) =>
                  unpublishCitizenReport(mId, shareId)
                }
              />
            )
          ) : activeSection === 'dashboard' ? (
            <DashboardView
              meetings={meetings}
              profile={profile}
              loading={meetingsLoading}
              seeding={seeding}
              onOpenMeeting={(id) => {
                setSelectedMeetingId(id);
                setPrintMode(false);
              }}
              onNewMeeting={() => setShowNewModal(true)}
              onSeedSample={handleSeedSample}
              onNavigateArchive={() => setActiveSection('meetings')}
              onNavigateTreasury={() => setActiveSection('treasury')}
            />
          ) : activeSection === 'meetings' ? (
            <MeetingsArchiveView
              meetings={meetings}
              onOpenMeeting={(id) => {
                setSelectedMeetingId(id);
                setPrintMode(false);
              }}
              onPrintMeeting={(id) => {
                setSelectedMeetingId(id);
                setPrintMode(true);
              }}
              onDeleteMeeting={async (m) => {
                setActionError('');
                try {
                  await deleteMeeting(m);
                  if (selectedMeetingId === m.id) setSelectedMeetingId(null);
                } catch (err) {
                  setActionError(`Gagal: ${formatErrorDetail(err)}`);
                }
              }}
              onNewMeeting={() => setShowNewModal(true)}
            />
          ) : activeSection === 'treasury' ? (
            <TreasuryOverviewView
              meetings={meetings}
              onOpenMeeting={(id) => {
                setSelectedMeetingId(id);
                setPrintMode(false);
              }}
            />
          ) : (
            <ProfileSettingsView profile={profile} onSave={handleSaveProfile} />
          )}
        </main>
      </div>

      {showNewModal && (
        <NewMeetingModal
          previousMeeting={latestMeeting}
          onClose={() => setShowNewModal(false)}
          onCreate={handleCreateMeeting}
        />
      )}
    </div>
  );
}

export default function App() {
  const [authReady, setAuthReady] = useState(false);
  const [user, setUser] = useState<User | null>(null);

  const shareId = useMemo(() => {
    const params = new URLSearchParams(window.location.search);
    return params.get('laporan')?.trim() || '';
  }, []);

  useEffect(() => {
    if (shareId) return;
    const unsubscribe = onAuthStateChanged(auth, (nextUser) => {
      setUser(nextUser);
      setAuthReady(true);
    });
    return unsubscribe;
  }, [shareId]);

  if (shareId) {
    return (
      <ErrorBoundary>
        <PublicCitizenReportView shareId={shareId} />
      </ErrorBoundary>
    );
  }

  if (!authReady) {
    return (
      <div className="min-h-screen bg-[#F7F5EE] flex items-center justify-center p-6">
        <div className="text-sm font-medium text-[#556157]">
          Menyiapkan Buku Rapat RT...
        </div>
      </div>
    );
  }

  return (
    <ErrorBoundary>
      {user ? <AuthenticatedApp user={user} /> : <LoginScreen />}
    </ErrorBoundary>
  );
}
