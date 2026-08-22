'use client';

import ServicesSection from '@/components/website/ServicesSection';
import StaffSectionWrapper from '@/components/website/StaffSectionWrapper';
import { PublicCategoryData, PublicServiceData, PublicStaffData } from '@/lib/publicSiteData';

interface HomePageContentProps {
  initialCategories: PublicCategoryData[];
  initialServices: PublicServiceData[];
  initialStaff: PublicStaffData[];
}

export default function HomePageContent({ 
  initialCategories, 
  initialServices, 
  initialStaff 
}: HomePageContentProps) {
  return (
    <>
      {/* Services Section */}
      <ServicesSection 
        initialCategories={initialCategories} 
        initialServices={initialServices} 
      />
      
      {/* Staff Section */}
      <StaffSectionWrapper initialStaff={initialStaff} />
    </>
  );
}

