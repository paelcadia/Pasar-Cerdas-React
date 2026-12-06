import { Camera, Chats, MapPin, Storefront, Tag, UploadSimple } from '@phosphor-icons/react';
import { useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import PageHeader from '../components/PageHeader';
import { useApp } from '../context/useApp';

export default function KioskuEditPage() {
  const navigate = useNavigate();
  const { kios, updateKios } = useApp();
  const fileInputRef = useRef(null);

  const [namaKios, setNamaKios] = useState(kios.namaKios);
  const [nomorKontak, setNomorKontak] = useState(kios.nomorKontak);
  const [jamOperasional, setJamOperasional] = useState(kios.jamOperasional);
  const [deskripsi, setDeskripsi] = useState(kios.deskripsi);
  const [photoUrl, setPhotoUrl] = useState(kios.photoUrl);
  const [selectedFile, setSelectedFile] = useState(null);
  const [isSaving, setIsSaving] = useState(false);

  const handlePhotoSelect = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 5 * 1024 * 1024) return;
    setSelectedFile(file);
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setPhotoUrl(reader.result);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setIsSaving(true);
    try {
      await updateKios(
        {
          namaKios: namaKios.trim() || kios.namaKios,
          nomorKontak: nomorKontak.trim() || kios.nomorKontak,
          jamOperasional,
          deskripsi: deskripsi.trim(),
          photoUrl,
        },
        selectedFile
      );
      navigate('/kiosku');
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-app-canvas">
      <PageHeader title="Edit Informasi Kios" backTo="/kiosku" />

      <main className="flex-grow max-w-md mx-auto p-4 w-full pb-8">
        <form className="space-y-6" id="editKiosForm" onSubmit={handleSubmit}>
          <section className="bg-white p-5 rounded-xl shadow-[0_12px_32px_-18px_rgba(31,61,88,0.22)] border border-slate-200/80 space-y-4">
            <h2 className="text-base font-extrabold text-bca-dark border-b border-bca-light pb-2 mb-4 flex items-center gap-2">
              <Camera weight="bold" className="text-xl text-bca-main" /> FOTO & IDENTITAS KIOS
            </h2>

            <div className="flex flex-col items-center space-y-3">
              <div className="w-28 h-28 bg-gray-100 rounded-xl flex items-center justify-center border-2 border-dashed border-gray-300 shadow-inner overflow-hidden">
                {photoUrl ? (
                  <img src={photoUrl} alt="Foto Kios" className="w-full h-full object-cover" />
                ) : (
                  <Storefront weight="bold" className="text-4xl text-slate-400" />
                )}
              </div>
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                onChange={handlePhotoSelect}
                className="hidden"
              />
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="text-bca-main font-semibold text-sm hover:text-bca-dark transition active:scale-95 py-1 px-2 rounded-lg inline-flex items-center gap-1.5"
              >
                <UploadSimple /> Unggah Foto Kios Baru
              </button>
              <p className="text-xs text-slate-500 text-center">
                Rekomendasi rasio 1:1. Maks. ukuran 5MB.
              </p>
            </div>

            <div className="mt-4 space-y-4 pt-2">
              <div>
                <label htmlFor="namaKios" className="block text-xs font-medium text-slate-700 mb-1">
                  Nama Kios <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  id="namaKios"
                  value={namaKios}
                  onChange={(e) => setNamaKios(e.target.value)}
                  className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-bca-main focus:border-bca-main outline-none transition duration-200 text-sm"
                  placeholder="Masukkan nama kios Anda"
                  required
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-2">
                  Lokasi Kios (Tidak Dapat Diubah)
                </label>
                <div className="bg-app-canvas p-3 rounded-lg border border-slate-200">
                  <div className="flex items-center justify-between text-sm">
                    <div className="flex items-center text-slate-600">
                      <Tag weight="bold" className="text-base mr-2 text-bca-dark" />
                      <span className="font-medium">ID Kios:</span>
                    </div>
                    <span className="text-sm font-extrabold text-bca-dark bg-bca-light px-3 py-1 rounded-full border border-bca-dark/10 shadow-sm">
                      {kios.idLapak}
                    </span>
                  </div>

                  <hr className="my-2 border-slate-200" />

                  <div className="flex items-center justify-between text-sm">
                    <div className="flex items-center text-slate-600">
                      <MapPin weight="bold" className="text-base mr-2 text-bca-dark" />
                      <span className="font-medium">Lokasi:</span>
                    </div>
                    <span className="text-sm font-semibold text-slate-700">{kios.lokasi}</span>
                  </div>
                </div>
                <p className="text-[10px] text-slate-500 mt-1 pl-1">
                  ID Kios dan Lokasi bersifat permanen. Silakan hubungi administrator jika ada
                  kesalahan.
                </p>
              </div>
            </div>
          </section>

          <section className="bg-white p-5 rounded-xl shadow-[0_12px_32px_-18px_rgba(31,61,88,0.22)] border border-slate-200/80 space-y-4">
            <h2 className="text-base font-extrabold text-bca-dark border-b border-bca-light pb-2 mb-4 flex items-center gap-2">
              <Chats weight="bold" className="text-xl text-bca-main" /> DETAIL & KONTAK PUBLIK
            </h2>

            <div>
              <label htmlFor="nomorKontak" className="block text-xs font-medium text-slate-700 mb-1">
                Nomor Kontak (WhatsApp) <span className="text-red-500">*</span>
              </label>
              <div className="relative">
                <span className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 text-sm font-medium">
                  +62
                </span>
                <input
                  type="tel"
                  id="nomorKontak"
                  value={nomorKontak}
                  onChange={(e) => setNomorKontak(e.target.value)}
                  className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-bca-main focus:border-bca-main outline-none transition duration-200 text-sm pl-12"
                  placeholder="812xxxxxxxxxx"
                  required
                />
              </div>
              <p className="text-[10px] text-slate-500 mt-1 pl-1">
                Nomor yang tertera akan ditampilkan untuk pelanggan di aplikasi.
              </p>
            </div>

            <div>
              <label
                htmlFor="jamOperasional"
                className="block text-xs font-medium text-slate-700 mb-1"
              >
                Jam Operasional
              </label>
              <select
                id="jamOperasional"
                value={jamOperasional}
                onChange={(e) => setJamOperasional(e.target.value)}
                className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-bca-main focus:border-bca-main outline-none transition duration-200 text-sm"
              >
                <option value="0800-1700">08:00 WIB - 17:00 WIB</option>
                <option value="0700-1500">07:00 WIB - 15:00 WIB</option>
                <option value="0900-1800">09:00 WIB - 18:00 WIB</option>
                <option value="24hours">24 Jam (Jika diizinkan)</option>
              </select>
            </div>

            <div>
              <label
                htmlFor="deskripsiKios"
                className="block text-xs font-medium text-slate-700 mb-1"
              >
                Deskripsi Kios <span className="text-red-500">*</span>
              </label>
              <textarea
                id="deskripsiKios"
                rows={3}
                maxLength={150}
                value={deskripsi}
                onChange={(e) => setDeskripsi(e.target.value)}
                className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-bca-main focus:border-bca-main outline-none transition duration-200 text-sm"
                placeholder="Jelaskan jenis barang yang Anda jual secara singkat."
                required
              />
              <p className="text-[10px] text-slate-500 mt-1 pl-1">
                Maks. 150 karakter ({deskripsi.length}/150).
              </p>
            </div>
          </section>
        </form>
      </main>

      <footer className="sticky bottom-0 w-full bg-white p-4 border-t border-slate-200 shadow-[0_12px_32px_-18px_rgba(31,61,88,0.22)] pb-safe z-10">
        <div className="max-w-md mx-auto">
          <button
            type="submit"
            form="editKiosForm"
            disabled={isSaving}
            className="w-full bg-bca-main text-white font-bold py-3 rounded-xl shadow-[0_12px_32px_-18px_rgba(31,61,88,0.22)] hover:bg-bca-dark transition active:scale-[0.99] focus:ring-4 focus:ring-bca-light disabled:opacity-60"
          >
            {isSaving ? 'Menyimpan...' : 'Simpan Perubahan'}
          </button>
        </div>
      </footer>
    </div>
  );
}
