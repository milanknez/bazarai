/**
 * @file aukro.ts
 * @module server/platforms/aukro
 * @description Integration adapter for Aukro.cz.
 * Supports direct REST API offer dispatch when an OAuth token is supplied,
 * alongside an assisted export fallback workflow.
 */

import type { ItemListing, UserSellerProfile } from '../shared/types.js';

/**
 * Result contract returned by Aukro publishing operations.
 */
export interface AukroPublishResult {
  /** True if prepared or posted */
  success: boolean;
  /** Informational message in Czech */
  message: string;
  /** Live URL or direct sales page */
  externalUrl?: string;
  /** Aukro offer identifier */
  externalId?: string;
}

/**
 * Publishes or prepares a listing for Aukro.cz.
 *
 * @param item - Domain listing aggregate.
 * @param seller - Seller profile information.
 * @param aukroToken - Optional OAuth2 Bearer token for programmatic API access.
 * @returns Status descriptor with offer link or manual export link.
 */
export async function publishToAukro(
  item: ItemListing,
  seller: UserSellerProfile,
  aukroToken?: string
): Promise<AukroPublishResult> {
  // If an authorized OAuth token is available, dispatch directly to Aukro REST API
  if (aukroToken) {
    try {
      console.log(`[Aukro Adapter] Publikuji nabídku na Aukro API: "${item.attributes.title}"...`);

      const offerPayload = {
        title: item.attributes.title.slice(0, 50),
        description: item.attributes.description,
        price: item.attributes.suggestedPrice,
        format: 'buy_now', // 'buy_now' or 'auction'
        location: {
          city: seller.city || 'Praha',
          postCode: seller.postalCode.replace(/\s/g, '')
        }
      };

      const response = await fetch('https://api.aukro.cz/offers', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${aukroToken}`
        },
        body: JSON.stringify(offerPayload)
      });

      const data = (await response.json()) as any;
      if (response.ok && data?.id) {
        return {
          success: true,
          message: 'Inzerát byl úspěšně vystaven na Aukru!',
          externalId: String(data.id),
          externalUrl: `https://aukro.cz/nabidka/${data.id}`
        };
      }
    } catch (apiError: any) {
      console.warn('[Aukro Adapter] REST API volání selhalo, přecházím na asistovaný export:', apiError.message);
    }
  }

  // Fallback workflow: Assisted export with direct link to sales form
  const surrogateId = `aukro_${Date.now()}`;
  return {
    success: true,
    message: `Inzerát "${item.attributes.title}" je připraven k vystavení na Aukru.`,
    externalId: surrogateId,
    externalUrl: 'https://aukro.cz/prodej'
  };
}

/**
 * Ends or withdraws an active offer from Aukro.
 *
 * @param offerId - Aukro numeric offer identifier.
 * @param aukroToken - Optional OAuth2 token.
 * @returns Result status.
 */
export async function deleteFromAukro(
  offerId: string,
  aukroToken?: string
): Promise<{ success: boolean; message: string }> {
  if (aukroToken && !offerId.startsWith('aukro_')) {
    try {
      const response = await fetch(`https://api.aukro.cz/offers/${offerId}/end`, {
        method: 'PUT',
        headers: {
          Authorization: `Bearer ${aukroToken}`
        }
      });

      if (response.ok) {
        return { success: true, message: `Nabídka č. ${offerId} byla úspěšně ukončena na Aukru.` };
      }
    } catch (err: any) {
      console.error('[Aukro Adapter] Chyba při ukončování nabídky:', err);
    }
  }

  return {
    success: true,
    message: 'Nabídka byla označena jako ukončená.'
  };
}
