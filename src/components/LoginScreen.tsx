import { useState } from 'react';
import { signInWithPopup } from 'firebase/auth';
import { BookOpen, CalendarDays, FileText, Share2, Wallet } from 'lucide-react';
import { auth, googleProvider } from '../lib/firebase';
import { RTEmblem } from './RTEmblem';

export function LoginScreen() {
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  async function handleGoogleLogin() {
    setLoading(true);
    setErrorMsg('');
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (error) {
      const code =
        typeof error === 'object' && error !== null && 'code' in error
          ? String((error as { code?: unknown }).code || '')
          : '';
      const msg = error instanceof Error ? error.message : String(error);
      if (code === 'auth/popup-closed-by-user' || msg.includes('popup-closed-by-user')) {
        setErrorMsg('Jendela masuk Google ditutup sebelum selesai.');
      } else if (
        code === 'auth/unauthorized-domain' ||
        msg.includes('unauthorized-domain')
      ) {
        const host = window.location.hostname;
        setErrorMsg(
          `Domain "${host}" belum didaftarkan di Firebase Authentication > Settings > Authorized domains.`
        );
      } else if (code === 'auth/popup-blocked' || msg.includes('popup-blocked')) {
        setErrorMsg(
          'Popup login diblokir oleh browser. Izinkan popup untuk situs ini lalu coba lagi.'
        );
      } else {
        setErrorMsg(`Gagal masuk${code ? ` (${code})` : ''}: ${msg}`);
      }
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen bg-[#F7F5EE] flex flex-col justify-between">
      <header className="max-w-6xl w-full mx-auto px-6 py-5 flex items-center justify-between border-b border-[#E2DDD2]">
        <div className="flex items-center gap-3">
          <RTEmblem className="w-8 h-8" />
          <span className="font-display text-lg font-bold tracking-tight text-[#1A211C] whitespace-nowrap">
            Buku Rapat RT
          </span>
        </div>
        <button
          type="button"
          onClick={handleGoogleLogin}
          disabled={loading}
          className="px-4 py-2 text-sm font-medium text-white bg-[#166534] hover:bg-[#14532D] disabled:opacity-60 rounded-lg transition-colors whitespace-nowrap shrink-0"
        >
          {loading ? 'Memproses...' : 'Masuk Sekretaris'}
        </button>
      </header>

      <main className="max-w-6xl w-full mx-auto px-6 py-12 lg:py-16 grid lg:grid-cols-12 gap-12 items-center">
        <div className="lg:col-span-7 space-y-6">
          <p className="text-sm font-medium text-[#166534]">
            Sekretariat Digital Rukun Tetangga
          </p>
          <h1 className="text-3xl sm:text-4xl lg:text-[42px] font-bold tracking-tight text-[#1A211C] leading-[1.15]">
            Pandu acara rapat warga, catat notulen, dan rekap kas empat bendahara dalam satu tempat.
          </h1>
          <p className="text-base text-[#556157] leading-relaxed max-w-2xl">
            Dirancang khusus untuk Sekretaris RT yang bertugas sebagai pembawa acara sekaligus notulis. Susunan acara MC, notulen keputusan, laporan Bendahara Umum, Sosial, Retribusi, dan Inventaris, hingga jadwal tuan rumah bulan depan tersimpan rapi di cloud.
          </p>

          <div className="pt-2 space-y-3">
            <button
              type="button"
              onClick={handleGoogleLogin}
              disabled={loading}
              className="inline-flex items-center gap-3 px-6 py-3 text-sm font-semibold text-white bg-[#166534] hover:bg-[#14532D] disabled:opacity-60 rounded-lg transition-colors whitespace-nowrap"
            >
              <BookOpen className="w-4 h-4" />
              {loading ? 'Menghubungkan akun...' : 'Masuk dengan Akun Google'}
            </button>
            {errorMsg && (
              <p className="text-sm text-[#B91C1C]" role="alert">
                {errorMsg}
              </p>
            )}
            <p className="text-xs text-[#556157]">
              Catatan rapat dan draf tersimpan privat untuk akun sekretaris. Warga hanya menerima tautan baca khusus saat laporan diterbitkan.
            </p>
          </div>
        </div>

        <div className="lg:col-span-5 bg-white border border-[#E2DDD2] rounded-xl p-6 space-y-5">
          <h2 className="text-base font-semibold text-[#1A211C] pb-3 border-b border-[#E2DDD2]">
            Alur Lengkap Rapat Bulanan RT
          </h2>

          <div className="space-y-4">
            <div className="flex items-start gap-3">
              <CalendarDays className="w-5 h-5 text-[#166534] shrink-0 mt-0.5" />
              <div>
                <h3 className="text-sm font-semibold text-[#1A211C]">
                  Panduan Pembawa Acara (MC)
                </h3>
                <p className="text-xs text-[#556157] mt-0.5 leading-relaxed">
                  Susunan acara berurutan beserta estimasi waktu dan catatan pengantar agar rapat berjalan tertib.
                </p>
              </div>
            </div>

            <div className="flex items-start gap-3">
              <Wallet className="w-5 h-5 text-[#166534] shrink-0 mt-0.5" />
              <div>
                <h3 className="text-sm font-semibold text-[#1A211C]">
                  Rekap Kas 4 Bendahara
                </h3>
                <p className="text-xs text-[#556157] mt-0.5 leading-relaxed">
                  Kolom khusus Bendahara Umum, Sosial, Retribusi, dan Inventaris dengan hitung saldo otomatis.
                </p>
              </div>
            </div>

            <div className="flex items-start gap-3">
              <FileText className="w-5 h-5 text-[#166534] shrink-0 mt-0.5" />
              <div>
                <h3 className="text-sm font-semibold text-[#1A211C]">
                  Cetak PDF Resmi Ber-Kop RT
                </h3>
                <p className="text-xs text-[#556157] mt-0.5 leading-relaxed">
                  Hasilkan berita acara resmi ukuran A4 lengkap dengan tanda tangan Ketua RT dan Sekretaris.
                </p>
              </div>
            </div>

            <div className="flex items-start gap-3">
              <Share2 className="w-5 h-5 text-[#166534] shrink-0 mt-0.5" />
              <div>
                <h3 className="text-sm font-semibold text-[#1A211C]">
                  Tautan Baca Warga &amp; Tuan Rumah Berikutnya
                </h3>
                <p className="text-xs text-[#556157] mt-0.5 leading-relaxed">
                  Terbitkan ringkasan laporan untuk warga sekaligus pengumuman rumah dan tanggal pertemuan bulan depan.
                </p>
              </div>
            </div>
          </div>
        </div>
      </main>

      <footer className="max-w-6xl w-full mx-auto px-6 py-5 border-t border-[#E2DDD2] text-xs text-[#556157] flex flex-wrap items-center justify-between gap-2">
        <span>Buku Rapat RT — Administrasi Sekretaris &amp; Bendahara Warga</span>
        <span>Penyimpanan Cloud Terenkripsi</span>
      </footer>
    </div>
  );
}
