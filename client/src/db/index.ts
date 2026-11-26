/**
 * @file index.ts
 * @module client/db
 * @description Offline-first persistence layer powered by IndexedDB via Dexie.js.
 * Guarantees zero data loss in offline environments (e.g., basements, garages)
 * and provides client-side canvas image downsampling to prevent memory exhaustion.
 */

import Dexie, { type Table } from 'dexie';
import type { ItemListing, UserSellerProfile, AIProviderConfig } from '@shared/types';

/**
 * IndexedDB Schema definition for SaleManager.
 */
export class SaleManagerDatabase extends Dexie {
  /** Listings table storing captured items and local drafts */
  items!: Table<ItemListing, string>;
  /** Key-value store for application configuration and user profiles */
  settings!: Table<{ key: string; value: any }, string>;

  constructor() {
    super('BazarAIDB');
    this.version(1).stores({
      items: 'id, status, createdAt, updatedAt',
      settings: 'key'
    });
  }
}

/** Singleton database instance */
export const db = new SaleManagerDatabase();

/**
 * Retrieves the saved seller profile from IndexedDB or returns default empty values.
 */
export async function getSellerProfile(): Promise<UserSellerProfile> {
  const record = await db.settings.get('sellerProfile');
  return (
    record?.value || {
      name: '',
      phone: '',
      email: '',
      postalCode: '',
      city: '',
      passwordForDelete: '1234'
    }
  );
}

/**
 * Persists updated seller profile details.
 */
export async function saveSellerProfile(profile: UserSellerProfile): Promise<void> {
  await db.settings.put({ key: 'sellerProfile', value: profile });
}

/**
 * Retrieves current AI vision provider preferences (Gemini vs. Ollama).
 */
export async function getAIConfig(): Promise<AIProviderConfig> {
  const record = await db.settings.get('aiConfig');
  return (
    record?.value || {
      provider: 'gemini',
      geminiModel: 'gemini-3-flash-preview',
      geminiApiKey: ''
    }
  );
}

/**
 * Persists AI vision provider preferences.
 */
export async function saveAIConfig(config: AIProviderConfig): Promise<void> {
  await db.settings.put({ key: 'aiConfig', value: config });
}

/**
 * Client-side image downsampling utility using HTML5 Canvas.
 * Reduces 10-50MB raw smartphone camera photos to ~150-300KB JPEG Data URLs.
 * Preserves high clarity for text and serial label recognition while saving client memory.
 *
 * @param file - Raw file or blob from camera input.
 * @param maxWidth - Maximum horizontal resolution (default: 1600px).
 * @param maxHeight - Maximum vertical resolution (default: 1600px).
 * @param quality - JPEG compression quality ratio 0.0 - 1.0 (default: 0.85).
 * @returns Base64 Data URL ready for storage or transmission.
 */
export async function compressImage(
  file: File | Blob,
  maxWidth = 1600,
  maxHeight = 1600,
  quality = 0.85
): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.readAsDataURL(file);
    reader.onload = (event) => {
      const img = new Image();
      img.src = event.target?.result as string;
      img.onload = () => {
        let { width, height } = img;

        if (width > maxWidth || height > maxHeight) {
          if (width > height) {
            height = Math.round((height * maxWidth) / width);
            width = maxWidth;
          } else {
            width = Math.round((width * maxHeight) / height);
            height = maxHeight;
          }
        }

        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;

        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(event.target?.result as string);
          return;
        }

        ctx.drawImage(img, 0, 0, width, height);
        resolve(canvas.toDataURL('image/jpeg', quality));
      };
      img.onerror = reject;
    };
    reader.onerror = reject;
  });
}
