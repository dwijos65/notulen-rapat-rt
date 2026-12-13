import {
  Building2,
  CalendarDays,
  FileSpreadsheet,
  LayoutDashboard,
  LogOut,
  Plus,
  X
} from 'lucide-react';
import { RTProfile } from '../types/rt';
import { RTEmblem } from './RTEmblem';

export type NavSection = 'dashboard' | 'meetings' | 'treasury' | 'profile';

interface SidebarProps {
  activeSection: NavSection;
  onSelectSection: (section: NavSection) => void;
  onNewMeeting: () => void;
  onLogout: () => void;
  profile: RTProfile;
  userEmail: string;
  mobileOpen: boolean;
  onCloseMobile: () => void;
}

const NAV_ITEMS: { id: NavSection; label: string; icon: typeof LayoutDashboard }[] = [
  { id: 'dashboard', label: 'Ringkasan', icon: LayoutDashboard },
  { id: 'meetings', label: 'Jadwal & Notulen', icon: CalendarDays },
  { id: 'treasury', label: 'Kas 4 Bendahara', icon: FileSpreadsheet },
  { id: 'profile', label: 'Profil & Kop RT', icon: Building2 }
];

export function Sidebar({
  activeSection,
  onSelectSection,
  onNewMeeting,
  onLogout,
  profile,
  userEmail,
  mobileOpen,
  onCloseMobile
}: SidebarProps) {
  const rtLabel = `RT ${profile.rtNumber || '001'} / RW ${profile.rwNumber || '001'}`;

  const content = (
    <div className="h-full flex flex-col bg-white border-r border-[#E2DDD2] w-64">
      <div className="px-5 py-4 border-b border-[#E2DDD2] flex items-center justify-between">
        <div className="flex items-center gap-3 min-w-0">
          <RTEmblem className="w-8 h-8 shrink-0" />
          <div className="min-w-0">
            <div className="font-display text-sm font-bold text-[#1A211C] truncate">
              Buku Rapat RT
            </div>
            <div className="text-xs text-[#556157] truncate">{rtLabel}</div>
          </div>
        </div>
        <button
          type="button"
          onClick={onCloseMobile}
          className="lg:hidden p-1.5 text-[#556157] hover:text-[#1A211C] rounded-md"
          aria-label="Tutup menu"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      <div className="p-4 border-b border-[#E2DDD2]">
        <button
          type="button"
          onClick={() => {
            onNewMeeting();
            onCloseMobile();
          }}
          className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-semibold text-white bg-[#166534] hover:bg-[#14532D] rounded-lg transition-colors whitespace-nowrap"
        >
          <Plus className="w-4 h-4" />
          Jadwalkan Rapat
        </button>
      </div>

      <nav className="flex-1 p-3 space-y-1 overflow-y-auto" aria-label="Navigasi Utama">
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const active = activeSection === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => {
                onSelectSection(item.id);
                onCloseMobile();
              }}
              className={`w-full flex items-center gap-3 px-3 py-2.5 text-sm font-medium rounded-lg transition-colors whitespace-nowrap ${
                active
                  ? 'bg-[#ECFDF5] text-[#166534]'
                  : 'text-[#556157] hover:bg-[#F7F5EE] hover:text-[#1A211C]'
              }`}
            >
              <Icon className="w-4 h-4 shrink-0" />
              <span>{item.label}</span>
            </button>
          );
        })}
      </nav>

      <div className="p-4 border-t border-[#E2DDD2] space-y-3">
        <div className="min-w-0">
          <div className="text-xs font-medium text-[#1A211C] truncate">
            {profile.secretaryName || 'Sekretaris RT'}
          </div>
          <div className="text-xs text-[#556157] truncate">{userEmail}</div>
        </div>
        <button
          type="button"
          onClick={onLogout}
          className="w-full inline-flex items-center gap-2 px-3 py-2 text-xs font-medium text-[#556157] hover:text-[#B91C1C] hover:bg-[#FEF2F2] rounded-lg transition-colors whitespace-nowrap"
        >
          <LogOut className="w-3.5 h-3.5" />
          Keluar Akun
        </button>
      </div>
    </div>
  );

  return (
    <>
      <aside className="hidden lg:block shrink-0 no-print">{content}</aside>
      {mobileOpen && (
        <div className="fixed inset-0 z-40 lg:hidden no-print flex">
          <div
            className="fixed inset-0 bg-black/30"
            onClick={onCloseMobile}
            aria-hidden="true"
          />
          <div className="relative z-10 h-full">{content}</div>
        </div>
      )}
    </>
  );
}
