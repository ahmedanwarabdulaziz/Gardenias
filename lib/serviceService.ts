import { createClient } from './supabase/client';
import { uploadImageDataUrl } from './uploadImage';

export interface Service {
  id: string;
  // Basic Information
  name: string;
  shortDescription: string;
  fullDescription: string;
  categoryId: string;
  isActive: boolean;

  // Session & Pricing
  sessionDurations: { duration: number; price: number }[];
  taxType: 'non-taxable' | 'taxable';
  bufferTime?: number;
  packageOptions?: { title: string; sessions: number; price: number }[];
  specialOffer?: string;

  // Audience & Treatment Details
  whoItsFor: string[];
  commonConditions: string[];
  expectedBenefits: string[];
  contraindications: string[];
  whenToSeeDoctor?: string;

  // Session Experience
  firstVisitOverview: string;
  whatToWear: string[];
  aftercareAdvice: string[];

  // Visuals & Media
  heroImage?: string; // URL
  galleryImages?: string[]; // URLs
  icon?: string; // URL
  videoLink?: string;

  // Staff & Availability
  practitioners: string[]; // Staff IDs

  // Booking & Integration
  bookingLink?: string;
  preBookingNote?: string;
  postBookingInstructions?: string;
  squareMapping?: {
    squareItemId: string;
    squareItemName: string;
    variations: Array<{
      variationId: string;
      variationName: string;
      version: string;
      durationMinutes: number | null;
      priceCents: number | null;
      currency: string;
    }>;
  };

  // SEO & Meta
  seoTitle?: string;
  seoDescription?: string;
  keywords?: string[];
  slug: string;

  // Internal & Compliance
  insuranceCoverage: boolean;
  insuranceNotes?: string;
  directBilling: boolean;
  cancellationPolicy?: string;
  internalNotes?: string;

  // Display & Ordering
  displayOrder: number;

  // Auto fields
  createdAt: Date;
  updatedAt: Date;
  createdBy: string;
}

interface ServiceRow {
  id: string;
  name: string;
  short_description: string | null;
  full_description: string | null;
  category_id: string | null;
  is_active: boolean;
  session_durations: Service['sessionDurations'];
  tax_type: Service['taxType'] | null;
  buffer_time: number | null;
  package_options: Service['packageOptions'] | null;
  special_offer: string | null;
  who_its_for: string[] | null;
  common_conditions: string[] | null;
  expected_benefits: string[] | null;
  contraindications: string[] | null;
  when_to_see_doctor: string | null;
  first_visit_overview: string | null;
  what_to_wear: string[] | null;
  aftercare_advice: string[] | null;
  hero_image_url: string | null;
  gallery_image_urls: string[] | null;
  icon_url: string | null;
  video_link: string | null;
  booking_link: string | null;
  pre_booking_note: string | null;
  post_booking_instructions: string | null;
  square_item_id: string | null;
  square_item_name: string | null;
  square_variations: NonNullable<Service['squareMapping']>['variations'] | null;
  seo_title: string | null;
  seo_description: string | null;
  keywords: string[] | null;
  slug: string;
  insurance_coverage: boolean;
  insurance_notes: string | null;
  direct_billing: boolean;
  cancellation_policy: string | null;
  internal_notes: string | null;
  display_order: number;
  created_at: string;
  updated_at: string;
  created_by: string | null;
  service_staff?: { staff_id: string }[];
}

function rowToService(row: ServiceRow): Service {
  return {
    id: row.id,
    name: row.name,
    shortDescription: row.short_description || '',
    fullDescription: row.full_description || '',
    categoryId: row.category_id || '',
    isActive: row.is_active,
    sessionDurations: row.session_durations || [],
    taxType: row.tax_type || 'non-taxable',
    bufferTime: row.buffer_time ?? undefined,
    packageOptions: row.package_options || undefined,
    specialOffer: row.special_offer || undefined,
    whoItsFor: row.who_its_for || [],
    commonConditions: row.common_conditions || [],
    expectedBenefits: row.expected_benefits || [],
    contraindications: row.contraindications || [],
    whenToSeeDoctor: row.when_to_see_doctor || undefined,
    firstVisitOverview: row.first_visit_overview || '',
    whatToWear: row.what_to_wear || [],
    aftercareAdvice: row.aftercare_advice || [],
    heroImage: row.hero_image_url || undefined,
    galleryImages: row.gallery_image_urls || [],
    icon: row.icon_url || undefined,
    videoLink: row.video_link || undefined,
    practitioners: row.service_staff?.map((s) => s.staff_id) || [],
    bookingLink: row.booking_link || undefined,
    preBookingNote: row.pre_booking_note || undefined,
    postBookingInstructions: row.post_booking_instructions || undefined,
    squareMapping: row.square_item_id
      ? {
          squareItemId: row.square_item_id,
          squareItemName: row.square_item_name || '',
          variations: row.square_variations || [],
        }
      : undefined,
    seoTitle: row.seo_title || undefined,
    seoDescription: row.seo_description || undefined,
    keywords: row.keywords || undefined,
    slug: row.slug,
    insuranceCoverage: row.insurance_coverage,
    insuranceNotes: row.insurance_notes || undefined,
    directBilling: row.direct_billing,
    cancellationPolicy: row.cancellation_policy || undefined,
    internalNotes: row.internal_notes || undefined,
    displayOrder: row.display_order,
    createdAt: new Date(row.created_at),
    updatedAt: new Date(row.updated_at),
    createdBy: row.created_by || '',
  };
}

export class ServiceService {
  private static readonly TABLE_NAME = 'services';
  private static readonly SELECT_WITH_STAFF = '*, service_staff(staff_id)';

  private static async ensureAuth(): Promise<string> {
    const supabase = createClient();
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) {
      throw new Error('Admin authentication required');
    }
    return user.id;
  }

  private static async compressImage(dataUrl: string, maxWidth: number = 800, quality: number = 0.6): Promise<string> {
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

  private static async processImages(data: Partial<Service>): Promise<{ id: string } & Partial<Service>> {
    const id = data.id || crypto.randomUUID();
    const processed: Partial<Service> = { ...data };

    if (data.heroImage?.startsWith('data:')) {
      const compressed = await this.compressImage(data.heroImage, 1920, 0.9);
      processed.heroImage = await uploadImageDataUrl(compressed, 'services', id, 'hero-image');
    }
    if (data.icon?.startsWith('data:')) {
      const compressed = await this.compressImage(data.icon, 600, 0.6);
      processed.icon = await uploadImageDataUrl(compressed, 'services', id, 'icon');
    }
    if (data.galleryImages && data.galleryImages.length > 0) {
      processed.galleryImages = await Promise.all(
        data.galleryImages.map(async (image, index) => {
          if (!image.startsWith('data:')) return image;
          const compressed = await this.compressImage(image, 800, 0.6);
          return uploadImageDataUrl(compressed, 'services', id, `gallery-${index}`);
        })
      );
    }

    return { ...processed, id };
  }

  private static toRow(processed: Partial<Service>): Record<string, unknown> {
    const row: Record<string, unknown> = {};
    if (processed.name !== undefined) row.name = processed.name;
    if (processed.shortDescription !== undefined) row.short_description = processed.shortDescription;
    if (processed.fullDescription !== undefined) row.full_description = processed.fullDescription;
    if (processed.categoryId !== undefined) row.category_id = processed.categoryId;
    if (processed.isActive !== undefined) row.is_active = processed.isActive;
    if (processed.sessionDurations !== undefined) row.session_durations = processed.sessionDurations;
    if (processed.taxType !== undefined) row.tax_type = processed.taxType;
    if (processed.bufferTime !== undefined) row.buffer_time = processed.bufferTime;
    if (processed.packageOptions !== undefined) row.package_options = processed.packageOptions;
    if (processed.specialOffer !== undefined) row.special_offer = processed.specialOffer;
    if (processed.whoItsFor !== undefined) row.who_its_for = processed.whoItsFor;
    if (processed.commonConditions !== undefined) row.common_conditions = processed.commonConditions;
    if (processed.expectedBenefits !== undefined) row.expected_benefits = processed.expectedBenefits;
    if (processed.contraindications !== undefined) row.contraindications = processed.contraindications;
    if (processed.whenToSeeDoctor !== undefined) row.when_to_see_doctor = processed.whenToSeeDoctor;
    if (processed.firstVisitOverview !== undefined) row.first_visit_overview = processed.firstVisitOverview;
    if (processed.whatToWear !== undefined) row.what_to_wear = processed.whatToWear;
    if (processed.aftercareAdvice !== undefined) row.aftercare_advice = processed.aftercareAdvice;
    if (processed.heroImage !== undefined) row.hero_image_url = processed.heroImage;
    if (processed.galleryImages !== undefined) row.gallery_image_urls = processed.galleryImages;
    if (processed.icon !== undefined) row.icon_url = processed.icon;
    if (processed.videoLink !== undefined) row.video_link = processed.videoLink;
    if (processed.bookingLink !== undefined) row.booking_link = processed.bookingLink;
    if (processed.preBookingNote !== undefined) row.pre_booking_note = processed.preBookingNote;
    if (processed.postBookingInstructions !== undefined) row.post_booking_instructions = processed.postBookingInstructions;
    if (processed.squareMapping !== undefined) {
      row.square_item_id = processed.squareMapping?.squareItemId ?? null;
      row.square_item_name = processed.squareMapping?.squareItemName ?? null;
      row.square_variations = processed.squareMapping?.variations ?? null;
    }
    if (processed.seoTitle !== undefined) row.seo_title = processed.seoTitle;
    if (processed.seoDescription !== undefined) row.seo_description = processed.seoDescription;
    if (processed.keywords !== undefined) row.keywords = processed.keywords;
    if (processed.slug !== undefined) row.slug = processed.slug;
    if (processed.insuranceCoverage !== undefined) row.insurance_coverage = processed.insuranceCoverage;
    if (processed.insuranceNotes !== undefined) row.insurance_notes = processed.insuranceNotes;
    if (processed.directBilling !== undefined) row.direct_billing = processed.directBilling;
    if (processed.cancellationPolicy !== undefined) row.cancellation_policy = processed.cancellationPolicy;
    if (processed.internalNotes !== undefined) row.internal_notes = processed.internalNotes;
    if (processed.displayOrder !== undefined) row.display_order = processed.displayOrder;
    return row;
  }

  private static async syncPractitioners(serviceId: string, staffIds: string[]): Promise<void> {
    const supabase = createClient();
    await supabase.from('service_staff').delete().eq('service_id', serviceId);
    if (staffIds.length > 0) {
      const { error } = await supabase
        .from('service_staff')
        .insert(staffIds.map((staffId) => ({ service_id: serviceId, staff_id: staffId })));
      if (error) throw error;
    }
  }

  static async getServices(): Promise<Service[]> {
    await this.ensureAuth();
    const supabase = createClient();
    const { data, error } = await supabase
      .from(this.TABLE_NAME)
      .select(this.SELECT_WITH_STAFF)
      .order('display_order', { ascending: true });

    if (error) throw error;
    return (data as unknown as ServiceRow[]).map(rowToService);
  }

  static async getService(id: string): Promise<Service | null> {
    await this.ensureAuth();
    const supabase = createClient();
    const { data, error } = await supabase
      .from(this.TABLE_NAME)
      .select(this.SELECT_WITH_STAFF)
      .eq('id', id)
      .maybeSingle();

    if (error) throw error;
    return data ? rowToService(data as unknown as ServiceRow) : null;
  }

  static async getServiceBySlug(slug: string): Promise<Service | null> {
    const supabase = createClient();
    const { data, error } = await supabase
      .from(this.TABLE_NAME)
      .select(this.SELECT_WITH_STAFF)
      .eq('slug', slug)
      .maybeSingle();

    if (error) throw error;
    return data ? rowToService(data as unknown as ServiceRow) : null;
  }

  static async addService(serviceData: Omit<Service, 'id' | 'createdAt' | 'updatedAt'>): Promise<string> {
    const userId = await this.ensureAuth();

    const { id, ...processed } = await this.processImages(serviceData);
    processed.slug = this.generateSlug(serviceData.name);

    const supabase = createClient();

    if (processed.displayOrder === undefined) {
      const { count } = await supabase.from(this.TABLE_NAME).select('id', { count: 'exact', head: true });
      processed.displayOrder = count ?? 0;
    }

    const row = this.toRow(processed);
    row.id = id;
    row.created_by = userId;

    const { data, error } = await supabase.from(this.TABLE_NAME).insert(row).select('id').single();
    if (error) throw error;

    await this.syncPractitioners(data.id, serviceData.practitioners || []);
    return data.id;
  }

  static async updateService(id: string, serviceData: Partial<Omit<Service, 'id' | 'createdAt' | 'updatedAt'>>): Promise<void> {
    await this.ensureAuth();

    const processed = await this.processImages({ ...serviceData, id });
    if (processed.name) {
      processed.slug = this.generateSlug(processed.name);
    }

    const row = this.toRow(processed);
    const supabase = createClient();

    if (Object.keys(row).length > 0) {
      const { error } = await supabase.from(this.TABLE_NAME).update(row).eq('id', id);
      if (error) throw error;
    }

    if (serviceData.practitioners !== undefined) {
      await this.syncPractitioners(id, serviceData.practitioners);
    }
  }

  static async deleteService(id: string): Promise<void> {
    await this.ensureAuth();
    const supabase = createClient();
    const { error } = await supabase.from(this.TABLE_NAME).delete().eq('id', id);
    if (error) throw error;
  }

  static async updateDisplayOrder(services: { id: string; displayOrder: number }[]): Promise<void> {
    await this.ensureAuth();
    const supabase = createClient();
    const results = await Promise.all(
      services.map(({ id, displayOrder }) =>
        supabase.from(this.TABLE_NAME).update({ display_order: displayOrder }).eq('id', id)
      )
    );
    const failed = results.find((r) => r.error);
    if (failed?.error) throw failed.error;
  }
}
