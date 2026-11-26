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
    <div className="bg-white rounded-2xl border border-slate-200 p-3 sm:p-4 shadow-xs flex flex-col sm:flex-row gap-3 items-stretch sm:items-center justify-between">
      {/* Filters */}
      <div className="flex items-center gap-1.5 overflow-x-auto pb-1 sm:pb-0 text-xs">
        <button
          onClick={() => onFilterChange('all')}
          className={`px-3 py-1.5 rounded-lg font-medium transition shrink-0 ${
            currentFilter === 'all'
              ? 'bg-slate-900 text-white'
              : 'text-slate-600 hover:bg-slate-100'
          }`}
        >
          Všechny
        </button>
        <button
          onClick={() => onFilterChange('draft')}
          className={`px-3 py-1.5 rounded-lg font-medium transition shrink-0 flex items-center gap-1 ${
            currentFilter === 'draft'
              ? 'bg-amber-600 text-white'
              : 'text-slate-600 hover:bg-slate-100'
          }`}
        >
          K analýze ({draftCount})
        </button>
        <button
          onClick={() => onFilterChange('analyzed')}
          className={`px-3 py-1.5 rounded-lg font-medium transition shrink-0 flex items-center gap-1 ${
            currentFilter === 'analyzed'
              ? 'bg-emerald-600 text-white'
              : 'text-slate-600 hover:bg-slate-100'
          }`}
        >
          Připraveno ({readyCount})
        </button>
        <button
          onClick={() => onFilterChange('published')}
          className={`px-3 py-1.5 rounded-lg font-medium transition shrink-0 flex items-center gap-1 ${
            currentFilter === 'published'
              ? 'bg-purple-600 text-white'
              : 'text-slate-600 hover:bg-slate-100'
          }`}
        >
          Aktivní na webech ({publishedCount})
        </button>
      </div>

      {/* Batch Action Buttons */}
      <div className="flex items-center gap-2">
        {draftCount > 0 && (
          <button
            onClick={onAnalyzeAllDrafts}
            disabled={isBatchAnalyzing}
            className="flex-1 sm:flex-none flex items-center justify-center gap-1.5 bg-linear-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 text-white font-medium text-xs px-3.5 py-2 rounded-xl transition shadow-xs disabled:opacity-50 active:scale-95"
          >
            <Sparkles className="w-3.5 h-3.5" />
            <span>
              {isBatchAnalyzing ? 'Analyzuji...' : `Hromadná AI analýza (${draftCount})`}
            </span>
          </button>
        )}

        {readyCount > 0 && (
          <button
            onClick={onPublishAllReady}
            className="flex-1 sm:flex-none flex items-center justify-center gap-1.5 bg-emerald-600 hover:bg-emerald-700 text-white font-medium text-xs px-3.5 py-2 rounded-xl transition shadow-xs active:scale-95"
          >
            <Send className="w-3.5 h-3.5" />
            <span>Odeslat na Bazoš ({readyCount})</span>
          </button>
        )}

        {publishedCount > 0 && currentFilter === 'published' && (
          <button
            onClick={onDeleteAllPublished}
            className="flex-1 sm:flex-none flex items-center justify-center gap-1.5 bg-red-50 hover:bg-red-100 border border-red-200 text-red-700 font-medium text-xs px-3.5 py-2 rounded-xl transition shadow-xs active:scale-95"
          >
            <Trash2 className="w-3.5 h-3.5" />
            <span>Hromadně stáhnout z Bazoše</span>
          </button>
        )}
      </div>
    </div>
  );
};
