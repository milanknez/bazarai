import React, { useState } from 'react';
import { MessageSquare, Check, X, ShieldCheck } from 'lucide-react';

interface SMSVerificationModalProps {
  isOpen: boolean;
  onClose: () => void;
  onVerify: (code: string) => Promise<void>;
  phone: string;
}

export const SMSVerificationModal: React.FC<SMSVerificationModalProps> = ({
  isOpen,
  onClose,
  onVerify,
  phone,
}) => {
  const [code, setCode] = useState('');
  const [loading, setLoading] = useState(false);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!code.trim()) return;

    setLoading(true);
    try {
      await onVerify(code.trim());
      setCode('');
      onClose();
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="bg-white w-full max-w-md rounded-2xl shadow-2xl overflow-hidden p-6 space-y-4">
        <div className="flex items-center justify-between">
          <div className="w-10 h-10 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center">
            <ShieldCheck className="w-6 h-6" />
          </div>
          <button
            onClick={onClose}
            className="p-1 text-slate-400 hover:text-slate-600 rounded-lg"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div>
          <h3 className="text-lg font-bold text-slate-900">Bazoš vyžaduje ověření telefonu</h3>
          <p className="text-xs text-slate-500 mt-1 leading-relaxed">
            Bazoš odeslal jednorázový SMS kód na vaše číslo <strong className="text-slate-800">{phone}</strong>. Zadejte jej pro autorizaci inzerátu:
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <input
              type="text"
              autoFocus
              required
              value={code}
              onChange={(e) => setCode(e.target.value)}
              placeholder="Zadejte SMS kód..."
              className="w-full text-center tracking-widest text-lg font-mono p-3 rounded-xl border border-slate-200 focus:outline-hidden focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500"
            />
          </div>

          <div className="flex gap-2">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 py-2.5 text-sm text-slate-600 hover:bg-slate-50 rounded-xl font-medium"
            >
              Zrušit
            </button>
            <button
              type="submit"
              disabled={loading || !code.trim()}
              className="flex-1 flex items-center justify-center gap-1.5 bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white text-sm font-medium py-2.5 rounded-xl shadow-xs active:scale-95 transition"
            >
              <Check className="w-4 h-4" />
              <span>{loading ? 'Ověřuji...' : 'Potvrdit kód'}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
