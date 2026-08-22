import { createClient } from './supabase/client';
import { uploadImageDataUrl } from './uploadImage';

export interface StaffMember {
  id: string;
  name: string;
  slug?: string;
  email: string;
  phone: string;
  title: string;
  picture?: string; // URL
  heroImage?: string; // URL
  shortDescription: string;
  corporateName?: string;
  address?: string;
  isActive: boolean;
  order: number;
  createdAt: Date;
  updatedAt: Date;
  // Professional Details
  shortBio?: string;
  fullBiography?: string;
  credentials?: string;
  areasOfSpecialization?: string[];
  yearsOfExperience?: string;
  spokenLanguages?: string[];
  education?: Array<{
    institution: string;
    program: string;
    year: string;
  }>;
  associations?: string;
  bookingLink?: string;
  squareTeamMemberId?: string;
}

interface StaffRow {
  id: string;
  name: string;
  slug: string | null;
  email: string;
  phone: string | null;
  title: string | null;
  picture_url: string | null;
  hero_image_url: string | null;
  short_description: string | null;
  corporate_name: string | null;
  address: string | null;
  is_active: boolean;
  display_order: number;
  short_bio: string | null;
  full_biography: string | null;
  credentials: string | null;
  areas_of_specialization: string[] | null;
  years_of_experience: string | null;
  spoken_languages: string[] | null;
  education: StaffMember['education'] | null;
  associations: string | null;
  booking_link: string | null;
  square_team_member_id: string | null;
  created_at: string;
  updated_at: string;
}

function rowToStaff(row: StaffRow): StaffMember {
  return {
    id: row.id,
    name: row.name,
    slug: row.slug || undefined,
    email: row.email,
    phone: row.phone || '',
    title: row.title || '',
    picture: row.picture_url || undefined,
    heroImage: row.hero_image_url || undefined,
    shortDescription: row.short_description || '',
    corporateName: row.corporate_name || undefined,
    address: row.address || undefined,
    isActive: row.is_active,
    order: row.display_order,
    createdAt: new Date(row.created_at),
    updatedAt: new Date(row.updated_at),
    shortBio: row.short_bio || undefined,
    fullBiography: row.full_biography || undefined,
    credentials: row.credentials || undefined,
    areasOfSpecialization: row.areas_of_specialization || undefined,
    yearsOfExperience: row.years_of_experience || undefined,
    spokenLanguages: row.spoken_languages || undefined,
    education: row.education || undefined,
    associations: row.associations || undefined,
    bookingLink: row.booking_link || undefined,
    squareTeamMemberId: row.square_team_member_id || undefined,
  };
}

export class StaffService {
  private static readonly TABLE_NAME = 'staff';

  private static async ensureAuth(): Promise<void> {
    const supabase = createClient();
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) {
      throw new Error('Admin authentication required');
    }
  }

  private static async compressImage(dataUrl: string, maxWidth: number = 400, quality: number = 0.8): Promise<string> {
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

  private static async processImages(data: Partial<StaffMember>): Promise<{ id: string } & Partial<StaffMember>> {
    const id = data.id || crypto.randomUUID();
    const processed: Partial<StaffMember> = { ...data };

    if (data.picture?.startsWith('data:')) {
      const compressed = await this.compressImage(data.picture, 400, 0.8);
      processed.picture = await uploadImageDataUrl(compressed, 'staff', id, 'picture');
    }
    if (data.heroImage?.startsWith('data:')) {
      const compressed = await this.compressImage(data.heroImage, 1600, 0.85);
      processed.heroImage = await uploadImageDataUrl(compressed, 'staff', id, 'hero-image');
    }

    return { ...processed, id };
  }

  static async getStaff(): Promise<StaffMember[]> {
    await this.ensureAuth();
    const supabase = createClient();
    const { data, error } = await supabase
      .from(this.TABLE_NAME)
      .select('*')
      .order('display_order', { ascending: true });

    if (error) throw error;
    return (data as StaffRow[]).map(rowToStaff);
  }

  static async addStaff(staffData: Omit<StaffMember, 'id' | 'createdAt' | 'updatedAt'>): Promise<string> {
    await this.ensureAuth();

    const { id, ...processed } = await this.processImages(staffData);

    const supabase = createClient();
    const { data, error } = await supabase
      .from(this.TABLE_NAME)
      .insert({
        id,
        name: processed.name,
        slug: processed.slug,
        email: processed.email,
        phone: processed.phone,
        title: processed.title,
        picture_url: processed.picture,
        hero_image_url: processed.heroImage,
        short_description: processed.shortDescription,
        corporate_name: processed.corporateName,
        address: processed.address,
        is_active: processed.isActive,
        display_order: processed.order,
        short_bio: processed.shortBio,
        full_biography: processed.fullBiography,
        credentials: processed.credentials,
        areas_of_specialization: processed.areasOfSpecialization,
        years_of_experience: processed.yearsOfExperience,
        spoken_languages: processed.spokenLanguages,
        education: processed.education,
        associations: processed.associations,
        booking_link: processed.bookingLink,
        square_team_member_id: processed.squareTeamMemberId,
      })
      .select('id')
      .single();

    if (error) throw error;
    return data.id;
  }

  static async updateStaff(id: string, staffData: Partial<StaffMember>): Promise<void> {
    await this.ensureAuth();

    const processed = await this.processImages({ ...staffData, id });

    const update: Record<string, unknown> = {};
    if (processed.name !== undefined) update.name = processed.name;
    if (processed.slug !== undefined) update.slug = processed.slug;
    if (processed.email !== undefined) update.email = processed.email;
    if (processed.phone !== undefined) update.phone = processed.phone;
    if (processed.title !== undefined) update.title = processed.title;
    if (processed.picture !== undefined) update.picture_url = processed.picture;
    if (processed.heroImage !== undefined) update.hero_image_url = processed.heroImage;
    if (processed.shortDescription !== undefined) update.short_description = processed.shortDescription;
    if (processed.corporateName !== undefined) update.corporate_name = processed.corporateName;
    if (processed.address !== undefined) update.address = processed.address;
    if (processed.isActive !== undefined) update.is_active = processed.isActive;
    if (processed.order !== undefined) update.display_order = processed.order;
    if (processed.shortBio !== undefined) update.short_bio = processed.shortBio;
    if (processed.fullBiography !== undefined) update.full_biography = processed.fullBiography;
    if (processed.credentials !== undefined) update.credentials = processed.credentials;
    if (processed.areasOfSpecialization !== undefined) update.areas_of_specialization = processed.areasOfSpecialization;
    if (processed.yearsOfExperience !== undefined) update.years_of_experience = processed.yearsOfExperience;
    if (processed.spokenLanguages !== undefined) update.spoken_languages = processed.spokenLanguages;
    if (processed.education !== undefined) update.education = processed.education;
    if (processed.associations !== undefined) update.associations = processed.associations;
    if (processed.bookingLink !== undefined) update.booking_link = processed.bookingLink;
    if (processed.squareTeamMemberId !== undefined) update.square_team_member_id = processed.squareTeamMemberId;

    const supabase = createClient();
    const { error } = await supabase.from(this.TABLE_NAME).update(update).eq('id', id);
    if (error) throw error;
  }

  static async deleteStaff(id: string): Promise<void> {
    await this.ensureAuth();
    const supabase = createClient();
    const { error } = await supabase.from(this.TABLE_NAME).delete().eq('id', id);
    if (error) throw error;
  }

  static async updateStaffOrder(staffUpdates: { id: string; order: number }[]): Promise<void> {
    await this.ensureAuth();
    const supabase = createClient();
    const results = await Promise.all(
      staffUpdates.map(({ id, order }) =>
        supabase.from(this.TABLE_NAME).update({ display_order: order }).eq('id', id)
      )
    );
    const failed = results.find((r) => r.error);
    if (failed?.error) throw failed.error;
  }

  static async toggleStaffStatus(id: string, isActive: boolean): Promise<void> {
    await this.ensureAuth();
    const supabase = createClient();
    const { error } = await supabase.from(this.TABLE_NAME).update({ is_active: isActive }).eq('id', id);
    if (error) throw error;
  }
}
