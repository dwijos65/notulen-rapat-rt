import {
  collection,
  doc,
  getDoc,
  limit,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../lib/firebase';
import {
  createDefaultAgendaItems,
  createEmptyTreasurerReports,
  generateId,
  Meeting,
  ProfileSnapshot,
  PublishedReport,
  RTProfile,
  sanitizeId,
  sanitizeMeetingPayload,
  sanitizeTreasurerEntry
} from '../types/rt';

const PROFILES_COLLECTION = 'rt_profiles';
const MEETINGS_COLLECTION = 'meetings';
const PUBLISHED_COLLECTION = 'published_reports';

export function buildDefaultProfile(uid: string, displayName?: string | null): RTProfile {
  return {
    ownerId: uid,
    rtNumber: '004',
    rwNumber: '009',
    neighborhoodName: 'Perumahan Griya Asri',
    kelurahan: 'Sukamaju',
    kecamatan: 'Cilodong',
    kota: 'Kota Depok',
    chairpersonName: 'Bapak H. Hendra Wijaya',
    secretaryName: (displayName || 'Sekretaris RT').slice(0, 100),
    secretariatAddress: 'Balai Warga Blok C No. 1'
  };
}

export async function loadRTProfile(uid: string): Promise<RTProfile | null> {
  const path = `${PROFILES_COLLECTION}/${uid}`;
  try {
    const snap = await getDoc(doc(db, PROFILES_COLLECTION, uid));
    if (!snap.exists()) return null;
    return snap.data() as RTProfile;
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function saveRTProfile(
  uid: string,
  profile: Omit<RTProfile, 'ownerId' | 'createdAt' | 'updatedAt'>,
  isNew: boolean
): Promise<RTProfile> {
  const path = `${PROFILES_COLLECTION}/${uid}`;
  const cleanPayload = {
    ownerId: sanitizeId(uid, 'uid'),
    rtNumber: (profile.rtNumber.trim() || '001').slice(0, 20),
    rwNumber: (profile.rwNumber.trim() || '001').slice(0, 20),
    neighborhoodName: profile.neighborhoodName.trim().slice(0, 120),
    kelurahan: profile.kelurahan.trim().slice(0, 80),
    kecamatan: profile.kecamatan.trim().slice(0, 80),
    kota: profile.kota.trim().slice(0, 80),
    chairpersonName: (profile.chairpersonName.trim() || 'Ketua RT').slice(0, 100),
    secretaryName: (profile.secretaryName.trim() || 'Sekretaris RT').slice(0, 100),
    secretariatAddress: profile.secretariatAddress.trim().slice(0, 250)
  };

  try {
    const ref = doc(db, PROFILES_COLLECTION, uid);
    if (isNew) {
      await setDoc(ref, {
        ...cleanPayload,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp()
      });
    } else {
      await updateDoc(ref, {
        rtNumber: cleanPayload.rtNumber,
        rwNumber: cleanPayload.rwNumber,
        neighborhoodName: cleanPayload.neighborhoodName,
        kelurahan: cleanPayload.kelurahan,
        kecamatan: cleanPayload.kecamatan,
        kota: cleanPayload.kota,
        chairpersonName: cleanPayload.chairpersonName,
        secretaryName: cleanPayload.secretaryName,
        secretariatAddress: cleanPayload.secretariatAddress,
        updatedAt: serverTimestamp()
      });
    }
    return cleanPayload;
  } catch (error) {
    handleFirestoreError(error, isNew ? OperationType.CREATE : OperationType.UPDATE, path);
  }
}

export function subscribeMeetings(
  uid: string,
  onData: (meetings: Meeting[]) => void,
  onError: (err: unknown) => void
): () => void {
  const q = query(
    collection(db, MEETINGS_COLLECTION),
    where('ownerId', '==', uid),
    limit(50)
  );

  return onSnapshot(
    q,
    (snapshot) => {
      const list: Meeting[] = snapshot.docs
        .map((d) => ({
          ...(d.data() as Omit<Meeting, 'id'>),
          id: d.id
        }))
        .sort((a, b) => b.meetingDate.localeCompare(a.meetingDate));
      onData(list);
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, MEETINGS_COLLECTION);
      } catch (wrapped) {
        onError(wrapped);
      }
    }
  );
}

export async function createMeeting(
  uid: string,
  meetingInput: Omit<Meeting, 'id' | 'ownerId' | 'createdAt' | 'updatedAt'>
): Promise<string> {
  const ref = doc(collection(db, MEETINGS_COLLECTION));
  const path = `${MEETINGS_COLLECTION}/${ref.id}`;
  const fullDraft: Meeting = {
    ...meetingInput,
    id: ref.id,
    ownerId: uid
  };
  const payload = sanitizeMeetingPayload(fullDraft);

  try {
    await setDoc(ref, {
      ...payload,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp()
    });
    return ref.id;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function updateMeeting(meeting: Meeting): Promise<void> {
  const path = `${MEETINGS_COLLECTION}/${meeting.id}`;
  const payload = sanitizeMeetingPayload(meeting);
  try {
    await updateDoc(doc(db, MEETINGS_COLLECTION, meeting.id), {
      title: payload.title,
      meetingDate: payload.meetingDate,
      startTime: payload.startTime,
      hostName: payload.hostName,
      hostAddress: payload.hostAddress,
      status: payload.status,
      attendanceCount: payload.attendanceCount,
      agendaItems: payload.agendaItems,
      minutes: payload.minutes,
      treasurerReports: payload.treasurerReports,
      nextMeeting: payload.nextMeeting,
      publishedShareId: payload.publishedShareId,
      updatedAt: serverTimestamp()
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function reopenMeeting(meetingId: string): Promise<void> {
  const path = `${MEETINGS_COLLECTION}/${meetingId}`;
  try {
    await updateDoc(doc(db, MEETINGS_COLLECTION, meetingId), {
      status: 'in_progress',
      updatedAt: serverTimestamp()
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteMeeting(meeting: Meeting): Promise<void> {
  const path = `${MEETINGS_COLLECTION}/${meeting.id}`;
  try {
    const batch = writeBatch(db);
    batch.delete(doc(db, MEETINGS_COLLECTION, meeting.id));
    if (meeting.publishedShareId) {
      batch.delete(doc(db, PUBLISHED_COLLECTION, meeting.publishedShareId));
    }
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function publishCitizenReport(
  uid: string,
  meeting: Meeting,
  profile: RTProfile
): Promise<string> {
  const cleanMeeting = sanitizeMeetingPayload(meeting);
  const shareId = meeting.publishedShareId
    ? sanitizeId(meeting.publishedShareId, 'rpt')
    : `rt_${generateId('warga')}`;
  const isNewPublish = !meeting.publishedShareId;

  const profileSnapshot: ProfileSnapshot = {
    rtNumber: (profile.rtNumber || '001').slice(0, 20),
    rwNumber: (profile.rwNumber || '001').slice(0, 20),
    neighborhoodName: (profile.neighborhoodName || '').slice(0, 120),
    kelurahan: (profile.kelurahan || '').slice(0, 80),
    kecamatan: (profile.kecamatan || '').slice(0, 80),
    kota: (profile.kota || '').slice(0, 80),
    chairpersonName: (profile.chairpersonName || 'Ketua RT').slice(0, 100),
    secretaryName: (profile.secretaryName || 'Sekretaris RT').slice(0, 100),
    secretariatAddress: (profile.secretariatAddress || '').slice(0, 250)
  };

  const publicData = {
    ownerId: sanitizeId(uid, 'uid'),
    sourceMeetingId: sanitizeId(meeting.id, 'mtg'),
    profileSnapshot,
    title: cleanMeeting.title,
    meetingDate: cleanMeeting.meetingDate,
    startTime: cleanMeeting.startTime,
    hostName: cleanMeeting.hostName,
    hostAddress: cleanMeeting.hostAddress,
    attendanceCount: cleanMeeting.attendanceCount,
    minutes: {
      summaryNotes: cleanMeeting.minutes.openingNotes,
      discussionPoints: cleanMeeting.minutes.discussionPoints,
      decisions: cleanMeeting.minutes.decisions,
      actionItems: cleanMeeting.minutes.actionItems
    },
    treasurerReports: {
      umum: sanitizeTreasurerEntry(cleanMeeting.treasurerReports.umum),
      sosial: sanitizeTreasurerEntry(cleanMeeting.treasurerReports.sosial),
      retribusi: sanitizeTreasurerEntry(cleanMeeting.treasurerReports.retribusi),
      inventaris: sanitizeTreasurerEntry(cleanMeeting.treasurerReports.inventaris)
    },
    nextMeeting: cleanMeeting.nextMeeting
  };

  const reportPath = `${PUBLISHED_COLLECTION}/${shareId}`;
  try {
    const batch = writeBatch(db);
    const reportRef = doc(db, PUBLISHED_COLLECTION, shareId);

    if (isNewPublish) {
      batch.set(reportRef, {
        ...publicData,
        publishedAt: serverTimestamp(),
        updatedAt: serverTimestamp()
      });
      batch.update(doc(db, MEETINGS_COLLECTION, meeting.id), {
        publishedShareId: shareId,
        updatedAt: serverTimestamp()
      });
    } else {
      batch.update(reportRef, {
        profileSnapshot: publicData.profileSnapshot,
        title: publicData.title,
        meetingDate: publicData.meetingDate,
        startTime: publicData.startTime,
        hostName: publicData.hostName,
        hostAddress: publicData.hostAddress,
        attendanceCount: publicData.attendanceCount,
        minutes: publicData.minutes,
        treasurerReports: publicData.treasurerReports,
        nextMeeting: publicData.nextMeeting,
        updatedAt: serverTimestamp()
      });
    }

    await batch.commit();
    return shareId;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, reportPath);
  }
}

export async function unpublishCitizenReport(
  meetingId: string,
  shareId: string
): Promise<void> {
  const reportPath = `${PUBLISHED_COLLECTION}/${shareId}`;
  try {
    const batch = writeBatch(db);
    batch.delete(doc(db, PUBLISHED_COLLECTION, shareId));
    batch.update(doc(db, MEETINGS_COLLECTION, meetingId), {
      publishedShareId: '',
      updatedAt: serverTimestamp()
    });
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, reportPath);
  }
}

export async function getPublishedReport(shareId: string): Promise<PublishedReport | null> {
  const cleanId = sanitizeId(shareId, 'rpt');
  const path = `${PUBLISHED_COLLECTION}/${cleanId}`;
  try {
    const snap = await getDoc(doc(db, PUBLISHED_COLLECTION, cleanId));
    if (!snap.exists()) return null;
    return {
      ...(snap.data() as Omit<PublishedReport, 'id'>),
      id: snap.id
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function seedSampleMeetings(uid: string): Promise<void> {
  const now = new Date();
  const prevMonth = new Date(now.getFullYear(), now.getMonth() - 1, 15);
  const currentMonth = new Date(now.getFullYear(), now.getMonth(), 15);
  const nextMonth = new Date(now.getFullYear(), now.getMonth() + 1, 15);

  const fmt = (d: Date) => d.toISOString().slice(0, 10);

  const pastMeeting: Omit<Meeting, 'id' | 'ownerId' | 'createdAt' | 'updatedAt'> = {
    title: 'Rapat Rutin Warga Bulan Lalu',
    meetingDate: fmt(prevMonth),
    startTime: '19:30',
    hostName: 'Bapak Agus Santoso',
    hostAddress: 'Blok B2 No. 14',
    status: 'completed',
    attendanceCount: 34,
    agendaItems: createDefaultAgendaItems().map((item) => ({ ...item, isDone: true })),
    minutes: {
      openingNotes:
        'Rapat berlangsung lancar di kediaman Bapak Agus Santoso dengan kehadiran 34 kepala keluarga.',
      discussionPoints: [
        {
          id: generateId('dp'),
          topic: 'Kerja Bakti Pembersihan Saluran Air',
          summary:
            'Warga sepakat melaksanakan kerja bakti massal Minggu pagi pukul 07.00 WIB menjelang musim hujan.'
        },
        {
          id: generateId('dp'),
          topic: 'Perbaikan Lampu Jalan Gang Melati',
          summary:
            'Dua titik lampu PJU mati akan diganti menggunakan dana operasional Bendahara Umum.'
        }
      ],
      decisions: [
        'Kerja bakti lingkungan dilaksanakan serentak hari Minggu pukul 07.00 WIB.',
        'Pengadaan 2 unit lampu LED PJU disetujui maksimal Rp 450.000.'
      ],
      actionItems: [
        {
          id: generateId('act'),
          task: 'Pembelian dan pemasangan 2 lampu PJU Gang Melati',
          pic: 'Seksi Sarana Prasarana (Pak Rudi)',
          dueDate: fmt(currentMonth),
          done: true
        }
      ]
    },
    treasurerReports: {
      umum: {
        treasurerName: 'Bapak Bambang S.',
        openingBalance: 4250000,
        income: 1650000,
        expense: 720000,
        closingBalance: 5180000,
        notes: 'Iuran wajib 33 KK dan pembelian 2 unit lampu PJU + konsumsi rapat.',
        items: [
          { id: generateId('pos'), type: 'income', description: 'Iuran kas RT 33 KK', amount: 1650000 },
          { id: generateId('pos'), type: 'expense', description: 'Lampu PJU & konsumsi rapat', amount: 720000 }
        ]
      },
      sosial: {
        treasurerName: 'Ibu Ratna Dewi',
        openingBalance: 2800000,
        income: 660000,
        expense: 300000,
        closingBalance: 3160000,
        notes: 'Santunan warga rawat inap Blok A3.',
        items: [
          { id: generateId('pos'), type: 'income', description: 'Iuran dana sosial warga', amount: 660000 },
          { id: generateId('pos'), type: 'expense', description: 'Jenguk warga sakit Blok A3', amount: 300000 }
        ]
      },
      retribusi: {
        treasurerName: 'Bapak Dedi Kurniawan',
        openingBalance: 1450000,
        income: 2100000,
        expense: 1850000,
        closingBalance: 1700000,
        notes: 'Setoran petugas kebersihan dan keamanan malam.',
        items: [
          { id: generateId('pos'), type: 'income', description: 'Retribusi sampah & ronda', amount: 2100000 },
          { id: generateId('pos'), type: 'expense', description: 'Honor petugas sampah & keamanan', amount: 1850000 }
        ]
      },
      inventaris: {
        treasurerName: 'Bapak Eko Prasetyo',
        openingBalance: 1900000,
        income: 350000,
        expense: 200000,
        closingBalance: 2050000,
        notes: 'Sewa tenda warga dan perbaikan 2 kursi lipat RT.',
        items: [
          { id: generateId('pos'), type: 'income', description: 'Sewa tenda & kursi warga', amount: 350000 },
          { id: generateId('pos'), type: 'expense', description: 'Perbaikan engsel kursi lipat', amount: 200000 }
        ]
      }
    },
    nextMeeting: {
      hostName: 'Bapak Rahmat Hidayat',
      hostAddress: 'Blok C4 No. 08',
      plannedDate: fmt(currentMonth),
      plannedTime: '19:30',
      plannedAgenda: 'Evaluasi kerja bakti, laporan kas 4 bendahara, dan persiapan ronda bulan depan.'
    },
    publishedShareId: ''
  };

  const upcomingMeeting: Omit<Meeting, 'id' | 'ownerId' | 'createdAt' | 'updatedAt'> = {
    title: 'Rapat Rutin Warga Bulan Berjalan',
    meetingDate: fmt(currentMonth),
    startTime: '19:30',
    hostName: 'Bapak Rahmat Hidayat',
    hostAddress: 'Blok C4 No. 08',
    status: 'scheduled',
    attendanceCount: 0,
    agendaItems: createDefaultAgendaItems(),
    minutes: {
      openingNotes: '',
      discussionPoints: [
        {
          id: generateId('dp'),
          topic: 'Evaluasi Hasil Kerja Bakti Saluran Air',
          summary: ''
        }
      ],
      decisions: [],
      actionItems: []
    },
    treasurerReports: createEmptyTreasurerReports(pastMeeting.treasurerReports),
    nextMeeting: {
      hostName: 'Ibu Siti Aminah',
      hostAddress: 'Blok A1 No. 05',
      plannedDate: fmt(nextMonth),
      plannedTime: '19:30',
      plannedAgenda: 'Laporan rutin 4 bendahara dan agenda lingkungan bulan berikutnya.'
    },
    publishedShareId: ''
  };

  await createMeeting(uid, pastMeeting);
  await createMeeting(uid, upcomingMeeting);
}
