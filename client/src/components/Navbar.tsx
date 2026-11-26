import React from 'react';
import { Camera, Sparkles, Settings, Wifi, WifiOff } from 'lucide-react';

interface NavbarProps {
  onOpenSettings: () => void;
  onOpenNewItem: () => void;
  isOnline: boolean;
  itemCount: number;
  draftCount: number;
}

export const Navbar: React.FC<NavbarProps> = ({
  onOpenSettings,
  onOpenNewItem,
  isOnline,
  itemCount,
  draftCount,
}) => {
  return (
    <header className="sticky top-0 z-40 bg-white/95 backdrop-blur-md border-b border-slate-200 shadow-xs">
      <div className="max-w-5xl mx-auto px-4 h-16 flex items-center justify-between">
        {/* Logo & Status */}
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-blue-600 flex items-center justify-center text-white shadow-sm shadow-blue-500/20">
            <Sparkles className="w-5 h-5" />
          </div>
          <div>
            <h1 className="font-bold text-lg text-slate-900 leading-tight">BazarAI</h1>
            <div className="flex items-center gap-1.5 text-xs">
              {isOnline ? (
                <span className="flex items-center text-emerald-600 font-medium">
                  <Wifi className="w-3.5 h-3.5 mr-1" /> Online
                </span>
              ) : (
                <span className="flex items-center text-amber-600 font-medium">
                  <WifiOff className="w-3.5 h-3.5 mr-1" /> Offline (ukládá se do mobilu)
                </span>
              )}
              <span className="text-slate-400">•</span>
              <span className="text-slate-600">{itemCount} položek ({draftCount} k analýze)</span>
            </div>
          </div>
        </div>

        {/* Action buttons */}
        <div className="flex items-center gap-2">
          <button
            onClick={onOpenNewItem}
            className="flex items-center gap-1.5 bg-blue-600 hover:bg-blue-700 text-white font-medium text-sm px-4 py-2 rounded-xl transition shadow-sm active:scale-95"
          >
            <Camera className="w-4 h-4" />
            <span className="hidden sm:inline">Nafotit věc</span>
            <span className="sm:hidden">Nafotit</span>
          </button>

          <button
            onClick={onOpenSettings}
            aria-label="Nastavení"
            className="p-2 text-slate-600 hover:text-slate-900 hover:bg-slate-100 rounded-xl transition active:scale-95"
          >
            <Settings className="w-5 h-5" />
          </button>
        </div>
      </div>
    </header>
  );
};
