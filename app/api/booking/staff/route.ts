import { NextResponse } from 'next/server';
import { createPublicClient } from '@/lib/supabase/public';

/**
 * GET /api/booking/staff
 * Fetches all active staff from Supabase.
 * Used by the booking flow to display staff with their real name, title, and picture.
 */
export async function GET() {
  try {
    const supabase = createPublicClient();
    const { data, error } = await supabase
      .from('staff')
      .select('id, name, title, picture_url, short_description, square_team_member_id, display_order')
      .eq('is_active', true)
      .order('display_order', { ascending: true });

    if (error) throw error;

    const staff = (data || [])
      .filter((row) => row.name)
      .map((row) => ({
        id: row.id,
        name: row.name,
        title: row.title || '',
        picture: row.picture_url || null,
        shortDescription: row.short_description || '',
        squareTeamMemberId: row.square_team_member_id || null,
        isActive: true,
        order: row.display_order ?? 99,
      }));

    return NextResponse.json({ staff });
  } catch (error) {
    console.error('Failed to fetch staff:', error);
    return NextResponse.json({ error: 'Failed to fetch staff' }, { status: 500 });
  }
}
