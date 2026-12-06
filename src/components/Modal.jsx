import { useEffect } from 'react';

export default function Modal({
  isOpen,
  onClose,
  title,
  message,
  confirmText = 'OK',
  cancelText = 'Tutup',
  onConfirm,
  confirmVariant = 'primary',
  children,
}) {
  useEffect(() => {
    if (!isOpen) return undefined;
    const handleKey = (e) => {
      if (e.key === 'Escape') onClose?.();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const confirmClasses =
    confirmVariant === 'danger'
      ? 'bg-red-600 hover:bg-red-700 text-white shadow-sm shadow-red-600/25'
      : confirmVariant === 'success'
        ? 'bg-emerald-600 hover:bg-emerald-700 text-white shadow-sm shadow-emerald-600/25'
        : 'bg-bca-main hover:bg-bca-dark text-white shadow-sm shadow-bca-main/25';

  return (
    <div
      className="fixed inset-0 bg-slate-950/55 z-50 flex items-center justify-center p-4 backdrop-blur-sm"
      role="presentation"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby={title ? 'modal-title' : undefined}
        className="bg-white rounded-2xl shadow-[0_24px_64px_-20px_rgba(15,35,55,0.45)] border border-slate-200/80 w-full max-w-sm p-6 animate-modal-in"
        onClick={(e) => e.stopPropagation()}
      >
        {title && <h3 id="modal-title" className="text-lg font-extrabold text-slate-900 mb-2.5">{title}</h3>}
        {message && (
          <p className="text-sm text-slate-600 whitespace-pre-line mb-5 leading-relaxed">
            {message}
          </p>
        )}
        {children}
        <div className="flex justify-end gap-2.5 mt-6">
          <button
            type="button"
            onClick={onClose}
            className="text-slate-600 hover:bg-slate-100 border border-slate-200 font-semibold text-sm px-4 py-2.5 rounded-xl transition"
          >
            {onConfirm ? cancelText : confirmText}
          </button>
          {onConfirm && (
            <button
              type="button"
              onClick={() => {
                onConfirm();
              }}
              className={`font-bold text-sm px-5 py-2.5 rounded-xl transition active:scale-95 ${confirmClasses}`}
            >
              {confirmText}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
