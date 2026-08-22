import { NextRequest, NextResponse } from 'next/server';
import { getPublicStaff } from '@/lib/publicSiteData';
import { getSquareClient, serializeSquareData } from '@/lib/square';

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const itemId = searchParams.get('itemId');

    if (!itemId) {
      return NextResponse.json(
        { error: 'itemId query parameter is required' },
        { status: 400 },
      );
    }

    const client = getSquareClient();
    let catalogItem: Record<string, unknown> | null = null;

    const searchResponse = await client.catalog.search({
      objectTypes: ['ITEM'],
      limit: 100,
    });

    if (searchResponse.objects) {
      for (const object of searchResponse.objects) {
        if (object.id === itemId) {
          catalogItem = serializeSquareData(object) as Record<string, unknown>;
          break;
        }
      }
    }

    if (!catalogItem) {
      return NextResponse.json(
        { error: 'Catalog item not found', itemId },
        { status: 404 },
      );
    }

    const itemData = catalogItem.itemData as Record<string, unknown> | undefined;
    const variations = (itemData?.variations as Array<Record<string, unknown>>) || [];
    const cmsStaff = await getPublicStaff();
    const cmsStaffBySquareId = new Map(
      cmsStaff
        .filter((member) => member.squareTeamMemberId)
        .map((member) => [member.squareTeamMemberId as string, member]),
    );

    const variationStaff: Record<string, string[]> = {};
    const allTeamMemberIds = new Set<string>();

    for (const variation of variations) {
      const variationData = variation.itemVariationData as Record<string, unknown> | undefined;
      const teamMemberIds = (variationData?.teamMemberIds as string[]) || [];
      const variationId = variation.id as string;

      variationStaff[variationId] = teamMemberIds;
      teamMemberIds.forEach((id) => allTeamMemberIds.add(id));
    }

    let allMembers: Array<Record<string, unknown>> = [];
    try {
      const teamResponse = await client.teamMembers.search({
        query: { filter: { status: 'ACTIVE' } },
      });
      allMembers = serializeSquareData(teamResponse.teamMembers || []) as Array<Record<string, unknown>>;
    } catch (teamError) {
      console.error('Error fetching team members:', teamError);
    }

    const memberMap = new Map<string, Record<string, unknown>>();
    for (const member of allMembers) {
      memberMap.set(member.id as string, member);
    }

    if (allTeamMemberIds.size === 0) {
      try {
        const profilesResponse = await client.bookings.teamMemberProfiles.list({});
        const profiles = serializeSquareData(profilesResponse.data || []) as Array<Record<string, unknown>>;

        for (const profile of profiles) {
          if (profile.isBookable) {
            allTeamMemberIds.add(profile.teamMemberId as string);
          }
        }
      } catch (profileError) {
        console.error('Error fetching booking profiles:', profileError);
      }
    }

    const formatMember = (memberId: string) => {
      const member = memberMap.get(memberId);
      const cmsMatch = cmsStaffBySquareId.get(memberId);

      if (!member) {
        return {
          id: memberId,
          displayName: cmsMatch?.name || memberId,
          jobTitle: cmsMatch?.title || '',
          profileImageUrl: cmsMatch?.picture || null,
          isBookable: true,
        };
      }

      const wageSetting = member.wageSetting as Record<string, unknown> | undefined;
      const jobAssignments = (wageSetting?.jobAssignments as Array<Record<string, unknown>>) || [];
      const jobTitle = (jobAssignments[0]?.jobTitle as string) || '';
      const displayName = `${member.givenName || ''} ${member.familyName || ''}`.trim();

      return {
        id: memberId,
        displayName: cmsMatch?.name || displayName,
        jobTitle: cmsMatch?.title || jobTitle,
        profileImageUrl: cmsMatch?.picture || ((member.profileImageUrl as string) || null),
        isBookable: true,
      };
    };

    const variationsWithStaff = variations.map((variation) => {
      const variationData = variation.itemVariationData as Record<string, unknown> | undefined;
      const priceMoney = variationData?.priceMoney as Record<string, unknown> | undefined;
      const teamIds = variationStaff[variation.id as string] || [];
      const teamMembers = teamIds.length > 0
        ? teamIds.map((id) => formatMember(id))
        : Array.from(allTeamMemberIds).map((id) => formatMember(id));

      return {
        variationId: variation.id as string,
        variationName: (variationData?.name as string) || 'Standard',
        durationMinutes: variationData?.serviceDuration ? Number(variationData.serviceDuration) / 60000 : null,
        priceCents: priceMoney?.amount ? Number(priceMoney.amount) : null,
        currency: (priceMoney?.currency as string) || 'CAD',
        teamMemberIds: teamIds,
        teamMembers,
      };
    });

    const uniqueStaffIds = new Set<string>();
    variationsWithStaff.forEach((variation) =>
      variation.teamMembers.forEach((member) => uniqueStaffIds.add(member.id)),
    );

    return NextResponse.json({
      itemId,
      itemName: (itemData?.name as string) || '',
      staff: Array.from(uniqueStaffIds).map((id) => formatMember(id)),
      variations: variationsWithStaff,
    });
  } catch (error) {
    console.error('Error fetching service staff:', error);
    return NextResponse.json(
      { error: 'Failed to fetch service staff' },
      { status: 500 },
    );
  }
}
