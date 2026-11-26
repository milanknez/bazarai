import React, { useState, useEffect } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { db, getSellerProfile, getAIConfig } from './db';
import { Navbar } from './components/Navbar';
import { ItemCard } from './components/ItemCard';
import { CameraCapture } from './components/CameraCapture';
import { ItemDetailModal } from './components/ItemDetailModal';
import { SettingsModal } from './components/SettingsModal';
import { LogsModal } from './components/LogsModal';
import { BatchToolbar } from './components/BatchToolbar';
import { SMSVerificationModal } from './components/SMSVerificationModal';
import { Camera, AlertCircle, CheckCircle } from 'lucide-react';
import type { ItemListing, ItemStatus } from '@shared/types';

export default function App() {
  const [isOnline, setIsOnline] = useState(navigator.onLine);
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const [isLogsOpen, setIsLogsOpen] = useState(false);
  const [isCaptureOpen, setIsCaptureOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<ItemListing | null>(null);
  const [filter, setFilter] = useState<'all' | ItemStatus>('all');
  const [analyzingIds, setAnalyzingIds] = useState<Set<string>>(new Set());
  const [notification, setNotification] = useState<{ type: 'success' | 'error'; message: string } | null>(null);

  // Stav pro SMS ověření z Bazoše
  const [smsModal, setSmsModal] = useState<{
    isOpen: boolean;
    phone: string;
    pendingItem?: ItemListing;
  }>({
    isOpen: false,
    phone: '',
  });

  const items = useLiveQuery(() => db.items.reverse().sortBy('createdAt'), []) || [];

  useEffect(() => {
    const handleOnline = () => setIsOnline(true);
    const handleOffline = () => setIsOnline(false);

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);
    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);

  const showNotification = (type: 'success' | 'error', message: string) => {
    setNotification({ type, message });
    setTimeout(() => setNotification(null), 4500);
  };

  const handleSaveItem = async (newItem: ItemListing) => {
    await db.items.add(newItem);
    showNotification('success', 'Předmět byl uložen do paměti telefonu.');
  };

  const handleDeleteItem = async (id: string) => {
    await db.items.delete(id);
    showNotification('success', 'Inzerát byl smazán.');
  };

  const handleUpdateItem = async (updatedItem: ItemListing) => {
    await db.items.put(updatedItem);
    setEditingItem(null);
    showNotification('success', 'Změny byly uloženy.');
  };

  // AI Analýza
  const handleAnalyzeItem = async (item: ItemListing) => {
    if (!isOnline) {
      alert('Pro AI analýzu musíte být online (připojeni na Wi-Fi nebo data).');
      return;
    }

    const aiConfig = await getAIConfig();
    setAnalyzingIds((prev) => new Set(prev).add(item.id));
    await db.items.update(item.id, { status: 'analyzing' });

    try {
      const response = await fetch('/api/ai/analyze', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          photosBase64: item.photos.map((p) => p.dataUrl),
          userNotes: item.attributes.userNotes,
          aiConfig,
        }),
      });

      const resData = await response.json();
      if (!response.ok || !resData.success) {
        throw new Error(resData.error || 'AI analýza selhala.');
      }

      const aiData = resData.data;
      const updatedItem: ItemListing = {
        ...item,
        status: 'analyzed',
        updatedAt: Date.now(),
        attributes: {
          ...item.attributes,
          title: aiData.title || item.attributes.title,
          description: aiData.description || item.attributes.description,
          suggestedPrice: aiData.suggestedPrice || item.attributes.suggestedPrice,
          condition: aiData.condition || item.attributes.condition,
          categoryBazos: aiData.categoryBazos || item.attributes.categoryBazos,
          categoryAukro: aiData.categoryAukro || item.attributes.categoryAukro,
          manufacturer: aiData.manufacturer || item.attributes.manufacturer,
          model: aiData.model || item.attributes.model,
        },
      };

      await db.items.put(updatedItem);
      if (editingItem?.id === item.id) {
        setEditingItem(updatedItem);
      }
      showNotification('success', `AI úspěšně vygenerovala inzerát: ${aiData.title}`);
    } catch (err: any) {
      console.error(err);
      await db.items.update(item.id, { status: 'error' });
      showNotification('error', `Chyba při AI analýze: ${err.message}`);
    } finally {
      setAnalyzingIds((prev) => {
        const next = new Set(prev);
        next.delete(item.id);
        return next;
      });
    }
  };

  const handleAnalyzeAllDrafts = async () => {
    const drafts = items.filter((i) => i.status === 'draft' || i.status === 'error');
    if (drafts.length === 0) return;
    for (const draft of drafts) {
      await handleAnalyzeItem(draft);
    }
  };

  // Publikace na Bazoš
  const handlePublishBazos = async (item: ItemListing) => {
    const seller = await getSellerProfile();
    if (!seller.name || !seller.phone || !seller.postalCode) {
      setIsSettingsOpen(true);
      showNotification('error', 'Před odesláním na Bazoš vyplňte v Nastavení Jméno, Telefon a PSČ.');
      return;
    }

    try {
      const response = await fetch('/api/bazos/publish', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ item, seller }),
      });

      const result = await response.json();

      if (result.smsRequired) {
        setSmsModal({
          isOpen: true,
          phone: seller.phone,
          pendingItem: item,
        });
        return;
      }

      if (!result.success) {
        throw new Error(result.message || 'Chyba při odesílání.');
      }

      await db.items.update(item.id, {
        status: 'published',
        platforms: {
          ...item.platforms,
          bazos: {
            ...item.platforms.bazos,
            published: true,
            publishedAt: Date.now(),
            externalUrl: result.externalUrl,
            externalId: result.externalId,
          },
        },
      });

      showNotification('success', result.message || 'Inzerát byl úspěšně vložen na Bazoš.');
    } catch (err: any) {
      showNotification('error', `Chyba Bazoš: ${err.message}`);
    }
  };

  // Potvrzení SMS kódu Bazoše
  const handleVerifySMS = async (code: string) => {
    try {
      const res = await fetch('/api/bazos/verify-sms', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          code,
          phone: smsModal.phone,
          category: smsModal.pendingItem?.attributes.categoryBazos,
        }),
      });

      const result = await res.json();
      if (!result.success) {
        throw new Error(result.message);
      }

      showNotification('success', 'Telefon ověřen! Pokračuji v odesílání inzerátu...');
      const itemToPublish = smsModal.pendingItem;
      setSmsModal({ isOpen: false, phone: '', pendingItem: undefined });
      if (itemToPublish) {
        await handlePublishBazos(itemToPublish);
      }
    } catch (err: any) {
      showNotification('error', `Chyba při ověření SMS: ${err.message}`);
    }
  };

  // Smazání inzerátu z Bazoše
  const handleDeleteFromBazos = async (item: ItemListing) => {
    if (!confirm(`Opravdu chcete smazat inzerát "${item.attributes.title}" z Bazoše?`)) {
      return;
    }

    const seller = await getSellerProfile();
    const adId = item.platforms.bazos.externalId || item.id;
    const subdomain = item.attributes.categoryBazos || 'ostatni';

    try {
      const res = await fetch('/api/bazos/delete', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          adId,
          subdomain,
          password: seller.passwordForDelete || '1234',
        }),
      });

      const result = await res.json();
      if (!result.success) {
        throw new Error(result.message);
      }

      await db.items.update(item.id, {
        status: 'analyzed',
        platforms: {
          ...item.platforms,
          bazos: {
            ...item.platforms.bazos,
            published: false,
            externalUrl: undefined,
          },
        },
      });

      showNotification('success', 'Inzerát byl úspěšně stažen z Bazoše.');
    } catch (err: any) {
      showNotification('error', `Chyba při mazání z Bazoše: ${err.message}`);
    }
  };

  // Hromadné smazání všech z Bazoše
  const handleDeleteAllPublished = async () => {
    const published = items.filter((i) => i.platforms.bazos.published);
    if (published.length === 0) return;

    if (!confirm(`Opravdu chcete stáhnout všech ${published.length} inzerátů z Bazoše?`)) {
      return;
    }

    for (const item of published) {
      await handleDeleteFromBazos(item);
    }
  };

  // Publikace na Aukro
  const handlePublishAukro = async (item: ItemListing) => {
    const seller = await getSellerProfile();
    try {
      const res = await fetch('/api/aukro/publish', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ item, seller }),
      });

      const result = await res.json();
      if (!result.success) {
        throw new Error(result.message);
      }

      await db.items.update(item.id, {
        platforms: {
          ...item.platforms,
          aukro: {
            ...item.platforms.aukro,
            published: true,
            publishedAt: Date.now(),
            externalUrl: result.externalUrl,
            externalId: result.externalId,
          },
        },
      });

      showNotification('success', result.message || 'Inzerát byl připraven pro Aukro.');
      if (result.externalUrl) {
        window.open(result.externalUrl, '_blank');
      }
    } catch (err: any) {
      showNotification('error', `Chyba Aukro: ${err.message}`);
    }
  };

  const filteredItems = items.filter((item) => {
    if (filter === 'all') return true;
    return item.status === filter;
  });

  const draftCount = items.filter((i) => i.status === 'draft' || i.status === 'error').length;
  const readyCount = items.filter((i) => i.status === 'analyzed').length;
  const publishedCount = items.filter((i) => i.platforms.bazos.published || i.platforms.aukro.published).length;

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col font-sans">
      <Navbar
        onOpenSettings={() => setIsSettingsOpen(true)}
        onOpenLogs={() => setIsLogsOpen(true)}
        onOpenNewItem={() => setIsCaptureOpen(true)}
        isOnline={isOnline}
        itemCount={items.length}
        draftCount={draftCount}
      />

      {notification && (
        <div className="fixed bottom-5 right-5 z-50 max-w-sm">
          <div
            className={`p-4 rounded-xl shadow-lg border flex items-center gap-3 ${
              notification.type === 'success'
                ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                : 'bg-red-50 border-red-200 text-red-800'
            }`}
          >
            {notification.type === 'success' ? (
              <CheckCircle className="w-5 h-5 shrink-0 text-emerald-600" />
            ) : (
              <AlertCircle className="w-5 h-5 shrink-0 text-red-600" />
            )}
            <p className="text-xs font-medium">{notification.message}</p>
          </div>
        </div>
      )}

      <main className="max-w-5xl mx-auto px-4 py-6 w-full flex-1 space-y-5">
        {!isOnline && (
          <div className="bg-amber-50 border border-amber-200 rounded-2xl p-4 text-amber-900 text-sm">
            <span className="font-bold">Jste offline.</span> Všechny fotky a inzeráty se bezpečně ukládají do paměti telefonu. Až budete na Wi-Fi, stačí jedním klikem spustit AI analýzu a odeslat inzeráty.
          </div>
        )}

        {items.length > 0 && (
          <BatchToolbar
            currentFilter={filter}
            onFilterChange={setFilter}
            draftCount={draftCount}
            readyCount={readyCount}
            publishedCount={publishedCount}
            onAnalyzeAllDrafts={handleAnalyzeAllDrafts}
            onPublishAllReady={() => {
              const ready = items.filter((i) => i.status === 'analyzed');
              ready.forEach(handlePublishBazos);
            }}
            onDeleteAllPublished={handleDeleteAllPublished}
            isBatchAnalyzing={analyzingIds.size > 0}
          />
        )}

        {filteredItems.length > 0 ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
            {filteredItems.map((item) => (
              <ItemCard
                key={item.id}
                item={item}
                onEdit={(it) => setEditingItem(it)}
                onDelete={handleDeleteItem}
                onAnalyze={handleAnalyzeItem}
                onPublishBazos={handlePublishBazos}
                onPublishAukro={handlePublishAukro}
                onDeleteFromBazos={handleDeleteFromBazos}
                isAnalyzing={analyzingIds.has(item.id)}
              />
            ))}
          </div>
        ) : items.length === 0 ? (
          <div className="bg-white rounded-3xl border border-dashed border-slate-200 p-8 sm:p-12 text-center max-w-lg mx-auto my-8">
            <div className="w-16 h-16 rounded-2xl bg-blue-50 text-blue-600 flex items-center justify-center mx-auto mb-4">
              <Camera className="w-8 h-8" />
            </div>
            <h3 className="text-lg font-bold text-slate-800">Žádné inzeráty zatím nejsou nafocené</h3>
            <p className="text-xs text-slate-500 mt-2 leading-relaxed">
              Vezměte mobil do ruky, nafoťte vícero produktů naráz. Vše se uloží v telefonu a doma přes AI vygenerujete kompletní inzeráty během pár vteřin.
            </p>
            <div className="mt-6 flex flex-col sm:flex-row gap-3 justify-center">
              <button
                onClick={() => setIsCaptureOpen(true)}
                className="bg-blue-600 hover:bg-blue-700 text-white font-medium text-sm px-5 py-2.5 rounded-xl transition shadow-sm active:scale-95 flex items-center justify-center gap-2"
              >
                <Camera className="w-4 h-4" />
                Nafotit první předmět
              </button>
              <button
                onClick={() => setIsSettingsOpen(true)}
                className="border border-slate-200 hover:bg-slate-50 text-slate-700 font-medium text-sm px-4 py-2.5 rounded-xl transition"
              >
                Nastavit profil pro Bazoš
              </button>
            </div>
          </div>
        ) : (
          <div className="text-center py-12 text-slate-500 text-sm">
            V tomto filtru nejsou žádné inzeráty.
          </div>
        )}
      </main>

      <CameraCapture
        isOpen={isCaptureOpen}
        onClose={() => setIsCaptureOpen(false)}
        onSaveItem={handleSaveItem}
      />

      <ItemDetailModal
        item={editingItem}
        isOpen={Boolean(editingItem)}
        onClose={() => setEditingItem(null)}
        onSave={handleUpdateItem}
        onAnalyze={handleAnalyzeItem}
        onPublish={handlePublishBazos}
        isAnalyzing={editingItem ? analyzingIds.has(editingItem.id) : false}
      />

      <SettingsModal
        isOpen={isSettingsOpen}
        onClose={() => setIsSettingsOpen(false)}
      />

      <LogsModal
        isOpen={isLogsOpen}
        onClose={() => setIsLogsOpen(false)}
      />

      <SMSVerificationModal
        isOpen={smsModal.isOpen}
        phone={smsModal.phone}
        onClose={() => setSmsModal({ isOpen: false, phone: '' })}
        onVerify={handleVerifySMS}
      />
    </div>
  );
}
