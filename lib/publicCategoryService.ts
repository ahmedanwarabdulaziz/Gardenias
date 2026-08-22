import { createClient } from './supabase/client';

export interface PublicCategory {
  id: string;
  name: string;
  shortDescription: string;
  icon?: string;
  accentColor: string;
  displayOrder: number;
  slug?: string;
}

export interface PublicService {
  id: string;
  name: string;
  shortDescription: string;
  fullDescription: string;
  categoryId: string;
  sessionDurations: { duration: number; price: number }[];
  displayOrder: number;
  isActive: boolean;
  heroImage?: string;
  galleryImages?: string[];
  bookingLink?: string;
  slug?: string;
  whoItsFor?: string[];
  commonConditions?: string[];
  expectedBenefits?: string[];
  contraindications?: string[];
  whenToSeeDoctor?: string;
  firstVisitOverview?: string;
  whatToWear?: string[];
  aftercareAdvice?: string[];
  preBookingNote?: string;
  postBookingInstructions?: string;
  practitioners?: string[];
  seoTitle?: string;
  seoDescription?: string;
  keywords?: string[];
}

function mapCategoryRow(row: Record<string, unknown>): PublicCategory {
  return {
    id: row.id as string,
    name: row.name as string,
    shortDescription: (row.short_description as string) || '',
    icon: (row.icon_url as string) || undefined,
    accentColor: (row.accent_color as string) || '#008d80',
    displayOrder: (row.display_order as number) || 0,
    slug: row.slug as string,
  };
}

function mapServiceRow(row: Record<string, unknown>): PublicService {
  const practitioners = ((row.service_staff as { staff_id: string }[] | undefined) || []).map((s) => s.staff_id);
  return {
    id: row.id as string,
    name: row.name as string,
    shortDescription: (row.short_description as string) || '',
    fullDescription: (row.full_description as string) || '',
    categoryId: (row.category_id as string) || '',
    sessionDurations: (row.session_durations as PublicService['sessionDurations']) || [],
    isActive: row.is_active as boolean,
    displayOrder: (row.display_order as number) ?? 0,
    heroImage: (row.hero_image_url as string) || undefined,
    galleryImages: (row.gallery_image_urls as string[]) || [],
    bookingLink: (row.booking_link as string) || undefined,
    slug: row.slug as string,
    whoItsFor: (row.who_its_for as string[]) || [],
    commonConditions: (row.common_conditions as string[]) || [],
    expectedBenefits: (row.expected_benefits as string[]) || [],
    contraindications: (row.contraindications as string[]) || [],
    whenToSeeDoctor: (row.when_to_see_doctor as string) || undefined,
    firstVisitOverview: (row.first_visit_overview as string) || undefined,
    whatToWear: (row.what_to_wear as string[]) || [],
    aftercareAdvice: (row.aftercare_advice as string[]) || [],
    preBookingNote: (row.pre_booking_note as string) || undefined,
    postBookingInstructions: (row.post_booking_instructions as string) || undefined,
    practitioners,
    seoTitle: (row.seo_title as string) || undefined,
    seoDescription: (row.seo_description as string) || undefined,
    keywords: (row.keywords as string[]) || undefined,
  };
}

// Public service - no authentication required for website display
export class PublicCategoryService {
  static async getPublicCategories(): Promise<PublicCategory[]> {
    const supabase = createClient();
    const { data, error } = await supabase
      .from('categories')
      .select('*')
      .eq('is_active', true)
      .order('display_order', { ascending: true });

    if (error) {
      console.error('Error fetching public categories:', error);
      return [];
    }
    return (data || []).map(mapCategoryRow);
  }

  static async getPublicServices(): Promise<PublicService[]> {
    const supabase = createClient();
    const { data, error } = await supabase
      .from('services')
      .select('*, service_staff(staff_id)')
      .eq('is_active', true)
      .order('display_order', { ascending: true });

    if (error) {
      console.error('Error fetching public services:', error);
      return [];
    }
    return (data || []).map(mapServiceRow);
  }

  static async getServicesByCategory(categoryId: string): Promise<PublicService[]> {
    const supabase = createClient();
    const { data, error } = await supabase
      .from('services')
      .select('*, service_staff(staff_id)')
      .eq('is_active', true)
      .eq('category_id', categoryId)
      .order('display_order', { ascending: true });

    if (error) {
      console.error('Error fetching services by category:', error);
      return [];
    }
    return (data || []).map(mapServiceRow);
  }

  static async getServiceBySlug(slug: string): Promise<PublicService | null> {
    const supabase = createClient();
    const { data, error } = await supabase
      .from('services')
      .select('*, service_staff(staff_id)')
      .eq('slug', slug)
      .eq('is_active', true)
      .maybeSingle();

    if (error || !data) {
      if (error) console.error('Error fetching service by slug:', error);
      return null;
    }
    return mapServiceRow(data);
  }

  static async getServicesByStaffId(staffId: string): Promise<PublicService[]> {
    const services = await this.getPublicServices();
    return services.filter((service) => service.practitioners?.includes(staffId));
  }
}
