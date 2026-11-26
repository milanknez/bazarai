/**
 * @file types.ts
 * @description Core domain types and interfaces shared between the client (PWA) and server.
 * Designed with a platform-agnostic core and modular marketplace adapters.
 */

/**
 * Supported e-commerce and classified advertising platforms.
 */
export type PlatformId = 'bazos' | 'aukro' | 'facebook' | 'sbazar';

/**
 * Lifecycle status of an item listing within the application.
 */
export type ItemStatus =
  | 'draft'       // Photos captured, awaiting AI analysis
  | 'analyzing'   // Currently undergoing multimodal vision processing
  | 'analyzed'    // Analysis complete, ready for review and publishing
  | 'publishing'  // Currently being dispatched to external platforms
  | 'published'   // Successfully live on one or more platforms
  | 'error';      // Failed during analysis or publication

/**
 * Visual record of a product, stored locally in IndexedDB as a compressed base64 data URL.
 */
export interface PhotoRecord {
  /** Unique photo identifier (UUID or timestamp-based) */
  id: string;
  /** Base64 data URL (e.g., data:image/jpeg;base64,...) */
  dataUrl: string;
  /** Optional raw Blob reference if in-memory */
  blob?: Blob;
  /** Original filename */
  name: string;
  /** Designates the primary/hero thumbnail */
  isMain?: boolean;
  /** Unix timestamp of creation */
  createdAt: number;
}

/**
 * Per-platform publication status and metadata.
 */
export interface PlatformPublishStatus {
  /** Target marketplace identifier */
  platform: PlatformId;
  /** Whether the user selected this platform for publication */
  selected: boolean;
  /** True if confirmed published on the remote platform */
  published: boolean;
  /** Unix timestamp of successful publication */
  publishedAt?: number;
  /** Direct URL to the live listing */
  externalUrl?: string;
  /** Remote platform identifier (e.g., Bazos ad ID or Aukro offer ID) */
  externalId?: string;
  /** Last error message if publication or deletion failed */
  error?: string;
}

/**
 * Core product attributes inferred by AI or edited by the user.
 */
export interface ItemAttributes {
  /** Concise, searchable listing title (max ~60 chars for classifieds) */
  title: string;
  /** Rich, structured markdown or plain text description */
  description: string;
  /** Recommended retail/second-hand selling price in CZK */
  suggestedPrice: number;
  /** Currency ISO code */
  currency: 'CZK';
  /** Physical cosmetic and functional condition */
  condition: 'new' | 'like_new' | 'used' | 'damaged' | 'for_parts';
  /** Target category section for Bazos.cz (e.g., 'elektro', 'pc', 'dum') */
  categoryBazos?: string;
  /** Target category section for Aukro.cz */
  categoryAukro?: string;
  /** Detected or specified brand / manufacturer */
  manufacturer?: string;
  /** Detected hardware / product model */
  model?: string;
  /** Optional seller notes provided prior to AI analysis */
  userNotes?: string;
}

/**
 * Complete listing aggregate representing a product and its publishing state.
 */
export interface ItemListing {
  /** Unique entity identifier */
  id: string;
  /** Creation timestamp (epoch ms) */
  createdAt: number;
  /** Last modification timestamp (epoch ms) */
  updatedAt: number;
  /** Current aggregate state */
  status: ItemStatus;
  /** Collection of associated product photographs */
  photos: PhotoRecord[];
  /** Inferred and user-adjusted product properties */
  attributes: ItemAttributes;
  /** Multi-platform target states */
  platforms: Record<PlatformId, PlatformPublishStatus>;
}

/**
 * Configuration options for AI multimodal vision providers.
 */
export interface AIProviderConfig {
  /** Selected vision model backend */
  provider: 'gemini' | 'ollama';
  /** Local Ollama daemon URL (default: http://localhost:11434) */
  ollamaUrl?: string;
  /** Model name for Ollama vision inference (e.g., moondream, llama3.2-vision) */
  ollamaModel?: string;
  /** Google AI Studio API key for Gemini */
  geminiApiKey?: string;
  /** Target Gemini model family */
  geminiModel?: string;
}

/**
 * Seller profile information required by classifieds platforms (Bazos, Sbazar).
 */
export interface UserSellerProfile {
  /** Full name or business pseudonym */
  name: string;
  /** Contact phone number (essential for Bazos SMS authorization) */
  phone: string;
  /** Contact email */
  email: string;
  /** Postal code (PSČ) determining classified region */
  postalCode: string;
  /** City or locality name */
  city: string;
  /** Mandatory secret PIN/password used on Bazos for editing and deleting */
  passwordForDelete: string;
}
