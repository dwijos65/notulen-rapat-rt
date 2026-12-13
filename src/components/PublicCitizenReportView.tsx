import { useEffect, useState } from 'react';
import { CalendarDays, Home, Printer, Users } from 'lucide-react';
import { getPublishedReport } from '../services/rtService';
import {
  computeTreasuryTotals,
  formatRupiah,
  formatTanggalIndonesia,
  PublishedReport,
  TREASURER_KEYS,
  TREASURER_META
} from '../types/rt';
import { RTEmblem } from './RTEmblem';

interface PublicCitizenReportViewProps {
  shareId: string;
}

export function PublicCitizenReportView({ shareId }: PublicCitizenReportViewProps) {
  const [report, setReport] = useState<PublishedReport | null>(null);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState('');

  useEffect(() => {
    let cancelled = false;
    async function fetchReport() {
      setLoading(true);
      setErrorMsg('');
      try {
        const data = await getPublishedReport(shareId);
        if (!cancelled) {
          setReport(data);
        }
      } catch {
        if (!cancelled) {
          setErrorMsg('Tautan laporan warga tidak ditemukan atau sudah dinonaktifkan.');
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    }
    void fetchReport();
    return () => {
      cancelled = true;
    };
  }, [shareId]);

  if (loading) {
    return (
      <div className="min-h-screen bg-[#F7F5EE] p-6">
        <div className="max-w-3xl mx-auto space-y-4">
          <div className="h-28 bg-white border border-[#E2DDD2] rounded-xl animate-pulse" />
          <div className="h-64 bg-white border border-[#E2DDD2] rounded-xl animate-pulse" />
        </div>
      </div>
    );
  }

  if (errorMsg || !report) {
    return (
      <div className="min-h-screen bg-[#F7F5EE] flex items-center justify-center p-6">
        <div className="max-w-md w-full bg-white border border-[#E2DDD2] rounded-xl p-6 space-y-3 text-center">
          <RTEmblem className="w-10 h-10 mx-auto" />
          <h1 className="text-lg font-bold text-[#1A211C]">
            Laporan Warga Tidak Tersedia
          </h1>
          <p className="text-sm text-[#556157]">
            {errorMsg || 'Tautan laporan ini mungkin telah dicabut oleh Sekretaris RT.'}
          </p>
        </div>
      </div>
    );
  }

  const p = report.profileSnapshot;
  const totals = computeTreasuryTotals(report.treasurerReports);

  return (
    <div className="min-h-screen bg-[#F7F5EE] py-8 px-4 sm:px-6">
      <div className="max-w-3xl mx-auto space-y-6">
        <div className="no-print flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <RTEmblem className="w-8 h-8" />
            <span className="font-display text-sm font-bold text-[#1A211C]">
              Laporan Resmi Warga RT {p.rtNumber} / RW {p.rwNumber}
            </span>
          </div>
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-[#166534] hover:bg-[#14532D] rounded-lg transition-colors whitespace-nowrap"
          >
            <Printer className="w-3.5 h-3.5" />
            Simpan PDF
          </button>
        </div>

        <article className="print-sheet bg-white border border-[#E2DDD2] rounded-xl p-6 sm:p-8 space-y-6">
          <header className="border-b border-[#E2DDD2] pb-5 space-y-2">
            <div className="text-xs font-semibold text-[#166534]">
              RT {p.rtNumber} / RW {p.rwNumber}
              {p.neighborhoodName ? ` · ${p.neighborhoodName}` : ''}
            </div>
            <h1 className="text-2xl font-bold text-[#1A211C]">{report.title}</h1>
            <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-[#556157] pt-1">
              <span className="inline-flex items-center gap-1.5">
                <CalendarDays className="w-3.5 h-3.5 text-[#166534]" />
                {formatTanggalIndonesia(report.meetingDate)} · {report.startTime} WIB
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Home className="w-3.5 h-3.5 text-[#166534]" />
                {report.hostName}
                {report.hostAddress ? ` (${report.hostAddress})` : ''}
              </span>
              <span className="inline-flex items-center gap-1.5 tabular-nums">
                <Users className="w-3.5 h-3.5 text-[#166534]" />
                {report.attendanceCount} warga hadir
              </span>
            </div>
          </header>

          {/* Ringkasan & Keputusan */}
          <section className="space-y-3">
            <h2 className="text-base font-bold text-[#1A211C]">
              Notulen &amp; Keputusan Pertemuan
            </h2>
            {report.minutes.summaryNotes && (
              <p className="text-sm text-[#556157] leading-relaxed whitespace-pre-line">
                {report.minutes.summaryNotes}
              </p>
            )}
            {report.minutes.discussionPoints.length > 0 && (
              <div className="space-y-2.5 pt-1">
                {report.minutes.discussionPoints.map((dp) => (
                  <div
                    key={dp.id}
                    className="p-3.5 bg-[#FAF9F5] border border-[#E2DDD2] rounded-lg"
                  >
                    <div className="text-sm font-semibold text-[#1A211C]">
                      {dp.topic}
                    </div>
                    {dp.summary && (
                      <p className="text-xs text-[#556157] mt-1 leading-relaxed">
                        {dp.summary}
                      </p>
                    )}
                  </div>
                ))}
              </div>
            )}
            {report.minutes.decisions.length > 0 && (
              <div className="pt-2 space-y-1.5">
                <h3 className="text-xs font-bold text-[#166534]">
                  Keputusan Bersama:
                </h3>
                <ol className="list-decimal pl-5 space-y-1 text-sm text-[#1A211C]">
                  {report.minutes.decisions.map((d, i) => (
                    <li key={i}>{d}</li>
                  ))}
                </ol>
              </div>
            )}
          </section>

          {/* Laporan 4 Bendahara */}
          <section className="space-y-3 pt-2 border-t border-[#E2DDD2]">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <h2 className="text-base font-bold text-[#1A211C]">
                Laporan Keuangan Empat Bendahara
              </h2>
              <span className="text-xs font-mono font-bold text-[#166534] tabular-nums">
                Total Kas Akhir: {formatRupiah(totals.closingTotal)}
              </span>
            </div>

            <div className="overflow-x-auto border border-[#E2DDD2] rounded-lg">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-[#FAF9F5] border-b border-[#E2DDD2] text-[#556157]">
                    <th className="py-2.5 px-3">Bendahara</th>
                    <th className="py-2.5 px-3 text-right">Saldo Awal</th>
                    <th className="py-2.5 px-3 text-right">Masuk</th>
                    <th className="py-2.5 px-3 text-right">Keluar</th>
                    <th className="py-2.5 px-3 text-right">Saldo Akhir</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E2DDD2]">
                  {TREASURER_KEYS.map((key) => {
                    const entry = report.treasurerReports[key];
                    return (
                      <tr key={key}>
                        <td className="py-2.5 px-3">
                          <div className="font-semibold text-[#1A211C]">
                            {TREASURER_META[key].label}
                          </div>
                          {entry.treasurerName && (
                            <div className="text-[11px] text-[#556157]">
                              {entry.treasurerName}
                            </div>
                          )}
                        </td>
                        <td className="py-2.5 px-3 text-right font-mono tabular-nums">
                          {formatRupiah(entry.openingBalance)}
                        </td>
                        <td className="py-2.5 px-3 text-right font-mono text-[#166534] tabular-nums">
                          +{formatRupiah(entry.income)}
                        </td>
                        <td className="py-2.5 px-3 text-right font-mono text-[#B91C1C] tabular-nums">
                          -{formatRupiah(entry.expense)}
                        </td>
                        <td className="py-2.5 px-3 text-right font-mono font-bold text-[#1A211C] tabular-nums">
                          {formatRupiah(entry.closingBalance)}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </section>

          {/* Pertemuan Bulan Berikutnya */}
          <section className="p-4 bg-[#ECFDF5] border border-[#166534]/20 rounded-xl space-y-1.5">
            <div className="text-xs font-bold text-[#166534]">
              Jadwal Pertemuan Bulan Berikutnya
            </div>
            <div className="text-sm font-bold text-[#1A211C]">
              Tuan Rumah: {report.nextMeeting.hostName || 'Belum ditetapkan'}
              {report.nextMeeting.hostAddress
                ? ` (${report.nextMeeting.hostAddress})`
                : ''}
            </div>
            <div className="text-xs text-[#1A211C] tabular-nums">
              {report.nextMeeting.plannedDate
                ? formatTanggalIndonesia(report.nextMeeting.plannedDate)
                : 'Tanggal menyusul'}
              {report.nextMeeting.plannedTime
                ? ` · Pukul ${report.nextMeeting.plannedTime} WIB`
                : ''}
            </div>
            {report.nextMeeting.plannedAgenda && (
              <p className="text-xs text-[#556157] pt-1">
                Rencana agenda: {report.nextMeeting.plannedAgenda}
              </p>
            )}
          </section>

          <footer className="pt-4 border-t border-[#E2DDD2] text-xs text-[#556157] flex flex-wrap justify-between gap-2">
            <span>Ketua RT: {p.chairpersonName}</span>
            <span>Sekretaris RT: {p.secretaryName}</span>
          </footer>
        </article>
      </div>
    </div>
  );
}
