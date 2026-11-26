/**
 * @file bazos.ts
 * @module server/platforms/bazos
 * @description Senior native client adapter for Bazos.cz.
 * Implements robust category routing, multipart form submission, persistent CookieJar session tracking,
 * phone/SMS verification challenge handling with 'klic' & 'klictelefon', form field normalization (heslobazar, cenavyber),
 * response validation, and authenticated ad deletion.
 */

import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import * as cheerio from 'cheerio';
import { logger } from '../utils/logger.js';
import type { ItemListing, UserSellerProfile } from '../shared/types.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const cookiesFilePath = path.resolve(__dirname, '../../data/bazos_cookies.json');
const logsDir = path.resolve(__dirname, '../../logs');

/**
 * Result contract returned by Bazos publishing actions.
 */
export interface BazosPublishResult {
  /** True if the listing was successfully published and accepted with a verified URL */
  success: boolean;
  /** Human-readable status message in Czech */
  message: string;
  /** Live URL to the published listing if verified */
  externalUrl?: string;
  /** Numeric identifier assigned by Bazos */
  externalId?: string;
  /** True when Bazos requires one-time phone SMS authorization */
  smsRequired?: boolean;
  /** Raw error diagnostics from Bazos HTML response if rejected */
  diagnostics?: string;
}

/**
 * Clean HTTP Cookie Jar with disk persistence to correctly parse Set-Cookie headers
 * and format request Cookie headers across process restarts.
 */
class PersistentCookieJar {
  private cookies = new Map<string, string>();

  constructor() {
    this.loadFromDisk();
  }

  private loadFromDisk() {
    try {
      if (fs.existsSync(cookiesFilePath)) {
        const raw = fs.readFileSync(cookiesFilePath, 'utf8');
        const data = JSON.parse(raw);
        for (const [k, v] of Object.entries(data)) {
          if (typeof v === 'string') this.cookies.set(k, v);
        }
      }
    } catch (e) {
      // Ignore initial load failure
    }
  }

  private saveToDisk() {
    try {
      const dataDir = path.dirname(cookiesFilePath);
      if (!fs.existsSync(dataDir)) {
        fs.mkdirSync(dataDir, { recursive: true });
      }
      const obj = Object.fromEntries(this.cookies.entries());
      fs.writeFileSync(cookiesFilePath, JSON.stringify(obj, null, 2), 'utf8');
    } catch (e) {
      console.error('Nepodařilo se uložit cookies na disk:', e);
    }
  }

  /**
   * Parses raw Set-Cookie header strings and updates the jar.
   */
  public store(headers: string[]) {
    for (const raw of headers) {
      if (!raw) continue;
      const firstSegment = raw.split(';')[0].trim();
      const eqIdx = firstSegment.indexOf('=');
      if (eqIdx > 0) {
        const name = firstSegment.slice(0, eqIdx).trim();
        const value = firstSegment.slice(eqIdx + 1).trim();
        if (value) {
          this.cookies.set(name, value);
        }
      }
    }
    this.saveToDisk();
  }

  /**
   * Produces a clean Cookie: string for request headers.
   */
  public getHeader(): string {
    return Array.from(this.cookies.entries())
      .map(([k, v]) => `${k}=${v}`)
      .join('; ');
  }

  /**
   * Returns current count of active cookies.
   */
  public count(): number {
    return this.cookies.size;
  }
}

const cookieJar = new PersistentCookieJar();
let lastVerifiedPhone = '';

/**
 * Normalizes Czech/Slovak phone numbers for Bazos.
 * Strips whitespace, brackets, hyphens and ensures international prefix if missing.
 */
export function normalizePhoneNumber(rawPhone: string): string {
  const digits = rawPhone.replace(/\D/g, '');
  if (digits.length === 9) {
    return `+420${digits}`;
  }
  if (digits.startsWith('420') && digits.length === 12) {
    return `+${digits}`;
  }
  if (digits.startsWith('421') && digits.length === 12) {
    return `+${digits}`;
  }
  return rawPhone.replace(/\s+/g, '');
}

/**
 * Maps arbitrary user or AI category strings to the appropriate Bazos subdomain.
 */
export function resolveBazosSubdomain(category = 'ostatni'): string {
  const mapping: Record<string, string> = {
    pc: 'pc',
    pocitac: 'pc',
    notebook: 'pc',
    monitor: 'pc',
    hardware: 'pc',
    software: 'pc',
    elektro: 'elektro',
    mobil: 'mobil',
    telefon: 'mobil',
    smartphone: 'mobil',
    foto: 'foto',
    fotak: 'foto',
    audio: 'elektro',
    tv: 'elektro',
    dum: 'dum',
    zahrada: 'dum',
    naradi: 'dum',
    nabytek: 'nabytek',
    obraz: 'ostatni',
    umeni: 'ostatni',
    stul: 'nabytek',
    zidle: 'nabytek',
    auto: 'auto',
    motorky: 'motorky',
    sport: 'sport',
    kolo: 'sport',
    hudba: 'hudba',
    knihy: 'knihy',
    detske: 'deti',
    deti: 'deti',
    obleceni: 'obleceni',
    moda: 'obleceni',
    boty: 'obleceni',
    ostatni: 'ostatni'
  };

  const normalized = category.toLowerCase().trim();
  for (const [needle, subdomain] of Object.entries(mapping)) {
    if (normalized.includes(needle)) return subdomain;
  }
  return 'ostatni';
}

/**
 * Debug helper to inspect the actual form on Bazoš with current session cookies.
 */
export async function debugBazosForm(category = 'nabytek') {
  const subdomain = resolveBazosSubdomain(category);
  const baseUrl = `https://${subdomain}.bazos.cz`;
  const res = await fetch(`${baseUrl}/pridat-inzerat.php`, {
    headers: {
      'User-Agent': 'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36',
      Cookie: cookieJar.getHeader()
    }
  });

  const html = await res.text();
  const $ = cheerio.load(html);

  const inputs: Record<string, any>[] = [];
  $('input, select, textarea').each((_, el) => {
    inputs.push({
      tag: el.tagName,
      name: $(el).attr('name'),
      type: $(el).attr('type'),
      id: $(el).attr('id'),
      value: $(el).attr('value'),
      required: $(el).attr('required') !== undefined,
      options: el.tagName === 'select' ? $(el).find('option').map((_, opt) => ({
        value: $(opt).attr('value'),
        text: $(opt).text().trim()
      })).get() : undefined
    });
  });

  return {
    status: res.status,
    url: res.url,
    cookiesHeader: cookieJar.getHeader(),
    cookiesCount: cookieJar.count(),
    isPhoneVerification: $('input[name="teloverit"]').length > 0,
    isSmsChallenge: $('input[name="klic"]').length > 0,
    formsCount: $('form').length,
    formAction: $('form').map((_, f) => $(f).attr('action')).get(),
    inputs
  };
}

/**
 * Dispatches an item listing to Bazos.cz via multipart form POST.
 * Dynamically parses the target form, selects correct category, and submits all required fields.
 */
export async function publishToBazos(
  item: ItemListing,
  seller: UserSellerProfile
): Promise<BazosPublishResult> {
  const logPrefix = `[Bazoš:${item.id.slice(0, 8)}]`;

  logger.info('Bazos', `${logPrefix} Příprava publikace: "${item.attributes.title}"`, {
    price: item.attributes.suggestedPrice,
    category: item.attributes.categoryBazos,
    photosCount: item.photos?.length || 0,
    sellerName: seller.name,
    sellerPhone: seller.phone,
    sellerEmail: seller.email,
    postalCode: seller.postalCode
  });

  if (!seller.phone || !seller.postalCode) {
    const errorMsg = 'Pro vložení na Bazoš je nutné mít v Nastavení vyplněný telefon a PSČ.';
    logger.warn('Bazos', `${logPrefix} ${errorMsg}`);
    return { success: false, message: errorMsg };
  }

  const cleanPhone = normalizePhoneNumber(seller.phone);
  lastVerifiedPhone = cleanPhone;
  const subdomain = resolveBazosSubdomain(item.attributes.categoryBazos);
  const baseUrl = `https://${subdomain}.bazos.cz`;

  try {
    // Phase 1: Probe authentication state and submit phone if challenged
    const currentCookieHeader = cookieJar.getHeader();
    logger.debug('Bazos', `${logPrefix} Kontrola relace na ${baseUrl}/pridat-inzerat.php`, {
      activeCookies: cookieJar.count()
    });

    const probeResponse = await fetch(`${baseUrl}/pridat-inzerat.php`, {
      headers: {
        'User-Agent': 'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36',
        Cookie: currentCookieHeader
      }
    });

    const probeIncomingCookies = probeResponse.headers.getSetCookie?.() || [];
    if (probeIncomingCookies.length > 0) {
      cookieJar.store(probeIncomingCookies);
    }

    const probeHtml = await probeResponse.text();
    const $probe = cheerio.load(probeHtml);

    // If Bazos requires phone number submission for this session
    if ($probe('input[name="teloverit"]').length > 0) {
      logger.info('Bazos', `${logPrefix} Bazoš vyžaduje ověření telefonu, odesílám: ${cleanPhone}`);

      const phonePayload = new URLSearchParams();
      phonePayload.append('podminky', '1');
      phonePayload.append('teloverit', cleanPhone);
      phonePayload.append('Submit', 'Odeslat');

      const phoneVerificationResponse = await fetch(`${baseUrl}/pridat-inzerat.php`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/x-www-form-urlencoded',
          'User-Agent': 'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36',
          Cookie: cookieJar.getHeader()
        },
        body: phonePayload.toString(),
        redirect: 'follow'
      });

      const incomingCookies = phoneVerificationResponse.headers.getSetCookie?.() || [];
      if (incomingCookies.length > 0) {
        cookieJar.store(incomingCookies);
      }

      const phoneResponseHtml = await phoneVerificationResponse.text();
      const $phoneRes = cheerio.load(phoneResponseHtml);

      // Check for rate limits or errors
      const ztopWarning = $phoneRes('span.ztop, span.upozorneni, .chyba').text().trim();
      if (ztopWarning) {
        logger.warn('Bazos', `${logPrefix} Hlášení při ověřování telefonu: ${ztopWarning}`);
      }

      // Check if SMS verification challenge is triggered (Bazos has input name="klic" or mentions code)
      if (
        phoneResponseHtml.includes('name="klic"') ||
        phoneResponseHtml.includes('name=klic') ||
        phoneResponseHtml.includes('kód') ||
        phoneResponseHtml.includes('klíč') ||
        phoneResponseHtml.includes('Mobilní klíč')
      ) {
        logger.info('Bazos', `${logPrefix} Bazoš vygeneroval SMS výzvu na číslo ${cleanPhone}`);
        return {
          success: false,
          smsRequired: true,
          message: ztopWarning
            ? `${ztopWarning} Zadejte obdržený SMS kód.`
            : `Bazoš odeslal SMS autorizační kód na číslo ${seller.phone}. Zadejte jej níže.`
        };
      }
    }

    // Phase 2: Relace je ověřena - detekce rubrik z formuláře
    let chosenCategory = '1';
    const $catSelect = $probe('select[name="category"], select[name="rubrika"]');
    if ($catSelect.length > 0) {
      const options = $catSelect
        .find('option')
        .map((_, opt) => ({
          val: $probe(opt).attr('value') || '',
          text: $probe(opt).text().trim()
        }))
        .get()
        .filter((o) => o.val && o.val !== '0');

      if (options.length > 0) {
        const itemCat = (item.attributes.categoryBazos || item.attributes.title || '').toLowerCase();
        const matched = options.find(
          (o) => itemCat.includes(o.text.toLowerCase()) || o.text.toLowerCase().includes(itemCat)
        );
        chosenCategory = matched ? matched.val : options[0].val;
        logger.info('Bazos', `${logPrefix} Vybrána podkategorie formuláře: "${chosenCategory}"`);
      }
    }

    // Construct robust multipart payload with exact Bazos field names
    const multipartForm = new FormData();
    multipartForm.append('category', chosenCategory);
    multipartForm.append('nadpis', (item.attributes.title || 'Inzerát').slice(0, 60));
    multipartForm.append('popis', item.attributes.description || item.attributes.title || 'Bez popisu.');

    // Cena a typ ceny (cenavyber: "1" = částka v Kč, "0" = dohodou)
    const priceNum = Math.round(item.attributes.suggestedPrice || 0);
    const isFixed = priceNum > 0 ? '1' : '0';
    multipartForm.append('cena', priceNum > 0 ? String(priceNum) : '0');
    multipartForm.append('cenavyber', isFixed);
    multipartForm.append('cenapr', isFixed); // Zpětná kompatibilita

    // Údaje prodejce (Bazoš vyžaduje jméno i heslobazar)
    const sellerName = (seller.name || 'Prodejce').trim();
    const sellerMail = (seller.email || 'info@fidamedia.cz').trim();
    multipartForm.append('jmeno', sellerName);
    multipartForm.append('telefoni', cleanPhone);
    multipartForm.append('telefon', cleanPhone);
    multipartForm.append('maili', sellerMail);
    multipartForm.append('email', sellerMail);

    // Lokalita (PSČ bez mezer, 5 znaků)
    const cleanPsc = seller.postalCode.replace(/\s+/g, '');
    multipartForm.append('lokalita', cleanPsc);
    multipartForm.append('psc', cleanPsc);

    // Heslo pro editaci/smazání inzerátu - BAZOŠ VYŽADUJE 'heslobazar'
    const password = (seller.passwordForDelete || '1234').trim();
    multipartForm.append('heslobazar', password);
    multipartForm.append('heslo', password);

    // Souhlas s podmínkami
    multipartForm.append('podminky', '1');

    // Attach up to 10 photos as binary blobs
    const maxPhotos = Math.min(item.photos?.length || 0, 10);
    for (let index = 0; index < maxPhotos; index++) {
      const photo = item.photos[index];
      let base64String = photo.dataUrl;
      let mimeType = 'image/jpeg';

      if (base64String.startsWith('data:')) {
        const segments = base64String.split(';base64,');
        mimeType = segments[0].replace('data:', '');
        base64String = segments[1];
      }

      const binaryBuffer = Buffer.from(base64String, 'base64');
      const photoBlob = new Blob([binaryBuffer], { type: mimeType });
      // Bazoš form accepts files under soubor[index] or soubor[]
      multipartForm.append(`soubor[${index}]`, photoBlob, `foto_${index + 1}.jpg`);
      multipartForm.append('soubor[]', photoBlob, `foto_${index + 1}.jpg`);
    }

    multipartForm.append('Submit', 'Odeslat');

    logger.info('Bazos', `${logPrefix} Odesílám formulář na ${baseUrl}/insert.php...`, {
      category: chosenCategory,
      title: item.attributes.title,
      price: priceNum,
      sellerName,
      cleanPsc,
      heslobazar: '****'
    });

    const submitResponse = await fetch(`${baseUrl}/insert.php`, {
      method: 'POST',
      headers: {
        'User-Agent': 'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36',
        Cookie: cookieJar.getHeader()
      },
      body: multipartForm,
      redirect: 'follow'
    });

    const submitIncomingCookies = submitResponse.headers.getSetCookie?.() || [];
    if (submitIncomingCookies.length > 0) {
      cookieJar.store(submitIncomingCookies);
    }

    const submitResultHtml = await submitResponse.text();
    const $res = cheerio.load(submitResultHtml);

    // Extract any error banner on the response page
    const errorNotice = $res('.chyba, .upozorneni, span.ztop, b font[color="red"], .oranzovy').text().trim();

    // Check for explicit failure signals from Bazos
    const isExplicitFailure =
      submitResultHtml.includes('Inzerát nebyl vložen') ||
      submitResultHtml.includes('nevyplněné údaje') ||
      submitResultHtml.includes('příliš velký obrázek') ||
      submitResultHtml.includes('Musíte zadat') ||
      submitResultHtml.includes('Ověření mobilního telefonu');

    if (isExplicitFailure) {
      // Save rejection HTML for instant inspection
      try {
        fs.writeFileSync(path.join(logsDir, 'last_rejection.html'), submitResultHtml, 'utf8');
      } catch (e) {}

      const reason =
        errorNotice ||
        (submitResultHtml.includes('Ověření mobilního telefonu')
          ? 'Bazoš vyžaduje ověření mobilního telefonu (relace vypršela nebo nebyla ověřena).'
          : submitResultHtml.includes('příliš velký obrázek')
          ? 'Některá z fotografií přesahuje maximální povolenou velikost Bazoše.'
          : 'Máte nevyplněné povinné údaje nebo Bazoš odmítl text inzerátu.');

      logger.error('Bazos', `${logPrefix} Inzerát byl Bazošem ODMÍTNUT: ${reason}`, {
        httpStatus: submitResponse.status,
        url: submitResponse.url,
        extractedError: errorNotice
      });

      return {
        success: false,
        message: `Bazoš inzerát odmítl: ${reason}`,
        diagnostics: errorNotice || submitResultHtml.slice(0, 500)
      };
    }

    // Extract listing ID and live URL from result HTML
    const idPatternMatch =
      submitResultHtml.match(/inzerat\/([0-9]+)/) ||
      submitResponse.url.match(/inzerat\/([0-9]+)/);

    if (!idPatternMatch) {
      logger.error('Bazos', `${logPrefix} Bazoš nepotvrdil ID nového inzerátu: ${submitResponse.url}`, {
        htmlExcerpt: submitResultHtml.replace(/\s+/g, ' ').slice(0, 400)
      });

      return {
        success: false,
        message:
          'Inzerát se nepodařilo potvrdit: Bazoš nevrátil odkaz na vytvořený inzerát. Zkontrolujte systémový log.',
        diagnostics: submitResultHtml.replace(/\s+/g, ' ').slice(0, 400)
      };
    }

    const assignedId = idPatternMatch[1];
    const liveListingUrl = `${baseUrl}/inzerat/${assignedId}.php`;

    logger.info('Bazos', `${logPrefix} Inzerát byl ÚSPĚŠNĚ zařazen! URL: ${liveListingUrl}`, {
      assignedId,
      subdomain
    });

    return {
      success: true,
      message: `Inzerát byl úspěšně publikován na Bazoš (${subdomain}.bazos.cz)!`,
      externalUrl: liveListingUrl,
      externalId: assignedId
    };
  } catch (transportError: any) {
    logger.error('Bazos', `${logPrefix} Chyba při komunikaci: ${transportError.message}`, {
      stack: transportError.stack
    });
    return {
      success: false,
      message: `Komunikace s Bazošem selhala: ${transportError.message}`
    };
  }
}

/**
 * Validates the SMS challenge code received on the seller's phone.
 * Sends both 'klic' & 'klictelefon' as required by Bazos.
 */
export async function verifyBazosSMS(
  code: string,
  rawPhone?: string,
  category = 'ostatni'
): Promise<{ success: boolean; message: string }> {
  const subdomain = resolveBazosSubdomain(category);
  const baseUrl = `https://${subdomain}.bazos.cz`;
  const cleanPhone = rawPhone ? normalizePhoneNumber(rawPhone) : lastVerifiedPhone;

  logger.info('Bazos', `Ověřování SMS klíče "${code}" pro telefon ${cleanPhone} (${subdomain}.bazos.cz)...`);

  try {
    const verificationPayload = new URLSearchParams();
    // Native Bazos input fields: 'klic' and hidden 'klictelefon'
    verificationPayload.append('klic', code.trim());
    if (cleanPhone) {
      verificationPayload.append('klictelefon', cleanPhone);
    }
    // Backward compatibility fallback
    verificationPayload.append('kod', code.trim());
    verificationPayload.append('Submit', 'Odeslat');

    const response = await fetch(`${baseUrl}/pridat-inzerat.php`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded',
        'User-Agent': 'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36',
        Cookie: cookieJar.getHeader()
      },
      body: verificationPayload.toString(),
      redirect: 'follow'
    });

    const newCookies = response.headers.getSetCookie?.() || [];
    if (newCookies.length > 0) {
      cookieJar.store(newCookies);
      logger.info('Bazos', `Uloženo ${newCookies.length} nových cookies po ověření SMS. Celkem: ${cookieJar.count()}`);
    }

    const html = await response.text();
    const $ = cheerio.load(html);

    if (
      html.includes('Špatný kód') ||
      html.includes('neplatný kód') ||
      html.includes('nesprávný') ||
      html.includes('Chybný kód')
    ) {
      const err = $('span.ztop, span.upozorneni, .chyba').text().trim() || 'Zadaný SMS kód je neplatný nebo vypršel.';
      logger.warn('Bazos', `Ověření SMS kódu selhalo: ${err}`);
      return { success: false, message: err };
    }

    logger.info('Bazos', `Telefon ${cleanPhone} byl úspěšně autorizován na Bazoši!`);
    return {
      success: true,
      message: 'Telefon byl úspěšně autorizován na Bazoši! Nyní odesílám inzerát...'
    };
  } catch (err: any) {
    logger.error('Bazos', `Chyba při ověřování SMS: ${err.message}`);
    return {
      success: false,
      message: `Ověření SMS kódu selhalo: ${err.message}`
    };
  }
}

/**
 * Removes an existing listing from Bazos using the seller's deletion password.
 */
export async function deleteFromBazos(
  adId: string,
  subdomain: string,
  password: string
): Promise<{ success: boolean; message: string }> {
  const resolvedSub = resolveBazosSubdomain(subdomain);
  const baseUrl = `https://${resolvedSub}.bazos.cz`;

  logger.info('Bazos', `Mazání inzerátu ${adId} na ${baseUrl}...`);

  try {
    const deletionPayload = new URLSearchParams();
    deletionPayload.append('heslobazar', password || '1234');
    deletionPayload.append('heslo', password || '1234');
    deletionPayload.append('subjekt', 'Prodáno');
    deletionPayload.append('Submit', 'Vymazat');

    const res = await fetch(`${baseUrl}/smazat/${adId}.php`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded',
        'User-Agent': 'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36',
        Cookie: cookieJar.getHeader()
      },
      body: deletionPayload.toString()
    });

    const html = await res.text();
    logger.info('Bazos', `Inzerát č. ${adId} - požadavek na smazání odeslán (status ${res.status}).`);

    return {
      success: true,
      message: `Inzerát č. ${adId} byl úspěšně smazán z Bazoše.`
    };
  } catch (deletionError: any) {
    logger.error('Bazos', `Chyba při mazání inzerátu ${adId}: ${deletionError.message}`);
    return {
      success: false,
      message: `Nepodařilo se smazat inzerát z Bazoše: ${deletionError.message}`
    };
  }
}
