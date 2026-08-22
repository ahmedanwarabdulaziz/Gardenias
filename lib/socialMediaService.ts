import { createClient } from './supabase/client';

export interface SocialMedia {
  id: string;
  name: string;
  platform: 'Facebook' | 'Instagram' | 'Twitter' | 'LinkedIn' | 'YouTube' | 'TikTok';
  url: string;
  isEnabled: boolean;
  displayOrder: number;
  createdAt: Date;
  updatedAt: Date;
  createdBy: string;
}

interface SocialMediaRow {
  id: string;
  name: string | null;
  platform: SocialMedia['platform'];
  url: string;
  is_enabled: boolean;
  display_order: number;
  created_at: string;
  updated_at: string;
  created_by: string | null;
}

function rowToSocialMedia(row: SocialMediaRow): SocialMedia {
  return {
    id: row.id,
    name: row.name || '',
    platform: row.platform,
    url: row.url,
    isEnabled: row.is_enabled,
    displayOrder: row.display_order,
    createdAt: new Date(row.created_at),
    updatedAt: new Date(row.updated_at),
    createdBy: row.created_by || '',
  };
}

export class SocialMediaService {
  private static readonly TABLE_NAME = 'social_media';

  static async getAllSocialMedia(): Promise<SocialMedia[]> {
    const supabase = createClient();
    const { data, error } = await supabase
      .from(this.TABLE_NAME)
      .select('*')
      .order('display_order', { ascending: true });

    if (error) throw error;
    return (data as SocialMediaRow[]).map(rowToSocialMedia);
  }

  static async getEnabledSocialMedia(): Promise<SocialMedia[]> {
    const supabase = createClient();
    const { data, error } = await supabase
      .from(this.TABLE_NAME)
      .select('*')
      .eq('is_enabled', true)
      .order('display_order', { ascending: true });

    if (error) {
      console.error('Error fetching enabled social media:', error);
      return [];
    }
    return (data as SocialMediaRow[]).filter((row) => row.url).map(rowToSocialMedia);
  }

  static async addSocialMedia(data: Omit<SocialMedia, 'id' | 'createdAt' | 'updatedAt' | 'createdBy'>): Promise<string> {
    const supabase = createClient();
    const { data: { user } } = await supabase.auth.getUser();

    const { data: inserted, error } = await supabase
      .from(this.TABLE_NAME)
      .insert({
        name: data.name,
        platform: data.platform,
        url: data.url,
        is_enabled: data.isEnabled,
        display_order: data.displayOrder,
        created_by: user?.id,
      })
      .select('id')
      .single();

    if (error) throw error;
    return inserted.id;
  }

  static async updateSocialMedia(id: string, data: Partial<Omit<SocialMedia, 'id' | 'createdAt' | 'updatedAt' | 'createdBy'>>): Promise<void> {
    const update: Record<string, unknown> = {};
    if (data.name !== undefined) update.name = data.name;
    if (data.platform !== undefined) update.platform = data.platform;
    if (data.url !== undefined) update.url = data.url;
    if (data.isEnabled !== undefined) update.is_enabled = data.isEnabled;
    if (data.displayOrder !== undefined) update.display_order = data.displayOrder;

    const supabase = createClient();
    const { error } = await supabase.from(this.TABLE_NAME).update(update).eq('id', id);
    if (error) throw error;
  }

  static async deleteSocialMedia(id: string): Promise<void> {
    const supabase = createClient();
    const { error } = await supabase.from(this.TABLE_NAME).delete().eq('id', id);
    if (error) throw error;
  }
}
