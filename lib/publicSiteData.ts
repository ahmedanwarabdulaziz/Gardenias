import 'server-only';

import { unstable_cache } from 'next/cache';
import { cache } from 'react';
import { createPublicClient } from '@/lib/supabase/public';

export interface PublicCategoryData {
  id: string;
  name: string;
  shortDescription: string;
  icon?: string;
  accentColor: string;
  displayOrder: number;
  slug?: string;
}

export interface PublicServiceData {
  id: string;
  name: string;
  shortDescription: string;
  fullDescription: string;
  categoryId: string;
  sessionDurations: Array<{ duration: number; price: number }>;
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
  insuranceCoverage?: boolean;
  insuranceNotes?: string;
  directBilling?: boolean;
  cancellationPolicy?: string;
}

export interface PublicStaffData {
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
  squareTeamMemberId?: string;
}

export interface PublicSocialMediaLink {
  id: string;
  name: string;
  platform: 'Facebook' | 'Instagram' | 'Twitter' | 'LinkedIn' | 'YouTube' | 'TikTok';
  url: string;
  isEnabled: boolean;
  displayOrder: number;
}

type Row = Record<string, unknown>;

function generateSlug(name: string): string {
  return name
    .toLowerCase()
    .trim()
    .replace(/[^\w\s-]/g, '')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-')
    .trim();
}

function getListingGallery(values?: string[]): string[] {
  if (!Array.isArray(values) || values.length === 0) return [];
  return values.slice(0, 1).filter(Boolean);
}

function mapCategory(row: Row): PublicCategoryData {
  return {
    id: row.id as string,
    name: (row.name as string) || '',
    shortDescription: (row.short_description as string) || '',
    icon: (row.icon_url as string) || undefined,
    accentColor: (row.accent_color as string) || '#008d80',
    displayOrder: (row.display_order as number) || 0,
    slug: row.slug as string,
  };
}

function practitionersFrom(row: Row): string[] {
  const joined = row.service_staff as { staff_id: string }[] | undefined;
  return Array.isArray(joined) ? joined.map((s) => s.staff_id) : [];
}

function mapService(row: Row): PublicServiceData {
  return {
    id: row.id as string,
    name: (row.name as string) || '',
    shortDescription: (row.short_description as string) || '',
    fullDescription: (row.full_description as string) || '',
    categoryId: (row.category_id as string) || '',
    sessionDurations: (row.session_durations as PublicServiceData['sessionDurations']) || [],
    displayOrder: (row.display_order as number) ?? 0,
    isActive: (row.is_active as boolean) ?? false,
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
    practitioners: practitionersFrom(row),
    seoTitle: (row.seo_title as string) || undefined,
    seoDescription: (row.seo_description as string) || undefined,
    keywords: (row.keywords as string[]) || undefined,
    insuranceCoverage: (row.insurance_coverage as boolean) ?? false,
    insuranceNotes: (row.insurance_notes as string) || undefined,
    directBilling: (row.direct_billing as boolean) ?? false,
    cancellationPolicy: (row.cancellation_policy as string) || undefined,
  };
}

function mapServiceSummary(row: Row): PublicServiceData {
  return {
    id: row.id as string,
    name: (row.name as string) || '',
    shortDescription: (row.short_description as string) || '',
    fullDescription: '',
    categoryId: (row.category_id as string) || '',
    sessionDurations: (row.session_durations as PublicServiceData['sessionDurations']) || [],
    displayOrder: (row.display_order as number) ?? 0,
    isActive: (row.is_active as boolean) ?? false,
    heroImage: (row.hero_image_url as string) || undefined,
    galleryImages: getListingGallery(row.gallery_image_urls as string[]),
    bookingLink: (row.booking_link as string) || undefined,
    slug: row.slug as string,
    practitioners: practitionersFrom(row),
  };
}

function mapNavigationService(row: Row): PublicServiceData {
  return {
    id: row.id as string,
    name: (row.name as string) || '',
    shortDescription: '',
    fullDescription: '',
    categoryId: (row.category_id as string) || '',
    sessionDurations: [],
    displayOrder: (row.display_order as number) ?? 0,
    isActive: (row.is_active as boolean) ?? false,
    bookingLink: (row.booking_link as string) || undefined,
    slug: row.slug as string,
  };
}

function mapStaff(row: Row): PublicStaffData {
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
    education: (row.education as PublicStaffData['education']) || [],
    associations: (row.associations as string) || undefined,
    email: (row.email as string) || undefined,
    phone: (row.phone as string) || undefined,
    bookingLink: (row.booking_link as string) || undefined,
    order: (row.display_order as number) ?? 0,
    squareTeamMemberId: (row.square_team_member_id as string) || undefined,
  };
}

function mapStaffSummary(row: Row): PublicStaffData {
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
    credentials: (row.credentials as string) || undefined,
    areasOfSpecialization: (row.areas_of_specialization as string[]) || [],
    yearsOfExperience: (row.years_of_experience as string) || undefined,
    spokenLanguages: (row.spoken_languages as string[]) || [],
    bookingLink: (row.booking_link as string) || undefined,
    order: (row.display_order as number) ?? 0,
    squareTeamMemberId: (row.square_team_member_id as string) || undefined,
  };
}

function mapNavigationStaff(row: Row): PublicStaffData {
  const name = (row.name as string) || '';
  return {
    id: row.id as string,
    name,
    title: (row.title as string) || '',
    slug: (row.slug as string) || generateSlug(name),
    picture: (row.picture_url as string) || undefined,
    shortDescription: '',
    order: (row.display_order as number) ?? 0,
    squareTeamMemberId: (row.square_team_member_id as string) || undefined,
  };
}

function mapSocialLink(row: Row): PublicSocialMediaLink {
  return {
    id: row.id as string,
    name: (row.name as string) || '',
    platform: row.platform as PublicSocialMediaLink['platform'],
    url: (row.url as string) || '',
    isEnabled: (row.is_enabled as boolean) ?? false,
    displayOrder: (row.display_order as number) ?? 0,
  };
}

async function readCategories(): Promise<PublicCategoryData[]> {
  const supabase = createPublicClient();
  const { data, error } = await supabase
    .from('categories')
    .select('*')
    .eq('is_active', true)
    .order('display_order', { ascending: true });
  if (error) {
    console.error('Error reading categories:', error);
    return [];
  }
  return (data || []).map(mapCategory);
}

async function readServices(): Promise<PublicServiceData[]> {
  const supabase = createPublicClient();
  const { data, error } = await supabase
    .from('services')
    .select('*, service_staff(staff_id)')
    .eq('is_active', true)
    .order('display_order', { ascending: true });
  if (error) {
    console.error('Error reading services:', error);
    return [];
  }
  return (data || []).map(mapService);
}

async function readServiceSummaries(): Promise<PublicServiceData[]> {
  const supabase = createPublicClient();
  const { data, error } = await supabase
    .from('services')
    .select('*, service_staff(staff_id)')
    .eq('is_active', true)
    .order('display_order', { ascending: true });
  if (error) {
    console.error('Error reading service summaries:', error);
    return [];
  }
  return (data || []).map(mapServiceSummary);
}

async function readNavigationServices(): Promise<PublicServiceData[]> {
  const supabase = createPublicClient();
  const { data, error } = await supabase
    .from('services')
    .select('*')
    .eq('is_active', true)
    .order('display_order', { ascending: true });
  if (error) {
    console.error('Error reading navigation services:', error);
    return [];
  }
  return (data || []).map(mapNavigationService);
}

async function readStaff(): Promise<PublicStaffData[]> {
  const supabase = createPublicClient();
  const { data, error } = await supabase
    .from('staff')
    .select('*')
    .eq('is_active', true)
    .order('display_order', { ascending: true });
  if (error) {
    console.error('Error reading staff:', error);
    return [];
  }
  return (data || []).map(mapStaff);
}

async function readStaffSummaries(): Promise<PublicStaffData[]> {
  const supabase = createPublicClient();
  const { data, error } = await supabase
    .from('staff')
    .select('*')
    .eq('is_active', true)
    .order('display_order', { ascending: true });
  if (error) {
    console.error('Error reading staff summaries:', error);
    return [];
  }
  return (data || []).map(mapStaffSummary);
}

async function readNavigationStaff(): Promise<PublicStaffData[]> {
  const supabase = createPublicClient();
  const { data, error } = await supabase
    .from('staff')
    .select('*')
    .eq('is_active', true)
    .order('display_order', { ascending: true });
  if (error) {
    console.error('Error reading navigation staff:', error);
    return [];
  }
  return (data || []).map(mapNavigationStaff);
}

async function readSocialLinks(): Promise<PublicSocialMediaLink[]> {
  const supabase = createPublicClient();
  const { data, error } = await supabase
    .from('social_media')
    .select('*')
    .eq('is_enabled', true)
    .order('display_order', { ascending: true });
  if (error) {
    console.error('Error reading social links:', error);
    return [];
  }
  return (data || []).filter((row) => row.url).map(mapSocialLink);
}

async function readServiceBySlug(slug: string): Promise<PublicServiceData | null> {
  if (!slug) return null;
  const supabase = createPublicClient();
  const { data, error } = await supabase
    .from('services')
    .select('*, service_staff(staff_id)')
    .eq('slug', slug)
    .eq('is_active', true)
    .maybeSingle();
  if (error || !data) {
    if (error) console.error('Error reading service by slug:', error);
    return null;
  }
  return mapService(data);
}

async function readStaffBySlug(slug: string): Promise<PublicStaffData | null> {
  if (!slug) return null;
  const supabase = createPublicClient();
  const { data, error } = await supabase
    .from('staff')
    .select('*')
    .eq('slug', slug)
    .eq('is_active', true)
    .maybeSingle();
  if (error || !data) {
    if (error) console.error('Error reading staff by slug:', error);
    return null;
  }
  return mapStaff(data);
}

const getCachedCategories = unstable_cache(readCategories, ['public-categories'], {
  revalidate: 300,
});

const getCachedNavigationServices = unstable_cache(
  readNavigationServices,
  ['public-navigation-services'],
  { revalidate: 300 },
);

const getCachedNavigationStaff = unstable_cache(readNavigationStaff, ['public-navigation-staff-v2'], {
  revalidate: 300,
});

const getCachedSocialLinks = unstable_cache(readSocialLinks, ['public-social-links'], {
  revalidate: 300,
});

const getRequestServices = cache(readServices);
const getRequestServiceSummaries = cache(readServiceSummaries);
const getRequestStaff = cache(readStaff);
const getRequestStaffSummaries = cache(readStaffSummaries);
const getRequestServiceBySlug = cache(readServiceBySlug);
const getRequestStaffBySlug = cache(readStaffBySlug);

export async function getPublicCategories(): Promise<PublicCategoryData[]> {
  return getCachedCategories();
}

export async function getPublicServices(): Promise<PublicServiceData[]> {
  return getRequestServices();
}

export async function getPublicServiceSummaries(): Promise<PublicServiceData[]> {
  return getRequestServiceSummaries();
}

export async function getPublicStaff(): Promise<PublicStaffData[]> {
  return getRequestStaff();
}

export async function getPublicStaffSummaries(): Promise<PublicStaffData[]> {
  return getRequestStaffSummaries();
}

export async function getEnabledSocialLinks(): Promise<PublicSocialMediaLink[]> {
  return getCachedSocialLinks();
}

export async function getPublicNavigationData() {
  const [categories, services, staff] = await Promise.all([
    getPublicCategories(),
    getCachedNavigationServices(),
    getCachedNavigationStaff(),
  ]);

  return { categories, services, staff };
}

export async function getHomePageData() {
  const [categories, services, staff] = await Promise.all([
    getPublicCategories(),
    getPublicServiceSummaries(),
    getPublicStaffSummaries(),
  ]);

  return { categories, services, staff };
}

export async function getPublicFooterData() {
  const socialMediaLinks = await getEnabledSocialLinks();
  return { socialMediaLinks };
}

export async function getServiceBySlug(slug: string): Promise<PublicServiceData | null> {
  return getRequestServiceBySlug(slug);
}

export async function getStaffBySlug(slug: string): Promise<PublicStaffData | null> {
  return getRequestStaffBySlug(slug);
}

export async function getServicesByStaffId(staffId: string): Promise<PublicServiceData[]> {
  const services = await getPublicServiceSummaries();
  return services.filter((service) => service.isActive && service.practitioners?.includes(staffId));
}
