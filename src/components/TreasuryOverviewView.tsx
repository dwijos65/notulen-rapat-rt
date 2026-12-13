import {
  computeTreasuryTotals,
  formatRupiah,
  formatTanggalSingkat,
  Meeting,
  TREASURER_KEYS,
  TREASURER_META
} from '../types/rt';

interface TreasuryOverviewViewProps {
  meetings: Meeting[];
  onOpenMeeting: (meetingId: string) => void;
}

export function TreasuryOverviewView({
  meetings,
  onOpenMeeting
}: TreasuryOverviewViewProps) {
  const latest = meetings.find((m) => m.status === 'completed') || meetings[0] || null;

  if (!latest) {
    return (
      <div className="bg-white border border-[#E2DDD2] rounded-xl p-8 text-center space-y-2">
        <h2 className="text-base font-semibold text-[#1A211C]">
          Belum Ada Data Keuangan Bendahara
        </h2>
        <p className="text-sm text-[#556157]">
          Buat jadwal rapat terlebih dahulu untuk mencatat laporan Bendahara Umum, Sosial, Retribusi, dan Inventaris.
        </p>
      </div>
    );
  }

  const latestTotals = computeTreasuryTotals(latest.treasurerReports);

  return (
    <div className="space-y-8">
      <section className="space-y-3">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <div>
            <h2 className="text-lg font-bold text-[#1A211C]">
              Ringkasan Saldo Empat Bendahara Terkini
            </h2>
            <p className="text-xs text-[#556157]">
              Sumber: {latest.title} · {formatTanggalSingkat(latest.meetingDate)}
            </p>
          </div>
          <div className="text-sm font-semibold text-[#166534] font-mono tabular-nums">
            Total Gabungan: {formatRupiah(latestTotals.closingTotal)}
          </div>
        </div>

        <div className="grid md:grid-cols-2 gap-4">
          {TREASURER_KEYS.map((key) => {
            const meta = TREASURER_META[key];
            const entry = latest.treasurerReports[key];
            const netChange = (entry.income || 0) - (entry.expense || 0);
            return (
              <div
                key={key}
                className="bg-white border border-[#E2DDD2] rounded-xl p-5 space-y-4"
              >
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <h3 className="text-base font-bold text-[#1A211C]">
                      {meta.label}
                    </h3>
                    <p className="text-xs text-[#556157] mt-0.5">
                      {entry.treasurerName
                        ? `Penanggung jawab: ${entry.treasurerName}`
                        : meta.description}
                    </p>
                  </div>
                  <div className="text-right">
                    <div className="text-xs text-[#556157]">Saldo Akhir</div>
                    <div className="font-mono text-lg font-bold text-[#166534] tabular-nums">
                      {formatRupiah(entry.closingBalance)}
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-3 gap-3 pt-3 border-t border-[#E2DDD2] text-xs">
                  <div>
                    <div className="text-[#556157]">Saldo Awal</div>
                    <div className="font-mono font-semibold text-[#1A211C] tabular-nums mt-0.5">
                      {formatRupiah(entry.openingBalance)}
                    </div>
                  </div>
                  <div>
                    <div className="text-[#556157]">Pemasukan</div>
                    <div className="font-mono font-semibold text-[#166534] tabular-nums mt-0.5">
                      +{formatRupiah(entry.income)}
                    </div>
                  </div>
                  <div>
                    <div className="text-[#556157]">Pengeluaran</div>
                    <div className="font-mono font-semibold text-[#B91C1C] tabular-nums mt-0.5">
                      -{formatRupiah(entry.expense)}
                    </div>
                  </div>
                </div>

                {entry.notes && (
                  <p className="text-xs text-[#556157] bg-[#FAF9F5] border border-[#E2DDD2] rounded-lg p-3 leading-relaxed">
                    {entry.notes}
                  </p>
                )}

                <div className="text-xs text-[#556157] flex items-center justify-between">
                  <span>Selisih bulan ini</span>
                  <span
                    className={`font-mono font-semibold tabular-nums ${
                      netChange >= 0 ? 'text-[#166534]' : 'text-[#B91C1C]'
                    }`}
                  >
                    {netChange >= 0 ? '+' : ''}
                    {formatRupiah(netChange)}
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      <section className="space-y-3">
        <h3 className="text-base font-bold text-[#1A211C]">
          Riwayat Laporan Kas Per Pertemuan
        </h3>
        <div className="bg-white border border-[#E2DDD2] rounded-xl overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-[#E2DDD2] bg-[#FAF9F5] text-xs font-semibold text-[#556157]">
                  <th className="py-3 px-4">Tanggal</th>
                  <th className="py-3 px-4">Rapat</th>
                  <th className="py-3 px-4 text-right">B. Umum</th>
                  <th className="py-3 px-4 text-right">B. Sosial</th>
                  <th className="py-3 px-4 text-right">B. Retribusi</th>
                  <th className="py-3 px-4 text-right">B. Inventaris</th>
                  <th className="py-3 px-4 text-right">Total Akhir</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E2DDD2] text-sm">
                {meetings.map((m) => {
                  const totals = computeTreasuryTotals(m.treasurerReports);
                  return (
                    <tr
                      key={m.id}
                      onClick={() => onOpenMeeting(m.id)}
                      className="hover:bg-[#FAF9F5] cursor-pointer transition-colors"
                    >
                      <td className="py-3 px-4 font-mono text-xs text-[#556157] tabular-nums whitespace-nowrap">
                        {formatTanggalSingkat(m.meetingDate)}
                      </td>
                      <td className="py-3 px-4 font-medium text-[#1A211C]">
                        {m.title}
                      </td>
                      <td className="py-3 px-4 text-right font-mono text-xs tabular-nums whitespace-nowrap">
                        {formatRupiah(m.treasurerReports.umum.closingBalance)}
                      </td>
                      <td className="py-3 px-4 text-right font-mono text-xs tabular-nums whitespace-nowrap">
                        {formatRupiah(m.treasurerReports.sosial.closingBalance)}
                      </td>
                      <td className="py-3 px-4 text-right font-mono text-xs tabular-nums whitespace-nowrap">
                        {formatRupiah(m.treasurerReports.retribusi.closingBalance)}
                      </td>
                      <td className="py-3 px-4 text-right font-mono text-xs tabular-nums whitespace-nowrap">
                        {formatRupiah(m.treasurerReports.inventaris.closingBalance)}
                      </td>
                      <td className="py-3 px-4 text-right font-mono text-xs font-bold text-[#166534] tabular-nums whitespace-nowrap">
                        {formatRupiah(totals.closingTotal)}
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
