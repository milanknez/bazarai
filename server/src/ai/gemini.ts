/**
 * @file gemini.ts
 * @module server/ai/gemini
 * @description Multimodal vision pipeline powered by the Google GenAI SDK.
 * Implements automated model fallback across active Flash models (Gemini 3 Preview, 3.5, 3.8, 3.1)
 * to guarantee resilience against temporary quota limits, deprecations, and upstream 503 spikes.
 */

import { GoogleGenAI } from '@google/genai';
import type { ItemAttributes } from '../shared/types.js';

/**
 * Payload interface for the Gemini vision analysis request.
 */
export interface GeminiAnalyzeInput {
  /** Array of Base64 encoded images or Data URLs */
  photosBase64: string[];
  /** Optional context or seller notes to steer output generation */
  userNotes?: string;
  /** Custom API Key overriding the server environment variable */
  apiKey?: string;
  /** Primary model name to attempt before fallback execution */
  modelName?: string;
}

/**
 * Prioritized list of active multimodal models to attempt sequentially.
 * Selected based on real-time availability, latency, and quota resilience.
 */
const ACTIVE_FALLBACK_MODELS = [
  'gemini-3-flash-preview',
  'gemini-3.5-flash',
  'gemini-3.1-flash-lite',
  'gemini-3.8-flash'
] as const;

/**
 * Analyzes one or more product images using Gemini Multimodal Vision API.
 * Informs title, description, price estimate, and platform category suggestions in Czech.
 *
 * @param input - Photographs and optional contextual seller notes.
 * @returns Inferred attributes conformant with {@link ItemAttributes}.
 * @throws {Error} If all candidate models fail or credentials are missing.
 */
export async function analyzeItemWithGemini(
  input: GeminiAnalyzeInput
): Promise<Partial<ItemAttributes>> {
  const apiKey = input.apiKey || process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error('Chybí Gemini API klíč. Zadejte jej v nastavení aplikace nebo v server/.env.');
  }

  // Initialize the GenAI client with explicit v1beta API endpoint support for cutting-edge preview models
  const client = new GoogleGenAI({
    apiKey,
    httpOptions: {
      apiVersion: 'v1beta'
    }
  });

  const promptDirective = `
Jsi špičkový expert na online inzerci (Bazoš.cz, Aukro.cz, Sbazar, FB Marketplace) v České republice.
Tvým úkolem je na základě přiložených fotografií vytvořit kompletní a atraktivní podklady pro inzerát.

Pravidla pro výstup:
1. Název: Výstižný, prodejní, přesná značka a model, pokud je vidět. Max 60 znaků. Žádná zbytečná slova jako "Prodám" nebo vykřičníky.
2. Popis: Přehledně strukturovaný v češtině. Zahrň:
   - Stručný úvod a co to je
   - Klíčové parametry a vlastnosti
   - Vizuální a technický stav (odhad z fotek, škrábance, opotřebení)
   - Co je součástí prodeje (příslušenství, kabely, krabice, pokud jsou na fotce)
3. Stav: Jedna z hodnot: 'new', 'like_new', 'used', 'damaged', 'for_parts'
4. Doporučená cena: Reálná tržní prodejní cena v CZK pro rychlý prodej z druhé ruky (celé číslo).
5. Kategorie Bazoš: Nejvhodnější rubrika na Bazoši (např. elektro, pc, mobily, dum, nabytek, sport, auto, detske, obleceni, ostatni).
6. Kategorie Aukro: Návrh kategorie pro Aukro.
7. Výrobce / značka a model, pokud lze rozpoznat ze štítků nebo vzhledu.

${input.userNotes ? `Doplňující poznámka od prodejce: "${input.userNotes}"` : ''}

Odpověz POUZE validním JSON objektem v tomto formátu (bez markdown značek \`\`\`json okolo):
{
  "title": "string",
  "description": "string",
  "suggestedPrice": number,
  "condition": "used",
  "categoryBazos": "string",
  "categoryAukro": "string",
  "manufacturer": "string",
  "model": "string"
}
`;

  // Normalize base64 payloads to standard inlineData format
  const inlineImages = input.photosBase64.map((photoStr) => {
    let mimeType = 'image/jpeg';
    let base64Data = photoStr;

    if (photoStr.startsWith('data:')) {
      const match = photoStr.match(/^data:([^;]+);base64,(.*)$/);
      if (match) {
        mimeType = match[1];
        base64Data = match[2];
      }
    }

    return {
      inlineData: {
        mimeType,
        data: base64Data
      }
    };
  });

  const preferredModel = input.modelName || 'gemini-3-flash-preview';
  const executionOrder = [
    preferredModel,
    ...ACTIVE_FALLBACK_MODELS.filter((m) => m !== preferredModel)
  ];

  let lastCaughtError: any = null;

  for (const candidateModel of executionOrder) {
    try {
      console.log(`[Gemini Pipeline] Odesílám požadavek modelu: ${candidateModel}...`);

      const response = await client.models.generateContent({
        model: candidateModel,
        contents: [
          {
            role: 'user',
            parts: [
              ...inlineImages,
              { text: promptDirective }
            ]
          }
        ]
      });

      const responseText = response.text || '';
      const jsonExtract = responseText.match(/\{[\s\S]*\}/);

      if (!jsonExtract) {
        throw new Error(`Neplatná struktura odpovědi z modelu ${candidateModel}: ${responseText}`);
      }

      const parsedData = JSON.parse(jsonExtract[0]);
      console.log(`[Gemini Pipeline] Model ${candidateModel} úspěšně vygeneroval inzerát.`);

      return {
        title: parsedData.title || 'Předmět k prodeji',
        description: parsedData.description || '',
        suggestedPrice: Number(parsedData.suggestedPrice) || 0,
        condition: parsedData.condition || 'used',
        categoryBazos: parsedData.categoryBazos || 'ostatni',
        categoryAukro: parsedData.categoryAukro || 'Ostatní',
        manufacturer: parsedData.manufacturer || '',
        model: parsedData.model || '',
        currency: 'CZK'
      };
    } catch (modelError: any) {
      console.warn(`[Gemini Pipeline] Model ${candidateModel} selhal:`, modelError.message || modelError);
      lastCaughtError = modelError;
      // Continue to next available fallback model in executionOrder
    }
  }

  throw new Error(
    lastCaughtError?.message || 'Všechny nakonfigurované modely Gemini selhaly. Zkontrolujte API klíč.'
  );
}
