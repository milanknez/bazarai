import React from 'react';
import { Camera, Sparkles, Settings, Wifi, WifiOff, Terminal } from 'lucide-react';

interface NavbarProps {
  onOpenSettings: () => void;
  onOpenLogs: () => void;
  onOpenNewItem: () => void;
  isOnline: boolean;
  itemCount: number;
  draftCount: number;
}

export const Navbar: React.FC<NavbarProps> = ({
  onOpenSettings,
  onOpenLogs,
  onOpenNewItem,
  isOnline,
  itemCount,
  draftCount,
}) => {
  return (
    <header className="sticky top-0 z-40 bg-slate-900/85 backdrop-blur-md border-b border-slate-800/80 shadow-md">
      <div className="max-w-5xl mx-auto px-4 h-16 flex items-center justify-between">
        {/* Brand */}
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-indigo-600 via-indigo-500 to-sky-400 p-0.5 shadow-md shadow-indigo-500/20 flex items-center justify-center">
            <div className="w-full h-full bg-slate-950 rounded-[10px] flex items-center justify-center">
              <Sparkles className="w-5 h-5 text-indigo-400" />
            </div>
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="font-extrabold text-lg text-white tracking-tight leading-tight">
                Bazar<span className="text-transparent bg-clip-text bg-gradient-to-r from-indigo-400 to-sky-400">AI</span>
              </h1>
              <span className="text-[10px] font-bold uppercase tracking-wider px-1.5 py-0.5 rounded bg-indigo-500/10 text-indigo-400 border border-indigo-500/20">
                PWA
              </span>
            </div>
            <div className="flex items-center gap-2 text-xs">
              {isOnline ? (
                <span className="flex items-center text-emerald-400 font-medium gap-1">
                  <span className="relative flex h-2 w-2">
                    <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
                    <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500"></span>
                  </span>
                  Online
                </span>
              ) : (
                <span className="flex items-center text-amber-400 font-medium gap-1">
                  <WifiOff className="w-3 h-3" /> Offline (do paměti)
                </span>
              )}
              <span className="text-slate-600">•</span>
              <span className="text-slate-400 font-medium">
                {itemCount} {itemCount === 1 ? 'položka' : itemCount < 5 && itemCount > 0 ? 'položky' : 'položek'}
                {draftCount > 0 && <span className="text-indigo-400 ml-1">({draftCount} k analýze)</span>}
              </span>
            </div>
          </div>
        </div>

        {/* Action Controls */}
        <div className="flex items-center gap-2">
          <button
            onClick={onOpenLogs}
            title="Systémové logy a diagnostika"
            className="flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-slate-300 hover:text-white bg-slate-800/60 hover:bg-slate-800 border border-slate-700/60 rounded-xl transition shadow-xs cursor-pointer"
          >
            <Terminal className="w-3.5 h-3.5 text-indigo-400" />
            <span className="hidden sm:inline">Logy</span>
          </button>

          <button
            onClick={onOpenSettings}
            title="Nastavení aplikace"
            aria-label="Nastavení"
            className="p-2 text-slate-400 hover:text-white bg-slate-800/60 hover:bg-slate-800 border border-slate-700/60 rounded-xl transition active:scale-95 cursor-pointer"
          >
            <Settings className="w-5 h-5" />
          </button>

          <button
            onClick={onOpenNewItem}
            className="flex items-center gap-2 bg-gradient-to-r from-indigo-600 via-indigo-500 to-sky-500 hover:from-indigo-500 hover:to-sky-400 text-white font-semibold text-xs sm:text-sm px-3.5 sm:px-4 py-2 rounded-xl transition-all shadow-md shadow-indigo-600/30 active:scale-95 cursor-pointer"
          >
            <Camera className="w-4 h-4" />
            <span className="hidden sm:inline">Nafotit</span>
          </button>
        </div>
      </div>
    </header>
  );
};
