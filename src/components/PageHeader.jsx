import { ArrowLeft } from '@phosphor-icons/react';
import { useNavigate } from 'react-router-dom';

export default function PageHeader({
  title,
  backTo = '/dashboard',
  rightSlot = null,
  maxWidthClass = 'max-w-md',
  sticky = false,
  className = '',
  children,
}) {
  const navigate = useNavigate();

  const handleBack = () => {
    if (backTo === -1) {
      navigate(-1);
    } else {
      navigate(backTo);
    }
  };

  return (
    <header
      className={`app-brand-gradient header-curve pb-0 z-20 shadow-[0_12px_28px_-12px_rgba(23,70,111,0.35)] ${sticky ? 'sticky top-0' : ''} ${className}`}
    >
      <div className="ornament-circle-large" />
      <div className="absolute -bottom-10 -left-10 w-32 h-32 rounded-full bg-white/5 pointer-events-none" />
      <div className={`${maxWidthClass} mx-auto relative z-10`}>
        <div className="flex items-center justify-between text-white px-4 py-4">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={handleBack}
              aria-label="Kembali"
              className="bg-white/12 hover:bg-white/22 border border-white/25 p-2.5 rounded-xl transition-colors backdrop-blur-sm active:scale-95 focus-visible:outline-white"
            >
              <ArrowLeft weight="bold" className="text-xl" />
            </button>
            <h1 className="text-lg sm:text-xl font-extrabold tracking-tight">{title}</h1>
          </div>
          {rightSlot}
        </div>
        {children}
      </div>
    </header>
  );
}
