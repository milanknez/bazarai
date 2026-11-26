/**
 * @file ollama.ts
 * @module server/ai/ollama
 * @description Local multimodal vision adapter communicating with an on-premises Ollama instance.
 * Enables 100% offline, privacy-first item inference with models like Moondream, Qwen2-VL, and Llama 3.2-Vision.
 */

import { Ollama } from 'ollama';
import type { ItemAttributes } from '../shared/types.js';

/**
 * Payload interface for local Ollama vision requests.
 */
export interface OllamaAnalyzeInput {
  /** Array of Base64 encoded images or Data URLs */
  photosBase64: string[];
  /** Optional context or seller notes */
  userNotes?: string;
  /** Host address of the local daemon (defaults to http://localhost:11434) */
  host?: string;
  /** Model tag to execute (defaults to llama3.2-vision or moondream) */
  modelName?: string;
}

/**
 * Generates classified ad metadata using a local Ollama vision model.
 *
 * @param input - Input photographs and host parameters.
 * @returns Structured product attributes.
 * @throws {Error} If daemon is unreachable or returns unparseable JSON.
 */
export async function analyzeItemWithOllama(
  input: OllamaAnalyzeInput
): Promise<Partial<ItemAttributes>> {
  const host = input.host || 'http://localhost:11434';
  const model = input.modelName || 'llama3.2-vision';

  const client = new Ollama({ host });

  // Extract raw base64 data without URI prefixes for Ollama
  const rawBase64Images = input.photosBase64.map((photo) => {
    if (photo.startsWith('data:')) {
      const parts = photo.split(';base64,');
      return parts[1] || photo;
    }
    return photo;
  });

  const promptDirective = `
Jsi expert na prodej věcí na českém inzertním trhu (Bazoš.cz, Aukro).
Prohlédni si přiložené fotografie a vytvoř detailní podklady pro inzerát v češtině.
${input.userNotes ? `Poznámka prodejce: ${input.userNotes}` : ''}

Vrať POUZE validní JSON:
{
  "title": "Krátký a přesný název zboží (max 60 znaků)",
  "description": "Detailní popis, parametry, stav a příslušenství",
  "suggestedPrice": 500,
  "condition": "used",
  "categoryBazos": "elektro",
  "categoryAukro": "Ostatní",
  "manufacturer": "Značka",
  "model": "Model"
}
`;

  try {
    console.log(`[Ollama Pipeline] Spouštím lokální model "${model}" na ${host}...`);

    const response = await client.generate({
      model,
      prompt: promptDirective,
      images: rawBase64Images,
      format: 'json'
    });

    const parsed = JSON.parse(response.response);

    return {
      title: parsed.title || 'Předmět k prodeji',
      description: parsed.description || '',
      suggestedPrice: Number(parsed.suggestedPrice) || 0,
      condition: parsed.condition || 'used',
      categoryBazos: parsed.categoryBazos || 'ostatni',
      categoryAukro: parsed.categoryAukro || 'Ostatní',
      manufacturer: parsed.manufacturer || '',
      model: parsed.model || '',
      currency: 'CZK'
    };
  } catch (err: any) {
    console.error(`[Ollama Pipeline] Chyba při lokální analýze:`, err);
    throw new Error(
      `Ollama lokální analýza selhala: ${err.message}. Zkontrolujte, zda běží daemon na ${host} a zda je model '${model}' stažený.`
    );
  }
}
