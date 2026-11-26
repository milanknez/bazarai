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
    <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-md flex items-center justify-center p-4">
      <div className="bg-slate-900 border border-slate-800/80 w-full max-w-md rounded-2xl shadow-2xl shadow-black/60 overflow-hidden p-6 space-y-5">
        <div className="flex items-center justify-between">
          <div className="w-10 h-10 rounded-xl bg-amber-500/10 border border-amber-500/20 text-amber-400 flex items-center justify-center">
            <ShieldCheck className="w-6 h-6" />
          </div>
          <button
            onClick={onClose}
            className="p-1.5 text-slate-400 hover:text-white rounded-lg hover:bg-slate-800 transition"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div>
          <h3 className="text-lg font-bold text-white">Bazoš vyžaduje ověření telefonu</h3>
          <p className="text-xs text-slate-400 mt-1 leading-relaxed">
            Bazoš odeslal jednorázový SMS autorizační kód na číslo <strong className="text-white font-mono">{phone}</strong>. Zadejte jej pro dokončení publikace inzerátu:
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
              placeholder="000 000"
              className="w-full text-center tracking-widest text-xl font-mono p-3 rounded-xl bg-slate-950/60 border border-slate-800 text-white placeholder-slate-600 focus:outline-hidden focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500"
            />
          </div>

          <div className="flex gap-2.5">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 py-2.5 text-xs text-slate-400 hover:text-white hover:bg-slate-800 rounded-xl font-medium transition"
            >
              Zrušit
            </button>
            <button
              type="submit"
              disabled={loading || !code.trim()}
              className="flex-1 flex items-center justify-center gap-1.5 bg-gradient-to-r from-indigo-500 to-indigo-600 hover:from-indigo-600 hover:to-indigo-700 disabled:opacity-50 text-white text-xs font-semibold py-2.5 rounded-xl shadow-lg shadow-indigo-600/30 active:scale-95 transition"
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
