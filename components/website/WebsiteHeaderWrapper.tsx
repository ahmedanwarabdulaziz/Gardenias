'use client';

import WebsiteHeader from './WebsiteHeader';
import { PublicCategoryData, PublicServiceData, PublicStaffData } from '@/lib/publicSiteData';

interface WebsiteHeaderWrapperProps {
  initialCategories: PublicCategoryData[];
  initialServices: PublicServiceData[];
  initialStaff: PublicStaffData[];
}

export default function WebsiteHeaderWrapper({
  initialCategories,
  initialServices,
  initialStaff,
}: WebsiteHeaderWrapperProps) {
  return (
    <WebsiteHeader 
      initialCategories={initialCategories}
      initialServices={initialServices}
      initialStaff={initialStaff}
    />
  );
}

