import { createClient } from './supabase/client';

function generateSlug(name: string): string {
  return name
    .toLowerCase()
    .trim()
    .replace(/[^\w\s-]/g, '')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-')
    .trim();
}

export interface PublicStaffMember {
  id: string;
  name: string;
  title: string;
  slug?: string;
  picture?: string;
  heroImage?: string;
  shortDescription: string;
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
  email?: string;
  phone?: string;
  bookingLink?: string;
  order: number;
}

function mapStaffRow(row: Record<string, unknown>): PublicStaffMember {
  const name = (row.name as string) || '';
  return {
    id: row.id as string,
    name,
    title: (row.title as string) || '',
    slug: (row.slug as string) || generateSlug(name),
    picture: (row.picture_url as string) || undefined,
    heroImage: (row.hero_image_url as string) || undefined,
    shortDescription: (row.short_description as string) || '',
    shortBio: (row.short_bio as string) || undefined,
    fullBiography: (row.full_biography as string) || undefined,
    credentials: (row.credentials as string) || undefined,
    areasOfSpecialization: (row.areas_of_specialization as string[]) || [],
    yearsOfExperience: (row.years_of_experience as string) || undefined,
    spokenLanguages: (row.spoken_languages as string[]) || [],
    education: (row.education as PublicStaffMember['education']) || [],
    associations: (row.associations as string) || undefined,
    email: (row.email as string) || undefined,
    phone: (row.phone as string) || undefined,
    bookingLink: (row.booking_link as string) || undefined,
    order: (row.display_order as number) ?? 0,
  };
}

// Public service - no authentication required for website display
export class PublicStaffService {
  static async getPublicStaff(): Promise<PublicStaffMember[]> {
    const supabase = createClient();
    const { data, error } = await supabase
      .from('staff')
      .select('*')
      .eq('is_active', true)
      .order('display_order', { ascending: true });

    if (error) {
      console.error('Error fetching public staff:', error);
      return [];
    }
    return (data || []).map(mapStaffRow);
  }

  static async getStaffBySlug(slug: string): Promise<PublicStaffMember | null> {
    try {
      const allStaff = await this.getPublicStaff();
      return allStaff.find((s) => s.slug === slug) || null;
    } catch (error) {
      console.error('Error fetching staff by slug:', error);
      return null;
    }
  }
}
