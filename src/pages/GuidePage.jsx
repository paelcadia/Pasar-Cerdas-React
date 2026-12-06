import {
  BookOpen,
  CaretDown,
  CaretRight,
  EnvelopeSimple,
  Headset,
  MagnifyingGlass,
  Question,
  WhatsappLogo,
} from '@phosphor-icons/react';
import { useMemo, useState } from 'react';
import MobileBottomNav from '../components/MobileBottomNav';
import Modal from '../components/Modal';
import PageHeader from '../components/PageHeader';
import { useApp } from '../context/useApp';

export default function GuidePage() {
  const { faqs } = useApp();
  const [openFaqIds, setOpenFaqIds] = useState(['faq-2']);
  const [searchOpen, setSearchOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [legalModal, setLegalModal] = useState(null);

  const toggleFaq = (id) => {
    setOpenFaqIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const filteredFaqs = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return faqs;
    return faqs.filter(
      (item) =>
        item.question.toLowerCase().includes(q) ||
        item.answer.toLowerCase().includes(q) ||
        item.steps.some((step) => step.toLowerCase().includes(q))
    );
  }, [faqs, query]);

  return (
    <div className="min-h-screen bg-app-canvas pb-24">
      <PageHeader
        title="Pusat Bantuan & Panduan"
        backTo="/dashboard"
        rightSlot={
          <button
            type="button"
            onClick={() => setSearchOpen((prev) => !prev)}
            aria-label="Cari panduan"
            className="bg-white/20 hover:bg-white/30 p-2 rounded-full transition backdrop-blur-sm active:scale-95"
          >
            <MagnifyingGlass weight="bold" className="text-xl" />
          </button>
        }
      >
        <p className="text-sm text-white/90 px-4 pb-5 leading-relaxed">
          Temukan jawaban atas pertanyaan Anda, pelajari cara menggunakan fitur, atau hubungi tim
          bantuan.
        </p>
        {searchOpen && (
          <div className="px-4 pb-4">
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Cari pertanyaan atau panduan..."
              className="w-full px-3 py-2 rounded-xl text-sm bg-white text-slate-800 placeholder:text-slate-400 outline-none shadow"
            />
          </div>
        )}
      </PageHeader>

      <main className="max-w-md mx-auto p-4 space-y-6 pb-24">
        {/* Kontak Bantuan Cepat */}
        <section className="bg-white p-5 rounded-2xl shadow-[0_12px_32px_-18px_rgba(31,61,88,0.22)] border border-slate-200/80">
          <h2 className="text-lg font-bold text-bca-dark mb-4 flex items-center gap-2">
            <Headset weight="bold" className="text-xl text-bca-main" /> Butuh Bantuan Cepat?
          </h2>

          <div className="space-y-3">
            <a
              href="https://wa.me/628123456789"
              target="_blank"
              rel="noreferrer"
              className="flex items-center justify-between p-3 bg-green-50 rounded-xl hover:bg-green-100 transition active:scale-[0.99]"
            >
              <div className="flex items-center gap-3">
                <WhatsappLogo weight="fill" className="text-2xl text-green-600" />
                <div>
                  <p className="text-sm font-semibold text-slate-800">Hubungi via WhatsApp</p>
                  <p className="text-xs text-slate-500">Respon dalam hitungan menit</p>
                </div>
              </div>
              <CaretRight weight="bold" className="text-slate-400" />
            </a>

            <a
              href="mailto:bantuan@pasarcampus.id"
              className="flex items-center justify-between p-3 bg-bca-light rounded-xl hover:bg-bca-light/80 transition active:scale-[0.99]"
            >
              <div className="flex items-center gap-3">
                <EnvelopeSimple weight="fill" className="text-2xl text-bca-main" />
                <div>
                  <p className="text-sm font-semibold text-slate-800">Kirim Email Dukungan</p>
                  <p className="text-xs text-slate-500">Maks. 1x24 jam</p>
                </div>
              </div>
              <CaretRight weight="bold" className="text-slate-400" />
            </a>
          </div>
        </section>

        {/* FAQ Accordion */}
        <section className="bg-white rounded-2xl shadow-[0_12px_32px_-18px_rgba(31,61,88,0.22)] border border-slate-200/80 divide-y divide-slate-100">
          <h2 className="text-lg font-bold text-bca-dark p-5 flex items-center gap-2">
            <Question weight="bold" className="text-xl text-bca-main" /> Pertanyaan Umum (FAQ)
          </h2>

          {filteredFaqs.length === 0 ? (
            <p className="p-5 text-sm text-slate-500 text-center">
              Tidak ditemukan FAQ untuk kata kunci tersebut.
            </p>
          ) : (
            filteredFaqs.map((item) => {
              const isOpen = openFaqIds.includes(item.id);
              return (
                <div key={item.id}>
                  <button
                    type="button"
                    onClick={() => toggleFaq(item.id)}
                    className="w-full flex justify-between items-center p-4 text-left hover:bg-app-canvas transition gap-3"
                  >
                    <span className="text-sm font-semibold text-slate-800">{item.question}</span>
                    <CaretDown
                      weight="bold"
                      className={`text-lg text-bca-main transition-transform duration-300 shrink-0 ${
                        isOpen ? 'rotate-180' : ''
                      }`}
                    />
                  </button>
                  {isOpen && (
                    <div className="px-4 pb-5 pt-1">
                      <p className="text-sm text-slate-600 leading-relaxed">{item.answer}</p>
                      {item.steps.length > 0 && (
                        <ul className="list-disc list-inside text-sm text-slate-700 space-y-2 mt-4 ml-2">
                          {item.steps.map((step, idx) => (
                            <li key={idx}>{step}</li>
                          ))}
                        </ul>
                      )}
                    </div>
                  )}
                </div>
              );
            })
          )}
        </section>

        {/* Informasi Legal */}
        <section className="bg-white p-5 rounded-2xl shadow-[0_12px_32px_-18px_rgba(31,61,88,0.22)] border border-slate-200/80">
          <h2 className="text-lg font-bold text-bca-dark mb-4 flex items-center gap-2 border-b border-slate-200/80 pb-3">
            <BookOpen weight="bold" className="text-xl text-bca-main" /> Informasi Legal
          </h2>

          <div className="divide-y divide-slate-100">
            <button
              type="button"
              onClick={() =>
                setLegalModal({
                  title: 'Syarat dan Ketentuan Penggunaan',
                  message:
                    '1. Aplikasi Pasar Cerdas diperuntukkan bagi pedagang resmi yang terdaftar di lingkungan pasar Kabupaten Bandung.\n2. Pembayaran retribusi yang sudah berhasil diproses akan tercatat otomatis pada sistem pengelola pasar.\n3. Pedagang wajib menjaga kerahasiaan kata sandi, kode OTP, dan PIN transaksi.',
                })
              }
              className="w-full flex items-center justify-between py-3 hover:bg-app-canvas -mx-5 px-5 transition active:scale-[0.99] group text-left"
            >
              <span className="text-sm font-medium text-slate-800">
                Syarat dan Ketentuan Penggunaan
              </span>
              <CaretRight
                weight="bold"
                className="text-bca-main text-lg group-hover:text-bca-dark transition"
              />
            </button>

            <button
              type="button"
              onClick={() =>
                setLegalModal({
                  title: 'Kebijakan Privasi Data',
                  message:
                    'Data identitas pedagang, informasi lapak/kios, serta riwayat pembayaran retribusi hanya digunakan untuk keperluan administrasi dan layanan operasional Pasar Cerdas Kabupaten Bandung.',
                })
              }
              className="w-full flex items-center justify-between py-3 hover:bg-app-canvas -mx-5 px-5 transition active:scale-[0.99] group text-left"
            >
              <span className="text-sm font-medium text-slate-800">Kebijakan Privasi Data</span>
              <CaretRight
                weight="bold"
                className="text-bca-main text-lg group-hover:text-bca-dark transition"
              />
            </button>
          </div>
        </section>
      </main>

      <MobileBottomNav />

      <Modal
        isOpen={Boolean(legalModal)}
        onClose={() => setLegalModal(null)}
        title={legalModal?.title}
        message={legalModal?.message}
        confirmText="Tutup"
      />
    </div>
  );
}
