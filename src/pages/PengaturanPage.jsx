import {
  BellSimple,
  Camera,
  CaretRight,
  FileText,
  Headset,
  Info,
  LockKey,
  ShieldCheck,
  SignOut,
  Storefront,
  UserCircle,
} from '@phosphor-icons/react';
import { useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import MobileBottomNav from '../components/MobileBottomNav';
import Modal from '../components/Modal';
import PageHeader from '../components/PageHeader';
import { useApp } from '../context/useApp';

export default function PengaturanPage() {
  const navigate = useNavigate();
  const { user, kios, updateUser, changeTransactionPin, toggleNotifPayment, logout } = useApp();
  const avatarInputRef = useRef(null);

  const [ownerModalOpen, setOwnerModalOpen] = useState(false);
  const [ownerForm, setOwnerForm] = useState({
    name: user.name,
    phone: user.phone,
    nik: user.nik,
    address: user.address,
  });

  const [pinModalOpen, setPinModalOpen] = useState(false);
  const [pinValues, setPinValues] = useState({ oldPin: '', newPin: '' });
  const [infoModal, setInfoModal] = useState(null);
  const [logoutConfirmOpen, setLogoutConfirmOpen] = useState(false);

  const initials = kios.namaKios
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0].toUpperCase())
    .join('');

  const handleAvatarChange = async (e) => {
    const file = e.target.files?.[0];
    if (!file || file.size > 5 * 1024 * 1024) return;
    await updateUser({}, file);
  };

  const handleSaveOwner = () => {
    updateUser({
      name: ownerForm.name.trim() || user.name,
      phone: ownerForm.phone.trim() || user.phone,
      nik: ownerForm.nik.trim() || user.nik,
      address: ownerForm.address.trim() || user.address,
    });
    setOwnerModalOpen(false);
  };

  const handleSavePin = async () => {
    const res = await changeTransactionPin(pinValues.oldPin, pinValues.newPin);
    setPinModalOpen(false);
    setPinValues({ oldPin: '', newPin: '' });
    setInfoModal({
      title: res.ok ? 'PIN Diperbarui' : 'Gagal Mengubah PIN',
      message: res.ok
        ? 'PIN transaksi Anda berhasil diperbarui.'
        : res.error || 'Terjadi kesalahan saat memperbarui PIN.',
    });
  };

  const handleLogout = () => {
    setLogoutConfirmOpen(false);
    logout();
    navigate('/', { replace: true });
  };

  return (
    <div className="min-h-screen flex flex-col bg-app-canvas pb-24">
      <PageHeader title="Pengaturan" backTo="/dashboard" sticky>
        <div className="flex items-center gap-4 p-4 mb-4 bg-white rounded-xl shadow-[0_16px_40px_-24px_rgba(31,61,88,0.28)] border border-bca-light/50 mx-4 -translate-y-1">
          <div className="relative flex-shrink-0">
            <div className="w-12 h-12 bg-bca-light text-bca-main rounded-full flex items-center justify-center font-bold text-lg border-2 border-bca-main/50 overflow-hidden">
              {user.avatarUrl ? (
                <img src={user.avatarUrl} alt={user.name} className="w-full h-full object-cover" />
              ) : (
                initials || 'PC'
              )}
            </div>
            <input
              ref={avatarInputRef}
              type="file"
              accept="image/*"
              onChange={handleAvatarChange}
              className="hidden"
            />
            <button
              type="button"
              onClick={() => avatarInputRef.current?.click()}
              aria-label="Ubah foto profil"
              className="absolute -bottom-1 -right-1 w-6 h-6 bg-bca-main text-white rounded-full flex items-center justify-center shadow hover:bg-bca-dark transition"
            >
              <Camera weight="bold" className="text-xs" />
            </button>
          </div>
          <div className="min-w-0">
            <p className="text-sm font-bold text-slate-800 truncate">
              {kios.namaKios} ({kios.idLapak})
            </p>
            <p className="text-xs text-slate-500 mt-0.5">
              {user.role === 'admin' ? 'Pengelola Pasar' : 'Pemilik'}: {user.name}
            </p>
          </div>
        </div>
      </PageHeader>

      <main className="flex-grow max-w-md mx-auto p-4 w-full space-y-5">
        {/* Akun dan Kios */}
        <section className="space-y-2">
          <h2 className="text-xs font-bold text-bca-main uppercase tracking-wider pl-1">
            Akun dan Kios
          </h2>

          <div className="bg-white rounded-xl shadow-md border border-slate-200/80 divide-y divide-slate-100 overflow-hidden">
            {user.role === 'admin' && (
              <button
                type="button"
                onClick={() => navigate('/admin')}
                className="w-full text-left flex items-center justify-between py-3 px-4 hover:bg-indigo-50/50 active:scale-[0.99] transition duration-150"
              >
                <div className="flex items-center gap-3">
                  <div className="w-9 h-9 rounded-full flex items-center justify-center bg-indigo-50 text-indigo-600 text-lg flex-shrink-0">
                    <ShieldCheck weight="fill" />
                  </div>
                  <div>
                    <p className="font-semibold text-sm text-slate-800">Panel Pengelola Pasar</p>
                    <p className="text-xs text-slate-500 mt-0.5">Terbitkan tagihan & info pasar</p>
                  </div>
                </div>
                <CaretRight weight="bold" className="text-slate-400" />
              </button>
            )}

            <button
              type="button"
              onClick={() => navigate('/kiosku/edit')}
              className="w-full text-left flex items-center justify-between py-3 px-4 hover:bg-app-canvas active:scale-[0.99] transition duration-150"
            >
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-full flex items-center justify-center bg-bca-light text-bca-main text-lg flex-shrink-0">
                  <Storefront weight="fill" />
                </div>
                <div>
                  <p className="font-semibold text-sm text-slate-800">Profil & Detail Kios</p>
                  <p className="text-xs text-slate-500 mt-0.5">Nama, kontak, deskripsi</p>
                </div>
              </div>
              <CaretRight weight="bold" className="text-slate-400" />
            </button>

            <button
              type="button"
              onClick={() => {
                setOwnerForm({
                  name: user.name,
                  phone: user.phone,
                  nik: user.nik,
                  address: user.address,
                });
                setOwnerModalOpen(true);
              }}
              className="w-full text-left flex items-center justify-between py-3 px-4 hover:bg-app-canvas active:scale-[0.99] transition duration-150"
            >
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-full flex items-center justify-center bg-bca-light text-bca-main text-lg flex-shrink-0">
                  <UserCircle weight="fill" />
                </div>
                <div>
                  <p className="font-semibold text-sm text-slate-800">Informasi Pribadi Pemilik</p>
                  <p className="text-xs text-slate-500 mt-0.5">Data diri, NIK, alamat</p>
                </div>
              </div>
              <CaretRight weight="bold" className="text-slate-400" />
            </button>
          </div>
        </section>

        {/* Keamanan dan Aplikasi */}
        <section className="space-y-2">
          <h2 className="text-xs font-bold text-bca-main uppercase tracking-wider pl-1">
            Keamanan dan Aplikasi
          </h2>

          <div className="bg-white rounded-xl shadow-md border border-slate-200/80 divide-y divide-slate-100 overflow-hidden">
            <button
              type="button"
              onClick={() => setPinModalOpen(true)}
              className="w-full text-left flex items-center justify-between py-3 px-4 hover:bg-app-canvas active:scale-[0.99] transition duration-150"
            >
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-full flex items-center justify-center bg-bca-light text-bca-main text-lg flex-shrink-0">
                  <LockKey weight="fill" />
                </div>
                <p className="font-semibold text-sm text-slate-800">Ubah PIN Transaksi</p>
              </div>
              <CaretRight weight="bold" className="text-slate-400" />
            </button>

            <div className="flex items-center justify-between py-3 px-4">
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-full flex items-center justify-center bg-gray-100 text-slate-600 text-lg flex-shrink-0">
                  <BellSimple weight="fill" />
                </div>
                <p className="font-semibold text-sm text-slate-800">Notifikasi Pembayaran</p>
              </div>
              <label className="relative inline-flex items-center cursor-pointer ml-auto">
                <input
                  type="checkbox"
                  checked={user.notifPaymentEnabled}
                  onChange={toggleNotifPayment}
                  className="sr-only peer"
                />
                <div className="w-11 h-6 bg-gray-200 peer-focus:outline-none peer-focus:ring-2 peer-focus:ring-bca-light rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-bca-main" />
              </label>
            </div>
          </div>
        </section>

        {/* Bantuan dan Informasi */}
        <section className="space-y-2">
          <h2 className="text-xs font-bold text-bca-main uppercase tracking-wider pl-1">
            Bantuan dan Informasi
          </h2>

          <div className="bg-white rounded-xl shadow-md border border-slate-200/80 divide-y divide-slate-100 overflow-hidden">
            <button
              type="button"
              onClick={() => navigate('/guide')}
              className="w-full text-left flex items-center justify-between py-3 px-4 hover:bg-app-canvas active:scale-[0.99] transition duration-150"
            >
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-full flex items-center justify-center bg-gray-100 text-slate-600 text-lg flex-shrink-0">
                  <Headset weight="fill" />
                </div>
                <p className="font-semibold text-sm text-slate-800">Pusat Bantuan & CS</p>
              </div>
              <CaretRight weight="bold" className="text-slate-400" />
            </button>

            <button
              type="button"
              onClick={() =>
                setInfoModal({
                  title: 'Syarat dan Ketentuan',
                  message:
                    'Aplikasi Pasar Cerdas digunakan untuk pengelolaan lapak/kios dan pembayaran retribusi resmi pasar Kabupaten Bandung.',
                })
              }
              className="w-full text-left flex items-center justify-between py-3 px-4 hover:bg-app-canvas active:scale-[0.99] transition duration-150"
            >
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-full flex items-center justify-center bg-gray-100 text-slate-600 text-lg flex-shrink-0">
                  <FileText weight="fill" />
                </div>
                <p className="font-semibold text-sm text-slate-800">Syarat dan Ketentuan</p>
              </div>
              <CaretRight weight="bold" className="text-slate-400" />
            </button>

            <div className="flex items-center justify-between py-3 px-4">
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-full flex items-center justify-center bg-gray-100 text-slate-600 text-lg flex-shrink-0">
                  <Info weight="fill" />
                </div>
                <p className="font-semibold text-sm text-slate-800">Versi Aplikasi</p>
              </div>
              <p className="text-xs font-semibold text-bca-main">v2.1.0 (React)</p>
            </div>
          </div>
        </section>

        {/* Logout */}
        <section className="space-y-3 pt-4 pb-8">
          <button
            type="button"
            onClick={() => setLogoutConfirmOpen(true)}
            className="w-full flex items-center justify-center gap-3 p-4 bg-white rounded-xl shadow-md border border-danger/20 hover:bg-red-50 active:scale-[0.99] transition"
          >
            <SignOut weight="bold" className="text-xl text-danger" />
            <span className="font-bold text-sm text-danger">KELUAR (LOGOUT)</span>
          </button>
        </section>
      </main>

      <MobileBottomNav />

      {/* Modal Edit Pemilik */}
      <Modal
        isOpen={ownerModalOpen}
        onClose={() => setOwnerModalOpen(false)}
        title="Informasi Pribadi Pemilik"
        confirmText="Simpan"
        cancelText="Batal"
        onConfirm={handleSaveOwner}
      >
        <div className="space-y-3">
          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">Nama Pemilik</label>
            <input
              type="text"
              value={ownerForm.name}
              onChange={(e) => setOwnerForm((p) => ({ ...p, name: e.target.value }))}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm outline-none focus:ring-2 focus:ring-bca-main"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">No. HP</label>
            <input
              type="tel"
              value={ownerForm.phone}
              onChange={(e) => setOwnerForm((p) => ({ ...p, phone: e.target.value }))}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm outline-none focus:ring-2 focus:ring-bca-main"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">NIK</label>
            <input
              type="text"
              value={ownerForm.nik}
              onChange={(e) => setOwnerForm((p) => ({ ...p, nik: e.target.value }))}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm outline-none focus:ring-2 focus:ring-bca-main"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">Alamat</label>
            <textarea
              rows={2}
              value={ownerForm.address}
              onChange={(e) => setOwnerForm((p) => ({ ...p, address: e.target.value }))}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm outline-none focus:ring-2 focus:ring-bca-main"
            />
          </div>
        </div>
      </Modal>

      {/* Modal Ubah PIN */}
      <Modal
        isOpen={pinModalOpen}
        onClose={() => setPinModalOpen(false)}
        title="Ubah PIN Transaksi"
        confirmText="Simpan PIN"
        cancelText="Batal"
        onConfirm={handleSavePin}
      >
        <div className="space-y-3">
          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">PIN Lama</label>
            <input
              type="password"
              maxLength={6}
              value={pinValues.oldPin}
              onChange={(e) => setPinValues((p) => ({ ...p, oldPin: e.target.value }))}
              placeholder="6 digit PIN lama"
              className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm outline-none focus:ring-2 focus:ring-bca-main"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">PIN Baru</label>
            <input
              type="password"
              maxLength={6}
              value={pinValues.newPin}
              onChange={(e) => setPinValues((p) => ({ ...p, newPin: e.target.value }))}
              placeholder="6 digit PIN baru"
              className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm outline-none focus:ring-2 focus:ring-bca-main"
            />
          </div>
        </div>
      </Modal>

      {/* Modal Info */}
      <Modal
        isOpen={Boolean(infoModal)}
        onClose={() => setInfoModal(null)}
        title={infoModal?.title}
        message={infoModal?.message}
        confirmText="Tutup"
      />

      {/* Modal Konfirmasi Logout */}
      <Modal
        isOpen={logoutConfirmOpen}
        onClose={() => setLogoutConfirmOpen(false)}
        title="Keluar Akun"
        message="Apakah Anda yakin ingin keluar dari akun Pasar Cerdas?"
        confirmText="Ya, Keluar"
        cancelText="Batal"
        confirmVariant="danger"
        onConfirm={handleLogout}
      />
    </div>
  );
}
