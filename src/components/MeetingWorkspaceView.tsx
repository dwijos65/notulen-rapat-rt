import { useEffect, useState } from 'react';
import {
  ArrowDown,
  ArrowLeft,
  ArrowUp,
  Check,
  CheckCircle2,
  Circle,
  Clock,
  Copy,
  ExternalLink,
  Link2,
  Lock,
  Pause,
  Play,
  Plus,
  Printer,
  RotateCcw,
  Save,
  Share2,
  Trash2,
  Unlock
} from 'lucide-react';
import { formatErrorDetail } from '../lib/firebase';
import { RupiahInput } from './RupiahInput';
import {
  computeTreasuryTotals,
  formatRupiah,
  formatTanggalIndonesia,
  generateId,
  Meeting,
  MeetingStatus,
  RTProfile,
  STATUS_LABELS,
  TREASURER_KEYS,
  TREASURER_META,
  TreasurerKey
} from '../types/rt';

interface MeetingWorkspaceViewProps {
  meeting: Meeting;
  profile: RTProfile;
  onBack: () => void;
  onSave: (updated: Meeting) => Promise<void>;
  onReopen: (meetingId: string) => Promise<void>;
  onOpenPrint: () => void;
  onPublishShare: (meeting: Meeting) => Promise<string>;
  onUnpublishShare: (meetingId: string, shareId: string) => Promise<void>;
}

type CockpitTab = 'notulen' | 'bendahara' | 'berikutnya';

export function MeetingWorkspaceView({
  meeting,
  profile,
  onBack,
  onSave,
  onReopen,
  onOpenPrint,
  onPublishShare,
  onUnpublishShare
}: MeetingWorkspaceViewProps) {
  const [draft, setDraft] = useState<Meeting>(meeting);
  const [isDirty, setIsDirty] = useState(false);
  const [saving, setSaving] = useState(false);
  const [saveNotice, setSaveNotice] = useState('');
  const [activeTab, setActiveTab] = useState<CockpitTab>('notulen');
  const [activeTreasurer, setActiveTreasurer] = useState<TreasurerKey>('umum');
  const [activeAgendaId, setActiveAgendaId] = useState<string>(
    meeting.agendaItems[0]?.id || ''
  );

  // MC live timer
  const [timerRunning, setTimerRunning] = useState(false);
  const [elapsedSeconds, setElapsedSeconds] = useState(0);

  // Share modal/panel state
  const [shareOpen, setShareOpen] = useState(false);
  const [publishing, setPublishing] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);
  const [workspaceError, setWorkspaceError] = useState('');

  // Sync external updates only when not dirty
  useEffect(() => {
    if (!isDirty) {
      setDraft(meeting);
    }
  }, [meeting, isDirty]);

  useEffect(() => {
    if (!timerRunning) return;
    const id = window.setInterval(() => {
      setElapsedSeconds((s) => s + 1);
    }, 1000);
    return () => window.clearInterval(id);
  }, [timerRunning]);

  const isLocked = draft.status === 'completed';

  function updateDraft(updater: (prev: Meeting) => Meeting) {
    setDraft((prev) => updater(prev));
    setIsDirty(true);
    setSaveNotice('');
  }

  async function handleSave(overrideStatus?: MeetingStatus): Promise<boolean> {
    setSaving(true);
    setSaveNotice('');
    setWorkspaceError('');
    try {
      const target = overrideStatus ? { ...draft, status: overrideStatus } : draft;
      await onSave(target);
      setDraft(target);
      setIsDirty(false);
      setSaveNotice(
        overrideStatus === 'completed'
          ? 'Rapat ditandai selesai & tersimpan.'
          : 'Perubahan tersimpan ke cloud.'
      );
      window.setTimeout(() => setSaveNotice(''), 3500);
      return true;
    } catch (err) {
      setWorkspaceError(`Gagal: ${formatErrorDetail(err)}`);
      return false;
    } finally {
      setSaving(false);
    }
  }

  async function handleReopen() {
    setSaving(true);
    setWorkspaceError('');
    try {
      await onReopen(draft.id);
      setDraft((prev) => ({ ...prev, status: 'in_progress' }));
      setIsDirty(false);
      setSaveNotice('Kunci dibuka. Rapat dapat disunting kembali.');
    } catch (err) {
      setWorkspaceError(`Gagal: ${formatErrorDetail(err)}`);
    } finally {
      setSaving(false);
    }
  }

  async function handlePublishOrUpdate() {
    setPublishing(true);
    setWorkspaceError('');
    try {
      if (isDirty && !isLocked) {
        await onSave(draft);
        setIsDirty(false);
      }
      const shareId = await onPublishShare(draft);
      setDraft((prev) => ({ ...prev, publishedShareId: shareId }));
    } catch (err) {
      setWorkspaceError(`Gagal: ${formatErrorDetail(err)}`);
    } finally {
      setPublishing(false);
    }
  }

  async function handleRevokeShare() {
    if (!draft.publishedShareId) return;
    setPublishing(true);
    setWorkspaceError('');
    try {
      await onUnpublishShare(draft.id, draft.publishedShareId);
      setDraft((prev) => ({ ...prev, publishedShareId: '' }));
    } catch (err) {
      setWorkspaceError(`Gagal: ${formatErrorDetail(err)}`);
    } finally {
      setPublishing(false);
    }
  }

  const shareUrl = draft.publishedShareId
    ? `${window.location.origin}${window.location.pathname}?laporan=${draft.publishedShareId}`
    : '';

  async function handleCopyShareUrl() {
    if (!shareUrl) return;
    await navigator.clipboard.writeText(shareUrl);
    setCopiedLink(true);
    window.setTimeout(() => setCopiedLink(false), 2500);
  }

  const formatTimer = (totalSec: number) => {
    const hrs = Math.floor(totalSec / 3600);
    const mins = Math.floor((totalSec % 3600) / 60);
    const secs = totalSec % 60;
    const pad = (n: number) => String(n).padStart(2, '0');
    return hrs > 0 ? `${pad(hrs)}:${pad(mins)}:${pad(secs)}` : `${pad(mins)}:${pad(secs)}`;
  };

  const treasuryTotals = computeTreasuryTotals(draft.treasurerReports);
  const doneAgendaCount = draft.agendaItems.filter((a) => a.isDone).length;

  // MC Agenda Helpers
  function moveAgendaItem(index: number, dir: -1 | 1) {
    if (isLocked) return;
    const target = index + dir;
    if (target < 0 || target >= draft.agendaItems.length) return;
    updateDraft((prev) => {
      const next = [...prev.agendaItems];
      const [moved] = next.splice(index, 1);
      next.splice(target, 0, moved);
      return { ...prev, agendaItems: next };
    });
  }

  function addAgendaItem() {
    if (isLocked || draft.agendaItems.length >= 25) return;
    const newItem = {
      id: generateId('ag'),
      timeSlot: '21:15',
      title: 'Sesi Tambahan',
      speaker: 'Sekretaris RT (MC)',
      mcNotes: '',
      durationMinutes: 10,
      isDone: false
    };
    updateDraft((prev) => ({
      ...prev,
      agendaItems: [...prev.agendaItems, newItem]
    }));
    setActiveAgendaId(newItem.id);
  }

  // Treasurer Helpers
  function updateTreasurerField(
    key: TreasurerKey,
    patch: Partial<Meeting['treasurerReports'][TreasurerKey]>
  ) {
    if (isLocked) return;
    updateDraft((prev) => {
      const current = prev.treasurerReports[key];
      const merged = { ...current, ...patch };
      merged.closingBalance =
        (Number(merged.openingBalance) || 0) +
        (Number(merged.income) || 0) -
        (Number(merged.expense) || 0);
      return {
        ...prev,
        treasurerReports: {
          ...prev.treasurerReports,
          [key]: merged
        }
      };
    });
  }

  function addTreasurerLineItem(key: TreasurerKey) {
    if (isLocked) return;
    const current = draft.treasurerReports[key];
    if (current.items.length >= 20) return;
    const nextItems = [
      ...current.items,
      {
        id: generateId('pos'),
        type: 'income' as const,
        description: '',
        amount: 0
      }
    ];
    updateTreasurerField(key, { items: nextItems });
  }

  function syncTotalsFromLineItems(key: TreasurerKey) {
    if (isLocked) return;
    const items = draft.treasurerReports[key].items;
    let inc = 0;
    let exp = 0;
    for (const item of items) {
      if (item.type === 'income') inc += Number(item.amount) || 0;
      else exp += Number(item.amount) || 0;
    }
    updateTreasurerField(key, { income: inc, expense: exp });
  }

  const currentTreasurer = draft.treasurerReports[activeTreasurer];

  return (
    <div className="space-y-5">
      {/* Top Action Bar */}
      <div className="bg-white border border-[#E2DDD2] rounded-xl p-4 flex flex-col xl:flex-row xl:items-center justify-between gap-4">
        <div className="flex items-start gap-3 min-w-0">
          <button
            type="button"
            onClick={onBack}
            className="p-2 text-[#556157] hover:text-[#1A211C] hover:bg-[#F7F5EE] rounded-lg transition-colors shrink-0"
            aria-label="Kembali ke daftar rapat"
          >
            <ArrowLeft className="w-4 h-4" />
          </button>
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2 text-xs text-[#556157]">
              <span className="font-semibold text-[#166534]">Mode Rapat Terpadu</span>
              <span aria-hidden="true">·</span>
              <span>{formatTanggalIndonesia(draft.meetingDate)}</span>
              <span aria-hidden="true">·</span>
              <span className="font-mono tabular-nums">{draft.startTime} WIB</span>
            </div>
            <h2 className="text-lg font-bold text-[#1A211C] truncate">
              {draft.title}
            </h2>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          {/* Status / Lock Control */}
          {isLocked ? (
            <button
              type="button"
              onClick={handleReopen}
              disabled={saving}
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-[#1A211C] bg-[#EFECE3] hover:bg-[#E2DDD2] rounded-lg transition-colors whitespace-nowrap"
            >
              <Unlock className="w-3.5 h-3.5 text-[#166534]" />
              Buka Kunci Edit
            </button>
          ) : (
            <div className="flex items-center gap-1 p-1 bg-[#EFECE3] rounded-lg">
              {(['scheduled', 'in_progress'] as MeetingStatus[]).map((st) => (
                <button
                  key={st}
                  type="button"
                  onClick={() => updateDraft((p) => ({ ...p, status: st }))}
                  className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                    draft.status === st
                      ? 'bg-white text-[#1A211C]'
                      : 'text-[#556157] hover:text-[#1A211C]'
                  }`}
                >
                  {STATUS_LABELS[st]}
                </button>
              ))}
              <button
                type="button"
                onClick={() => handleSave('completed')}
                disabled={saving}
                className="px-2.5 py-1 text-xs font-semibold text-[#166534] hover:bg-white rounded-md transition-colors whitespace-nowrap"
              >
                Tandai Selesai
              </button>
            </div>
          )}

          {!isLocked && (
            <button
              type="button"
              onClick={() => handleSave()}
              disabled={saving || !isDirty}
              className={`inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap ${
                isDirty
                  ? 'text-white bg-[#166534] hover:bg-[#14532D]'
                  : 'text-[#556157] bg-[#EFECE3]'
              }`}
            >
              <Save className="w-3.5 h-3.5" />
              {saving ? 'Menyimpan...' : isDirty ? 'Simpan Perubahan' : 'Tersimpan'}
            </button>
          )}

          <button
            type="button"
            onClick={() => {
              if (isDirty && !isLocked) {
                void handleSave().then((ok) => {
                  if (ok) onOpenPrint();
                });
              } else {
                onOpenPrint();
              }
            }}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-[#1A211C] bg-[#EFECE3] hover:bg-[#E2DDD2] rounded-lg transition-colors whitespace-nowrap"
          >
            <Printer className="w-3.5 h-3.5" />
            Cetak PDF Resmi
          </button>

          <button
            type="button"
            onClick={() => setShareOpen((v) => !v)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-[#166534] bg-[#ECFDF5] hover:bg-[#D1FAE5] border border-[#166534]/20 rounded-lg transition-colors whitespace-nowrap"
          >
            <Share2 className="w-3.5 h-3.5" />
            Tautan Warga
          </button>
        </div>
      </div>

      {/* Notices & Lock Banner */}
      {workspaceError && (
        <div
          role="alert"
          className="flex items-center justify-between gap-3 px-4 py-2.5 bg-[#FEF2F2] border border-[#FECACA] text-[#991B1B] rounded-lg text-xs"
        >
          <span>{workspaceError}</span>
          <button
            type="button"
            onClick={() => setWorkspaceError('')}
            className="font-semibold hover:underline shrink-0"
          >
            Tutup
          </button>
        </div>
      )}
      {(saveNotice || isLocked) && (
        <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-2.5 bg-white border border-[#E2DDD2] rounded-lg text-xs">
          {isLocked ? (
            <span className="inline-flex items-center gap-2 text-[#556157]">
              <Lock className="w-3.5 h-3.5 text-[#166534]" />
              Rapat berstatus <strong className="text-[#1A211C]">Selesai</strong> dan dikunci agar angka notulen tidak berubah tanpa sengaja. Klik <em>Buka Kunci Edit</em> jika ingin mengoreksi.
            </span>
          ) : (
            <span className="inline-flex items-center gap-1.5 text-[#166534] font-medium">
              <Check className="w-3.5 h-3.5" />
              {saveNotice}
            </span>
          )}
        </div>
      )}

      {/* Citizen Share Drawer */}
      {shareOpen && (
        <div className="bg-white border border-[#E2DDD2] rounded-xl p-5 space-y-4">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <h3 className="text-sm font-bold text-[#1A211C]">
                Tautan Baca Laporan Khusus Warga
              </h3>
              <p className="text-xs text-[#556157] mt-0.5">
                Warga dapat membaca hasil notulen, saldo empat bendahara, dan info tuan rumah bulan depan melalui tautan ini tanpa harus login. Catatan internal MC tidak ikut dibagikan.
              </p>
            </div>
            <button
              type="button"
              onClick={handlePublishOrUpdate}
              disabled={publishing}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-[#166534] hover:bg-[#14532D] disabled:opacity-60 rounded-lg whitespace-nowrap"
            >
              <Link2 className="w-3.5 h-3.5" />
              {publishing
                ? 'Memproses...'
                : draft.publishedShareId
                ? 'Perbarui Isi Tautan Warga'
                : 'Terbitkan Tautan Warga'}
            </button>
          </div>

          {draft.publishedShareId && (
            <div className="flex flex-col sm:flex-row sm:items-center gap-2 p-3 bg-[#FAF9F5] border border-[#E2DDD2] rounded-lg">
              <input
                type="text"
                readOnly
                value={shareUrl}
                className="flex-1 bg-transparent font-mono text-xs text-[#1A211C] focus:outline-none"
              />
              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={handleCopyShareUrl}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-[#1A211C] bg-white border border-[#E2DDD2] hover:bg-[#EFECE3] rounded-md whitespace-nowrap"
                >
                  {copiedLink ? <Check className="w-3.5 h-3.5 text-[#166534]" /> : <Copy className="w-3.5 h-3.5" />}
                  {copiedLink ? 'Tersalin' : 'Salin Tautan'}
                </button>
                <a
                  href={shareUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-semibold text-[#166534] bg-[#ECFDF5] rounded-md whitespace-nowrap"
                >
                  <ExternalLink className="w-3.5 h-3.5" />
                  Buka
                </a>
                <button
                  type="button"
                  onClick={handleRevokeShare}
                  disabled={publishing}
                  className="px-2.5 py-1.5 text-xs font-medium text-[#B91C1C] hover:bg-[#FEF2F2] rounded-md whitespace-nowrap"
                >
                  Nonaktifkan
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Main 2-Column Integrated Cockpit */}
      <div className="grid lg:grid-cols-12 gap-6 items-start">
        {/* LEFT COLUMN: Panduan Pembawa Acara (MC) */}
        <section className="lg:col-span-5 bg-white border border-[#E2DDD2] rounded-xl overflow-hidden">
          <div className="p-4 border-b border-[#E2DDD2] flex items-center justify-between gap-3 bg-[#FAF9F5]">
            <div>
              <h3 className="text-sm font-bold text-[#1A211C]">
                Panduan Pembawa Acara (MC)
              </h3>
              <p className="text-xs text-[#556157] tabular-nums">
                {doneAgendaCount} dari {draft.agendaItems.length} sesi selesai
              </p>
            </div>

            <div className="flex items-center gap-1.5 bg-white border border-[#E2DDD2] rounded-lg px-2.5 py-1.5">
              <Clock className="w-3.5 h-3.5 text-[#166534]" />
              <span className="font-mono text-xs font-semibold text-[#1A211C] tabular-nums">
                {formatTimer(elapsedSeconds)}
              </span>
              <button
                type="button"
                onClick={() => setTimerRunning((r) => !r)}
                className="p-1 text-[#166534] hover:bg-[#ECFDF5] rounded"
                aria-label={timerRunning ? 'Jeda timer MC' : 'Mulai timer MC'}
              >
                {timerRunning ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
              </button>
              <button
                type="button"
                onClick={() => {
                  setTimerRunning(false);
                  setElapsedSeconds(0);
                }}
                className="p-1 text-[#556157] hover:text-[#1A211C] rounded"
                aria-label="Reset timer MC"
              >
                <RotateCcw className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          <div className="divide-y divide-[#E2DDD2]">
            {draft.agendaItems.map((item, idx) => {
              const isSelected = activeAgendaId === item.id;
              return (
                <div
                  key={item.id}
                  className={`p-4 transition-colors ${
                    isSelected ? 'bg-[#ECFDF5]/60' : 'bg-white'
                  }`}
                >
                  <div className="flex items-start gap-3">
                    <button
                      type="button"
                      disabled={isLocked}
                      onClick={() =>
                        updateDraft((prev) => ({
                          ...prev,
                          agendaItems: prev.agendaItems.map((a) =>
                            a.id === item.id ? { ...a, isDone: !a.isDone } : a
                          )
                        }))
                      }
                      className="mt-0.5 text-[#166534] disabled:opacity-50 shrink-0"
                      aria-label={item.isDone ? 'Batalkan tanda selesai' : 'Tandai sesi selesai'}
                    >
                      {item.isDone ? (
                        <CheckCircle2 className="w-5 h-5" />
                      ) : (
                        <Circle className="w-5 h-5 text-[#556157]/60" />
                      )}
                    </button>

                    <div
                      className="flex-1 min-w-0 cursor-pointer"
                      onClick={() => setActiveAgendaId(item.id)}
                    >
                      <div className="flex items-center gap-2 text-xs text-[#556157]">
                        <span className="font-mono font-semibold text-[#166534] tabular-nums">
                          {item.timeSlot || '--:--'}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span className="tabular-nums">{item.durationMinutes} menit</span>
                        {item.speaker && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span className="truncate">{item.speaker}</span>
                          </>
                        )}
                      </div>
                      <div
                        className={`text-sm font-semibold mt-0.5 ${
                          item.isDone ? 'line-through text-[#556157]' : 'text-[#1A211C]'
                        }`}
                      >
                        {item.title}
                      </div>
                      {!isSelected && item.mcNotes && (
                        <p className="text-xs text-[#556157] mt-1 line-clamp-1">
                          {item.mcNotes}
                        </p>
                      )}
                    </div>
                  </div>

                  {isSelected && (
                    <div className="mt-3 pl-8 space-y-2.5">
                      <div className="grid grid-cols-3 gap-2">
                        <input
                          type="text"
                          disabled={isLocked}
                          value={item.timeSlot}
                          maxLength={20}
                          placeholder="Jam"
                          onChange={(e) =>
                            updateDraft((prev) => ({
                              ...prev,
                              agendaItems: prev.agendaItems.map((a) =>
                                a.id === item.id ? { ...a, timeSlot: e.target.value } : a
                              )
                            }))
                          }
                          className="px-2.5 py-1.5 text-xs font-mono bg-white border border-[#E2DDD2] rounded-md"
                        />
                        <input
                          type="number"
                          min={0}
                          max={360}
                          disabled={isLocked}
                          value={item.durationMinutes}
                          onChange={(e) =>
                            updateDraft((prev) => ({
                              ...prev,
                              agendaItems: prev.agendaItems.map((a) =>
                                a.id === item.id
                                  ? { ...a, durationMinutes: Number(e.target.value) || 0 }
                                  : a
                              )
                            }))
                          }
                          className="px-2.5 py-1.5 text-xs font-mono bg-white border border-[#E2DDD2] rounded-md"
                        />
                        <input
                          type="text"
                          disabled={isLocked}
                          value={item.speaker}
                          maxLength={100}
                          placeholder="Pembicara"
                          onChange={(e) =>
                            updateDraft((prev) => ({
                              ...prev,
                              agendaItems: prev.agendaItems.map((a) =>
                                a.id === item.id ? { ...a, speaker: e.target.value } : a
                              )
                            }))
                          }
                          className="px-2.5 py-1.5 text-xs bg-white border border-[#E2DDD2] rounded-md"
                        />
                      </div>

                      <input
                        type="text"
                        disabled={isLocked}
                        value={item.title}
                        maxLength={140}
                        placeholder="Judul sesi acara"
                        onChange={(e) =>
                          updateDraft((prev) => ({
                            ...prev,
                            agendaItems: prev.agendaItems.map((a) =>
                              a.id === item.id ? { ...a, title: e.target.value } : a
                            )
                          }))
                        }
                        className="w-full px-2.5 py-1.5 text-xs font-medium bg-white border border-[#E2DDD2] rounded-md"
                      />

                      <textarea
                        rows={2}
                        disabled={isLocked}
                        value={item.mcNotes}
                        maxLength={600}
                        placeholder="Catatan pengantar atau poin yang dibacakan MC..."
                        onChange={(e) =>
                          updateDraft((prev) => ({
                            ...prev,
                            agendaItems: prev.agendaItems.map((a) =>
                              a.id === item.id ? { ...a, mcNotes: e.target.value } : a
                            )
                          }))
                        }
                        className="w-full px-2.5 py-1.5 text-xs bg-white border border-[#E2DDD2] rounded-md leading-relaxed"
                      />

                      {!isLocked && (
                        <div className="flex items-center justify-between pt-1">
                          <div className="flex items-center gap-1">
                            <button
                              type="button"
                              onClick={() => moveAgendaItem(idx, -1)}
                              disabled={idx === 0}
                              className="p-1 text-[#556157] hover:text-[#1A211C] disabled:opacity-30"
                              aria-label="Naikkan urutan sesi"
                            >
                              <ArrowUp className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => moveAgendaItem(idx, 1)}
                              disabled={idx === draft.agendaItems.length - 1}
                              className="p-1 text-[#556157] hover:text-[#1A211C] disabled:opacity-30"
                              aria-label="Turunkan urutan sesi"
                            >
                              <ArrowDown className="w-3.5 h-3.5" />
                            </button>
                          </div>
                          <button
                            type="button"
                            onClick={() =>
                              updateDraft((prev) => ({
                                ...prev,
                                agendaItems: prev.agendaItems.filter((a) => a.id !== item.id)
                              }))
                            }
                            className="inline-flex items-center gap-1 text-xs text-[#B91C1C] hover:underline"
                          >
                            <Trash2 className="w-3 h-3" />
                            Hapus Sesi
                          </button>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              );
            })}
          </div>

          {!isLocked && (
            <div className="p-3 bg-[#FAF9F5] border-t border-[#E2DDD2]">
              <button
                type="button"
                onClick={addAgendaItem}
                className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-semibold text-[#166534] hover:bg-[#ECFDF5] rounded-lg transition-colors"
              >
                <Plus className="w-3.5 h-3.5" />
                Tambah Sesi Acara MC
              </button>
            </div>
          )}
        </section>

        {/* RIGHT COLUMN: Notulen + 4 Bendahara + Bulan Berikutnya */}
        <section className="lg:col-span-7 space-y-4">
          {/* Segmented Focus Tabs */}
          <div className="flex items-center gap-1 p-1 bg-[#EFECE3] rounded-xl overflow-x-auto">
            {(
              [
                ['notulen', 'Notulen & Kehadiran'],
                ['bendahara', 'Kas 4 Bendahara'],
                ['berikutnya', 'Tuan Rumah Bulan Depan']
              ] as const
            ).map(([tabId, label]) => (
              <button
                key={tabId}
                type="button"
                onClick={() => setActiveTab(tabId)}
                className={`flex-1 px-4 py-2 text-xs sm:text-sm font-semibold rounded-lg transition-colors whitespace-nowrap ${
                  activeTab === tabId
                    ? 'bg-white text-[#1A211C]'
                    : 'text-[#556157] hover:text-[#1A211C]'
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          {/* TAB 1: NOTULEN & KEHADIRAN */}
          {activeTab === 'notulen' && (
            <div className="bg-white border border-[#E2DDD2] rounded-xl p-6 space-y-6">
              {/* Info Pertemuan & Kehadiran */}
              <div className="space-y-4 pb-5 border-b border-[#E2DDD2]">
                <h3 className="text-sm font-bold text-[#1A211C]">
                  Identitas Pertemuan &amp; Daftar Hadir
                </h3>
                <div className="grid sm:grid-cols-2 gap-4">
                  <label className="block space-y-1">
                    <span className="text-xs font-medium text-[#556157]">Judul Pertemuan</span>
                    <input
                      type="text"
                      disabled={isLocked}
                      maxLength={160}
                      value={draft.title}
                      onChange={(e) =>
                        updateDraft((p) => ({ ...p, title: e.target.value }))
                      }
                      className="w-full px-3 py-2 text-sm border border-[#E2DDD2] rounded-lg"
                    />
                  </label>
                  <div className="grid grid-cols-2 gap-3">
                    <label className="block space-y-1">
                      <span className="text-xs font-medium text-[#556157]">Tanggal</span>
                      <input
                        type="date"
                        disabled={isLocked}
                        value={draft.meetingDate}
                        onChange={(e) =>
                          updateDraft((p) => ({ ...p, meetingDate: e.target.value }))
                        }
                        className="w-full px-3 py-2 text-sm border border-[#E2DDD2] rounded-lg"
                      />
                    </label>
                    <label className="block space-y-1">
                      <span className="text-xs font-medium text-[#556157]">Jam</span>
                      <input
                        type="time"
                        disabled={isLocked}
                        value={draft.startTime}
                        onChange={(e) =>
                          updateDraft((p) => ({ ...p, startTime: e.target.value }))
                        }
                        className="w-full px-3 py-2 text-sm border border-[#E2DDD2] rounded-lg"
                      />
                    </label>
                  </div>
                </div>

                <div className="grid sm:grid-cols-3 gap-4">
                  <label className="block space-y-1">
                    <span className="text-xs font-medium text-[#556157]">Tuan Rumah</span>
                    <input
                      type="text"
                      disabled={isLocked}
                      maxLength={120}
                      value={draft.hostName}
                      onChange={(e) =>
                        updateDraft((p) => ({ ...p, hostName: e.target.value }))
                      }
                      className="w-full px-3 py-2 text-sm border border-[#E2DDD2] rounded-lg"
                    />
                  </label>
                  <label className="block space-y-1">
                    <span className="text-xs font-medium text-[#556157]">Alamat / Blok</span>
                    <input
                      type="text"
                      disabled={isLocked}
                      maxLength={200}
                      value={draft.hostAddress}
                      onChange={(e) =>
                        updateDraft((p) => ({ ...p, hostAddress: e.target.value }))
                      }
                      className="w-full px-3 py-2 text-sm border border-[#E2DDD2] rounded-lg"
                    />
                  </label>
                  <label className="block space-y-1">
                    <span className="text-xs font-medium text-[#556157]">Jumlah Warga Hadir</span>
                    <input
                      type="number"
                      min={0}
                      max={5000}
                      disabled={isLocked}
                      value={draft.attendanceCount}
                      onChange={(e) =>
                        updateDraft((p) => ({
                          ...p,
                          attendanceCount: Math.max(0, Number(e.target.value) || 0)
                        }))
                      }
                      className="w-full px-3 py-2 text-sm font-mono tabular-nums border border-[#E2DDD2] rounded-lg"
                    />
                  </label>
                </div>
              </div>

              {/* Catatan Ringkas Pembuka */}
              <div className="space-y-2">
                <label className="block text-sm font-bold text-[#1A211C]">
                  Ringkasan Jalannya Rapat
                </label>
                <textarea
                  rows={3}
                  disabled={isLocked}
                  maxLength={3000}
                  value={draft.minutes.openingNotes}
                  onChange={(e) =>
                    updateDraft((p) => ({
                      ...p,
                      minutes: { ...p.minutes, openingNotes: e.target.value }
                    }))
                  }
                  placeholder="Catat suasana rapat, arahan Ketua RT, atau informasi umum untuk warga..."
                  className="w-full px-3 py-2 text-sm border border-[#E2DDD2] rounded-lg leading-relaxed"
                />
              </div>

              {/* Pokok Bahasan */}
              <div className="space-y-3 pt-2 border-t border-[#E2DDD2]">
                <div className="flex items-center justify-between">
                  <h4 className="text-sm font-bold text-[#1A211C]">
                    Pokok Bahasan &amp; Usulan Warga
                  </h4>
                  {!isLocked && (
                    <button
                      type="button"
                      onClick={() =>
                        updateDraft((p) => ({
                          ...p,
                          minutes: {
                            ...p.minutes,
                            discussionPoints: [
                              ...p.minutes.discussionPoints,
                              { id: generateId('dp'), topic: '', summary: '' }
                            ]
                          }
                        }))
                      }
                      className="inline-flex items-center gap-1 text-xs font-semibold text-[#166534] hover:underline"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      Tambah Topik
                    </button>
                  )}
                </div>

                {draft.minutes.discussionPoints.length === 0 ? (
                  <p className="text-xs text-[#556157]">
                    Belum ada pokok bahasan dicatat.
                  </p>
                ) : (
                  <div className="space-y-3">
                    {draft.minutes.discussionPoints.map((dp, idx) => (
                      <div
                        key={dp.id}
                        className="p-3.5 bg-[#FAF9F5] border border-[#E2DDD2] rounded-lg space-y-2"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-xs font-mono font-semibold text-[#556157]">
                            Topik {idx + 1}
                          </span>
                          {!isLocked && (
                            <button
                              type="button"
                              onClick={() =>
                                updateDraft((p) => ({
                                  ...p,
                                  minutes: {
                                    ...p.minutes,
                                    discussionPoints: p.minutes.discussionPoints.filter(
                                      (x) => x.id !== dp.id
                                    )
                                  }
                                }))
                              }
                              className="text-xs text-[#B91C1C] hover:underline"
                            >
                              Hapus
                            </button>
                          )}
                        </div>
                        <input
                          type="text"
                          disabled={isLocked}
                          maxLength={160}
                          value={dp.topic}
                          placeholder="Judul topik bahasan..."
                          onChange={(e) =>
                            updateDraft((p) => ({
                              ...p,
                              minutes: {
                                ...p.minutes,
                                discussionPoints: p.minutes.discussionPoints.map((x) =>
                                  x.id === dp.id ? { ...x, topic: e.target.value } : x
                                )
                              }
                            }))
                          }
                          className="w-full px-3 py-1.5 text-sm font-medium bg-white border border-[#E2DDD2] rounded-md"
                        />
                        <textarea
                          rows={2}
                          disabled={isLocked}
                          maxLength={1500}
                          value={dp.summary}
                          placeholder="Ringkasan masukan dan hasil pembahasan..."
                          onChange={(e) =>
                            updateDraft((p) => ({
                              ...p,
                              minutes: {
                                ...p.minutes,
                                discussionPoints: p.minutes.discussionPoints.map((x) =>
                                  x.id === dp.id ? { ...x, summary: e.target.value } : x
                                )
                              }
                            }))
                          }
                          className="w-full px-3 py-1.5 text-sm bg-white border border-[#E2DDD2] rounded-md"
                        />
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Keputusan Rapat */}
              <div className="space-y-3 pt-2 border-t border-[#E2DDD2]">
                <div className="flex items-center justify-between">
                  <h4 className="text-sm font-bold text-[#1A211C]">
                    Keputusan Rapat (Mufakat)
                  </h4>
                  {!isLocked && (
                    <button
                      type="button"
                      onClick={() =>
                        updateDraft((p) => ({
                          ...p,
                          minutes: {
                            ...p.minutes,
                            decisions: [...p.minutes.decisions, '']
                          }
                        }))
                      }
                      className="inline-flex items-center gap-1 text-xs font-semibold text-[#166534] hover:underline"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      Tambah Keputusan
                    </button>
                  )}
                </div>

                {draft.minutes.decisions.length === 0 ? (
                  <p className="text-xs text-[#556157]">
                    Belum ada keputusan rapat ditambahkan.
                  </p>
                ) : (
                  <div className="space-y-2">
                    {draft.minutes.decisions.map((dec, idx) => (
                      <div key={idx} className="flex items-center gap-2">
                        <span className="font-mono text-xs text-[#556157] w-6 shrink-0">
                          {idx + 1}.
                        </span>
                        <input
                          type="text"
                          disabled={isLocked}
                          maxLength={400}
                          value={dec}
                          placeholder="Tuliskan poin keputusan rapat..."
                          onChange={(e) =>
                            updateDraft((p) => ({
                              ...p,
                              minutes: {
                                ...p.minutes,
                                decisions: p.minutes.decisions.map((item, i) =>
                                  i === idx ? e.target.value : item
                                )
                              }
                            }))
                          }
                          className="flex-1 px-3 py-1.5 text-sm border border-[#E2DDD2] rounded-lg"
                        />
                        {!isLocked && (
                          <button
                            type="button"
                            onClick={() =>
                              updateDraft((p) => ({
                                ...p,
                                minutes: {
                                  ...p.minutes,
                                  decisions: p.minutes.decisions.filter((_, i) => i !== idx)
                                }
                              }))
                            }
                            className="p-1.5 text-[#556157] hover:text-[#B91C1C]"
                            aria-label="Hapus keputusan"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Tindak Lanjut & PIC */}
              <div className="space-y-3 pt-2 border-t border-[#E2DDD2]">
                <div className="flex items-center justify-between">
                  <h4 className="text-sm font-bold text-[#1A211C]">
                    Tindak Lanjut &amp; Penanggung Jawab
                  </h4>
                  {!isLocked && (
                    <button
                      type="button"
                      onClick={() =>
                        updateDraft((p) => ({
                          ...p,
                          minutes: {
                            ...p.minutes,
                            actionItems: [
                              ...p.minutes.actionItems,
                              {
                                id: generateId('act'),
                                task: '',
                                pic: '',
                                dueDate: '',
                                done: false
                              }
                            ]
                          }
                        }))
                      }
                      className="inline-flex items-center gap-1 text-xs font-semibold text-[#166534] hover:underline"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      Tambah Tugas
                    </button>
                  )}
                </div>

                {draft.minutes.actionItems.length === 0 ? (
                  <p className="text-xs text-[#556157]">
                    Belum ada daftar tindak lanjut.
                  </p>
                ) : (
                  <div className="space-y-2.5">
                    {draft.minutes.actionItems.map((act) => (
                      <div
                        key={act.id}
                        className="p-3 bg-[#FAF9F5] border border-[#E2DDD2] rounded-lg grid sm:grid-cols-12 gap-2 items-center"
                      >
                        <div className="sm:col-span-6 flex items-center gap-2">
                          <input
                            type="checkbox"
                            disabled={isLocked}
                            checked={act.done}
                            onChange={(e) =>
                              updateDraft((p) => ({
                                ...p,
                                minutes: {
                                  ...p.minutes,
                                  actionItems: p.minutes.actionItems.map((x) =>
                                    x.id === act.id ? { ...x, done: e.target.checked } : x
                                  )
                                }
                              }))
                            }
                            className="accent-[#166534]"
                          />
                          <input
                            type="text"
                            disabled={isLocked}
                            maxLength={240}
                            value={act.task}
                            placeholder="Tugas / tindak lanjut"
                            onChange={(e) =>
                              updateDraft((p) => ({
                                ...p,
                                minutes: {
                                  ...p.minutes,
                                  actionItems: p.minutes.actionItems.map((x) =>
                                    x.id === act.id ? { ...x, task: e.target.value } : x
                                  )
                                }
                              }))
                            }
                            className="w-full px-2.5 py-1.5 text-xs bg-white border border-[#E2DDD2] rounded-md"
                          />
                        </div>
                        <input
                          type="text"
                          disabled={isLocked}
                          maxLength={100}
                          value={act.pic}
                          placeholder="PIC / Seksi"
                          onChange={(e) =>
                            updateDraft((p) => ({
                              ...p,
                              minutes: {
                                ...p.minutes,
                                actionItems: p.minutes.actionItems.map((x) =>
                                  x.id === act.id ? { ...x, pic: e.target.value } : x
                                )
                              }
                            }))
                          }
                          className="sm:col-span-3 px-2.5 py-1.5 text-xs bg-white border border-[#E2DDD2] rounded-md"
                        />
                        <div className="sm:col-span-3 flex items-center gap-1.5">
                          <input
                            type="date"
                            disabled={isLocked}
                            value={act.dueDate}
                            onChange={(e) =>
                              updateDraft((p) => ({
                                ...p,
                                minutes: {
                                  ...p.minutes,
                                  actionItems: p.minutes.actionItems.map((x) =>
                                    x.id === act.id ? { ...x, dueDate: e.target.value } : x
                                  )
                                }
                              }))
                            }
                            className="flex-1 min-w-0 px-2 py-1.5 text-xs bg-white border border-[#E2DDD2] rounded-md"
                          />
                          {!isLocked && (
                            <button
                              type="button"
                              onClick={() =>
                                updateDraft((p) => ({
                                  ...p,
                                  minutes: {
                                    ...p.minutes,
                                    actionItems: p.minutes.actionItems.filter(
                                      (x) => x.id !== act.id
                                    )
                                  }
                                }))
                              }
                              className="p-1 text-[#556157] hover:text-[#B91C1C]"
                              aria-label="Hapus tugas"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}

          {/* TAB 2: KAS 4 BENDAHARA */}
          {activeTab === 'bendahara' && (
            <div className="space-y-4">
              {/* Combined 4-Treasurer Bar */}
              <div className="bg-[#166534] text-white rounded-xl p-5 grid grid-cols-2 sm:grid-cols-4 gap-4">
                <div>
                  <div className="text-xs text-[#ECFDF5]/80">Saldo Awal Gabungan</div>
                  <div className="font-mono text-sm sm:text-base font-bold tabular-nums mt-0.5">
                    {formatRupiah(treasuryTotals.openingTotal)}
                  </div>
                </div>
                <div>
                  <div className="text-xs text-[#ECFDF5]/80">Total Pemasukan</div>
                  <div className="font-mono text-sm sm:text-base font-bold tabular-nums mt-0.5">
                    +{formatRupiah(treasuryTotals.incomeTotal)}
                  </div>
                </div>
                <div>
                  <div className="text-xs text-[#ECFDF5]/80">Total Pengeluaran</div>
                  <div className="font-mono text-sm sm:text-base font-bold tabular-nums mt-0.5">
                    -{formatRupiah(treasuryTotals.expenseTotal)}
                  </div>
                </div>
                <div>
                  <div className="text-xs text-[#ECFDF5]/80">Total Kas Akhir RT</div>
                  <div className="font-mono text-base sm:text-lg font-bold tabular-nums mt-0.5">
                    {formatRupiah(treasuryTotals.closingTotal)}
                  </div>
                </div>
              </div>

              {/* Selector for the 4 Treasurers */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                {TREASURER_KEYS.map((key) => {
                  const meta = TREASURER_META[key];
                  const entry = draft.treasurerReports[key];
                  const active = activeTreasurer === key;
                  return (
                    <button
                      key={key}
                      type="button"
                      onClick={() => setActiveTreasurer(key)}
                      className={`p-3 text-left rounded-xl border transition-colors ${
                        active
                          ? 'bg-white border-[#166534] ring-1 ring-[#166534]'
                          : 'bg-white border-[#E2DDD2] hover:bg-[#FAF9F5]'
                      }`}
                    >
                      <div className="text-xs font-semibold text-[#1A211C] truncate">
                        {meta.label}
                      </div>
                      <div className="font-mono text-sm font-bold text-[#166534] tabular-nums mt-1">
                        {formatRupiah(entry.closingBalance)}
                      </div>
                    </button>
                  );
                })}
              </div>

              {/* Active Treasurer Detail Form */}
              <div className="bg-white border border-[#E2DDD2] rounded-xl p-6 space-y-5">
                <div className="flex flex-wrap items-start justify-between gap-2 border-b border-[#E2DDD2] pb-3">
                  <div>
                    <h3 className="text-base font-bold text-[#1A211C]">
                      Laporan {TREASURER_META[activeTreasurer].label}
                    </h3>
                    <p className="text-xs text-[#556157]">
                      {TREASURER_META[activeTreasurer].description}
                    </p>
                  </div>
                  <div className="text-right">
                    <span className="text-xs text-[#556157]">Saldo Akhir</span>
                    <div className="font-mono text-lg font-bold text-[#166534] tabular-nums">
                      {formatRupiah(currentTreasurer.closingBalance)}
                    </div>
                  </div>
                </div>

                <div className="grid sm:grid-cols-2 gap-4">
                  <label className="block space-y-1">
                    <span className="text-xs font-semibold text-[#1A211C]">
                      Nama Bendahara
                    </span>
                    <input
                      type="text"
                      disabled={isLocked}
                      maxLength={100}
                      value={currentTreasurer.treasurerName}
                      placeholder="Contoh: Bapak / Ibu ..."
                      onChange={(e) =>
                        updateTreasurerField(activeTreasurer, {
                          treasurerName: e.target.value
                        })
                      }
                      className="w-full px-3 py-2 text-sm border border-[#E2DDD2] rounded-lg"
                    />
                  </label>
                  <label className="block space-y-1">
                    <span className="text-xs font-semibold text-[#1A211C]">
                      Saldo Awal (Rp)
                    </span>
                    <RupiahInput
                      value={currentTreasurer.openingBalance}
                      allowNegative
                      disabled={isLocked}
                      variant="primary"
                      tone="neutral"
                      ariaLabel="Saldo Awal"
                      onChange={(val) =>
                        updateTreasurerField(activeTreasurer, {
                          openingBalance: val
                        })
                      }
                    />
                  </label>
                </div>

                <div className="grid sm:grid-cols-2 gap-4">
                  <label className="block space-y-1">
                    <span className="text-xs font-semibold text-[#166534]">
                      Total Pemasukan Bulan Ini (Rp)
                    </span>
                    <RupiahInput
                      value={currentTreasurer.income}
                      disabled={isLocked}
                      variant="primary"
                      tone="income"
                      ariaLabel="Total Pemasukan Bulan Ini"
                      onChange={(val) =>
                        updateTreasurerField(activeTreasurer, {
                          income: Math.max(0, val)
                        })
                      }
                    />
                  </label>
                  <label className="block space-y-1">
                    <span className="text-xs font-semibold text-[#B91C1C]">
                      Total Pengeluaran Bulan Ini (Rp)
                    </span>
                    <RupiahInput
                      value={currentTreasurer.expense}
                      disabled={isLocked}
                      variant="primary"
                      tone="expense"
                      ariaLabel="Total Pengeluaran Bulan Ini"
                      onChange={(val) =>
                        updateTreasurerField(activeTreasurer, {
                          expense: Math.max(0, val)
                        })
                      }
                    />
                  </label>
                </div>

                {/* Optional Itemized Lines */}
                <div className="space-y-3 pt-2 border-t border-[#E2DDD2]">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-xs font-bold text-[#1A211C]">
                      Rincian Pos Pemasukan / Pengeluaran (Opsional)
                    </span>
                    {!isLocked && (
                      <div className="flex items-center gap-3">
                        {currentTreasurer.items.length > 0 && (
                          <button
                            type="button"
                            onClick={() => syncTotalsFromLineItems(activeTreasurer)}
                            className="text-xs font-semibold text-[#166534] hover:underline"
                          >
                            Hitung Total dari Rincian
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => addTreasurerLineItem(activeTreasurer)}
                          className="inline-flex items-center gap-1 text-xs font-semibold text-[#166534] hover:underline"
                        >
                          <Plus className="w-3.5 h-3.5" />
                          Tambah Baris
                        </button>
                      </div>
                    )}
                  </div>

                  {currentTreasurer.items.length > 0 && (
                    <div className="space-y-2">
                      {currentTreasurer.items.map((line) => (
                        <div
                          key={line.id}
                          className="grid sm:grid-cols-12 gap-2 items-center"
                        >
                          <select
                            disabled={isLocked}
                            value={line.type}
                            onChange={(e) => {
                              const nextType =
                                e.target.value === 'expense' ? 'expense' : 'income';
                              updateTreasurerField(activeTreasurer, {
                                items: currentTreasurer.items.map((x) =>
                                  x.id === line.id ? { ...x, type: nextType } : x
                                )
                              });
                            }}
                            className="sm:col-span-3 px-2.5 py-1.5 text-xs bg-white border border-[#E2DDD2] rounded-md"
                          >
                            <option value="income">Pemasukan</option>
                            <option value="expense">Pengeluaran</option>
                          </select>
                          <input
                            type="text"
                            disabled={isLocked}
                            maxLength={160}
                            value={line.description}
                            placeholder="Keterangan transaksi..."
                            onChange={(e) =>
                              updateTreasurerField(activeTreasurer, {
                                items: currentTreasurer.items.map((x) =>
                                  x.id === line.id
                                    ? { ...x, description: e.target.value }
                                    : x
                                )
                              })
                            }
                            className="sm:col-span-5 px-2.5 py-1.5 text-xs border border-[#E2DDD2] rounded-md"
                          />
                          <div className="sm:col-span-3">
                            <RupiahInput
                              value={line.amount}
                              disabled={isLocked}
                              variant="compact"
                              tone={line.type === 'income' ? 'income' : 'expense'}
                              ariaLabel="Nominal transaksi"
                              onChange={(val) =>
                                updateTreasurerField(activeTreasurer, {
                                  items: currentTreasurer.items.map((x) =>
                                    x.id === line.id
                                      ? { ...x, amount: Math.max(0, val) }
                                      : x
                                  )
                                })
                              }
                            />
                          </div>
                          {!isLocked && (
                            <button
                              type="button"
                              onClick={() =>
                                updateTreasurerField(activeTreasurer, {
                                  items: currentTreasurer.items.filter(
                                    (x) => x.id !== line.id
                                  )
                                })
                              }
                              className="sm:col-span-1 p-1 text-[#556157] hover:text-[#B91C1C]"
                              aria-label="Hapus baris"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                <label className="block space-y-1">
                  <span className="text-xs font-semibold text-[#1A211C]">
                    Catatan Laporan {TREASURER_META[activeTreasurer].label}
                  </span>
                  <textarea
                    rows={2}
                    disabled={isLocked}
                    maxLength={1000}
                    value={currentTreasurer.notes}
                    placeholder="Contoh: Tunggakan iuran, rencana pemakaian kas bulan depan, atau keterangan kuitansi..."
                    onChange={(e) =>
                      updateTreasurerField(activeTreasurer, { notes: e.target.value })
                    }
                    className="w-full px-3 py-2 text-sm border border-[#E2DDD2] rounded-lg"
                  />
                </label>
              </div>
            </div>
          )}

          {/* TAB 3: PERTEMUAN BULAN BERIKUTNYA */}
          {activeTab === 'berikutnya' && (
            <div className="bg-white border border-[#E2DDD2] rounded-xl p-6 space-y-5">
              <div className="border-b border-[#E2DDD2] pb-3">
                <h3 className="text-base font-bold text-[#1A211C]">
                  Jadwal &amp; Tuan Rumah Pertemuan Bulan Berikutnya
                </h3>
                <p className="text-xs text-[#556157] mt-1">
                  Data ini akan dicantumkan di akhir dokumen PDF resmi dan tautan warga, serta otomatis menjadi acuan saat membuat jadwal rapat bulan depan.
                </p>
              </div>

              <div className="grid sm:grid-cols-2 gap-4">
                <label className="block space-y-1.5">
                  <span className="text-xs font-semibold text-[#1A211C]">
                    Di Rumah Siapa (Nama Tuan Rumah)
                  </span>
                  <input
                    type="text"
                    disabled={isLocked}
                    maxLength={120}
                    value={draft.nextMeeting.hostName}
                    placeholder="Contoh: Ibu Siti Aminah"
                    onChange={(e) =>
                      updateDraft((p) => ({
                        ...p,
                        nextMeeting: { ...p.nextMeeting, hostName: e.target.value }
                      }))
                    }
                    className="w-full px-3 py-2 text-sm border border-[#E2DDD2] rounded-lg"
                  />
                </label>

                <label className="block space-y-1.5">
                  <span className="text-xs font-semibold text-[#1A211C]">
                    Alamat / Blok Rumah
                  </span>
                  <input
                    type="text"
                    disabled={isLocked}
                    maxLength={200}
                    value={draft.nextMeeting.hostAddress}
                    placeholder="Contoh: Blok A1 No. 05"
                    onChange={(e) =>
                      updateDraft((p) => ({
                        ...p,
                        nextMeeting: { ...p.nextMeeting, hostAddress: e.target.value }
                      }))
                    }
                    className="w-full px-3 py-2 text-sm border border-[#E2DDD2] rounded-lg"
                  />
                </label>
              </div>

              <div className="grid sm:grid-cols-2 gap-4">
                <label className="block space-y-1.5">
                  <span className="text-xs font-semibold text-[#1A211C]">
                    Tanggal Pertemuan Berikutnya
                  </span>
                  <input
                    type="date"
                    disabled={isLocked}
                    value={draft.nextMeeting.plannedDate}
                    onChange={(e) =>
                      updateDraft((p) => ({
                        ...p,
                        nextMeeting: { ...p.nextMeeting, plannedDate: e.target.value }
                      }))
                    }
                    className="w-full px-3 py-2 text-sm border border-[#E2DDD2] rounded-lg"
                  />
                </label>

                <label className="block space-y-1.5">
                  <span className="text-xs font-semibold text-[#1A211C]">
                    Jam Mulai (WIB)
                  </span>
                  <input
                    type="time"
                    disabled={isLocked}
                    value={draft.nextMeeting.plannedTime}
                    onChange={(e) =>
                      updateDraft((p) => ({
                        ...p,
                        nextMeeting: { ...p.nextMeeting, plannedTime: e.target.value }
                      }))
                    }
                    className="w-full px-3 py-2 text-sm border border-[#E2DDD2] rounded-lg"
                  />
                </label>
              </div>

              <label className="block space-y-1.5">
                <span className="text-xs font-semibold text-[#1A211C]">
                  Agenda / Titipan Pembahasan Bulan Depan
                </span>
                <textarea
                  rows={3}
                  disabled={isLocked}
                  maxLength={600}
                  value={draft.nextMeeting.plannedAgenda}
                  placeholder="Contoh: Persiapan HUT RI, evaluasi ronda malam, dan laporan kas empat bendahara..."
                  onChange={(e) =>
                    updateDraft((p) => ({
                      ...p,
                      nextMeeting: { ...p.nextMeeting, plannedAgenda: e.target.value }
                    }))
                  }
                  className="w-full px-3 py-2 text-sm border border-[#E2DDD2] rounded-lg"
                />
              </label>

              {draft.nextMeeting.hostName && (
                <div className="p-4 bg-[#ECFDF5] border border-[#166534]/20 rounded-lg text-xs text-[#1A211C] space-y-1">
                  <div className="font-semibold text-[#166534]">
                    Pratinjau Pengumuman Pertemuan Berikutnya:
                  </div>
                  <p>
                    Pertemuan warga bulan depan akan bertempat di kediaman{' '}
                    <strong>{draft.nextMeeting.hostName}</strong>
                    {draft.nextMeeting.hostAddress
                      ? ` (${draft.nextMeeting.hostAddress})`
                      : ''}{' '}
                    pada{' '}
                    <strong>
                      {draft.nextMeeting.plannedDate
                        ? formatTanggalIndonesia(draft.nextMeeting.plannedDate)
                        : 'tanggal yang akan dikonfirmasi'}
                    </strong>
                    {draft.nextMeeting.plannedTime
                      ? ` pukul ${draft.nextMeeting.plannedTime} WIB`
                      : ''}
                    .
                  </p>
                </div>
              )}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
