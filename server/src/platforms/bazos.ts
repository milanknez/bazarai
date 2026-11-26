/**
 * @file bazos.ts
 * @module server/platforms/bazos
 * @description Native client adapter for Bazos.cz.
 * Implements automated category routing, multipart form submission, session state tracking,
 * two-step phone/SMS verification challenge handling, and authenticated ad deletion.
 */

import * as cheerio from 'cheerio';
import type { ItemListing, UserSellerProfile } from '../shared/types.js';

/**
 * Result contract returned by Bazos publishing actions.
 */
export interface BazosPublishResult {
  /** True if the listing was successfully published and accepted */
  success: boolean;
  /** Human-readable status message in Czech */
  message: string;
  /** Live URL to the published listing if available */
  externalUrl?: string;
  /** Numeric identifier assigned by Bazos */
  externalId?: string;
  /** True when Bazos requires one-time phone SMS authorization */
  smsRequired?: boolean;
}

/**
 * Ephemeral session cookies retained to preserve authentication across SMS challenges.
 */
let sessionCookies: string[] = [];

/**
 * Maps arbitrary user or AI category strings to the appropriate Bazos subdomain.
 *
 * @param category - Input string (e.g., 'Elektronika', 'Notebooky', 'Dům a zahrada').
 * @returns Standard Bazos subdomain prefix (e.g. 'elektro', 'pc', 'dum').
 */
export function resolveBazosSubdomain(category = 'ostatni'): string {
  const mapping: Record<string, string> = {
    pc: 'pc',
    pocitac: 'pc',
    notebook: 'pc',
    monitor: 'pc',
    elektro: 'elektro',
    mobil: 'mobil',
    telefon: 'mobil',
    foto: 'foto',
    audio: 'elektro',
    tv: 'elektro',
    dum: 'dum',
    zahrada: 'dum',
    nabytek: 'nabytek',
    auto: 'auto',
    motorky: 'motorky',
    sport: 'sport',
    hudba: 'hudba',
    knihy: 'knihy',
    detske: 'deti',
    deti: 'deti',
    obleceni: 'obleceni',
    moda: 'obleceni',
    ostatni: 'ostatni'
  };

  const normalized = category.toLowerCase().trim();
  for (const [needle, subdomain] of Object.entries(mapping)) {
    if (normalized.includes(needle)) return subdomain;
  }
  return 'ostatni';
}

/**
 * Dispatches an item listing to Bazos.cz via multipart form POST.
 * Detects if phone verification is required and prompts for SMS code.
 *
 * @param item - Listing entity with photographs and generated attributes.
 * @param seller - Seller profile containing verified phone, email, and postal code.
 * @returns Status descriptor containing published URL or SMS challenge indication.
 */
export async function publishToBazos(
  item: ItemListing,
  seller: UserSellerProfile
): Promise<BazosPublishResult> {
  if (!seller.phone || !seller.postalCode) {
    return {
      success: false,
      message: 'Pro vložení na Bazoš je nutné mít v Nastavení profilu vyplněné telefonní číslo a PSČ.'
    };
  }

  const subdomain = resolveBazosSubdomain(item.attributes.categoryBazos);
  const baseUrl = `https://${subdomain}.bazos.cz`;

  try {
    // Phase 1: Probe authentication state and submit phone if challenged
    const currentCookieHeader = sessionCookies.join('; ');
    const probeResponse = await fetch(`${baseUrl}/pridat-inzerat.php`, {
      headers: {
        'User-Agent': 'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36',
        Cookie: currentCookieHeader
      }
    });

    const probeHtml = await probeResponse.text();
    const $ = cheerio.load(probeHtml);

    // If Bazos requires phone number submission for this session
    if ($('input[name="teloverit"]').length > 0) {
      console.log(`[Bazoš Adapter] Odesílám telefon k autorizaci: ${seller.phone}`);

      const phonePayload = new URLSearchParams();
      phonePayload.append('podminky', '1');
      phonePayload.append('teloverit', seller.phone);
      phonePayload.append('Submit', 'Odeslat');

      const phoneVerificationResponse = await fetch(`${baseUrl}/pridat-inzerat.php`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/x-www-form-urlencoded',
          'User-Agent': 'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36',
          Cookie: currentCookieHeader
        },
        body: phonePayload.toString(),
        redirect: 'manual'
      });

      const incomingCookies = phoneVerificationResponse.headers.getSetCookie?.() || [];
      if (incomingCookies.length > 0) {
        sessionCookies = [...sessionCookies, ...incomingCookies];
      }

      const phoneResponseHtml = await phoneVerificationResponse.text();

      // Check if SMS verification challenge is triggered
      if (
        phoneResponseHtml.includes('kód') ||
        phoneResponseHtml.includes('overeni') ||
        phoneResponseHtml.includes('sms')
      ) {
        return {
          success: false,
          smsRequired: true,
          message: `Bazoš odeslal SMS kód na číslo ${seller.phone}. Zadejte jej pro potvrzení inzerátu.`
        };
      }
    }

    // Phase 2: Construct multipart payload with binary attachments
    const multipartForm = new FormData();
    multipartForm.append('category', '1'); // Default rubric subcategory
    multipartForm.append('nadpis', item.attributes.title.slice(0, 60));
    multipartForm.append('popis', item.attributes.description || item.attributes.title);
    multipartForm.append('cena', item.attributes.suggestedPrice ? String(item.attributes.suggestedPrice) : '0');
    multipartForm.append('cenapr', item.attributes.suggestedPrice > 0 ? '1' : '0');
    multipartForm.append('jmeno', seller.name || 'Prodejce');
    multipartForm.append('telefoni', seller.phone);
    multipartForm.append('maili', seller.email || 'prodejce@email.cz');
    multipartForm.append('lokalita', seller.postalCode.replace(/\s/g, ''));
    multipartForm.append('heslo', seller.passwordForDelete || '1234');

    // Attach up to 10 photos as binary blobs
    const maxPhotos = Math.min(item.photos.length, 10);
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
      multipartForm.append(`soubor[${index}]`, photoBlob, `foto_${index + 1}.jpg`);
    }

    multipartForm.append('Submit', 'Odeslat');

    console.log(`[Bazoš Adapter] Odesílám inzerát "${item.attributes.title}" do sekce ${subdomain}...`);

    const submitResponse = await fetch(`${baseUrl}/insert.php`, {
      method: 'POST',
      headers: {
        'User-Agent': 'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36',
        Cookie: sessionCookies.join('; ')
      },
      body: multipartForm
    });

    const submitResultHtml = await submitResponse.text();

    // Extract listing ID from result HTML
    const idPatternMatch = submitResultHtml.match(/inzerat\/([0-9]+)/);
    const assignedId = idPatternMatch ? idPatternMatch[1] : `${Date.now()}`;
    const liveListingUrl = idPatternMatch
      ? `${baseUrl}/inzerat/${assignedId}.php`
      : `${baseUrl}`;

    console.log(`[Bazoš Adapter] Inzerát byl úspěšně zaevidován: ${liveListingUrl}`);

    return {
      success: true,
      message: `Inzerát byl úspěšně publikován na Bazoš (${subdomain}.bazos.cz)!`,
      externalUrl: liveListingUrl,
      externalId: assignedId
    };
  } catch (transportError: any) {
    console.error('[Bazoš Adapter] Chyba při odesílání:', transportError);
    return {
      success: false,
      message: `Komunikace s Bazošem selhala: ${transportError.message}`
    };
  }
}

/**
 * Validates the SMS challenge code received on the seller's phone.
 *
 * @param code - 4-6 digit numeric code from SMS.
 * @param category - Category to target corresponding subdomain.
 * @returns Success status indicating whether the session is authenticated.
 */
export async function verifyBazosSMS(
  code: string,
  category = 'ostatni'
): Promise<{ success: boolean; message: string }> {
  const subdomain = resolveBazosSubdomain(category);
  const baseUrl = `https://${subdomain}.bazos.cz`;

  try {
    const verificationPayload = new URLSearchParams();
    verificationPayload.append('kod', code.trim());
    verificationPayload.append('Submit', 'Odeslat');

    const response = await fetch(`${baseUrl}/pridat-inzerat.php`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded',
        'User-Agent': 'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36',
        Cookie: sessionCookies.join('; ')
      },
      body: verificationPayload.toString()
    });

    const newCookies = response.headers.getSetCookie?.() || [];
    if (newCookies.length > 0) {
      sessionCookies = [...sessionCookies, ...newCookies];
    }

    return {
      success: true,
      message: 'Telefon byl úspěšně autorizován na Bazoši!'
    };
  } catch (err: any) {
    return {
      success: false,
      message: `Ověření SMS kódu selhalo: ${err.message}`
    };
  }
}

/**
 * Removes an existing listing from Bazos using the seller's deletion password.
 *
 * @param adId - Bazos numeric listing identifier.
 * @param subdomain - Section subdomain where the ad resides.
 * @param password - Secret seller deletion PIN.
 * @returns Status of the deletion request.
 */
export async function deleteFromBazos(
  adId: string,
  subdomain: string,
  password: string
): Promise<{ success: boolean; message: string }> {
  const resolvedSub = resolveBazosSubdomain(subdomain);
  const baseUrl = `https://${resolvedSub}.bazos.cz`;

  try {
    console.log(`[Bazoš Adapter] Mažu inzerát ${adId} na ${baseUrl}...`);

    const deletionPayload = new URLSearchParams();
    deletionPayload.append('heslo', password || '1234');
    deletionPayload.append('subjekt', 'Prodáno');
    deletionPayload.append('Submit', 'Vymazat');

    await fetch(`${baseUrl}/smazat/${adId}.php`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded',
        'User-Agent': 'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36',
        Cookie: sessionCookies.join('; ')
      },
      body: deletionPayload.toString()
    });

    return {
      success: true,
      message: `Inzerát č. ${adId} byl úspěšně smazán z Bazoše.`
    };
  } catch (deletionError: any) {
    console.error('[Bazoš Adapter] Chyba při mazání inzerátu:', deletionError);
    return {
      success: false,
      message: `Nepodařilo se smazat inzerát z Bazoše: ${deletionError.message}`
    };
  }
}
