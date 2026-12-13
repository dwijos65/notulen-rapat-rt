import { ArrowLeft, Printer } from 'lucide-react';
import {
  computeTreasuryTotals,
  formatRupiah,
  formatTanggalIndonesia,
  Meeting,
  RTProfile,
  TREASURER_KEYS,
  TREASURER_META
} from '../types/rt';
import { RTEmblem } from './RTEmblem';

interface OfficialPrintViewProps {
  meeting: Meeting;
  profile: RTProfile;
  onBack: () => void;
}

export function OfficialPrintView({
  meeting,
  profile,
  onBack
}: OfficialPrintViewProps) {
  const totals = computeTreasuryTotals(meeting.treasurerReports);

  return (
    <div className="space-y-6">
      {/* Toolbar hidden on print */}
      <div className="no-print bg-white border border-[#E2DDD2] rounded-xl p-4 flex flex-wrap items-center justify-between gap-3">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center gap-2 px-3 py-2 text-xs font-semibold text-[#1A211C] hover:bg-[#F7F5EE] rounded-lg transition-colors"
        >
          <ArrowLeft className="w-4 h-4" />
          Kembali ke Mode Rapat
        </button>

        <div className="flex items-center gap-3">
          <span className="text-xs text-[#556157] hidden sm:inline">
            Pilih tujuan printer &ldquo;Simpan sebagai PDF&rdquo; untuk mengunduh berkas resmi A4.
          </span>
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-white bg-[#166534] hover:bg-[#14532D] rounded-lg transition-colors whitespace-nowrap"
          >
            <Printer className="w-4 h-4" />
            Cetak / Simpan PDF Resmi
          </button>
        </div>
      </div>

      {/* A4 Official Document Sheet */}
      <article className="print-sheet max-w-[820px] mx-auto bg-white border border-[#E2DDD2] rounded-xl p-8 sm:p-10 text-[#111827] space-y-6">
        {/* Kop Surat RT */}
        <header className="border-b-2 border-[#111827] pb-4 flex items-center gap-4">
          <RTEmblem className="w-12 h-12 shrink-0" />
          <div className="flex-1 text-center sm:text-left">
            <div className="text-xs font-semibold tracking-wide text-[#374151]">
              PENGURUS RUKUN TETANGGA {profile.rtNumber} / RUKUN WARGA {profile.rwNumber}
            </div>
            <h1 className="text-xl font-bold text-[#111827] mt-0.5">
              {profile.neighborhoodName || `Lingkungan RT ${profile.rtNumber} RW ${profile.rwNumber}`}
            </h1>
            <p className="text-xs text-[#4B5563] mt-0.5">
              {[
                profile.kelurahan ? `Kel. ${profile.kelurahan}` : '',
                profile.kecamatan ? `Kec. ${profile.kecamatan}` : '',
                profile.kota
              ]
                .filter(Boolean)
                .join(' · ')}
              {profile.secretariatAddress ? ` — ${profile.secretariatAddress}` : ''}
            </p>
          </div>
        </header>

        {/* Document Title & Metadata */}
        <section className="space-y-3">
          <div className="text-center space-y-1">
            <h2 className="text-lg font-bold text-[#111827]">
              NOTULEN &amp; LAPORAN KEUANGAN RAPAT WARGA
            </h2>
            <p className="text-sm font-medium text-[#374151]">{meeting.title}</p>
          </div>

          <div className="grid grid-cols-2 gap-x-6 gap-y-1.5 text-xs border border-[#D1D5DB] rounded-lg p-3.5 bg-[#F9FAFB]">
            <div>
              <span className="text-[#4B5563]">Hari / Tanggal: </span>
              <strong className="text-[#111827]">
                {formatTanggalIndonesia(meeting.meetingDate)}
              </strong>
            </div>
            <div>
              <span className="text-[#4B5563]">Waktu: </span>
              <strong className="font-mono tabular-nums text-[#111827]">
                {meeting.startTime} WIB
              </strong>
            </div>
            <div>
              <span className="text-[#4B5563]">Tempat / Tuan Rumah: </span>
              <strong className="text-[#111827]">
                {meeting.hostName}
                {meeting.hostAddress ? ` (${meeting.hostAddress})` : ''}
              </strong>
            </div>
            <div>
              <span className="text-[#4B5563]">Jumlah Kehadiran: </span>
              <strong className="font-mono tabular-nums text-[#111827]">
                {meeting.attendanceCount} warga
              </strong>
            </div>
          </div>
        </section>

        {/* Ringkasan & Notulen */}
        <section className="space-y-3">
          <h3 className="text-sm font-bold text-[#111827] border-b border-[#E5E7EB] pb-1">
            A. Ringkasan Jalannya Rapat &amp; Pokok Bahasan
          </h3>
          {meeting.minutes.openingNotes && (
            <p className="text-xs text-[#1F2937] leading-relaxed whitespace-pre-line">
              {meeting.minutes.openingNotes}
            </p>
          )}
          {meeting.minutes.discussionPoints.length > 0 && (
            <ol className="list-decimal pl-5 space-y-2 text-xs text-[#1F2937]">
              {meeting.minutes.discussionPoints.map((dp) => (
                <li key={dp.id}>
                  <strong className="text-[#111827]">{dp.topic}</strong>
                  {dp.summary && (
                    <p className="text-[#374151] mt-0.5 leading-relaxed">{dp.summary}</p>
                  )}
                </li>
              ))}
            </ol>
          )}
          {!meeting.minutes.openingNotes &&
            meeting.minutes.discussionPoints.length === 0 && (
              <p className="text-xs text-[#6B7280] italic">
                Tidak ada catatan pembahasan tambahan.
              </p>
            )}
        </section>

        {/* Keputusan Rapat */}
        {meeting.minutes.decisions.length > 0 && (
          <section className="space-y-2 print-avoid-break">
            <h3 className="text-sm font-bold text-[#111827] border-b border-[#E5E7EB] pb-1">
              B. Keputusan Rapat
            </h3>
            <ol className="list-decimal pl-5 space-y-1 text-xs text-[#1F2937]">
              {meeting.minutes.decisions.map((dec, i) => (
                <li key={i}>{dec}</li>
              ))}
            </ol>
          </section>
        )}

        {/* Laporan Keuangan 4 Bendahara */}
        <section className="space-y-3 print-avoid-break">
          <h3 className="text-sm font-bold text-[#111827] border-b border-[#E5E7EB] pb-1">
            C. Laporan Keuangan Empat Bendahara
          </h3>
          <div className="overflow-x-auto">
            <table className="w-full text-xs border-collapse border border-[#D1D5DB]">
              <thead>
                <tr className="bg-[#F3F4F6] text-[#111827]">
                  <th className="border border-[#D1D5DB] py-2 px-2.5 text-left">
                    Bidang Bendahara
                  </th>
                  <th className="border border-[#D1D5DB] py-2 px-2.5 text-left">
                    Nama Petugas
                  </th>
                  <th className="border border-[#D1D5DB] py-2 px-2.5 text-right">
                    Saldo Awal
                  </th>
                  <th className="border border-[#D1D5DB] py-2 px-2.5 text-right">
                    Pemasukan
                  </th>
                  <th className="border border-[#D1D5DB] py-2 px-2.5 text-right">
                    Pengeluaran
                  </th>
                  <th className="border border-[#D1D5DB] py-2 px-2.5 text-right">
                    Saldo Akhir
                  </th>
                </tr>
              </thead>
              <tbody>
                {TREASURER_KEYS.map((key) => {
                  const entry = meeting.treasurerReports[key];
                  return (
                    <tr key={key}>
                      <td className="border border-[#D1D5DB] py-2 px-2.5 font-semibold">
                        {TREASURER_META[key].label}
                      </td>
                      <td className="border border-[#D1D5DB] py-2 px-2.5 text-[#374151]">
                        {entry.treasurerName || '-'}
                      </td>
                      <td className="border border-[#D1D5DB] py-2 px-2.5 text-right font-mono tabular-nums">
                        {formatRupiah(entry.openingBalance)}
                      </td>
                      <td className="border border-[#D1D5DB] py-2 px-2.5 text-right font-mono tabular-nums">
                        {formatRupiah(entry.income)}
                      </td>
                      <td className="border border-[#D1D5DB] py-2 px-2.5 text-right font-mono tabular-nums">
                        {formatRupiah(entry.expense)}
                      </td>
                      <td className="border border-[#D1D5DB] py-2 px-2.5 text-right font-mono font-bold tabular-nums">
                        {formatRupiah(entry.closingBalance)}
                      </td>
                    </tr>
                  );
                })}
                <tr className="bg-[#F9FAFB] font-bold">
                  <td colSpan={2} className="border border-[#D1D5DB] py-2 px-2.5">
                    Total Kas Gabungan RT
                  </td>
                  <td className="border border-[#D1D5DB] py-2 px-2.5 text-right font-mono tabular-nums">
                    {formatRupiah(totals.openingTotal)}
                  </td>
                  <td className="border border-[#D1D5DB] py-2 px-2.5 text-right font-mono tabular-nums">
                    {formatRupiah(totals.incomeTotal)}
                  </td>
                  <td className="border border-[#D1D5DB] py-2 px-2.5 text-right font-mono tabular-nums">
                    {formatRupiah(totals.expenseTotal)}
                  </td>
                  <td className="border border-[#D1D5DB] py-2 px-2.5 text-right font-mono tabular-nums">
                    {formatRupiah(totals.closingTotal)}
                  </td>
                </tr>
              </tbody>
            </table>
          </div>

          <div className="grid sm:grid-cols-2 gap-2 text-xs">
            {TREASURER_KEYS.map((key) => {
              const entry = meeting.treasurerReports[key];
              if (!entry.notes) return null;
              return (
                <div
                  key={key}
                  className="p-2.5 border border-[#E5E7EB] rounded bg-[#FAFAFA]"
                >
                  <strong className="text-[#111827]">{TREASURER_META[key].label}: </strong>
                  <span className="text-[#374151]">{entry.notes}</span>
                </div>
              );
            })}
          </div>
        </section>

        {/* Jadwal Bulan Berikutnya */}
        <section className="space-y-2 print-avoid-break">
          <h3 className="text-sm font-bold text-[#111827] border-b border-[#E5E7EB] pb-1">
            D. Jadwal Pertemuan Bulan Berikutnya
          </h3>
          <div className="p-3.5 border border-[#D1D5DB] rounded-lg bg-[#F9FAFB] text-xs space-y-1">
            <div>
              <span className="text-[#4B5563]">Tuan Rumah: </span>
              <strong>{meeting.nextMeeting.hostName || 'Belum ditetapkan'}</strong>
              {meeting.nextMeeting.hostAddress
                ? ` (${meeting.nextMeeting.hostAddress})`
                : ''}
            </div>
            <div>
              <span className="text-[#4B5563]">Tanggal &amp; Jam: </span>
              <strong>
                {meeting.nextMeeting.plannedDate
                  ? formatTanggalIndonesia(meeting.nextMeeting.plannedDate)
                  : 'Menyusul'}
              </strong>
              {meeting.nextMeeting.plannedTime
                ? ` · Pukul ${meeting.nextMeeting.plannedTime} WIB`
                : ''}
            </div>
            {meeting.nextMeeting.plannedAgenda && (
              <div>
                <span className="text-[#4B5563]">Rencana Agenda: </span>
                <span>{meeting.nextMeeting.plannedAgenda}</span>
              </div>
            )}
          </div>
        </section>

        {/* Tanda Tangan */}
        <footer className="pt-8 grid grid-cols-2 gap-8 text-xs text-center print-avoid-break">
          <div className="space-y-16">
            <div>
              <div>Mengetahui,</div>
              <div className="font-semibold">
                Ketua RT {profile.rtNumber} / RW {profile.rwNumber}
              </div>
            </div>
            <div className="font-bold underline">{profile.chairpersonName}</div>
          </div>

          <div className="space-y-16">
            <div>
              <div>
                {profile.kota ? `${profile.kota}, ` : ''}
                {formatTanggalIndonesia(meeting.meetingDate)}
              </div>
              <div className="font-semibold">Sekretaris RT</div>
            </div>
            <div className="font-bold underline">{profile.secretaryName}</div>
          </div>
        </footer>
      </article>
    </div>
  );
}
