import React from 'react';
import { Sparkles, Trash2, Edit3, Send, CheckCircle2, AlertCircle, ExternalLink, Archive, Check } from 'lucide-react';
import type { ItemListing } from '@shared/types';

interface ItemCardProps {
  item: ItemListing;
  onEdit: (item: ItemListing) => void;
  onDelete: (id: string) => void;
  onAnalyze: (item: ItemListing) => void;
  onPublishBazos: (item: ItemListing) => void;
  onPublishAukro: (item: ItemListing) => void;
  onDeleteFromBazos: (item: ItemListing) => void;
  isAnalyzing?: boolean;
}

export const ItemCard: React.FC<ItemCardProps> = ({
  item,
  onEdit,
  onDelete,
  onAnalyze,
  onPublishBazos,
  onPublishAukro,
  onDeleteFromBazos,
  isAnalyzing = false,
}) => {
  const mainPhoto = item.photos[0]?.dataUrl;
  const isBazosPublished = item.platforms.bazos.published;
  const isAukroPublished = item.platforms.aukro.published;

  const getStatusBadge = () => {
    switch (item.status) {
      case 'draft':
        return (
          <span className="bg-amber-100 text-amber-800 text-xs font-medium px-2.5 py-0.5 rounded-full flex items-center gap-1">
            <span className="w-1.5 h-1.5 rounded-full bg-amber-500 animate-pulse"></span>
            Nafoceno (čeká na AI)
          </span>
        );
      case 'analyzing':
        return (
          <span className="bg-blue-100 text-blue-800 text-xs font-medium px-2.5 py-0.5 rounded-full flex items-center gap-1">
            <Sparkles className="w-3 h-3 animate-spin text-blue-600" />
            Analyzuji přes AI...
          </span>
        );
      case 'analyzed':
        return (
          <span className="bg-emerald-100 text-emerald-800 text-xs font-medium px-2.5 py-0.5 rounded-full flex items-center gap-1">
            <CheckCircle2 className="w-3 h-3 text-emerald-600" />
            Připraveno k odeslání
          </span>
        );
      case 'published':
        return (
          <span className="bg-purple-100 text-purple-800 text-xs font-medium px-2.5 py-0.5 rounded-full flex items-center gap-1">
            <Check className="w-3 h-3 text-purple-600" />
            Aktivní inzerát
          </span>
        );
      case 'error':
        return (
          <span className="bg-red-100 text-red-800 text-xs font-medium px-2.5 py-0.5 rounded-full flex items-center gap-1">
            <AlertCircle className="w-3 h-3 text-red-600" />
            Chyba
          </span>
        );
      default:
        return null;
    }
  };

  return (
    <div className="bg-white rounded-2xl border border-slate-200 shadow-xs hover:shadow-md transition overflow-hidden flex flex-col">
      {/* Top Image Preview */}
      <div
        className="relative aspect-4/3 bg-slate-100 overflow-hidden cursor-pointer"
        onClick={() => onEdit(item)}
      >
        {mainPhoto ? (
          <img
            src={mainPhoto}
            alt={item.attributes.title}
            className="w-full h-full object-cover hover:scale-105 transition-transform duration-300"
          />
        ) : (
          <div className="w-full h-full flex items-center justify-center text-slate-400">
            Bez fotografie
          </div>
        )}

        <div className="absolute top-2 left-2 bg-black/60 backdrop-blur-xs text-white text-xs font-medium px-2 py-0.5 rounded-md">
          {item.photos.length} fotek
        </div>

        {/* Local delete button */}
        <button
          onClick={(e) => {
            e.stopPropagation();
            if (confirm(`Opravdu chcete smazat "${item.attributes.title}" z aplikace?`)) {
              onDelete(item.id);
            }
          }}
          title="Smazat z aplikace"
          className="absolute top-2 right-2 bg-white/80 hover:bg-red-600 hover:text-white text-slate-600 p-1.5 rounded-lg backdrop-blur-xs transition shadow-xs"
        >
          <Trash2 className="w-4 h-4" />
        </button>

        {item.attributes.suggestedPrice > 0 && (
          <div className="absolute bottom-2 right-2 bg-blue-600 text-white font-bold text-sm px-2.5 py-1 rounded-lg shadow">
            {item.attributes.suggestedPrice} Kč
          </div>
        )}
      </div>

      {/* Content */}
      <div className="p-4 flex-1 flex flex-col justify-between">
        <div>
          <div className="mb-2">{getStatusBadge()}</div>
          <h3
            className="font-bold text-slate-900 line-clamp-1 hover:text-blue-600 cursor-pointer"
            onClick={() => onEdit(item)}
          >
            {item.attributes.title}
          </h3>

          <p className="text-xs text-slate-500 line-clamp-2 mt-1">
            {item.attributes.description || item.attributes.userNotes || 'Zatím bez popisu. Spusťte AI analýzu.'}
          </p>

          {/* Platforms status links */}
          <div className="flex items-center gap-1.5 mt-3">
            {isBazosPublished ? (
              <a
                href={item.platforms.bazos.externalUrl || 'https://bazos.cz'}
                target="_blank"
                rel="noreferrer"
                className="text-[10px] font-semibold px-2 py-0.5 rounded bg-emerald-100 text-emerald-800 flex items-center gap-1 hover:bg-emerald-200"
              >
                <span>Bazoš (Aktivní)</span>
                <ExternalLink className="w-2.5 h-2.5" />
              </a>
            ) : item.platforms.bazos.selected ? (
              <span className="text-[10px] font-semibold px-2 py-0.5 rounded bg-slate-100 text-slate-700">
                Bazoš
              </span>
            ) : null}

            {isAukroPublished ? (
              <a
                href={item.platforms.aukro.externalUrl || 'https://aukro.cz'}
                target="_blank"
                rel="noreferrer"
                className="text-[10px] font-semibold px-2 py-0.5 rounded bg-amber-100 text-amber-800 flex items-center gap-1 hover:bg-amber-200"
              >
                <span>Aukro</span>
                <ExternalLink className="w-2.5 h-2.5" />
              </a>
            ) : item.platforms.aukro.selected ? (
              <span className="text-[10px] font-semibold px-2 py-0.5 rounded bg-slate-100 text-slate-700">
                Aukro
              </span>
            ) : null}
          </div>
        </div>

        {/* Action Buttons */}
        <div className="mt-4 pt-3 border-t border-slate-100 flex items-center gap-2">
          {item.status === 'draft' || item.status === 'error' ? (
            <button
              onClick={() => onAnalyze(item)}
              disabled={isAnalyzing}
              className="flex-1 flex items-center justify-center gap-1.5 bg-linear-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 text-white font-medium text-xs py-2 px-3 rounded-xl transition shadow-xs active:scale-95 disabled:opacity-50"
            >
              <Sparkles className="w-3.5 h-3.5" />
              <span>{isAnalyzing ? 'Analyzuji...' : 'Analyzovat AI'}</span>
            </button>
          ) : isBazosPublished ? (
            <button
              onClick={() => onDeleteFromBazos(item)}
              className="flex-1 flex items-center justify-center gap-1.5 bg-red-50 hover:bg-red-100 border border-red-200 text-red-700 font-medium text-xs py-2 px-3 rounded-xl transition shadow-xs active:scale-95"
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span>Smazat z Bazoše</span>
            </button>
          ) : (
            <div className="flex-1 flex gap-1.5">
              <button
                onClick={() => onPublishBazos(item)}
                className="flex-1 flex items-center justify-center gap-1 bg-emerald-600 hover:bg-emerald-700 text-white font-medium text-xs py-2 px-2.5 rounded-xl transition shadow-xs active:scale-95"
              >
                <Send className="w-3 h-3" />
                <span>Na Bazoš</span>
              </button>
              <button
                onClick={() => onPublishAukro(item)}
                className="flex-1 flex items-center justify-center gap-1 bg-amber-600 hover:bg-amber-700 text-white font-medium text-xs py-2 px-2.5 rounded-xl transition shadow-xs active:scale-95"
              >
                <Send className="w-3 h-3" />
                <span>Na Aukro</span>
              </button>
            </div>
          )}

          <button
            onClick={() => onEdit(item)}
            className="p-2 border border-slate-200 hover:bg-slate-50 text-slate-600 rounded-xl transition"
            title="Upravit detaily"
          >
            <Edit3 className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );
};
