import React from 'react';
import { Sparkles, Trash2, Edit3, Send, CheckCircle2, AlertCircle, ExternalLink, Check } from 'lucide-react';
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

  const renderStatusBadge = () => {
    switch (item.status) {
      case 'draft':
        return (
          <span className="inline-flex items-center gap-1.5 bg-amber-500/10 text-amber-400 border border-amber-500/20 text-[11px] font-semibold px-2.5 py-0.5 rounded-full">
            <span className="w-1.5 h-1.5 rounded-full bg-amber-400 animate-pulse"></span>
            Nafoceno (čeká na AI)
          </span>
        );
      case 'analyzing':
        return (
          <span className="inline-flex items-center gap-1.5 bg-indigo-500/10 text-indigo-400 border border-indigo-500/20 text-[11px] font-semibold px-2.5 py-0.5 rounded-full">
            <Sparkles className="w-3 h-3 animate-spin text-indigo-400" />
            Analyzuji přes AI...
          </span>
        );
      case 'analyzed':
        return (
          <span className="inline-flex items-center gap-1.5 bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 text-[11px] font-semibold px-2.5 py-0.5 rounded-full">
            <CheckCircle2 className="w-3 h-3 text-emerald-400" />
            Připraveno k odeslání
          </span>
        );
      case 'published':
        return (
          <span className="inline-flex items-center gap-1.5 bg-sky-500/10 text-sky-400 border border-sky-500/20 text-[11px] font-semibold px-2.5 py-0.5 rounded-full">
            <Check className="w-3 h-3 text-sky-400" />
            Aktivní inzerát
          </span>
        );
      case 'error':
        return (
          <span className="inline-flex items-center gap-1.5 bg-rose-500/10 text-rose-400 border border-rose-500/20 text-[11px] font-semibold px-2.5 py-0.5 rounded-full">
            <AlertCircle className="w-3 h-3 text-rose-400" />
            Chyba analýzy
          </span>
        );
      default:
        return null;
    }
  };

  return (
    <div className="group bg-slate-900/70 hover:bg-slate-900 border border-slate-800/80 hover:border-indigo-500/40 rounded-2xl shadow-lg hover:shadow-indigo-500/10 transition-all duration-300 flex flex-col overflow-hidden">
      {/* Photo Container */}
      <div
        className="relative aspect-4/3 bg-slate-950 overflow-hidden cursor-pointer"
        onClick={() => onEdit(item)}
      >
        {mainPhoto ? (
          <img
            src={mainPhoto}
            alt={item.attributes.title}
            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
          />
        ) : (
          <div className="w-full h-full flex items-center justify-center text-slate-600 text-xs font-medium">
            Bez fotografie
          </div>
        )}

        <div className="absolute inset-0 bg-linear-to-t from-slate-950/80 via-transparent to-black/20 pointer-events-none"></div>

        {/* Photos badge */}
        <div className="absolute top-2.5 left-2.5 bg-slate-950/80 backdrop-blur-md text-slate-200 text-[11px] font-semibold px-2.5 py-1 rounded-lg border border-slate-700/50">
          {item.photos.length} {item.photos.length === 1 ? 'fotka' : item.photos.length < 5 ? 'fotky' : 'fotek'}
        </div>

        {/* Delete from app */}
        <button
          onClick={(e) => {
            e.stopPropagation();
            if (confirm(`Opravdu chcete smazat "${item.attributes.title}" z aplikace?`)) {
              onDelete(item.id);
            }
          }}
          title="Smazat z aplikace"
          className="absolute top-2.5 right-2.5 bg-slate-950/80 hover:bg-rose-600 text-slate-400 hover:text-white p-1.5 rounded-lg backdrop-blur-md transition-colors border border-slate-700/50 cursor-pointer"
        >
          <Trash2 className="w-3.5 h-3.5" />
        </button>

        {/* Price Tag */}
        {item.attributes.suggestedPrice > 0 && (
          <div className="absolute bottom-2.5 right-2.5 bg-linear-to-r from-indigo-600 to-sky-600 text-white font-extrabold text-sm px-3 py-1 rounded-xl shadow-lg border border-indigo-400/30">
            {item.attributes.suggestedPrice.toLocaleString('cs-CZ')} Kč
          </div>
        )}
      </div>

      {/* Details Body */}
      <div className="p-4 flex-1 flex flex-col justify-between space-y-3">
        <div>
          <div className="mb-2">{renderStatusBadge()}</div>

          <h3
            className="font-bold text-slate-100 text-sm line-clamp-1 hover:text-indigo-400 transition-colors cursor-pointer"
            onClick={() => onEdit(item)}
          >
            {item.attributes.title}
          </h3>

          <p className="text-xs text-slate-400 line-clamp-2 mt-1 leading-relaxed">
            {item.attributes.description || item.attributes.userNotes || 'Zatím bez popisu. Spusťte AI analýzu.'}
          </p>

          {/* Platform Badges */}
          <div className="flex flex-wrap items-center gap-1.5 mt-3">
            {isBazosPublished ? (
              <a
                href={item.platforms.bazos.externalUrl || 'https://bazos.cz'}
                target="_blank"
                rel="noreferrer"
                className="text-[10px] font-bold px-2 py-0.5 rounded-md bg-emerald-500/10 text-emerald-400 border border-emerald-500/30 flex items-center gap-1 hover:bg-emerald-500/20"
              >
                <span>Bazoš (Aktivní)</span>
                <ExternalLink className="w-2.5 h-2.5" />
              </a>
            ) : item.platforms.bazos.selected ? (
              <span className="text-[10px] font-medium px-2 py-0.5 rounded-md bg-slate-800 text-slate-400 border border-slate-700/50">
                Bazoš
              </span>
            ) : null}

            {isAukroPublished ? (
              <a
                href={item.platforms.aukro.externalUrl || 'https://aukro.cz'}
                target="_blank"
                rel="noreferrer"
                className="text-[10px] font-bold px-2 py-0.5 rounded-md bg-amber-500/10 text-amber-400 border border-amber-500/30 flex items-center gap-1 hover:bg-amber-500/20"
              >
                <span>Aukro</span>
                <ExternalLink className="w-2.5 h-2.5" />
              </a>
            ) : item.platforms.aukro.selected ? (
              <span className="text-[10px] font-medium px-2 py-0.5 rounded-md bg-slate-800 text-slate-400 border border-slate-700/50">
                Aukro
              </span>
            ) : null}
          </div>
        </div>

        {/* Action Buttons */}
        <div className="pt-3 border-t border-slate-800 flex items-center gap-2">
          {item.status === 'draft' || item.status === 'error' ? (
            <button
              onClick={() => onAnalyze(item)}
              disabled={isAnalyzing}
              className="flex-1 flex items-center justify-center gap-1.5 bg-linear-to-r from-indigo-600 via-indigo-500 to-sky-500 hover:from-indigo-500 hover:to-sky-400 text-white font-semibold text-xs py-2 px-3 rounded-xl transition-all shadow-md shadow-indigo-600/20 active:scale-95 disabled:opacity-50 cursor-pointer"
            >
              <Sparkles className="w-3.5 h-3.5" />
              <span>{isAnalyzing ? 'Analyzuji...' : 'Analyzovat AI'}</span>
            </button>
          ) : isBazosPublished ? (
            <div className="flex-1 flex gap-1.5">
              <a
                href={item.platforms.bazos.externalUrl || 'https://bazos.cz'}
                target="_blank"
                rel="noreferrer"
                className="flex-1 flex items-center justify-center gap-1.5 bg-emerald-600/20 hover:bg-emerald-600/30 border border-emerald-500/40 text-emerald-300 font-semibold text-xs py-2 px-2.5 rounded-xl transition-all cursor-pointer"
                title={item.platforms.bazos.externalUrl}
              >
                <ExternalLink className="w-3.5 h-3.5" />
                <span>Otevřít na Bazoši ↗</span>
              </a>
              <button
                onClick={() => onDeleteFromBazos(item)}
                className="p-2 bg-rose-500/10 hover:bg-rose-500/20 border border-rose-500/30 text-rose-400 rounded-xl transition-all active:scale-95 cursor-pointer"
                title="Smazat inzerát z Bazoše"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            </div>
          ) : (
            <div className="flex-1 flex gap-1.5">
              <button
                onClick={() => onPublishBazos(item)}
                className="flex-1 flex items-center justify-center gap-1 bg-emerald-600 hover:bg-emerald-500 text-white font-semibold text-xs py-2 px-2.5 rounded-xl transition-all shadow-sm active:scale-95 cursor-pointer"
              >
                <Send className="w-3 h-3" />
                <span>Na Bazoš</span>
              </button>
              <button
                onClick={() => onPublishAukro(item)}
                className="flex-1 flex items-center justify-center gap-1 bg-amber-600 hover:bg-amber-500 text-white font-semibold text-xs py-2 px-2.5 rounded-xl transition-all shadow-sm active:scale-95 cursor-pointer"
              >
                <Send className="w-3 h-3" />
                <span>Na Aukro</span>
              </button>
            </div>
          )}

          <button
            onClick={() => onEdit(item)}
            className="p-2 bg-slate-800/80 hover:bg-slate-800 border border-slate-700/60 text-slate-300 rounded-xl transition cursor-pointer"
            title="Upravit detaily"
          >
            <Edit3 className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );
};
