import { useState } from 'react';
import { X } from 'lucide-react';
import { formatErrorDetail } from '../lib/firebase';
import {
  createDefaultAgendaItems,
  createEmptyTreasurerReports,
  generateId,
  Meeting,
  sanitizeDate,
  sanitizeTime
} from '../types/rt';

interface NewMeetingModalProps {
  previousMeeting?: Meeting | null;
  onClose: () => void;
  onCreate: (draft: Omit<Meeting, 'id' | 'ownerId' | 'createdAt' | 'updatedAt'>) => Promise<void>;
}

export function NewMeetingModal({
  previousMeeting,
  onClose,
  onCreate
}: NewMeetingModalProps) {
  const defaultDate = sanitizeDate(
    previousMeeting?.nextMeeting?.plannedDate || '',
    new Date().toISOString().slice(0, 10)
  );
  const defaultTime = sanitizeTime(
    previousMeeting?.nextMeeting?.plannedTime || '',
    '19:30'
  );
  const defaultHost = previousMeeting?.nextMeeting?.hostName || '';
  const defaultAddress = previousMeeting?.nextMeeting?.hostAddress || '';
  const defaultAgendaNote = previousMeeting?.nextMeeting?.plannedAgenda || '';

  const monthTitle = new Intl.DateTimeFormat('id-ID', {
    month: 'long',
    year: 'numeric'
  }).format(
    defaultDate && /^\d{4}-\d{2}-\d{2}$/.test(defaultDate)
      ? new Date(
          Number(defaultDate.slice(0, 4)),
          Number(defaultDate.slice(5, 7)) - 1,
          Number(defaultDate.slice(8, 10))
        )
      : new Date()
  );

  const [title, setTitle] = useState(`Rapat Rutin Warga Bulan ${monthTitle}`);
  const [meetingDate, setMeetingDate] = useState(defaultDate);
  const [startTime, setStartTime] = useState(defaultTime);
  const [hostName, setHostName] = useState(defaultHost);
  const [hostAddress, setHostAddress] = useState(defaultAddress);
  const [carryOverBalances, setCarryOverBalances] = useState(Boolean(previousMeeting));
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState('');

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    setSubmitError('');
    try {
      const treasurerReports = createEmptyTreasurerReports(
        carryOverBalances && previousMeeting ? previousMeeting.treasurerReports : undefined
      );

      await onCreate({
        title: title.trim() || 'Rapat Rutin Warga RT',
        meetingDate,
        startTime,
        hostName: hostName.trim() || 'Balai Warga RT',
        hostAddress: hostAddress.trim(),
        status: 'scheduled',
        attendanceCount: 0,
        agendaItems: createDefaultAgendaItems(),
        minutes: {
          openingNotes: '',
          discussionPoints: defaultAgendaNote
            ? [
                {
                  id: generateId('dp'),
                  topic: 'Agenda Titipan Bulan Lalu',
                  summary: defaultAgendaNote
                }
              ]
            : [],
          decisions: [],
          actionItems: []
        },
        treasurerReports,
        nextMeeting: {
          hostName: '',
          hostAddress: '',
          plannedDate: '',
          plannedTime: '19:30',
          plannedAgenda: ''
        },
        publishedShareId: ''
      });
    } catch (err) {
      setSubmitError(`Gagal: ${formatErrorDetail(err)}`);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40">
      <div className="bg-white border border-[#E2DDD2] rounded-xl max-w-lg w-full p-6 space-y-5">
        <div className="flex items-center justify-between border-b border-[#E2DDD2] pb-3">
          <h2 className="text-lg font-bold text-[#1A211C]">
            Jadwalkan Rapat Warga Baru
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 text-[#556157] hover:text-[#1A211C] rounded-lg"
            aria-label="Tutup modal"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <label className="block space-y-1.5">
            <span className="text-xs font-semibold text-[#1A211C]">Judul Rapat</span>
            <input
              type="text"
              required
              maxLength={160}
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="w-full px-3 py-2 text-sm bg-white border border-[#E2DDD2] rounded-lg focus:outline-none focus:border-[#166534]"
            />
          </label>

          <div className="grid grid-cols-2 gap-4">
            <label className="block space-y-1.5">
              <span className="text-xs font-semibold text-[#1A211C]">Tanggal</span>
              <input
                type="date"
                required
                value={meetingDate}
                onChange={(e) => setMeetingDate(e.target.value)}
                className="w-full px-3 py-2 text-sm bg-white border border-[#E2DDD2] rounded-lg focus:outline-none focus:border-[#166534]"
              />
            </label>
            <label className="block space-y-1.5">
              <span className="text-xs font-semibold text-[#1A211C]">Jam Mulai</span>
              <input
                type="time"
                required
                value={startTime}
                onChange={(e) => setStartTime(e.target.value)}
                className="w-full px-3 py-2 text-sm bg-white border border-[#E2DDD2] rounded-lg focus:outline-none focus:border-[#166534]"
              />
            </label>
          </div>

          <label className="block space-y-1.5">
            <span className="text-xs font-semibold text-[#1A211C]">
              Tuan Rumah Pertemuan
            </span>
            <input
              type="text"
              required
              maxLength={120}
              value={hostName}
              onChange={(e) => setHostName(e.target.value)}
              placeholder="Contoh: Bapak Slamet Riyadi"
              className="w-full px-3 py-2 text-sm bg-white border border-[#E2DDD2] rounded-lg focus:outline-none focus:border-[#166534]"
            />
          </label>

          <label className="block space-y-1.5">
            <span className="text-xs font-semibold text-[#1A211C]">
              Alamat / Blok Rumah
            </span>
            <input
              type="text"
              maxLength={200}
              value={hostAddress}
              onChange={(e) => setHostAddress(e.target.value)}
              placeholder="Contoh: Blok C2 No. 11"
              className="w-full px-3 py-2 text-sm bg-white border border-[#E2DDD2] rounded-lg focus:outline-none focus:border-[#166534]"
            />
          </label>

          {previousMeeting && (
            <label className="flex items-start gap-2.5 p-3 bg-[#FAF9F5] border border-[#E2DDD2] rounded-lg cursor-pointer">
              <input
                type="checkbox"
                checked={carryOverBalances}
                onChange={(e) => setCarryOverBalances(e.target.checked)}
                className="mt-0.5 accent-[#166534]"
              />
              <span className="text-xs text-[#556157] leading-relaxed">
                Tarik otomatis <strong className="text-[#1A211C]">saldo akhir 4 bendahara</strong> dari rapat sebelumnya ({previousMeeting.title}) sebagai saldo awal rapat ini.
              </span>
            </label>
          )}

          {submitError && (
            <div
              role="alert"
              className="p-3 bg-[#FEF2F2] border border-[#FECACA] text-[#991B1B] rounded-lg text-xs break-words"
            >
              {submitError}
            </div>
          )}

          <div className="pt-2 flex items-center justify-end gap-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-sm font-medium text-[#556157] hover:text-[#1A211C] rounded-lg"
            >
              Batal
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="px-4 py-2 text-sm font-semibold text-white bg-[#166534] hover:bg-[#14532D] disabled:opacity-60 rounded-lg transition-colors whitespace-nowrap"
            >
              {submitting ? 'Membuat...' : 'Buat & Buka Mode Rapat'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
