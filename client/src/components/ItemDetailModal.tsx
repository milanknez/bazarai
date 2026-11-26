import React, { useState } from 'react';
import { X, Sparkles, Check, Trash2, Copy, ExternalLink, Send, ArrowRight } from 'lucide-react';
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

    // Otevřít Facebook Marketplace v novém okně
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
    <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="bg-white w-full max-w-2xl rounded-2xl shadow-2xl overflow-hidden flex flex-col max-h-[92vh]">
        {/* Header */}
        <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <h2 className="font-bold text-slate-800 text-lg">Detail inzerátu</h2>
            <span className="text-xs bg-slate-100 text-slate-600 px-2 py-0.5 rounded-md font-mono">
              {formData.id}
            </span>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 text-slate-400 hover:text-slate-600 rounded-lg hover:bg-slate-100"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Form Body */}
        <div className="p-5 overflow-y-auto space-y-5 flex-1">
          {/* Photos Strip */}
          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 mb-2">
              Fotografie ({formData.photos.length})
            </label>
            <div className="flex gap-2.5 overflow-x-auto pb-2">
              {formData.photos.map((photo, idx) => (
                <div
                  key={photo.id}
                  className="relative shrink-0 w-24 h-24 rounded-xl overflow-hidden border border-slate-200 bg-slate-100"
                >
                  <img
                    src={photo.dataUrl}
                    alt={`Foto ${idx + 1}`}
                    className="w-full h-full object-cover"
                  />
                  {idx === 0 && (
                    <span className="absolute bottom-1 left-1 bg-black/70 text-white text-[9px] font-medium px-1 rounded">
                      Titulní
                    </span>
                  )}
                  <button
                    onClick={() => handleRemovePhoto(photo.id)}
                    className="absolute top-1 right-1 bg-red-600 text-white p-1 rounded-full shadow hover:bg-red-700"
                  >
                    <Trash2 className="w-3 h-3" />
                  </button>
                </div>
              ))}
            </div>
          </div>

          {/* AI Banner / Trigger */}
          <div className="bg-linear-to-r from-blue-50 to-indigo-50 border border-blue-100 rounded-xl p-3.5 flex items-center justify-between">
            <div>
              <h4 className="text-xs font-bold text-blue-900 flex items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5 text-blue-600" />
                AI Asistent (Gemini)
              </h4>
              <p className="text-[11px] text-blue-700 mt-0.5">
                Vygeneruje nebo přepracuje titulek, parametry, odhad ceny a popis z fotek.
              </p>
            </div>
            <button
              onClick={() => onAnalyze(formData)}
              disabled={isAnalyzing}
              className="bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white text-xs font-medium px-3 py-1.5 rounded-lg transition shadow-xs active:scale-95 flex items-center gap-1"
            >
              <Sparkles className="w-3 h-3" />
              {isAnalyzing ? 'Analyzuji...' : 'Přegenerovat AI'}
            </button>
          </div>

          {/* Title and Price */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="sm:col-span-2">
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Název inzerátu (přesný a výstižný)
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
                className="w-full text-sm p-2.5 rounded-xl border border-slate-200 focus:outline-hidden focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Cena (Kč)</label>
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
                className="w-full text-sm p-2.5 rounded-xl border border-slate-200 focus:outline-hidden focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500"
              />
            </div>
          </div>

          {/* Description */}
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Text inzerátu (popis, stav, parametry)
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
              className="w-full text-sm p-3 rounded-xl border border-slate-200 focus:outline-hidden focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 font-sans"
            />
          </div>

          {/* Categories and Condition */}
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Stav zboží</label>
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
                className="w-full text-sm p-2 rounded-xl border border-slate-200"
              >
                <option value="new">Nové / nerozbalené</option>
                <option value="like_new">Jako nové</option>
                <option value="used">Použité (plně funkční)</option>
                <option value="damaged">Poškozené / vady</option>
                <option value="for_parts">Na náhradní díly</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Kategorie Bazoš</label>
              <input
                type="text"
                value={formData.attributes.categoryBazos || 'ostatni'}
                onChange={(e) =>
                  setFormData({
                    ...formData,
                    attributes: { ...formData.attributes, categoryBazos: e.target.value },
                  })
                }
                className="w-full text-sm p-2 rounded-xl border border-slate-200"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Kategorie Aukro</label>
              <input
                type="text"
                value={formData.attributes.categoryAukro || 'Ostatní'}
                onChange={(e) =>
                  setFormData({
                    ...formData,
                    attributes: { ...formData.attributes, categoryAukro: e.target.value },
                  })
                }
                className="w-full text-sm p-2 rounded-xl border border-slate-200"
              />
            </div>
          </div>

          {/* Platforms selector & FB Quick Copy */}
          <div className="border-t border-slate-100 pt-4">
            <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 mb-2">
              Cílové inzertní portály
            </label>
            <div className="grid grid-cols-3 gap-2">
              <label
                className={`flex items-center gap-2 p-2.5 rounded-xl border cursor-pointer transition ${
                  formData.platforms.bazos.selected
                    ? 'border-blue-600 bg-blue-50/50 text-blue-900 font-medium'
                    : 'border-slate-200 text-slate-600'
                }`}
              >
                <input
                  type="checkbox"
                  checked={formData.platforms.bazos.selected}
                  onChange={() => handleTogglePlatform('bazos')}
                  className="rounded text-blue-600"
                />
                <span className="text-xs">Bazoš.cz</span>
              </label>

              <label
                className={`flex items-center gap-2 p-2.5 rounded-xl border cursor-pointer transition ${
                  formData.platforms.aukro.selected
                    ? 'border-amber-600 bg-amber-50/50 text-amber-900 font-medium'
                    : 'border-slate-200 text-slate-600'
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
                className="flex items-center justify-center gap-1.5 p-2 rounded-xl border border-blue-200 bg-blue-50 hover:bg-blue-100 text-blue-800 text-xs font-medium transition"
              >
                <Copy className="w-3.5 h-3.5" />
                <span>{copySuccess ? 'Zkopírováno!' : 'Kopírovat pro FB'}</span>
              </button>
            </div>
          </div>
        </div>

        {/* Footer Actions */}
        <div className="p-4 border-t border-slate-100 bg-slate-50 flex items-center justify-between">
          <button
            onClick={onClose}
            className="px-4 py-2 text-sm text-slate-600 hover:text-slate-800 font-medium"
          >
            Zavřít
          </button>

          <div className="flex items-center gap-2">
            <button
              onClick={() => onPublish(formData)}
              className="flex items-center gap-1.5 bg-emerald-600 hover:bg-emerald-700 text-white font-medium text-xs sm:text-sm px-4 py-2 rounded-xl transition shadow-sm active:scale-95"
            >
              <Send className="w-3.5 h-3.5" />
              <span>Odeslat na Bazoš</span>
            </button>

            <button
              onClick={handleSaveAndClose}
              className="flex items-center gap-1.5 bg-blue-600 hover:bg-blue-700 text-white font-medium text-xs sm:text-sm px-4 py-2 rounded-xl transition shadow-sm active:scale-95"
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
