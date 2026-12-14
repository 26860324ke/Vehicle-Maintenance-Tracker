/**
 * Small shared UI pieces for the DriveCare design: logo, dialog, form fields,
 * buttons, progress bar and segmented control.
 */
import React, { ReactNode, useEffect, useId } from 'react';
import { X } from 'lucide-react';

/** The app logo: a progress ring with a tick on a theme-coloured tile. */
export function Logo({ size = 32, className = '' }: { size?: number; className?: string }) {
  return (
    <span
      className={`inline-flex shrink-0 items-center justify-center bg-brand ${className}`}
      style={{ width: size, height: size, borderRadius: size * 0.28 }}
    >
      <svg width={size * 0.7} height={size * 0.7} viewBox="0 0 48 48" fill="none" strokeWidth={size < 40 ? 5 : 4} strokeLinecap="round" strokeLinejoin="round" role="img" aria-label="DriveCare">
        {size >= 40 && <circle cx="24" cy="24" r="16" stroke="rgba(255,255,255,.35)" />}
        <path d="M24 8a16 16 0 1 1-15.2 21" stroke="#fff" />
        <path d="M17 24l5 5 9-10" stroke="#fff" />
      </svg>
    </span>
  );
}

export const btn = {
  primary:
    'inline-flex items-center justify-center gap-2 h-11 px-4 rounded-xl bg-brand text-white text-sm font-semibold hover:brightness-110 active:brightness-95 disabled:opacity-50 transition cursor-pointer',
  dark:
    'inline-flex items-center justify-center gap-2 h-11 px-4 rounded-xl bg-gray-900 text-white text-sm font-semibold hover:bg-gray-800 disabled:opacity-50 transition cursor-pointer',
  secondary:
    'inline-flex items-center justify-center gap-2 h-11 px-4 rounded-xl border border-gray-300 bg-white text-gray-900 text-sm font-semibold hover:bg-gray-50 disabled:opacity-50 transition cursor-pointer',
  danger:
    'inline-flex items-center justify-center gap-2 h-11 px-4 rounded-xl bg-red-700 text-white text-sm font-semibold hover:bg-red-800 disabled:opacity-50 transition cursor-pointer',
  ghost:
    'inline-flex items-center justify-center gap-1.5 h-11 px-3 rounded-xl text-sm font-semibold text-gray-600 hover:bg-gray-100 hover:text-gray-900 transition cursor-pointer',
};

export const inputClass =
  'block w-full h-11 px-3 rounded-xl border border-gray-300 bg-white text-[15px] text-gray-900 placeholder:text-gray-400 focus:outline-none focus:ring-2 focus:ring-brand/30 focus:border-brand disabled:bg-gray-50 disabled:text-gray-500';

export function Field({ label, hint, children }: { label: string; hint?: ReactNode; children: (id: string) => ReactNode }) {
  const id = useId();
  return (
    <div>
      <label htmlFor={id} className="block text-sm font-semibold text-gray-700 mb-1.5">
        {label}
      </label>
      {children(id)}
      {hint && <p className="mt-1.5 text-xs text-gray-500">{hint}</p>}
    </div>
  );
}

/** Bottom sheet on phones, centred dialog on larger screens. */
export function Modal({
  title,
  onClose,
  children,
  closeLabel = 'Close',
}: {
  title: string;
  onClose: () => void;
  children: ReactNode;
  closeLabel?: string;
}) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    document.addEventListener('keydown', onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = prev;
    };
  }, [onClose]);

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-gray-950/40 sm:p-4" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div role="dialog" aria-modal="true" aria-label={title} className="w-full sm:max-w-md max-h-[92vh] overflow-y-auto bg-white rounded-t-3xl sm:rounded-3xl shadow-xl pb-[env(safe-area-inset-bottom)]">
        <div className="sticky top-0 bg-white flex items-center justify-between px-5 pt-5 pb-3">
          <h2 className="font-display text-xl font-extrabold tracking-tight">{title}</h2>
          <button onClick={onClose} aria-label={closeLabel} className="h-10 w-10 -mr-2 inline-flex items-center justify-center rounded-full text-gray-500 hover:bg-gray-100 cursor-pointer">
            <X className="h-5 w-5" />
          </button>
        </div>
        <div className="px-5 pb-5">{children}</div>
      </div>
    </div>
  );
}

export function ErrorBanner({ children }: { children: ReactNode }) {
  return <div role="alert" className="rounded-xl bg-red-50 border border-red-200 px-3 py-2.5 text-sm font-medium text-red-800">{children}</div>;
}

export function ProgressBar({ value, tone = 'brand', thick = false }: { value: number; tone?: 'brand' | 'urgent'; thick?: boolean }) {
  const h = thick ? 'h-2' : 'h-1.5';
  return (
    <div className={`${h} rounded-full bg-gray-200 overflow-hidden`}>
      <div className={`${h} rounded-full ${tone === 'urgent' ? 'bg-urgent' : 'bg-brand'}`} style={{ width: `${Math.round(Math.min(1, Math.max(0, value)) * 100)}%` }} />
    </div>
  );
}

export function Segmented<T extends string>({
  value,
  options,
  onChange,
  label,
}: {
  value: T;
  options: Array<{ value: T; label: string }>;
  onChange: (v: T) => void;
  label: string;
}) {
  return (
    <div role="radiogroup" aria-label={label} className="inline-flex rounded-xl bg-gray-100 p-1">
      {options.map((o) => (
        <button
          key={o.value}
          role="radio"
          aria-checked={value === o.value}
          onClick={() => onChange(o.value)}
          className={`h-9 px-3.5 rounded-lg text-sm font-semibold transition cursor-pointer ${value === o.value ? 'bg-white text-gray-900 shadow-sm' : 'text-gray-600 hover:text-gray-900'}`}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}

export function SectionTitle({ children, action }: { children: ReactNode; action?: ReactNode }) {
  return (
    <div className="flex items-baseline justify-between gap-3">
      <h2 className="font-display text-xl font-extrabold tracking-tight">{children}</h2>
      {action}
    </div>
  );
}
