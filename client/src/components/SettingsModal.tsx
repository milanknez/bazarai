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
    <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="bg-white w-full max-w-lg rounded-2xl shadow-2xl overflow-hidden flex flex-col max-h-[90vh]">
        {/* Header */}
        <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between">
          <h2 className="font-bold text-slate-800 text-lg">Nastavení aplikace a profilu</h2>
          <button
            onClick={onClose}
            className="p-1.5 text-slate-400 hover:text-slate-600 rounded-lg hover:bg-slate-100"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content */}
        <form onSubmit={handleSave} className="p-5 overflow-y-auto space-y-6 flex-1">
          {/* AI Settings Section */}
          <div className="space-y-3">
            <div className="flex items-center gap-2 text-sm font-bold text-slate-800">
              <Sparkles className="w-4 h-4 text-blue-600" />
              <span>AI Poskytovatel (Rozpoznávání fotek)</span>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => setAiConfig({ ...aiConfig, provider: 'gemini' })}
                className={`p-3 rounded-xl border text-left transition ${
                  aiConfig.provider === 'gemini'
                    ? 'border-blue-600 bg-blue-50/50 ring-2 ring-blue-500/20'
                    : 'border-slate-200 hover:bg-slate-50'
                }`}
              >
                <div className="font-semibold text-xs text-slate-800">Google Gemini</div>
                <div className="text-[11px] text-slate-500 mt-0.5">Zdarma (Google AI Studio)</div>
              </button>

              <button
                type="button"
                onClick={() => setAiConfig({ ...aiConfig, provider: 'ollama' })}
                className={`p-3 rounded-xl border text-left transition ${
                  aiConfig.provider === 'ollama'
                    ? 'border-blue-600 bg-blue-50/50 ring-2 ring-blue-500/20'
                    : 'border-slate-200 hover:bg-slate-50'
                }`}
              >
                <div className="font-semibold text-xs text-slate-800">Lokální Ollama</div>
                <div className="text-[11px] text-slate-500 mt-0.5">100% offline na PC</div>
              </button>
            </div>

            {aiConfig.provider === 'gemini' ? (
              <div className="space-y-2 pt-1">
                <div>
                  <label className="block text-xs font-medium text-slate-600 mb-1">
                    Gemini API Klíč
                  </label>
                  <div className="relative">
                    <Key className="w-4 h-4 absolute left-3 top-2.5 text-slate-400" />
                    <input
                      type="password"
                      value={aiConfig.geminiApiKey || ''}
                      onChange={(e) => setAiConfig({ ...aiConfig, geminiApiKey: e.target.value })}
                      placeholder="AIzaSy..."
                      className="w-full text-sm pl-9 pr-3 py-2 rounded-xl border border-slate-200 focus:outline-hidden focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500"
                    />
                  </div>
                  <p className="text-[11px] text-slate-400 mt-1">
                    Klíč získáte zdarma na{' '}
                    <a
                      href="https://aistudio.google.com/apikey"
                      target="_blank"
                      rel="noreferrer"
                      className="text-blue-600 underline"
                    >
                      aistudio.google.com/apikey
                    </a>
                  </p>
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-600 mb-1">Model</label>
                  <select
                    value={aiConfig.geminiModel || 'gemini-3-flash-preview'}
                    onChange={(e) => setAiConfig({ ...aiConfig, geminiModel: e.target.value })}
                    className="w-full text-sm p-2 rounded-xl border border-slate-200"
                  >
                    <option value="gemini-3-flash-preview">Gemini 3 Flash (Bleskový, doporučeno)</option>
                    <option value="gemini-3.8-flash">Gemini 3.8 Flash</option>
                    <option value="gemini-3.5-flash">Gemini 3.5 Flash</option>
                  </select>
                </div>
              </div>
            ) : (
              <div className="space-y-2 pt-1">
                <div>
                  <label className="block text-xs font-medium text-slate-600 mb-1">Ollama URL</label>
                  <input
                    type="text"
                    value={aiConfig.ollamaUrl || 'http://localhost:11434'}
                    onChange={(e) => setAiConfig({ ...aiConfig, ollamaUrl: e.target.value })}
                    className="w-full text-sm p-2 rounded-xl border border-slate-200"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-600 mb-1">Vision Model</label>
                  <input
                    type="text"
                    value={aiConfig.ollamaModel || 'llama3.2-vision'}
                    onChange={(e) => setAiConfig({ ...aiConfig, ollamaModel: e.target.value })}
                    placeholder="llama3.2-vision, qwen2-vl, moondream..."
                    className="w-full text-sm p-2 rounded-xl border border-slate-200"
                  />
                </div>
              </div>
            )}
          </div>

          <div className="border-t border-slate-100 pt-4 space-y-3">
            <div className="flex items-center gap-2 text-sm font-bold text-slate-800">
              <User className="w-4 h-4 text-blue-600" />
              <span>Profil prodejce (pro Bazoš a Aukro)</span>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">Vaše jméno</label>
                <input
                  type="text"
                  required
                  value={seller.name}
                  onChange={(e) => setSeller({ ...seller, name: e.target.value })}
                  placeholder="Milan Novák"
                  className="w-full text-sm p-2 rounded-xl border border-slate-200"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">Telefon (pro Bazoš)</label>
                <input
                  type="tel"
                  required
                  value={seller.phone}
                  onChange={(e) => setSeller({ ...seller, phone: e.target.value })}
                  placeholder="+420 777 123 456"
                  className="w-full text-sm p-2 rounded-xl border border-slate-200"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">Email</label>
                <input
                  type="email"
                  required
                  value={seller.email}
                  onChange={(e) => setSeller({ ...seller, email: e.target.value })}
                  placeholder="milan@example.cz"
                  className="w-full text-sm p-2 rounded-xl border border-slate-200"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">PSČ (lokalita)</label>
                <input
                  type="text"
                  required
                  value={seller.postalCode}
                  onChange={(e) => setSeller({ ...seller, postalCode: e.target.value })}
                  placeholder="110 00"
                  className="w-full text-sm p-2 rounded-xl border border-slate-200"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">
                Heslo pro editaci/smazání na Bazoši
              </label>
              <input
                type="text"
                value={seller.passwordForDelete}
                onChange={(e) => setSeller({ ...seller, passwordForDelete: e.target.value })}
                placeholder="1234"
                className="w-full text-sm p-2 rounded-xl border border-slate-200"
              />
            </div>
          </div>

          {/* Footer Save */}
          <div className="pt-2">
            <button
              type="submit"
              className="w-full flex items-center justify-center gap-2 bg-blue-600 hover:bg-blue-700 text-white font-medium py-2.5 px-4 rounded-xl transition shadow-sm active:scale-95"
            >
              {isSavedNotice ? (
                <>
                  <Check className="w-4 h-4" /> Uloženo!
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
