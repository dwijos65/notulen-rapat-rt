export type MeetingStatus = 'scheduled' | 'in_progress' | 'completed';

export type TreasurerKey = 'umum' | 'sosial' | 'retribusi' | 'inventaris';

export interface RTProfile {
  ownerId: string;
  rtNumber: string;
  rwNumber: string;
  neighborhoodName: string;
  kelurahan: string;
  kecamatan: string;
  kota: string;
  chairpersonName: string;
  secretaryName: string;
  secretariatAddress: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface ProfileSnapshot {
  rtNumber: string;
  rwNumber: string;
  neighborhoodName: string;
  kelurahan: string;
  kecamatan: string;
  kota: string;
  chairpersonName: string;
  secretaryName: string;
  secretariatAddress: string;
}

export interface AgendaItem {
  id: string;
  timeSlot: string;
  title: string;
  speaker: string;
  mcNotes: string;
  durationMinutes: number;
  isDone: boolean;
}

export interface DiscussionPoint {
  id: string;
  topic: string;
  summary: string;
}

export interface ActionItem {
  id: string;
  task: string;
  pic: string;
  dueDate: string;
  done: boolean;
}

export interface MeetingMinutes {
  openingNotes: string;
  discussionPoints: DiscussionPoint[];
  decisions: string[];
  actionItems: ActionItem[];
}

export interface PublicMinutes {
  summaryNotes: string;
  discussionPoints: DiscussionPoint[];
  decisions: string[];
  actionItems: ActionItem[];
}

export interface TreasurerLineItem {
  id: string;
  type: 'income' | 'expense';
  description: string;
  amount: number;
}

export interface TreasurerEntry {
  treasurerName: string;
  openingBalance: number;
  income: number;
  expense: number;
  closingBalance: number;
  notes: string;
  items: TreasurerLineItem[];
}

export interface TreasurerReports {
  umum: TreasurerEntry;
  sosial: TreasurerEntry;
  retribusi: TreasurerEntry;
  inventaris: TreasurerEntry;
}

export interface NextMeetingInfo {
  hostName: string;
  hostAddress: string;
  plannedDate: string;
  plannedTime: string;
  plannedAgenda: string;
}

export interface Meeting {
  id: string;
  ownerId: string;
  title: string;
  meetingDate: string;
  startTime: string;
  hostName: string;
  hostAddress: string;
  status: MeetingStatus;
  attendanceCount: number;
  agendaItems: AgendaItem[];
  minutes: MeetingMinutes;
  treasurerReports: TreasurerReports;
  nextMeeting: NextMeetingInfo;
  publishedShareId: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface PublishedReport {
  id: string;
  ownerId: string;
  sourceMeetingId: string;
  profileSnapshot: ProfileSnapshot;
  title: string;
  meetingDate: string;
  startTime: string;
  hostName: string;
  hostAddress: string;
  attendanceCount: number;
  minutes: PublicMinutes;
  treasurerReports: TreasurerReports;
  nextMeeting: NextMeetingInfo;
  publishedAt?: unknown;
  updatedAt?: unknown;
}

export const TREASURER_META: Record<
  TreasurerKey,
  { label: string; shortLabel: string; description: string }
> = {
  umum: {
    label: 'Bendahara Umum',
    shortLabel: 'Kas Umum',
    description: 'Iuran pokok warga, operasional RT, dan kas induk lingkungan.'
  },
  sosial: {
    label: 'Bendahara Sosial',
    shortLabel: 'Kas Sosial',
    description: 'Dana duka, santunan warga sakit, dan kegiatan sosial.'
  },
  retribusi: {
    label: 'Bendahara Retribusi',
    shortLabel: 'Kas Retribusi',
    description: 'Iuran kebersihan, pengangkutan sampah, dan keamanan lingkungan.'
  },
  inventaris: {
    label: 'Bendahara Inventaris',
    shortLabel: 'Kas Inventaris',
    description: 'Pengadaan, sewa, dan perawatan aset perlengkapan RT.'
  }
};

export const TREASURER_KEYS: TreasurerKey[] = ['umum', 'sosial', 'retribusi', 'inventaris'];

export const STATUS_LABELS: Record<MeetingStatus, string> = {
  scheduled: 'Terjadwal',
  in_progress: 'Berlangsung',
  completed: 'Selesai'
};

export function generateId(prefix = 'item'): string {
  const rand = Math.random().toString(36).slice(2, 10);
  const stamp = Date.now().toString(36);
  return `${prefix}_${stamp}_${rand}`.replace(/[^a-zA-Z0-9_-]/g, '');
}

export function formatRupiah(amount: number): string {
  const safe = Number.isFinite(amount) ? Math.round(amount) : 0;
  return new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    minimumFractionDigits: 0,
    maximumFractionDigits: 0
  }).format(safe);
}

export function formatTanggalIndonesia(dateStr: string): string {
  if (!dateStr || !/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) {
    return dateStr || 'Belum ditentukan';
  }
  const [y, m, d] = dateStr.split('-').map(Number);
  return new Intl.DateTimeFormat('id-ID', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric'
  }).format(new Date(y, m - 1, d));
}

export function formatTanggalSingkat(dateStr: string): string {
  if (!dateStr || !/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) {
    return dateStr || '-';
  }
  const [y, m, d] = dateStr.split('-').map(Number);
  return new Intl.DateTimeFormat('id-ID', {
    day: 'numeric',
    month: 'short',
    year: 'numeric'
  }).format(new Date(y, m - 1, d));
}

export function createDefaultAgendaItems(): AgendaItem[] {
  return [
    {
      id: generateId('ag'),
      timeSlot: '19:30',
      title: 'Pembukaan & Doa Bersama',
      speaker: 'Sekretaris RT (MC)',
      mcNotes: 'Sambut tuan rumah dan warga, buka rapat dengan doa.',
      durationMinutes: 10,
      isDone: false
    },
    {
      id: generateId('ag'),
      timeSlot: '19:40',
      title: 'Sambutan Tuan Rumah & Ketua RT',
      speaker: 'Tuan Rumah & Ketua RT',
      mcNotes: 'Persilakan tuan rumah memberi sambutan, lalu Ketua RT.',
      durationMinutes: 15,
      isDone: false
    },
    {
      id: generateId('ag'),
      timeSlot: '19:55',
      title: 'Laporan Kas Empat Bendahara',
      speaker: 'Umum, Sosial, Retribusi, Inventaris',
      mcNotes: 'Panggil 4 bendahara berurutan dan catat saldo di panel kas.',
      durationMinutes: 25,
      isDone: false
    },
    {
      id: generateId('ag'),
      timeSlot: '20:20',
      title: 'Musyawarah & Tanya Jawab Warga',
      speaker: 'Seluruh Warga',
      mcNotes: 'Catat pokok bahasan, keputusan mufakat, dan PIC tindak lanjut.',
      durationMinutes: 30,
      isDone: false
    },
    {
      id: generateId('ag'),
      timeSlot: '20:50',
      title: 'Penetapan Tuan Rumah Bulan Depan',
      speaker: 'Sekretaris RT (MC)',
      mcNotes: 'Tetapkan tuan rumah, alamat, tanggal, dan jam rapat berikutnya.',
      durationMinutes: 10,
      isDone: false
    },
    {
      id: generateId('ag'),
      timeSlot: '21:00',
      title: 'Pembacaan Ringkasan & Penutup',
      speaker: 'Sekretaris RT (MC)',
      mcNotes: 'Bacakan ulang keputusan dan jadwal berikutnya sebelum tutup.',
      durationMinutes: 10,
      isDone: false
    }
  ];
}

export function createEmptyTreasurerEntry(opening = 0, name = ''): TreasurerEntry {
  const safe = Number.isFinite(opening) ? opening : 0;
  return {
    treasurerName: name,
    openingBalance: safe,
    income: 0,
    expense: 0,
    closingBalance: safe,
    notes: '',
    items: []
  };
}

export function createEmptyTreasurerReports(prev?: TreasurerReports): TreasurerReports {
  return {
    umum: createEmptyTreasurerEntry(prev?.umum?.closingBalance ?? 0, prev?.umum?.treasurerName ?? ''),
    sosial: createEmptyTreasurerEntry(prev?.sosial?.closingBalance ?? 0, prev?.sosial?.treasurerName ?? ''),
    retribusi: createEmptyTreasurerEntry(prev?.retribusi?.closingBalance ?? 0, prev?.retribusi?.treasurerName ?? ''),
    inventaris: createEmptyTreasurerEntry(prev?.inventaris?.closingBalance ?? 0, prev?.inventaris?.treasurerName ?? '')
  };
}

export function computeTreasuryTotals(reports: TreasurerReports) {
  let openingTotal = 0;
  let incomeTotal = 0;
  let expenseTotal = 0;
  let closingTotal = 0;
  for (const key of TREASURER_KEYS) {
    const e = reports[key];
    openingTotal += e.openingBalance || 0;
    incomeTotal += e.income || 0;
    expenseTotal += e.expense || 0;
    closingTotal += e.closingBalance || 0;
  }
  return { openingTotal, incomeTotal, expenseTotal, closingTotal };
}

export function sanitizeId(raw: string, fallbackPrefix = 'id'): string {
  const cleaned = (raw || '').replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 128);
  return cleaned.length > 0 ? cleaned : generateId(fallbackPrefix);
}

export function sanitizeDate(raw: string, fallback?: string): string {
  const t = (raw || '').trim();
  if (/^\d{4}-\d{2}-\d{2}$/.test(t)) return t;
  const ymdSlash = /^(\d{4})\/(\d{1,2})\/(\d{1,2})$/.exec(t);
  if (ymdSlash) {
    return `${ymdSlash[1]}-${ymdSlash[2].padStart(2, '0')}-${ymdSlash[3].padStart(2, '0')}`;
  }
  const dmy = /^(\d{1,2})[/-](\d{1,2})[/-](\d{4})$/.exec(t);
  if (dmy) {
    return `${dmy[3]}-${dmy[2].padStart(2, '0')}-${dmy[1].padStart(2, '0')}`;
  }
  return fallback ?? '';
}

export function sanitizeTime(raw: string, fallback?: string): string {
  const t = (raw || '').trim().replace('.', ':');
  const hm = /^(\d{1,2}):(\d{2})(?::\d{2})?$/.exec(t);
  if (hm) return `${hm[1].padStart(2, '0')}:${hm[2]}`;
  return fallback ?? '';
}

function clampFinite(val: number): number {
  if (!Number.isFinite(val)) return 0;
  return Math.max(-1000000000000, Math.min(1000000000000, Math.round(val)));
}

function clampNonNegative(val: number): number {
  if (!Number.isFinite(val)) return 0;
  return Math.max(0, Math.min(1000000000000, Math.round(val)));
}

export function sanitizeTreasurerEntry(entry: TreasurerEntry): TreasurerEntry {
  const openingBalance = clampFinite(entry.openingBalance);
  const income = clampNonNegative(entry.income);
  const expense = clampNonNegative(entry.expense);
  const closingBalance = clampFinite(openingBalance + income - expense);
  const items = (entry.items || [])
    .filter((i) => i.description.trim().length > 0)
    .slice(0, 20)
    .map((i) => ({
      id: sanitizeId(i.id, 'pos'),
      type: (i.type === 'expense' ? 'expense' : 'income') as 'income' | 'expense',
      description: i.description.trim().slice(0, 160),
      amount: clampNonNegative(i.amount)
    }));
  return {
    treasurerName: (entry.treasurerName || '').trim().slice(0, 100),
    openingBalance,
    income,
    expense,
    closingBalance,
    notes: (entry.notes || '').trim().slice(0, 1000),
    items
  };
}

export function sanitizeMeetingPayload(meeting: Meeting): Omit<Meeting, 'id' | 'createdAt' | 'updatedAt'> {
  const agendaItems = (meeting.agendaItems || [])
    .filter((a) => a.title.trim().length > 0)
    .slice(0, 25)
    .map((a) => ({
      id: sanitizeId(a.id, 'ag'),
      timeSlot: (a.timeSlot || '').trim().slice(0, 20),
      title: a.title.trim().slice(0, 140),
      speaker: (a.speaker || '').trim().slice(0, 100),
      mcNotes: (a.mcNotes || '').trim().slice(0, 600),
      durationMinutes: Math.max(0, Math.min(360, Math.round(a.durationMinutes || 0))),
      isDone: Boolean(a.isDone)
    }));

  const discussionPoints = (meeting.minutes?.discussionPoints || [])
    .filter((d) => d.topic.trim().length > 0)
    .slice(0, 30)
    .map((d) => ({
      id: sanitizeId(d.id, 'dp'),
      topic: d.topic.trim().slice(0, 160),
      summary: (d.summary || '').trim().slice(0, 1500)
    }));

  const decisions = (meeting.minutes?.decisions || [])
    .map((dec) => dec.trim().slice(0, 400))
    .filter((dec) => dec.length > 0)
    .slice(0, 30);

  const actionItems = (meeting.minutes?.actionItems || [])
    .filter((act) => act.task.trim().length > 0)
    .slice(0, 30)
    .map((act) => ({
      id: sanitizeId(act.id, 'act'),
      task: act.task.trim().slice(0, 240),
      pic: (act.pic || '').trim().slice(0, 100),
      dueDate: sanitizeDate(act.dueDate || '', ''),
      done: Boolean(act.done)
    }));

  return {
    ownerId: sanitizeId(meeting.ownerId, 'uid'),
    title: (meeting.title.trim() || 'Rapat Rutin Warga RT').slice(0, 160),
    meetingDate: sanitizeDate(meeting.meetingDate, new Date().toISOString().slice(0, 10)),
    startTime: sanitizeTime(meeting.startTime, '19:30'),
    hostName: (meeting.hostName.trim() || 'Balai Warga RT').slice(0, 120),
    hostAddress: (meeting.hostAddress || '').trim().slice(0, 200),
    status: meeting.status,
    attendanceCount: Math.max(0, Math.min(5000, Math.round(meeting.attendanceCount || 0))),
    agendaItems,
    minutes: {
      openingNotes: (meeting.minutes?.openingNotes || '').trim().slice(0, 3000),
      discussionPoints,
      decisions,
      actionItems
    },
    treasurerReports: {
      umum: sanitizeTreasurerEntry(meeting.treasurerReports.umum),
      sosial: sanitizeTreasurerEntry(meeting.treasurerReports.sosial),
      retribusi: sanitizeTreasurerEntry(meeting.treasurerReports.retribusi),
      inventaris: sanitizeTreasurerEntry(meeting.treasurerReports.inventaris)
    },
    nextMeeting: {
      hostName: (meeting.nextMeeting?.hostName || '').trim().slice(0, 120),
      hostAddress: (meeting.nextMeeting?.hostAddress || '').trim().slice(0, 200),
      plannedDate: sanitizeDate(meeting.nextMeeting?.plannedDate || '', ''),
      plannedTime: sanitizeTime(meeting.nextMeeting?.plannedTime || '', ''),
      plannedAgenda: (meeting.nextMeeting?.plannedAgenda || '').trim().slice(0, 600)
    },
    publishedShareId: meeting.publishedShareId ? sanitizeId(meeting.publishedShareId, 'rpt') : ''
  };
}
