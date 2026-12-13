import { useMemo, useState } from 'react';
import { CalendarDays, Printer, Search, Trash2 } from 'lucide-react';
import {
  computeTreasuryTotals,
  formatRupiah,
  formatTanggalSingkat,
  Meeting,
  MeetingStatus,
  STATUS_LABELS
} from '../types/rt';

interface MeetingsArchiveViewProps {
  meetings: Meeting[];
  onOpenMeeting: (meetingId: string) => void;
  onPrintMeeting: (meetingId: string) => void;
  onDeleteMeeting: (meeting: Meeting) => Promise<void>;
  onNewMeeting: () => void;
}

export function MeetingsArchiveView({
  meetings,
  onOpenMeeting,
  onPrintMeeting,
  onDeleteMeeting,
  onNewMeeting
}: MeetingsArchiveViewProps) {
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | MeetingStatus>('all');
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return meetings.filter((m) => {
      if (statusFilter !== 'all' && m.status !== statusFilter) return false;
      if (!q) return true;
      return (
        m.title.toLowerCase().includes(q) ||
        m.hostName.toLowerCase().includes(q) ||
        m.nextMeeting.hostName.toLowerCase().includes(q)
      );
    });
  }, [meetings, search, statusFilter]);

  async function handleConfirmDelete(meeting: Meeting) {
    setDeletingId(meeting.id);
    try {
      await onDeleteMeeting(meeting);
    } finally {
      setDeletingId(null);
      setConfirmDeleteId(null);
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="relative flex-1 max-w-md">
          <Search className="w-4 h-4 text-[#556157] absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Cari judul rapat atau nama tuan rumah..."
            className="w-full pl-9 pr-4 py-2 text-sm bg-white border border-[#E2DDD2] rounded-lg text-[#1A211C] placeholder:text-[#556157]/70 focus:outline-none focus:border-[#166534]"
          />
        </div>

        <div className="flex items-center gap-1 p-1 bg-[#EFECE3] rounded-lg self-start">
          {(
            [
              ['all', 'Semua'],
              ['scheduled', 'Terjadwal'],
              ['in_progress', 'Berlangsung'],
              ['completed', 'Selesai']
            ] as const
          ).map(([val, label]) => (
            <button
              key={val}
              type="button"
              onClick={() => setStatusFilter(val)}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                statusFilter === val
                  ? 'bg-white text-[#1A211C] shadow-xs'
                  : 'text-[#556157] hover:text-[#1A211C]'
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="bg-white border border-[#E2DDD2] rounded-xl p-8 text-center space-y-3">
          <CalendarDays className="w-8 h-8 text-[#556157] mx-auto" />
          <div className="text-base font-semibold text-[#1A211C]">
            Tidak ada jadwal rapat yang cocok
          </div>
          <p className="text-sm text-[#556157] max-w-md mx-auto">
            Coba ubah kata kunci pencarian atau buat jadwal rapat warga baru.
          </p>
          <button
            type="button"
            onClick={onNewMeeting}
            className="px-4 py-2 text-sm font-semibold text-white bg-[#166534] hover:bg-[#14532D] rounded-lg transition-colors whitespace-nowrap"
          >
            Jadwalkan Rapat Baru
          </button>
        </div>
      ) : (
        <div className="space-y-3">
          {filtered.map((m) => {
            const totals = computeTreasuryTotals(m.treasurerReports);
            const isConfirming = confirmDeleteId === m.id;
            return (
              <div
                key={m.id}
                className="bg-white border border-[#E2DDD2] rounded-xl p-5 flex flex-col md:flex-row md:items-center justify-between gap-4"
              >
                <div className="space-y-1.5 min-w-0">
                  <div className="flex flex-wrap items-center gap-2 text-xs text-[#556157]">
                    <span
                      className={`font-semibold ${
                        m.status === 'completed'
                          ? 'text-[#166534]'
                          : m.status === 'in_progress'
                          ? 'text-[#B45309]'
                          : 'text-[#556157]'
                      }`}
                    >
                      {STATUS_LABELS[m.status]}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span className="font-mono tabular-nums">
                      {formatTanggalSingkat(m.meetingDate)} · {m.startTime} WIB
                    </span>
                    <span aria-hidden="true">·</span>
                    <span>Tuan Rumah: {m.hostName}</span>
                    {m.publishedShareId && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span className="text-[#166534] font-medium">
                          Tautan warga aktif
                        </span>
                      </>
                    )}
                  </div>

                  <h3 className="text-base font-bold text-[#1A211C] truncate">
                    {m.title}
                  </h3>

                  <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-[#556157]">
                    <span className="tabular-nums">
                      Total Kas Akhir:{' '}
                      <strong className="font-mono text-[#1A211C]">
                        {formatRupiah(totals.closingTotal)}
                      </strong>
                    </span>
                    {m.nextMeeting?.hostName && (
                      <span>
                        Berikutnya: Rumah {m.nextMeeting.hostName}
                        {m.nextMeeting.plannedDate
                          ? ` (${formatTanggalSingkat(m.nextMeeting.plannedDate)})`
                          : ''}
                      </span>
                    )}
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => onOpenMeeting(m.id)}
                    className="px-3.5 py-2 text-xs font-semibold text-white bg-[#166534] hover:bg-[#14532D] rounded-lg transition-colors whitespace-nowrap"
                  >
                    Buka Rapat
                  </button>
                  <button
                    type="button"
                    onClick={() => onPrintMeeting(m.id)}
                    className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-[#1A211C] bg-[#EFECE3] hover:bg-[#E2DDD2] rounded-lg transition-colors whitespace-nowrap"
                  >
                    <Printer className="w-3.5 h-3.5" />
                    PDF Resmi
                  </button>

                  {isConfirming ? (
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        disabled={deletingId === m.id}
                        onClick={() => handleConfirmDelete(m)}
                        className="px-2.5 py-2 text-xs font-semibold text-white bg-[#B91C1C] hover:bg-[#991B1B] rounded-lg whitespace-nowrap"
                      >
                        {deletingId === m.id ? 'Menghapus...' : 'Ya, Hapus'}
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteId(null)}
                        className="px-2.5 py-2 text-xs font-medium text-[#556157] hover:text-[#1A211C] whitespace-nowrap"
                      >
                        Batal
                      </button>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setConfirmDeleteId(m.id)}
                      className="p-2 text-[#556157] hover:text-[#B91C1C] rounded-lg transition-colors"
                      aria-label="Hapus rapat"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
