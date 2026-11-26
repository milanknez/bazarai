import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';
import { analyzeItemWithGemini } from './ai/gemini.js';
import { analyzeItemWithOllama } from './ai/ollama.js';
import { publishToBazos, verifyBazosSMS, deleteFromBazos, debugBazosForm } from './platforms/bazos.js';
import { publishToAukro, deleteFromAukro } from './platforms/aukro.js';
import { logger } from './utils/logger.js';
import type { ItemListing, UserSellerProfile, AIProviderConfig } from './shared/types.js';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const clientDistPath = path.resolve(__dirname, '../../client/dist');

const app = express();
const PORT = process.env.PORT || 3001;

app.use(cors());
app.use(express.json({ limit: '50mb' }));
app.use(express.urlencoded({ extended: true, limit: '50mb' }));

// Statické soubory z produkčního buildu PWA klienta
app.use(express.static(clientDistPath));

// Health check
app.get('/api/health', (req, res) => {
  res.json({
    status: 'ok',
    timestamp: Date.now(),
    service: 'BazarAI Backend'
  });
});

// Systémové logy pro diagnostiku v UI
app.get('/api/logs', (req, res) => {
  const limit = parseInt(req.query.limit as string) || 150;
  res.json({ logs: logger.getLogs(limit) });
});

app.delete('/api/logs', (req, res) => {
  logger.clearLogs();
  res.json({ success: true, message: 'Systémový log byl vymazán.' });
});

// Endpoint pro AI analýzu fotografií
app.post('/api/ai/analyze', async (req, res) => {
  try {
    const { photosBase64, userNotes, aiConfig } = req.body as {
      photosBase64: string[];
      userNotes?: string;
      aiConfig?: AIProviderConfig;
    };

    if (!photosBase64 || photosBase64.length === 0) {
      return res.status(400).json({ error: 'Nebyly předány žádné fotografie k analýze.' });
    }

    const provider = aiConfig?.provider || 'gemini';

    if (provider === 'gemini') {
      const result = await analyzeItemWithGemini({
        photosBase64,
        userNotes,
        apiKey: aiConfig?.geminiApiKey || process.env.GEMINI_API_KEY,
        modelName: aiConfig?.geminiModel || 'gemini-3-flash-preview'
      });
      return res.json({ success: true, data: result });
    } else {
      const result = await analyzeItemWithOllama({
        photosBase64,
        userNotes,
        host: aiConfig?.ollamaUrl,
        modelName: aiConfig?.ollamaModel
      });
      return res.json({ success: true, data: result });
    }
  } catch (error: any) {
    console.error('Chyba při AI analýze:', error);
    res.status(500).json({
      error: error.message || 'Nepodařilo se provést AI analýzu.'
    });
  }
});

// Bazoš: Odeslání inzerátu
app.post('/api/bazos/publish', async (req, res) => {
  try {
    const { item, seller } = req.body as {
      item: ItemListing;
      seller: UserSellerProfile;
    };

    if (!item || !seller) {
      return res.status(400).json({ error: 'Chybí data inzerátu nebo profilu prodejce.' });
    }

    const result = await publishToBazos(item, seller);
    res.json(result);
  } catch (error: any) {
    console.error('Chyba při odesílání na Bazoš:', error);
    res.status(500).json({
      success: false,
      message: error.message || 'Chyba serveru při publikování na Bazoš.'
    });
  }
});

// Bazoš: Debug aktuálního formuláře
app.get('/api/bazos/debug-form', async (req, res) => {
  try {
    const category = (req.query.category as string) || 'nabytek';
    const result = await debugBazosForm(category);
    res.json(result);
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

// Bazoš: Ověření SMS kódu
app.post('/api/bazos/verify-sms', async (req, res) => {
  try {
    const { code, phone, category } = req.body as {
      code: string;
      phone?: string;
      category?: string;
    };
    if (!code) {
      return res.status(400).json({ error: 'Chybí SMS kód.' });
    }
    const result = await verifyBazosSMS(code, phone, category);
    res.json(result);
  } catch (error: any) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// Bazoš: Smazání inzerátu
app.post('/api/bazos/delete', async (req, res) => {
  try {
    const { adId, subdomain, password } = req.body as {
      adId: string;
      subdomain: string;
      password: string;
    };

    if (!adId) {
      return res.status(400).json({ error: 'Chybí ID inzerátu ke smazání.' });
    }

    const result = await deleteFromBazos(adId, subdomain, password);
    res.json(result);
  } catch (error: any) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// Aukro: Publikace
app.post('/api/aukro/publish', async (req, res) => {
  try {
    const { item, seller, aukroToken } = req.body as {
      item: ItemListing;
      seller: UserSellerProfile;
      aukroToken?: string;
    };

    const result = await publishToAukro(item, seller, aukroToken);
    res.json(result);
  } catch (error: any) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// Aukro: Ukončení / Smazání
app.post('/api/aukro/delete', async (req, res) => {
  try {
    const { offerId, aukroToken } = req.body as { offerId: string; aukroToken?: string };
    const result = await deleteFromAukro(offerId, aukroToken);
    res.json(result);
  } catch (error: any) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// SPA fallback: všechny ostatní routy vrátí index.html
app.get('*', (req, res, next) => {
  if (req.path.startsWith('/api')) return next();
  res.sendFile(path.join(clientDistPath, 'index.html'));
});

app.listen(PORT, () => {
  console.log(`🚀 BazarAI běží na http://localhost:${PORT}`);
});
