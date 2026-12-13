import { useState } from 'react';
import { Check, Save } from 'lucide-react';
import { RTProfile } from '../types/rt';

interface ProfileSettingsViewProps {
  profile: RTProfile;
  onSave: (updated: Omit<RTProfile, 'ownerId' | 'createdAt' | 'updatedAt'>) => Promise<void>;
}

export function ProfileSettingsView({ profile, onSave }: ProfileSettingsViewProps) {
  const [form, setForm] = useState({
    rtNumber: profile.rtNumber,
    rwNumber: profile.rwNumber,
    neighborhoodName: profile.neighborhoodName,
    kelurahan: profile.kelurahan,
    kecamatan: profile.kecamatan,
    kota: profile.kota,
    chairpersonName: profile.chairpersonName,
    secretaryName: profile.secretaryName,
    secretariatAddress: profile.secretariatAddress
  });
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setSaved(false);
    try {
      await onSave(form);
      setSaved(true);
      setTimeout(() => setSaved(false), 3000);
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="max-w-3xl space-y-6">
      <div className="bg-white border border-[#E2DDD2] rounded-xl p-6 space-y-6">
        <div className="border-b border-[#E2DDD2] pb-4">
          <h2 className="text-lg font-bold text-[#1A211C]">
            Identitas &amp; Kop Surat Resmi RT
          </h2>
          <p className="text-sm text-[#556157] mt-1">
            Informasi ini otomatis ditampilkan pada bagian kepala dokumen PDF resmi notulen rapat dan halaman tautan laporan warga.
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-5">
          <div className="grid sm:grid-cols-2 gap-4">
            <label className="block space-y-1.5">
              <span className="text-xs font-semibold text-[#1A211C]">Nomor RT</span>
              <input
                type="text"
                required
                maxLength={20}
                value={form.rtNumber}
                onChange={(e) => setForm({ ...form, rtNumber: e.target.value })}
                placeholder="Contoh: 004"
                className="w-full px-3 py-2 text-sm bg-white border border-[#E2DDD2] rounded-lg focus:outline-none focus:border-[#166534]"
              />
            </label>
            <label className="block space-y-1.5">
              <span className="text-xs font-semibold text-[#1A211C]">Nomor RW</span>
              <input
                type="text"
                required
                maxLength={20}
                value={form.rwNumber}
                onChange={(e) => setForm({ ...form, rwNumber: e.target.value })}
                placeholder="Contoh: 009"
                className="w-full px-3 py-2 text-sm bg-white border border-[#E2DDD2] rounded-lg focus:outline-none focus:border-[#166534]"
              />
            </label>
          </div>

          <label className="block space-y-1.5">
            <span className="text-xs font-semibold text-[#1A211C]">
              Nama Perumahan / Kampung / Lingkungan
            </span>
            <input
              type="text"
              maxLength={120}
              value={form.neighborhoodName}
              onChange={(e) => setForm({ ...form, neighborhoodName: e.target.value })}
              placeholder="Contoh: Perumahan Griya Asri"
              className="w-full px-3 py-2 text-sm bg-white border border-[#E2DDD2] rounded-lg focus:outline-none focus:border-[#166534]"
            />
          </label>

          <div className="grid sm:grid-cols-3 gap-4">
            <label className="block space-y-1.5">
              <span className="text-xs font-semibold text-[#1A211C]">Kelurahan / Desa</span>
              <input
                type="text"
                maxLength={80}
                value={form.kelurahan}
                onChange={(e) => setForm({ ...form, kelurahan: e.target.value })}
                className="w-full px-3 py-2 text-sm bg-white border border-[#E2DDD2] rounded-lg focus:outline-none focus:border-[#166534]"
              />
            </label>
            <label className="block space-y-1.5">
              <span className="text-xs font-semibold text-[#1A211C]">Kecamatan</span>
              <input
                type="text"
                maxLength={80}
                value={form.kecamatan}
                onChange={(e) => setForm({ ...form, kecamatan: e.target.value })}
                className="w-full px-3 py-2 text-sm bg-white border border-[#E2DDD2] rounded-lg focus:outline-none focus:border-[#166534]"
              />
            </label>
            <label className="block space-y-1.5">
              <span className="text-xs font-semibold text-[#1A211C]">Kota / Kabupaten</span>
              <input
                type="text"
                maxLength={80}
                value={form.kota}
                onChange={(e) => setForm({ ...form, kota: e.target.value })}
                className="w-full px-3 py-2 text-sm bg-white border border-[#E2DDD2] rounded-lg focus:outline-none focus:border-[#166534]"
              />
            </label>
          </div>

          <div className="grid sm:grid-cols-2 gap-4">
            <label className="block space-y-1.5">
              <span className="text-xs font-semibold text-[#1A211C]">Nama Ketua RT</span>
              <input
                type="text"
                required
                maxLength={100}
                value={form.chairpersonName}
                onChange={(e) => setForm({ ...form, chairpersonName: e.target.value })}
                className="w-full px-3 py-2 text-sm bg-white border border-[#E2DDD2] rounded-lg focus:outline-none focus:border-[#166534]"
              />
            </label>
            <label className="block space-y-1.5">
              <span className="text-xs font-semibold text-[#1A211C]">Nama Sekretaris RT</span>
              <input
                type="text"
                required
                maxLength={100}
                value={form.secretaryName}
                onChange={(e) => setForm({ ...form, secretaryName: e.target.value })}
                className="w-full px-3 py-2 text-sm bg-white border border-[#E2DDD2] rounded-lg focus:outline-none focus:border-[#166534]"
              />
            </label>
          </div>

          <label className="block space-y-1.5">
            <span className="text-xs font-semibold text-[#1A211C]">Alamat Sekretariat / Balai Warga</span>
            <input
              type="text"
              maxLength={250}
              value={form.secretariatAddress}
              onChange={(e) => setForm({ ...form, secretariatAddress: e.target.value })}
              className="w-full px-3 py-2 text-sm bg-white border border-[#E2DDD2] rounded-lg focus:outline-none focus:border-[#166534]"
            />
          </label>

          <div className="pt-2 flex items-center gap-3">
            <button
              type="submit"
              disabled={saving}
              className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold text-white bg-[#166534] hover:bg-[#14532D] disabled:opacity-60 rounded-lg transition-colors whitespace-nowrap"
            >
              <Save className="w-4 h-4" />
              {saving ? 'Menyimpan...' : 'Simpan Profil RT'}
            </button>
            {saved && (
              <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[#166534]">
                <Check className="w-4 h-4" />
                Profil RT tersimpan
              </span>
            )}
          </div>
        </form>
      </div>
    </div>
  );
}
