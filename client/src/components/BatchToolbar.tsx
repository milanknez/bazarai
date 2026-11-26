import React from 'react';
import { Sparkles, Send, Trash2 } from 'lucide-react';
import type { ItemStatus } from '@shared/types';

interface BatchToolbarProps {
  currentFilter: 'all' | ItemStatus;
  onFilterChange: (filter: 'all' | ItemStatus) => void;
  draftCount: number;
  readyCount: number;
  publishedCount: number;
  onAnalyzeAllDrafts: () => void;
  onPublishAllReady: () => void;
  onDeleteAllPublished: () => void;
  isBatchAnalyzing: boolean;
}

export const BatchToolbar: React.FC<BatchToolbarProps> = ({
  currentFilter,
  onFilterChange,
  draftCount,
  readyCount,
  publishedCount,
  onAnalyzeAllDrafts,
  onPublishAllReady,
  onDeleteAllPublished,
  isBatchAnalyzing,
}) => {
  return (
    <div className="bg-slate-900/70 border border-slate-800/80 rounded-2xl p-2.5 sm:p-3 shadow-md backdrop-blur-md flex flex-col sm:flex-row gap-3 items-stretch sm:items-center justify-between">
      {/* Filter Tabs */}
      <div className="flex items-center gap-1 overflow-x-auto pb-1 sm:pb-0 text-xs">
        <button
          onClick={() => onFilterChange('all')}
          className={`px-3 py-1.5 rounded-xl font-semibold transition-all cursor-pointer shrink-0 ${
            currentFilter === 'all'
              ? 'bg-indigo-600 text-white shadow-sm'
              : 'text-slate-400 hover:text-white hover:bg-slate-800/60'
          }`}
        >
          Všechny
        </button>

        <button
          onClick={() => onFilterChange('draft')}
          className={`px-3 py-1.5 rounded-xl font-semibold transition-all cursor-pointer shrink-0 flex items-center gap-1.5 ${
            currentFilter === 'draft'
              ? 'bg-amber-600 text-white shadow-sm'
              : 'text-slate-400 hover:text-amber-400 hover:bg-slate-800/60'
          }`}
        >
          <span>K analýze</span>
          {draftCount > 0 && (
            <span className="bg-amber-400/20 text-amber-300 px-1.5 py-0.2 rounded-md text-[10px]">
              {draftCount}
            </span>
          )}
        </button>

        <button
          onClick={() => onFilterChange('analyzed')}
          className={`px-3 py-1.5 rounded-xl font-semibold transition-all cursor-pointer shrink-0 flex items-center gap-1.5 ${
            currentFilter === 'analyzed'
              ? 'bg-emerald-600 text-white shadow-sm'
              : 'text-slate-400 hover:text-emerald-400 hover:bg-slate-800/60'
          }`}
        >
          <span>Připraveno</span>
          {readyCount > 0 && (
            <span className="bg-emerald-400/20 text-emerald-300 px-1.5 py-0.2 rounded-md text-[10px]">
              {readyCount}
            </span>
          )}
        </button>

        <button
          onClick={() => onFilterChange('published')}
          className={`px-3 py-1.5 rounded-xl font-semibold transition-all cursor-pointer shrink-0 flex items-center gap-1.5 ${
            currentFilter === 'published'
              ? 'bg-sky-600 text-white shadow-sm'
              : 'text-slate-400 hover:text-sky-400 hover:bg-slate-800/60'
          }`}
        >
          <span>Aktivní na webech</span>
          {publishedCount > 0 && (
            <span className="bg-sky-400/20 text-sky-300 px-1.5 py-0.2 rounded-md text-[10px]">
              {publishedCount}
            </span>
          )}
        </button>
      </div>

      {/* Batch Action Buttons */}
      <div className="flex items-center gap-2">
        {draftCount > 0 && (
          <button
            onClick={onAnalyzeAllDrafts}
            disabled={isBatchAnalyzing}
            className="flex-1 sm:flex-none flex items-center justify-center gap-1.5 bg-linear-to-r from-indigo-600 via-indigo-500 to-sky-500 hover:from-indigo-500 hover:to-sky-400 text-white font-semibold text-xs px-3.5 py-2 rounded-xl transition-all shadow-md shadow-indigo-600/20 disabled:opacity-50 active:scale-95 cursor-pointer"
          >
            <Sparkles className="w-3.5 h-3.5" />
            <span>{isBatchAnalyzing ? 'Analyzuji...' : `Hromadná AI analýza (${draftCount})`}</span>
          </button>
        )}

        {readyCount > 0 && (
          <button
            onClick={onPublishAllReady}
            className="flex-1 sm:flex-none flex items-center justify-center gap-1.5 bg-emerald-600 hover:bg-emerald-500 text-white font-semibold text-xs px-3.5 py-2 rounded-xl transition-all shadow-md shadow-emerald-600/20 active:scale-95 cursor-pointer"
          >
            <Send className="w-3.5 h-3.5" />
            <span>Odeslat na Bazoš ({readyCount})</span>
          </button>
        )}

        {publishedCount > 0 && currentFilter === 'published' && (
          <button
            onClick={onDeleteAllPublished}
            className="flex-1 sm:flex-none flex items-center justify-center gap-1.5 bg-rose-500/10 hover:bg-rose-500/20 border border-rose-500/30 text-rose-400 font-semibold text-xs px-3.5 py-2 rounded-xl transition-all active:scale-95 cursor-pointer"
          >
            <Trash2 className="w-3.5 h-3.5" />
            <span>Hromadně stáhnout z Bazoše</span>
          </button>
        )}
      </div>
    </div>
  );
};
