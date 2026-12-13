import {
  ArrowRight,
  CalendarDays,
  Home,
  Play,
  Plus,
  Sparkles,
  Users,
  Wallet
} from 'lucide-react';
import {
  computeTreasuryTotals,
  formatRupiah,
  formatTanggalIndonesia,
  formatTanggalSingkat,
  Meeting,
  RTProfile,
  STATUS_LABELS,
  TREASURER_KEYS,
  TREASURER_META
} from '../types/rt';

interface DashboardViewProps {
  meetings: Meeting[];
  profile: RTProfile;
  loading: boolean;
  seeding: boolean;
  onOpenMeeting: (meetingId: string) => void;
  onNewMeeting: () => void;
  onSeedSample: () => void;
  onNavigateArchive: () => void;
  onNavigateTreasury: () => void;
}

export function DashboardView({
  meetings,
  profile,
  loading,
  seeding,
  onOpenMeeting,
  onNewMeeting,
  onSeedSample,
  onNavigateArchive,
  onNavigateTreasury
}: DashboardViewProps) {
  const activeOrUpcoming =
    meetings.find((m) => m.status === 'in_progress') ||
    meetings.find((m) => m.status === 'scheduled') ||
    meetings[0] ||
    null;

  const latestCompleted =
    meetings.find((m) => m.status === 'completed') || meetings[0] || null;

  const latestTreasury = latestCompleted
    ? computeTreasuryTotals(latestCompleted.treasurerReports)
    : { openingTotal: 0, incomeTotal: 0, expenseTotal: 0, closingTotal: 0 };

  const nextHost =
    activeOrUpcoming?.nextMeeting?.hostName
      ? activeOrUpcoming.nextMeeting
      : latestCompleted?.nextMeeting || null;

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="h-36 bg-white border border-[#E2DDD2] rounded-xl animate-pulse" />
        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {[1, 2, 3, 4].map((i) => (
            <div
              key={i}
              className="h-28 bg-white border border-[#E2DDD2] rounded-xl animate-pulse"
            />
          ))}
        </div>
      </div>
    );
  }

  if (meetings.length === 0) {
    return (
      <div className="bg-white border border-[#E2DDD2] rounded-xl p-8 max-w-2xl space-y-5">
        <div className="space-y-2">
          <h2 className="text-xl font-bold text-[#1A211C]">
            Selamat datang di Buku Rapat RT {profile.rtNumber} / RW {profile.rwNumber}
          </h2>
          <p className="text-sm text-[#556157] leading-relaxed">
            Belum ada catatan rapat warga yang tersimpan. Anda dapat langsung menjadwalkan pertemuan pertama lengkap dengan susunan acara MC dan kolom laporan empat bendahara, atau mengisi contoh rapat untuk mencoba seluruh alurnya.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={onNewMeeting}
            className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-semibold text-white bg-[#166534] hover:bg-[#14532D] rounded-lg transition-colors whitespace-nowrap"
          >
            <Plus className="w-4 h-4" />
            Buat Jadwal Rapat Pertama
          </button>
          <button
            type="button"
            onClick={onSeedSample}
            disabled={seeding}
            className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-medium text-[#1A211C] bg-[#EFECE3] hover:bg-[#E2DDD2] disabled:opacity-60 rounded-lg transition-colors whitespace-nowrap"
          >
            <Sparkles className="w-4 h-4 text-[#166534]" />
            {seeding ? 'Menyiapkan contoh...' : 'Muat Contoh Data Rapat RT'}
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-8">
      {/* Primary Focal Card: Active / Upcoming Meeting + Next Host */}
      <div className="grid lg:grid-cols-12 gap-6 items-stretch">
        <div className="lg:col-span-7 bg-white border border-[#E2DDD2] rounded-xl p-6 flex flex-col justify-between gap-5">
          <div className="space-y-2">
            <div className="flex flex-wrap items-center gap-2 text-xs text-[#556157]">
              <span className="font-semibold text-[#166534]">
                {activeOrUpcoming ? STATUS_LABELS[activeOrUpcoming.status] : 'Agenda'}
              </span>
              <span aria-hidden="true">·</span>
              <span>
                {activeOrUpcoming
                  ? formatTanggalIndonesia(activeOrUpcoming.meetingDate)
                  : '-'}
              </span>
              <span aria-hidden="true">·</span>
              <span className="font-mono tabular-nums">
                Pukul {activeOrUpcoming?.startTime || '19:30'} WIB
              </span>
            </div>

            <h2 className="text-2xl font-bold text-[#1A211C]">
              {activeOrUpcoming?.title || 'Rapat Warga Bulanan'}
            </h2>

            <div className="flex flex-wrap items-center gap-x-5 gap-y-1 text-sm text-[#556157] pt-1">
              <span className="inline-flex items-center gap-1.5">
                <Home className="w-4 h-4 text-[#166534]" />
                Tuan Rumah: <strong className="text-[#1A211C] font-medium">{activeOrUpcoming?.hostName}</strong>
                {activeOrUpcoming?.hostAddress ? ` (${activeOrUpcoming.hostAddress})` : ''}
              </span>
              {activeOrUpcoming && activeOrUpcoming.attendanceCount > 0 && (
                <span className="inline-flex items-center gap-1.5 tabular-nums">
                  <Users className="w-4 h-4 text-[#166534]" />
                  {activeOrUpcoming.attendanceCount} warga hadir
                </span>
              )}
            </div>
          </div>

          <div className="pt-4 border-t border-[#E2DDD2] flex flex-wrap items-center justify-between gap-3">
            <div className="text-xs text-[#556157]">
              {activeOrUpcoming
                ? `${activeOrUpcoming.agendaItems.filter((a) => a.isDone).length} dari ${activeOrUpcoming.agendaItems.length} sesi acara selesai`
                : ''}
            </div>
            {activeOrUpcoming && (
              <button
                type="button"
                onClick={() => onOpenMeeting(activeOrUpcoming.id)}
                className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-semibold text-white bg-[#166534] hover:bg-[#14532D] rounded-lg transition-colors whitespace-nowrap"
              >
                <Play className="w-4 h-4" />
                Buka Mode Rapat Terpadu
              </button>
            )}
          </div>
        </div>

        <div className="lg:col-span-5 bg-white border border-[#E2DDD2] rounded-xl p-6 flex flex-col justify-between gap-4">
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-[#166534]">
                Rencana Pertemuan Bulan Berikutnya
              </span>
              <CalendarDays className="w-4 h-4 text-[#556157]" />
            </div>

            {nextHost && nextHost.hostName ? (
              <div className="space-y-1.5">
                <div className="text-lg font-bold text-[#1A211C]">
                  Rumah {nextHost.hostName}
                </div>
                {nextHost.hostAddress && (
                  <p className="text-sm text-[#556157]">{nextHost.hostAddress}</p>
                )}
                <p className="text-sm font-medium text-[#1A211C] tabular-nums pt-1">
                  {nextHost.plannedDate
                    ? formatTanggalIndonesia(nextHost.plannedDate)
                    : 'Tanggal belum ditetapkan'}
                  {nextHost.plannedTime ? ` · Pukul ${nextHost.plannedTime} WIB` : ''}
                </p>
                {nextHost.plannedAgenda && (
                  <p className="text-xs text-[#556157] leading-relaxed pt-1">
                    Titipan agenda: {nextHost.plannedAgenda}
                  </p>
                )}
              </div>
            ) : (
              <p className="text-sm text-[#556157] leading-relaxed">
                Tuan rumah dan tanggal pertemuan bulan depan belum ditetapkan. Isi pada bagian akhir notulen saat rapat berlangsung.
              </p>
            )}
          </div>

          <div className="pt-3 border-t border-[#E2DDD2] flex items-center justify-between text-xs text-[#556157]">
            <span>Total arsip tersimpan</span>
            <span className="font-mono font-semibold text-[#1A211C] tabular-nums">
              {meetings.length} pertemuan
            </span>
          </div>
        </div>
      </div>

      {/* 4-Treasurer Balance Strip */}
      <section className="space-y-3">
        <div className="flex items-center justify-between gap-4">
          <div>
            <h3 className="text-base font-bold text-[#1A211C]">
              Posisi Kas Empat Bendahara
            </h3>
            <p className="text-xs text-[#556157]">
              {latestCompleted
                ? `Berdasarkan ${latestCompleted.title} · ${formatTanggalSingkat(latestCompleted.meetingDate)}`
                : 'Belum ada laporan kas tercatat'}
            </p>
          </div>
          <button
            type="button"
            onClick={onNavigateTreasury}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#166534] hover:underline whitespace-nowrap"
          >
            Lihat Rekap Lengkap
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>

        <div className="grid sm:grid-cols-2 lg:grid-cols-5 gap-4">
          {TREASURER_KEYS.map((key) => {
            const meta = TREASURER_META[key];
            const entry = latestCompleted?.treasurerReports[key];
            return (
              <div
                key={key}
                className="bg-white border border-[#E2DDD2] rounded-xl p-4 space-y-2"
              >
                <div className="text-xs font-medium text-[#556157]">
                  {meta.label}
                </div>
                <div className="font-mono text-lg font-bold text-[#1A211C] tabular-nums">
                  {formatRupiah(entry?.closingBalance ?? 0)}
                </div>
                <div className="text-xs text-[#556157] truncate">
                  {entry?.treasurerName || 'Belum diisi'}
                </div>
              </div>
            );
          })}

          <div className="bg-[#166534] text-white rounded-xl p-4 space-y-2">
            <div className="flex items-center justify-between text-xs text-[#ECFDF5]">
              <span>Total Kas Gabungan</span>
              <Wallet className="w-4 h-4" />
            </div>
            <div className="font-mono text-lg font-bold tabular-nums">
              {formatRupiah(latestTreasury.closingTotal)}
            </div>
            <div className="text-xs text-[#ECFDF5]/90 tabular-nums">
              Masuk {formatRupiah(latestTreasury.incomeTotal)}
            </div>
          </div>
        </div>
      </section>

      {/* Recent Meetings Table */}
      <section className="space-y-3">
        <div className="flex items-center justify-between gap-4">
          <h3 className="text-base font-bold text-[#1A211C]">
            Daftar Pertemuan Terakhir
          </h3>
          <button
            type="button"
            onClick={onNavigateArchive}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#166534] hover:underline whitespace-nowrap"
          >
            Semua Jadwal &amp; Arsip
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>

        <div className="bg-white border border-[#E2DDD2] rounded-xl overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-[#E2DDD2] bg-[#FAF9F5] text-xs font-semibold text-[#556157]">
                  <th className="py-3 px-4">Tanggal</th>
                  <th className="py-3 px-4">Pertemuan</th>
                  <th className="py-3 px-4">Tuan Rumah</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4 text-right">Saldo Gabungan</th>
                  <th className="py-3 px-4 text-right">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E2DDD2] text-sm">
                {meetings.slice(0, 6).map((m) => {
                  const totals = computeTreasuryTotals(m.treasurerReports);
                  return (
                    <tr
                      key={m.id}
                      className="hover:bg-[#FAF9F5] transition-colors"
                    >
                      <td className="py-3 px-4 font-mono text-xs text-[#556157] tabular-nums whitespace-nowrap">
                        {formatTanggalSingkat(m.meetingDate)}
                      </td>
                      <td className="py-3 px-4 font-medium text-[#1A211C]">
                        {m.title}
                      </td>
                      <td className="py-3 px-4 text-[#556157]">
                        {m.hostName}
                      </td>
                      <td className="py-3 px-4 whitespace-nowrap">
                        <span
                          className={`text-xs font-semibold ${
                            m.status === 'completed'
                              ? 'text-[#166534]'
                              : m.status === 'in_progress'
                              ? 'text-[#B45309]'
                              : 'text-[#556157]'
                          }`}
                        >
                          {STATUS_LABELS[m.status]}
                        </span>
                      </td>
                      <td className="py-3 px-4 text-right font-mono text-xs font-semibold text-[#1A211C] tabular-nums whitespace-nowrap">
                        {formatRupiah(totals.closingTotal)}
                      </td>
                      <td className="py-3 px-4 text-right whitespace-nowrap">
                        <button
                          type="button"
                          onClick={() => onOpenMeeting(m.id)}
                          className="text-xs font-semibold text-[#166534] hover:underline"
                        >
                          Buka
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      </section>
    </div>
  );
}
