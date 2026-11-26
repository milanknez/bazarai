import React, { useState, useRef } from 'react';
import { Camera, X, Check, Image as ImageIcon } from 'lucide-react';
import { compressImage } from '../db';
import type { PhotoRecord, ItemListing } from '@shared/types';

interface CameraCaptureProps {
  isOpen: boolean;
  onClose: () => void;
  onSaveItem: (item: ItemListing) => Promise<void>;
}

export const CameraCapture: React.FC<CameraCaptureProps> = ({ isOpen, onClose, onSaveItem }) => {
  const [photos, setPhotos] = useState<PhotoRecord[]>([]);
  const [notes, setNotes] = useState('');
  const [isProcessing, setIsProcessing] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  if (!isOpen) return null;

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;

    setIsProcessing(true);
    try {
      const newPhotos: PhotoRecord[] = [];
      for (let i = 0; i < files.length; i++) {
        const file = files[i];
        const compressedDataUrl = await compressImage(file, 1600, 1600, 0.85);
        newPhotos.push({
          id: `photo_${Date.now()}_${i}`,
          dataUrl: compressedDataUrl,
          name: file.name,
          createdAt: Date.now(),
          isMain: photos.length === 0 && i === 0,
        });
      }
      setPhotos((prev) => [...prev, ...newPhotos]);
    } catch (err) {
      console.error('Chyba při nahrávání fotky:', err);
      alert('Chyba při kompresi fotografie.');
    } finally {
      setIsProcessing(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const handleRemovePhoto = (id: string) => {
    setPhotos((prev) => prev.filter((p) => p.id !== id));
  };

  const handleSave = async () => {
    if (photos.length === 0) {
      alert('Vyfoťte nebo vyberte alespoň jednu fotografii předmětu.');
      return;
    }

    const newItem: ItemListing = {
      id: `item_${Date.now()}`,
      createdAt: Date.now(),
      updatedAt: Date.now(),
      status: 'draft',
      photos,
      attributes: {
        title: 'Nový předmět (čeká na AI)',
        description: '',
        suggestedPrice: 0,
        currency: 'CZK',
        condition: 'used',
        userNotes: notes.trim(),
      },
      platforms: {
        bazos: { platform: 'bazos', selected: true, published: false },
        aukro: { platform: 'aukro', selected: true, published: false },
        facebook: { platform: 'facebook', selected: false, published: false },
        sbazar: { platform: 'sbazar', selected: false, published: false },
      },
    };

    await onSaveItem(newItem);
    setPhotos([]);
    setNotes('');
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-md flex items-center justify-center p-4">
      <div className="bg-slate-900 border border-slate-800 w-full max-w-lg rounded-3xl shadow-2xl overflow-hidden flex flex-col max-h-[90vh]">
        {/* Modal Header */}
        <div className="px-5 py-4 border-b border-slate-800 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="p-2 bg-indigo-500/10 text-indigo-400 rounded-xl border border-indigo-500/20">
              <Camera className="w-5 h-5" />
            </div>
            <div>
              <h2 className="font-bold text-white text-base">Nafotit nový předmět</h2>
              <p className="text-xs text-slate-400">Přidejte jednu nebo více fotografií</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 text-slate-400 hover:text-white rounded-lg hover:bg-slate-800 transition cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Modal Body */}
        <div className="p-5 overflow-y-auto space-y-5 flex-1">
          {/* Photos Grid */}
          <div>
            <div className="flex items-center justify-between mb-2">
              <label className="text-xs font-bold uppercase tracking-wider text-slate-400">
                Fotografie ({photos.length})
              </label>
              <span className="text-[11px] text-slate-500">První fotka bude hlavní</span>
            </div>

            <div className="grid grid-cols-3 gap-3">
              {photos.map((photo, idx) => (
                <div
                  key={photo.id}
                  className="relative group aspect-square rounded-2xl overflow-hidden border border-slate-700/60 bg-slate-950"
                >
                  <img
                    src={photo.dataUrl}
                    alt={`Foto ${idx + 1}`}
                    className="w-full h-full object-cover"
                  />
                  {idx === 0 && (
                    <span className="absolute bottom-1.5 left-1.5 bg-indigo-600/90 text-white text-[10px] font-bold px-2 py-0.5 rounded-md backdrop-blur-xs">
                      Hlavní
                    </span>
                  )}
                  <button
                    onClick={() => handleRemovePhoto(photo.id)}
                    className="absolute top-1.5 right-1.5 bg-slate-950/80 hover:bg-rose-600 text-white p-1 rounded-full shadow transition cursor-pointer"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))}

              {/* Add Photo Button */}
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                disabled={isProcessing}
                className="aspect-square rounded-2xl border-2 border-dashed border-indigo-500/40 hover:border-indigo-400 bg-indigo-500/5 hover:bg-indigo-500/10 flex flex-col items-center justify-center text-indigo-400 transition group p-3 text-center cursor-pointer"
              >
                {isProcessing ? (
                  <span className="text-xs text-slate-400 animate-pulse">Zpracovávám...</span>
                ) : (
                  <>
                    <Camera className="w-6 h-6 mb-1.5 group-hover:scale-110 transition-transform text-indigo-400" />
                    <span className="text-xs font-semibold">Vyfotit / Přidat</span>
                  </>
                )}
              </button>
            </div>

            <input
              type="file"
              ref={fileInputRef}
              onChange={handleFileChange}
              accept="image/*"
              multiple
              capture="environment"
              className="hidden"
            />
          </div>

          {/* Quick Notes */}
          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-slate-400 mb-1.5">
              Rychlá poznámka k předmětu (volitelné)
            </label>
            <textarea
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Např.: Plně funkční, koupeno před rokem, chybí nabíječka, mírný škrábanec nahoře..."
              rows={3}
              className="w-full text-sm bg-slate-950 border border-slate-800 rounded-2xl p-3 text-slate-200 placeholder-slate-600 focus:outline-hidden focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 transition"
            />
            <p className="text-[11px] text-slate-500 mt-1">
              AI zkombinuje vaše poznámky s fotografiemi a vytvoří přesný popis.
            </p>
          </div>
        </div>

        {/* Modal Footer */}
        <div className="p-4 border-t border-slate-800 bg-slate-900/50 flex items-center justify-between">
          <button
            onClick={onClose}
            className="px-4 py-2 text-sm text-slate-400 hover:text-white font-medium cursor-pointer"
          >
            Zrušit
          </button>
          <button
            onClick={handleSave}
            disabled={photos.length === 0 || isProcessing}
            className="flex items-center gap-2 bg-linear-to-r from-indigo-600 via-indigo-500 to-sky-500 hover:from-indigo-500 hover:to-sky-400 disabled:opacity-50 text-white font-semibold text-sm px-5 py-2.5 rounded-xl transition-all shadow-md shadow-indigo-600/30 active:scale-95 cursor-pointer"
          >
            <Check className="w-4 h-4" />
            Uložit předmět ({photos.length} fotek)
          </button>
        </div>
      </div>
    </div>
  );
};
