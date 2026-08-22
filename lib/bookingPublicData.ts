import 'server-only';

import { unstable_cache } from 'next/cache';
import { createPublicClient } from '@/lib/supabase/public';
import { getSquareClient } from '@/lib/square';

export interface BookingServiceVariation {
  variationId: string;
  variationName: string;
  version: string;
  durationMinutes: number | null;
  priceCents: number | null;
  currency: string;
}

export interface SquareStaffMember {
  id: string;
  displayName: string;
  jobTitle: string;
  profileImageUrl: string | null;
  isBookable: boolean;
}

export interface BookingService {
  id: string;
  name: string;
  slug: string;
  shortDescription: string;
  categoryId: string;
  categoryName: string;
  squareItemId: string;
  variations: BookingServiceVariation[];
  practitioners: SquareStaffMember[];
  displayOrder: number;
}

export interface ServiceCategory {
  categoryId: string;
  categoryName: string;
  services: BookingService[];
}

interface BookingCategoryRecord {
  id: string;
  name: string;
  displayOrder: number;
}

interface BookingStaffRecord {
  cmsId: string;
  squareTeamMemberId: string;
  displayName: string;
  jobTitle: string;
  profileImageUrl: string | null;
}

async function readBookingCategories(): Promise<BookingCategoryRecord[]> {
  const supabase = createPublicClient();
  const { data, error } = await supabase
    .from('categories')
    .select('id, name, display_order')
    .eq('is_active', true)
    .order('display_order', { ascending: true });

  if (error) {
    console.error('Error reading booking categories:', error);
    return [];
  }

  return (data || []).map((row) => ({
    id: row.id as string,
    name: (row.name as string) || '',
    displayOrder: (row.display_order as number) || 0,
  }));
}

async function readBookingStaff(): Promise<BookingStaffRecord[]> {
  const supabase = createPublicClient();
  const { data, error } = await supabase
    .from('staff')
    .select('id, name, title, picture_url, square_team_member_id')
    .eq('is_active', true)
    .not('square_team_member_id', 'is', null);

  if (error) {
    console.error('Error reading booking staff:', error);
    return [];
  }

  return (data || [])
    .filter((row) => row.square_team_member_id)
    .map((row) => ({
      cmsId: row.id as string,
      squareTeamMemberId: row.square_team_member_id as string,
      displayName: (row.name as string) || '',
      jobTitle: (row.title as string) || '',
      profileImageUrl: (row.picture_url as string) || null,
    }))
    .sort((a, b) => a.displayName.localeCompare(b.displayName));
}

async function readBookingServices(): Promise<ServiceCategory[]> {
  const supabase = createPublicClient();
  const [categoryRecords, staffRecords, servicesResult] = await Promise.all([
    readBookingCategories(),
    readBookingStaff(),
    supabase
      .from('services')
      .select('id, name, slug, short_description, category_id, square_item_id, square_item_name, square_variations, display_order, service_staff(staff_id)')
      .eq('is_active', true)
      .not('square_item_id', 'is', null)
      .order('display_order', { ascending: true }),
  ]);

  if (servicesResult.error) {
    console.error('Error reading booking services:', servicesResult.error);
    return [];
  }

  const categories = new Map(
    categoryRecords.map((category) => [category.id, { name: category.name, displayOrder: category.displayOrder }]),
  );
  const staffByCmsId = new Map(
    staffRecords.map((member) => [
      member.cmsId,
      {
        id: member.squareTeamMemberId,
        displayName: member.displayName,
        jobTitle: member.jobTitle,
        profileImageUrl: member.profileImageUrl,
        isBookable: true,
      } satisfies SquareStaffMember,
    ]),
  );

  const services: BookingService[] = (servicesResult.data || [])
    .map((row) => {
      const staffIds = ((row.service_staff as { staff_id: string }[] | undefined) || []).map((s) => s.staff_id);
      const practitioners = staffIds
        .map((staffId) => staffByCmsId.get(staffId))
        .filter(Boolean) as SquareStaffMember[];

      const category = categories.get(row.category_id as string);

      return {
        id: row.id as string,
        name: (row.name as string) || '',
        slug: (row.slug as string) || '',
        shortDescription: (row.short_description as string) || '',
        categoryId: (row.category_id as string) || '',
        categoryName: category?.name || 'Other',
        squareItemId: row.square_item_id as string,
        variations: ((row.square_variations as BookingServiceVariation[]) || []).map((variation) => ({
          variationId: variation.variationId,
          variationName: variation.variationName,
          version: variation.version,
          durationMinutes: variation.durationMinutes,
          priceCents: variation.priceCents,
          currency: variation.currency,
        })),
        practitioners,
        displayOrder: (row.display_order as number) || 0,
      } satisfies BookingService;
    })
    .sort((a, b) => a.displayOrder - b.displayOrder);

  const grouped = new Map<string, { categoryName: string; categoryOrder: number; services: BookingService[] }>();

  for (const service of services) {
    const categoryId = service.categoryId || 'other';
    if (!grouped.has(categoryId)) {
      const category = categories.get(categoryId);
      grouped.set(categoryId, {
        categoryName: category?.name || 'Other',
        categoryOrder: category?.displayOrder || 999,
        services: [],
      });
    }

    grouped.get(categoryId)?.services.push(service);
  }

  return Array.from(grouped.entries())
    .sort(([, left], [, right]) => left.categoryOrder - right.categoryOrder)
    .map(([categoryId, data]) => ({
      categoryId,
      categoryName: data.categoryName,
      services: data.services,
    }));
}

async function readSquareLocationId(): Promise<string | null> {
  const client = getSquareClient();
  const response = await client.locations.list();
  return response.locations?.[0]?.id ?? null;
}

const getCachedBookingServices = unstable_cache(readBookingServices, ['booking-service-categories'], {
  revalidate: 300,
});

const getCachedSquareLocationId = unstable_cache(readSquareLocationId, ['square-location-id'], {
  revalidate: 300,
});

export async function getBookingServiceCategories(): Promise<ServiceCategory[]> {
  return getCachedBookingServices();
}

export async function getBookingLocationId(): Promise<string | null> {
  return getCachedSquareLocationId();
}
