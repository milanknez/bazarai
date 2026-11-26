import React, { useState, useEffect } from 'react';
import { X, Check, Key, Smartphone, MapPin, User, Lock, Sparkles, Server } from 'lucide-react';
import { getSellerProfile, saveSellerProfile, getAIConfig, saveAIConfig } from '../db';
import type { UserSellerProfile, AIProviderConfig } from '@shared/types';

interface SettingsModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSaved?: () => void;
}

export const SettingsModal: React.FC<SettingsModalProps> = ({ isOpen, onClose, onSaved }) => {
  const [seller, setSeller] = useState<UserSellerProfile>({
    name: '',
    phone: '',
    email: '',
    postalCode: '',
    city: '',
    passwordForDelete: '1234',
  });

  const [aiConfig, setAiConfig] = useState<AIProviderConfig>({
    provider: 'gemini',
    geminiModel: 'gemini-3.8-flash',
    geminiApiKey: '',
    ollamaUrl: 'http://localhost:11434',
    ollamaModel: 'llama3.2-vision',
  });

  const [isSavedNotice, setIsSavedNotice] = useState(false);

  useEffect(() => {
    if (isOpen) {
      getSellerProfile().then(setSeller);
      getAIConfig().then(setAiConfig);
    }
  }, [isOpen]);

  if (!isOpen) return null;

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    await saveSellerProfile(seller);
    await saveAIConfig(aiConfig);
    setIsSavedNotice(true);
    setTimeout(() => {
      setIsSavedNotice(false);
      onClose();
      if (onSaved) onSaved();
    }, 600);
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-md flex items-center justify-center p-4">
      <div className="bg-slate-900 border border-slate-800/80 w-full max-w-lg rounded-2xl shadow-2xl shadow-black/60 overflow-hidden flex flex-col max-h-[90vh]">
        {/* Header */}
        <div className="px-5 py-4 border-b border-slate-800/80 flex items-center justify-between bg-slate-900/50">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-indigo-500/10 border border-indigo-500/20 flex items-center justify-center text-indigo-400">
              <Sparkles className="w-4 h-4" />
            </div>
            <div>
              <h2 className="font-bold text-white text-base">Nastavení BazarAI</h2>
              <p className="text-[11px] text-slate-400">AI modely & Profil prodejce pro Bazoš a Aukro</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 text-slate-400 hover:text-white rounded-lg hover:bg-slate-800 transition"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content */}
        <form onSubmit={handleSave} className="p-5 overflow-y-auto space-y-6 flex-1 custom-scrollbar">
          {/* AI Settings Section */}
          <div className="space-y-3">
            <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-indigo-400">
              <Sparkles className="w-3.5 h-3.5" />
              <span>AI Poskytovatel (Rozpoznávání fotek)</span>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => setAiConfig({ ...aiConfig, provider: 'gemini' })}
                className={`p-3 rounded-xl border text-left transition ${
                  aiConfig.provider === 'gemini'
                    ? 'border-indigo-500 bg-indigo-500/10 ring-1 ring-indigo-500/50 text-white'
                    : 'border-slate-800 bg-slate-800/40 hover:bg-slate-800/70 text-slate-300'
                }`}
              >
                <div className="font-semibold text-xs text-white flex items-center justify-between">
                  <span>Google Gemini</span>
                  {aiConfig.provider === 'gemini' && <Check className="w-3.5 h-3.5 text-indigo-400" />}
                </div>
                <div className="text-[11px] text-slate-400 mt-1">Cloudové AI (Rychlé, zdarma)</div>
              </button>

              <button
                type="button"
                onClick={() => setAiConfig({ ...aiConfig, provider: 'ollama' })}
                className={`p-3 rounded-xl border text-left transition ${
                  aiConfig.provider === 'ollama'
                    ? 'border-indigo-500 bg-indigo-500/10 ring-1 ring-indigo-500/50 text-white'
                    : 'border-slate-800 bg-slate-800/40 hover:bg-slate-800/70 text-slate-300'
                }`}
              >
                <div className="font-semibold text-xs text-white flex items-center justify-between">
                  <span>Lokální Ollama</span>
                  {aiConfig.provider === 'ollama' && <Check className="w-3.5 h-3.5 text-indigo-400" />}
                </div>
                <div className="text-[11px] text-slate-400 mt-1">100% offline na vašem PC</div>
              </button>
            </div>

            {aiConfig.provider === 'gemini' ? (
              <div className="space-y-3 pt-1">
                <div>
                  <label className="block text-xs font-medium text-slate-300 mb-1.5">
                    Gemini API Klíč (volitelný - jinak se použije klíč ze serveru)
                  </label>
                  <div className="relative">
                    <Key className="w-4 h-4 absolute left-3 top-2.5 text-slate-500" />
                    <input
                      type="password"
                      value={aiConfig.geminiApiKey || ''}
                      onChange={(e) => setAiConfig({ ...aiConfig, geminiApiKey: e.target.value })}
                      placeholder="Ponechte prázdné pro výchozí serverový klíč"
                      className="w-full text-xs pl-9 pr-3 py-2 rounded-xl bg-slate-950/60 border border-slate-800 text-white placeholder-slate-500 focus:outline-hidden focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500"
                    />
                  </div>
                  <p className="text-[11px] text-slate-400 mt-1">
                    Klíč získáte zdarma na{' '}
                    <a
                      href="https://aistudio.google.com/apikey"
                      target="_blank"
                      rel="noreferrer"
                      className="text-indigo-400 hover:text-indigo-300 underline"
                    >
                      aistudio.google.com/apikey
                    </a>
                  </p>
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-300 mb-1.5">Model</label>
                  <select
                    value={aiConfig.geminiModel || 'gemini-3-flash-preview'}
                    onChange={(e) => setAiConfig({ ...aiConfig, geminiModel: e.target.value })}
                    className="w-full text-xs p-2 rounded-xl bg-slate-950/60 border border-slate-800 text-white focus:outline-hidden focus:border-indigo-500"
                  >
                    <option value="gemini-3-flash-preview">Gemini 3 Flash (Bleskový, doporučeno)</option>
                    <option value="gemini-3.5-flash">Gemini 3.5 Flash</option>
                    <option value="gemini-3.8-flash">Gemini 3.8 Flash</option>
                  </select>
                </div>
              </div>
            ) : (
              <div className="space-y-3 pt-1">
                <div>
                  <label className="block text-xs font-medium text-slate-300 mb-1.5">Ollama URL</label>
                  <input
                    type="text"
                    value={aiConfig.ollamaUrl || 'http://localhost:11434'}
                    onChange={(e) => setAiConfig({ ...aiConfig, ollamaUrl: e.target.value })}
                    className="w-full text-xs p-2 rounded-xl bg-slate-950/60 border border-slate-800 text-white focus:outline-hidden focus:border-indigo-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-300 mb-1.5">Vision Model</label>
                  <input
                    type="text"
                    value={aiConfig.ollamaModel || 'llama3.2-vision'}
                    onChange={(e) => setAiConfig({ ...aiConfig, ollamaModel: e.target.value })}
                    placeholder="llama3.2-vision, qwen2-vl, moondream..."
                    className="w-full text-xs p-2 rounded-xl bg-slate-950/60 border border-slate-800 text-white focus:outline-hidden focus:border-indigo-500"
                  />
                </div>
              </div>
            )}
          </div>

          {/* Seller Profile Section */}
          <div className="border-t border-slate-800/80 pt-4 space-y-3">
            <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-indigo-400">
              <User className="w-3.5 h-3.5" />
              <span>Profil prodejce (pro Bazoš a Aukro)</span>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1">Vaše jméno</label>
                <input
                  type="text"
                  required
                  value={seller.name}
                  onChange={(e) => setSeller({ ...seller, name: e.target.value })}
                  placeholder="Milan Novák"
                  className="w-full text-xs p-2 rounded-xl bg-slate-950/60 border border-slate-800 text-white placeholder-slate-600 focus:outline-hidden focus:border-indigo-500"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1">Telefon (pro Bazoš)</label>
                <input
                  type="tel"
                  required
                  value={seller.phone}
                  onChange={(e) => setSeller({ ...seller, phone: e.target.value })}
                  placeholder="+420 777 123 456"
                  className="w-full text-xs p-2 rounded-xl bg-slate-950/60 border border-slate-800 text-white placeholder-slate-600 focus:outline-hidden focus:border-indigo-500"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1">Email</label>
                <input
                  type="email"
                  required
                  value={seller.email}
                  onChange={(e) => setSeller({ ...seller, email: e.target.value })}
                  placeholder="milan@example.cz"
                  className="w-full text-xs p-2 rounded-xl bg-slate-950/60 border border-slate-800 text-white placeholder-slate-600 focus:outline-hidden focus:border-indigo-500"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1">PSČ (lokalita)</label>
                <input
                  type="text"
                  required
                  value={seller.postalCode}
                  onChange={(e) => setSeller({ ...seller, postalCode: e.target.value })}
                  placeholder="110 00"
                  className="w-full text-xs p-2 rounded-xl bg-slate-950/60 border border-slate-800 text-white placeholder-slate-600 focus:outline-hidden focus:border-indigo-500"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1">
                Heslo pro smazání na Bazoši
              </label>
              <input
                type="text"
                value={seller.passwordForDelete}
                onChange={(e) => setSeller({ ...seller, passwordForDelete: e.target.value })}
                placeholder="1234"
                className="w-full text-xs p-2 rounded-xl bg-slate-950/60 border border-slate-800 text-white placeholder-slate-600 focus:outline-hidden focus:border-indigo-500"
              />
              <p className="text-[11px] text-slate-500 mt-1">
                Použije se pro automatické smazání inzerátu z Bazoše, až věc prodáte.
              </p>
            </div>
          </div>

          {/* Footer Save */}
          <div className="pt-2">
            <button
              type="submit"
              className="w-full flex items-center justify-center gap-2 bg-gradient-to-r from-indigo-500 to-indigo-600 hover:from-indigo-600 hover:to-indigo-700 text-white font-medium py-2.5 px-4 rounded-xl transition shadow-lg shadow-indigo-600/30 active:scale-95"
            >
              {isSavedNotice ? (
                <>
                  <Check className="w-4 h-4 text-emerald-300" /> <span className="text-emerald-200">Uloženo!</span>
                </>
              ) : (
                'Uložit nastavení'
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
