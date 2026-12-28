import { useEffect, useRef, useState } from 'react';
import { X } from 'lucide-react';
import { verifyVaultCode } from '../data/vaultData';

interface VaultModalProps {
  open: boolean;
  onClose: () => void;
  onUnlock: () => void;
}

export function VaultModal({ open, onClose, onUnlock }: VaultModalProps) {
  const [value, setValue] = useState('');
  const [error, setError] = useState('');
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!open) return;
    setValue('');
    setError('');
    const t = setTimeout(() => inputRef.current?.focus(), 40);
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => {
      clearTimeout(t);
      window.removeEventListener('keydown', onKey);
    };
  }, [onClose, open]);

  if (!open) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (verifyVaultCode(value)) {
      setError('');
      setValue('');
      onUnlock();
    } else {
      setError('Mã không đúng. Vui lòng thử lại.');
      setValue('');
      inputRef.current?.focus();
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/55 p-4 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-label="Nhập mã truy cập"
      onClick={onClose}
    >
      <div
        className="w-full max-w-sm rounded-2xl border border-slate-200 bg-white p-6 shadow-xl space-y-5"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4">
          <div className="space-y-1">
            <h2 className="font-serif text-lg font-semibold text-slate-900">
              Khu vực riêng tư
            </h2>
            <p className="text-xs text-slate-500">
              Nhập mật khẩu để tiếp tục.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Đóng"
            className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-1.5">
            <label htmlFor="vault-code-input" className="sr-only">
              Mật khẩu truy cập
            </label>
            <input
              ref={inputRef}
              id="vault-code-input"
              type="password"
              inputMode="numeric"
              autoComplete="off"
              value={value}
              onChange={(e) => {
                setValue(e.target.value);
                if (error) setError('');
              }}
              placeholder="Nhập mã..."
              className="w-full rounded-lg border border-slate-300 bg-slate-50 px-3.5 py-2.5 text-center font-mono text-base tracking-[0.25em] text-slate-900 focus:border-slate-900 focus:bg-white focus:outline-none"
            />
            {error && <p className="text-xs text-rose-700">{error}</p>}
          </div>

          <div className="flex items-center justify-end gap-2">
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
            >
              Hủy
            </button>
            <button
              type="submit"
              className="rounded-lg bg-slate-900 px-4 py-2 text-sm font-medium text-white hover:bg-slate-800"
            >
              Mở khóa
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
