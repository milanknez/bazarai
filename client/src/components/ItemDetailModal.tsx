import React, { useState } from 'react';
import { X, Sparkles, Check, Trash2, Copy, Send } from 'lucide-react';
import type { ItemListing, PlatformId } from '@shared/types';

interface ItemDetailModalProps {
  item: ItemListing | null;
  isOpen: boolean;
  onClose: () => void;
  onSave: (updatedItem: ItemListing) => Promise<void>;
  onAnalyze: (item: ItemListing) => Promise<void>;
  onPublish: (item: ItemListing) => Promise<void>;
  isAnalyzing: boolean;
}

export const ItemDetailModal: React.FC<ItemDetailModalProps> = ({
  item,
  isOpen,
  onClose,
  onSave,
  onAnalyze,
  onPublish,
  isAnalyzing,
}) => {
  if (!isOpen || !item) return null;

  const [formData, setFormData] = useState<ItemListing>(JSON.parse(JSON.stringify(item)));
  const [copySuccess, setCopySuccess] = useState(false);

  const handleTogglePlatform = (platform: PlatformId) => {
    setFormData((prev) => ({
      ...prev,
      platforms: {
        ...prev.platforms,
        [platform]: {
          ...prev.platforms[platform],
          selected: !prev.platforms[platform].selected,
        },
      },
    }));
  };

  const handleCopyForFB = () => {
    const textToCopy = `${formData.attributes.title}

Cena: ${formData.attributes.suggestedPrice} Kč
Stav: ${formData.attributes.condition === 'new' ? 'Nové' : 'Použité'}

${formData.attributes.description}

Předání osobně nebo zaslání.`;

    navigator.clipboard.writeText(textToCopy);
    setCopySuccess(true);
    setTimeout(() => setCopySuccess(false), 2000);

    window.open('https://www.facebook.com/marketplace/create/item', '_blank');
  };

  const handleRemovePhoto = (photoId: string) => {
    setFormData((prev) => ({
      ...prev,
      photos: prev.photos.filter((p) => p.id !== photoId),
    }));
  };

  const handleSaveAndClose = async () => {
    await onSave({
      ...formData,
      updatedAt: Date.now(),
    });
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-md flex items-center justify-center p-4">
      <div className="bg-slate-900 border border-slate-800 w-full max-w-2xl rounded-3xl shadow-2xl overflow-hidden flex flex-col max-h-[92vh]">
        {/* Header */}
        <div className="px-5 py-4 border-b border-slate-800 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <h2 className="font-bold text-white text-base">Detail inzerátu</h2>
            <span className="text-[11px] bg-slate-800 text-slate-400 px-2 py-0.5 rounded-md font-mono border border-slate-700/50">
              {formData.id}
            </span>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 text-slate-400 hover:text-white rounded-lg hover:bg-slate-800 transition cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Body */}
        <div className="p-5 overflow-y-auto space-y-5 flex-1">
          {/* Photos Strip */}
          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-slate-400 mb-2">
              Fotografie ({formData.photos.length})
            </label>
            <div className="flex gap-2.5 overflow-x-auto pb-2">
              {formData.photos.map((photo, idx) => (
                <div
                  key={photo.id}
                  className="relative shrink-0 w-24 h-24 rounded-2xl overflow-hidden border border-slate-700/60 bg-slate-950"
                >
                  <img
                    src={photo.dataUrl}
                    alt={`Foto ${idx + 1}`}
                    className="w-full h-full object-cover"
                  />
                  {idx === 0 && (
                    <span className="absolute bottom-1 left-1 bg-indigo-600/90 text-white text-[9px] font-bold px-1.5 py-0.2 rounded">
                      Titulní
                    </span>
                  )}
                  <button
                    onClick={() => handleRemovePhoto(photo.id)}
                    className="absolute top-1 right-1 bg-slate-950/80 hover:bg-rose-600 text-white p-1 rounded-full shadow transition cursor-pointer"
                  >
                    <Trash2 className="w-3 h-3" />
                  </button>
                </div>
              ))}
            </div>
          </div>

          {/* AI Banner */}
          <div className="bg-linear-to-r from-indigo-950/60 to-slate-900 border border-indigo-500/30 rounded-2xl p-4 flex items-center justify-between shadow-xs">
            <div>
              <h4 className="text-xs font-bold text-indigo-300 flex items-center gap-1.5">
                <Sparkles className="w-4 h-4 text-indigo-400" />
                AI Asistent (Gemini Multimodal)
              </h4>
              <p className="text-[11px] text-slate-400 mt-0.5">
                Přečte štítky a vygeneruje název, parametry, odhad ceny i rubriku z fotek.
              </p>
            </div>
            <button
              onClick={() => onAnalyze(formData)}
              disabled={isAnalyzing}
              className="bg-linear-to-r from-indigo-600 to-sky-600 hover:from-indigo-500 hover:to-sky-500 disabled:opacity-50 text-white text-xs font-semibold px-3.5 py-2 rounded-xl transition-all shadow-md shadow-indigo-600/20 active:scale-95 flex items-center gap-1.5 cursor-pointer"
            >
              <Sparkles className="w-3.5 h-3.5" />
              {isAnalyzing ? 'Analyzuji...' : 'Přegenerovat AI'}
            </button>
          </div>

          {/* Title & Price */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold text-slate-300 mb-1">
                Název inzerátu (výstižný prodejní titulek)
              </label>
              <input
                type="text"
                value={formData.attributes.title}
                onChange={(e) =>
                  setFormData({
                    ...formData,
                    attributes: { ...formData.attributes, title: e.target.value },
                  })
                }
                className="w-full text-sm bg-slate-950 border border-slate-800 rounded-xl p-2.5 text-white focus:outline-hidden focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 transition"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1">Cena (Kč)</label>
              <input
                type="number"
                value={formData.attributes.suggestedPrice || 0}
                onChange={(e) =>
                  setFormData({
                    ...formData,
                    attributes: {
                      ...formData.attributes,
                      suggestedPrice: Number(e.target.value),
                    },
                  })
                }
                className="w-full text-sm bg-slate-950 border border-slate-800 rounded-xl p-2.5 text-white font-mono focus:outline-hidden focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 transition"
              />
            </div>
          </div>

          {/* Description */}
          <div>
            <label className="block text-xs font-semibold text-slate-300 mb-1">
              Text inzerátu (popis, parametry, stav)
            </label>
            <textarea
              rows={6}
              value={formData.attributes.description}
              onChange={(e) =>
                setFormData({
                  ...formData,
                  attributes: { ...formData.attributes, description: e.target.value },
                })
              }
              className="w-full text-sm bg-slate-950 border border-slate-800 rounded-xl p-3 text-slate-200 focus:outline-hidden focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 transition font-sans leading-relaxed"
            />
          </div>

          {/* Attributes */}
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1">Stav zboží</label>
              <select
                value={formData.attributes.condition}
                onChange={(e) =>
                  setFormData({
                    ...formData,
                    attributes: {
                      ...formData.attributes,
                      condition: e.target.value as any,
                    },
                  })
                }
                className="w-full text-sm bg-slate-950 border border-slate-800 rounded-xl p-2.5 text-white"
              >
                <option value="new">Nové / nerozbalené</option>
                <option value="like_new">Jako nové</option>
                <option value="used">Použité (funkční)</option>
                <option value="damaged">Poškozené / vady</option>
                <option value="for_parts">Na náhradní díly</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1">Kategorie Bazoš</label>
              <input
                type="text"
                value={formData.attributes.categoryBazos || 'ostatni'}
                onChange={(e) =>
                  setFormData({
                    ...formData,
                    attributes: { ...formData.attributes, categoryBazos: e.target.value },
                  })
                }
                className="w-full text-sm bg-slate-950 border border-slate-800 rounded-xl p-2.5 text-white"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1">Kategorie Aukro</label>
              <input
                type="text"
                value={formData.attributes.categoryAukro || 'Ostatní'}
                onChange={(e) =>
                  setFormData({
                    ...formData,
                    attributes: { ...formData.attributes, categoryAukro: e.target.value },
                  })
                }
                className="w-full text-sm bg-slate-950 border border-slate-800 rounded-xl p-2.5 text-white"
              />
            </div>
          </div>

          {/* Platforms Selector */}
          <div className="border-t border-slate-800 pt-4">
            <label className="block text-xs font-bold uppercase tracking-wider text-slate-400 mb-2">
              Inzertní portály & Export
            </label>
            <div className="grid grid-cols-3 gap-2.5">
              <label
                className={`flex items-center gap-2.5 p-3 rounded-2xl border cursor-pointer transition ${
                  formData.platforms.bazos.selected
                    ? 'border-indigo-500 bg-indigo-500/10 text-white font-semibold'
                    : 'border-slate-800 text-slate-400 hover:bg-slate-800/40'
                }`}
              >
                <input
                  type="checkbox"
                  checked={formData.platforms.bazos.selected}
                  onChange={() => handleTogglePlatform('bazos')}
                  className="rounded text-indigo-600"
                />
                <span className="text-xs">Bazoš.cz</span>
              </label>

              <label
                className={`flex items-center gap-2.5 p-3 rounded-2xl border cursor-pointer transition ${
                  formData.platforms.aukro.selected
                    ? 'border-amber-500 bg-amber-500/10 text-white font-semibold'
                    : 'border-slate-800 text-slate-400 hover:bg-slate-800/40'
                }`}
              >
                <input
                  type="checkbox"
                  checked={formData.platforms.aukro.selected}
                  onChange={() => handleTogglePlatform('aukro')}
                  className="rounded text-amber-600"
                />
                <span className="text-xs">Aukro.cz</span>
              </label>

              <button
                type="button"
                onClick={handleCopyForFB}
                className="flex items-center justify-center gap-1.5 p-3 rounded-2xl border border-sky-500/30 bg-sky-500/10 hover:bg-sky-500/20 text-sky-400 text-xs font-semibold transition cursor-pointer"
              >
                <Copy className="w-3.5 h-3.5" />
                <span>{copySuccess ? 'Zkopírováno!' : 'Kopírovat pro FB'}</span>
              </button>
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="p-4 border-t border-slate-800 bg-slate-900/50 flex items-center justify-between">
          <button
            onClick={onClose}
            className="px-4 py-2 text-sm text-slate-400 hover:text-white font-medium cursor-pointer"
          >
            Zavřít
          </button>

          <div className="flex items-center gap-2">
            <button
              onClick={() => onPublish(formData)}
              className="flex items-center gap-1.5 bg-emerald-600 hover:bg-emerald-500 text-white font-semibold text-xs sm:text-sm px-4 py-2.5 rounded-xl transition shadow-md shadow-emerald-600/20 active:scale-95 cursor-pointer"
            >
              <Send className="w-3.5 h-3.5" />
              <span>Odeslat na Bazoš</span>
            </button>

            <button
              onClick={handleSaveAndClose}
              className="flex items-center gap-1.5 bg-indigo-600 hover:bg-indigo-500 text-white font-semibold text-xs sm:text-sm px-4 py-2.5 rounded-xl transition shadow-md shadow-indigo-600/20 active:scale-95 cursor-pointer"
            >
              <Check className="w-4 h-4" />
              <span>Uložit změny</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
