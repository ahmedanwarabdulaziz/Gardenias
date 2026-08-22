import { createClient } from './supabase/client';
import { SITE_CONFIG } from './seo/config';

export interface SEOSettings {
  siteName: string;
  siteDescription: string;
  siteKeywords: string[];
  defaultOgImage: string;

  facebookUrl?: string;
  twitterUrl?: string;
  instagramUrl?: string;
  linkedinUrl?: string;

  googleVerification?: string;
  bingVerification?: string;
  yandexVerification?: string;

  businessHours?: {
    dayOfWeek: string[];
    opens: string;
    closes: string;
  };

  googleAnalyticsId?: string;
  googleTagManagerId?: string;
  facebookPixelId?: string;

  updatedAt: Date;
}

interface SeoSettingsRow {
  site_name: string | null;
  site_description: string | null;
  site_keywords: string[] | null;
  default_og_image_url: string | null;
  facebook_url: string | null;
  twitter_url: string | null;
  instagram_url: string | null;
  linkedin_url: string | null;
  google_verification: string | null;
  bing_verification: string | null;
  yandex_verification: string | null;
  business_hours: SEOSettings['businessHours'] | null;
  google_analytics_id: string | null;
  google_tag_manager_id: string | null;
  facebook_pixel_id: string | null;
  updated_at: string;
}

function defaultSettings(): SEOSettings {
  return {
    siteName: SITE_CONFIG.name,
    siteDescription: SITE_CONFIG.defaultDescription,
    siteKeywords: [...SITE_CONFIG.defaultKeywords],
    defaultOgImage: SITE_CONFIG.defaultImage || `${SITE_CONFIG.baseUrl}/images/logoo.png`,
    updatedAt: new Date(),
  };
}

function rowToSettings(row: SeoSettingsRow): SEOSettings {
  return {
    siteName: row.site_name || SITE_CONFIG.name,
    siteDescription: row.site_description || SITE_CONFIG.defaultDescription,
    siteKeywords: row.site_keywords?.length ? row.site_keywords : [...SITE_CONFIG.defaultKeywords],
    defaultOgImage: row.default_og_image_url || SITE_CONFIG.defaultImage || `${SITE_CONFIG.baseUrl}/images/logoo.png`,
    facebookUrl: row.facebook_url || undefined,
    twitterUrl: row.twitter_url || undefined,
    instagramUrl: row.instagram_url || undefined,
    linkedinUrl: row.linkedin_url || undefined,
    googleVerification: row.google_verification || undefined,
    bingVerification: row.bing_verification || undefined,
    yandexVerification: row.yandex_verification || undefined,
    businessHours: row.business_hours || undefined,
    googleAnalyticsId: row.google_analytics_id || undefined,
    googleTagManagerId: row.google_tag_manager_id || undefined,
    facebookPixelId: row.facebook_pixel_id || undefined,
    updatedAt: new Date(row.updated_at),
  };
}

export class SEOService {
  private static readonly ROW_ID = 1;

  static async getSEOSettings(): Promise<SEOSettings> {
    try {
      const supabase = createClient();
      const { data, error } = await supabase
        .from('seo_settings')
        .select('*')
        .eq('id', this.ROW_ID)
        .maybeSingle();

      if (error || !data) {
        return defaultSettings();
      }
      return rowToSettings(data as SeoSettingsRow);
    } catch (error) {
      console.error('Error fetching SEO settings:', error);
      return defaultSettings();
    }
  }

  static async updateSEOSettings(settings: Partial<SEOSettings>): Promise<void> {
    const update: Record<string, unknown> = { id: this.ROW_ID };
    if (settings.siteName !== undefined) update.site_name = settings.siteName;
    if (settings.siteDescription !== undefined) update.site_description = settings.siteDescription;
    if (settings.siteKeywords !== undefined) update.site_keywords = settings.siteKeywords;
    if (settings.defaultOgImage !== undefined) update.default_og_image_url = settings.defaultOgImage;
    if (settings.facebookUrl !== undefined) update.facebook_url = settings.facebookUrl;
    if (settings.twitterUrl !== undefined) update.twitter_url = settings.twitterUrl;
    if (settings.instagramUrl !== undefined) update.instagram_url = settings.instagramUrl;
    if (settings.linkedinUrl !== undefined) update.linkedin_url = settings.linkedinUrl;
    if (settings.googleVerification !== undefined) update.google_verification = settings.googleVerification;
    if (settings.bingVerification !== undefined) update.bing_verification = settings.bingVerification;
    if (settings.yandexVerification !== undefined) update.yandex_verification = settings.yandexVerification;
    if (settings.businessHours !== undefined) update.business_hours = settings.businessHours;
    if (settings.googleAnalyticsId !== undefined) update.google_analytics_id = settings.googleAnalyticsId;
    if (settings.googleTagManagerId !== undefined) update.google_tag_manager_id = settings.googleTagManagerId;
    if (settings.facebookPixelId !== undefined) update.facebook_pixel_id = settings.facebookPixelId;

    const supabase = createClient();
    const { error } = await supabase.from('seo_settings').upsert(update);
    if (error) throw new Error('Failed to update SEO settings');
  }
}
