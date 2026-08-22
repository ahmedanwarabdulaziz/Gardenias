import { createClient } from './supabase/client';
import { uploadImageDataUrl } from './uploadImage';

export interface Category {
  id: string;
  name: string;
  shortDescription: string;
  fullDescription: string;
  isActive: boolean;
  // Visuals & Design
  icon?: string; // URL
  cardBanner?: string; // URL
  coverImage?: string; // URL
  accentColor: string; // Default: #008d80
  displayOrder: number;
  // Meta & Additional Info
  seoTitle?: string;
  seoDescription?: string;
  slug: string;
  notes?: string; // Admin comments
  createdAt: Date;
  updatedAt: Date;
}

interface CategoryRow {
  id: string;
  name: string;
  short_description: string | null;
  full_description: string | null;
  is_active: boolean;
  icon_url: string | null;
  card_banner_url: string | null;
  cover_image_url: string | null;
  accent_color: string | null;
  display_order: number;
  seo_title: string | null;
  seo_description: string | null;
  slug: string;
  notes: string | null;
  created_at: string;
  updated_at: string;
}

function rowToCategory(row: CategoryRow): Category {
  return {
    id: row.id,
    name: row.name,
    shortDescription: row.short_description || '',
    fullDescription: row.full_description || '',
    isActive: row.is_active,
    icon: row.icon_url || undefined,
    cardBanner: row.card_banner_url || undefined,
    coverImage: row.cover_image_url || undefined,
    accentColor: row.accent_color || '#008d80',
    displayOrder: row.display_order,
    seoTitle: row.seo_title || undefined,
    seoDescription: row.seo_description || undefined,
    slug: row.slug,
    notes: row.notes || undefined,
    createdAt: new Date(row.created_at),
    updatedAt: new Date(row.updated_at),
  };
}

export class CategoryService {
  private static readonly TABLE_NAME = 'categories';

  private static async ensureAuth(): Promise<void> {
    const supabase = createClient();
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) {
      throw new Error('Admin authentication required');
    }
  }

  // Compress image to reduce size
  private static async compressImage(dataUrl: string, maxWidth: number = 600, quality: number = 0.8): Promise<string> {
    return new Promise((resolve, reject) => {
      const img = new Image();
      img.onload = () => {
        const canvas = document.createElement('canvas');
        const ctx = canvas.getContext('2d');

        const ratio = Math.min(maxWidth / img.width, maxWidth / img.height);
        canvas.width = img.width * ratio;
        canvas.height = img.height * ratio;

        ctx?.drawImage(img, 0, 0, canvas.width, canvas.height);
        resolve(canvas.toDataURL('image/jpeg', quality));
      };
      img.onerror = () => reject(new Error('Failed to load image'));
      img.src = dataUrl;
    });
  }

  private static generateSlug(name: string): string {
    return name
      .toLowerCase()
      .replace(/[^a-z0-9\s-]/g, '')
      .replace(/\s+/g, '-')
      .replace(/-+/g, '-')
      .trim();
  }

  // Compresses (if needed) and uploads icon/coverImage/cardBanner, returning
  // the fields to persist. Leaves a field untouched if it's already a URL
  // (i.e. unchanged since last save).
  private static async processImages(data: Partial<Category>): Promise<{ id: string } & Partial<Category>> {
    const id = data.id || crypto.randomUUID();
    const processed: Partial<Category> = { ...data };

    if (data.icon?.startsWith('data:')) {
      const compressed = await this.compressImage(data.icon, 600, 0.8);
      processed.icon = await uploadImageDataUrl(compressed, 'categories', id, 'icon');
    }
    if (data.coverImage?.startsWith('data:')) {
      const compressed = await this.compressImage(data.coverImage, 1200, 0.8);
      processed.coverImage = await uploadImageDataUrl(compressed, 'categories', id, 'cover-image');
    }
    if (data.cardBanner?.startsWith('data:')) {
      const compressed = await this.compressImage(data.cardBanner, 1200, 0.8);
      processed.cardBanner = await uploadImageDataUrl(compressed, 'categories', id, 'card-banner');
    }

    return { ...processed, id };
  }

  static async getCategories(): Promise<Category[]> {
    await this.ensureAuth();
    const supabase = createClient();
    const { data, error } = await supabase
      .from(this.TABLE_NAME)
      .select('*')
      .order('display_order', { ascending: true });

    if (error) throw error;
    return (data as CategoryRow[]).map(rowToCategory);
  }

  static async addCategory(categoryData: Omit<Category, 'id' | 'createdAt' | 'updatedAt'>): Promise<string> {
    await this.ensureAuth();

    const { id, ...processed } = await this.processImages(categoryData);
    const slug = processed.slug || this.generateSlug(categoryData.name);

    const supabase = createClient();
    const { data, error } = await supabase
      .from(this.TABLE_NAME)
      .insert({
        id,
        name: processed.name,
        short_description: processed.shortDescription,
        full_description: processed.fullDescription,
        is_active: processed.isActive,
        icon_url: processed.icon,
        card_banner_url: processed.cardBanner,
        cover_image_url: processed.coverImage,
        accent_color: processed.accentColor,
        display_order: processed.displayOrder,
        seo_title: processed.seoTitle,
        seo_description: processed.seoDescription,
        slug,
        notes: processed.notes,
      })
      .select('id')
      .single();

    if (error) throw error;
    return data.id;
  }

  static async updateCategory(id: string, categoryData: Partial<Category>): Promise<void> {
    await this.ensureAuth();

    const processed = await this.processImages({ ...categoryData, id });
    if (categoryData.name && !categoryData.slug) {
      processed.slug = this.generateSlug(categoryData.name);
    }

    const update: Record<string, unknown> = {};
    if (processed.name !== undefined) update.name = processed.name;
    if (processed.shortDescription !== undefined) update.short_description = processed.shortDescription;
    if (processed.fullDescription !== undefined) update.full_description = processed.fullDescription;
    if (processed.isActive !== undefined) update.is_active = processed.isActive;
    if (processed.icon !== undefined) update.icon_url = processed.icon;
    if (processed.cardBanner !== undefined) update.card_banner_url = processed.cardBanner;
    if (processed.coverImage !== undefined) update.cover_image_url = processed.coverImage;
    if (processed.accentColor !== undefined) update.accent_color = processed.accentColor;
    if (processed.displayOrder !== undefined) update.display_order = processed.displayOrder;
    if (processed.seoTitle !== undefined) update.seo_title = processed.seoTitle;
    if (processed.seoDescription !== undefined) update.seo_description = processed.seoDescription;
    if (processed.slug !== undefined) update.slug = processed.slug;
    if (processed.notes !== undefined) update.notes = processed.notes;

    const supabase = createClient();
    const { error } = await supabase.from(this.TABLE_NAME).update(update).eq('id', id);
    if (error) throw error;
  }

  static async deleteCategory(id: string): Promise<void> {
    await this.ensureAuth();
    const supabase = createClient();
    const { error } = await supabase.from(this.TABLE_NAME).delete().eq('id', id);
    if (error) throw error;
  }

  static async updateCategoryOrder(categoryUpdates: { id: string; displayOrder: number }[]): Promise<void> {
    await this.ensureAuth();
    const supabase = createClient();
    const results = await Promise.all(
      categoryUpdates.map(({ id, displayOrder }) =>
        supabase.from(this.TABLE_NAME).update({ display_order: displayOrder }).eq('id', id)
      )
    );
    const failed = results.find((r) => r.error);
    if (failed?.error) throw failed.error;
  }

  static async toggleCategoryStatus(id: string, isActive: boolean): Promise<void> {
    await this.ensureAuth();
    const supabase = createClient();
    const { error } = await supabase.from(this.TABLE_NAME).update({ is_active: isActive }).eq('id', id);
    if (error) throw error;
  }
}
