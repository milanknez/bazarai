import React, { useState, useRef } from 'react';
import { Camera, Upload, X, Plus, Sparkles, Check, AlertCircle } from 'lucide-react';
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
        // Komprese fotky přímo v prohlížeči, aby se šetřila paměť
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
      console.error('Chyba při zpracování fotky:', err);
      alert('Chyba při nahrávání fotky.');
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
      alert('Vyfoťte nebo nahrajte alespoň jednu fotografii předmětu.');
      return;
    }

    const newItem: ItemListing = {
      id: `item_${Date.now()}`,
      createdAt: Date.now(),
      updatedAt: Date.now(),
      status: 'draft',
      photos,
      attributes: {
        title: 'Nová položka (čeká na AI)',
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
    <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="bg-white w-full max-w-lg rounded-2xl shadow-2xl overflow-hidden flex flex-col max-h-[90vh]">
        {/* Header */}
        <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Camera className="w-5 h-5 text-blue-600" />
            <h2 className="font-bold text-slate-800 text-lg">Nafotit nový předmět</h2>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 text-slate-400 hover:text-slate-600 rounded-lg hover:bg-slate-100"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content */}
        <div className="p-5 overflow-y-auto space-y-4 flex-1">
          {/* Photos Grid */}
          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 mb-2">
              Fotografie předmětu ({photos.length})
            </label>

            <div className="grid grid-cols-3 gap-3">
              {photos.map((photo, idx) => (
                <div
                  key={photo.id}
                  className="relative group aspect-square rounded-xl overflow-hidden border border-slate-200 bg-slate-100"
                >
                  <img
                    src={photo.dataUrl}
                    alt={`Foto ${idx + 1}`}
                    className="w-full h-full object-cover"
                  />
                  {idx === 0 && (
                    <span className="absolute bottom-1 left-1 bg-black/70 text-white text-[10px] font-medium px-1.5 py-0.5 rounded">
                      Hlavní
                    </span>
                  )}
                  <button
                    onClick={() => handleRemovePhoto(photo.id)}
                    className="absolute top-1 right-1 bg-red-600/90 text-white p-1 rounded-full shadow hover:bg-red-700"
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
                className="aspect-square rounded-xl border-2 border-dashed border-blue-300 hover:border-blue-500 bg-blue-50/50 hover:bg-blue-50 flex flex-col items-center justify-center text-blue-600 transition group p-2 text-center"
              >
                {isProcessing ? (
                  <span className="text-xs text-slate-500">Zpracovávám...</span>
                ) : (
                  <>
                    <Camera className="w-6 h-6 mb-1 group-hover:scale-110 transition-transform" />
                    <span className="text-xs font-medium">Přidat fotku</span>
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
            <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 mb-1.5">
              Rychlá poznámka (volitelné)
            </label>
            <textarea
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Např.: Plně funkční, chybí kabel, koupeno 2022, záruka vypršela..."
              rows={3}
              className="w-full text-sm rounded-xl border border-slate-200 p-3 focus:outline-hidden focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500"
            />
            <p className="text-xs text-slate-400 mt-1">
              AI tyto informace zkombinuje s fotkami a zahrne je do inzerátu.
            </p>
          </div>
        </div>

        {/* Footer */}
        <div className="p-4 border-t border-slate-100 bg-slate-50 flex items-center justify-between">
          <button
            onClick={onClose}
            className="px-4 py-2 text-sm text-slate-600 hover:text-slate-800 font-medium"
          >
            Zrušit
          </button>
          <button
            onClick={handleSave}
            disabled={photos.length === 0 || isProcessing}
            className="flex items-center gap-1.5 bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white font-medium text-sm px-5 py-2.5 rounded-xl transition shadow-sm active:scale-95"
          >
            <Check className="w-4 h-4" />
            Uložit předmět ({photos.length} fotek)
          </button>
        </div>
      </div>
    </div>
  );
};
