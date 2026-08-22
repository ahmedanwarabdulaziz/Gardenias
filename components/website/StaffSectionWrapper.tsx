'use client';

import StaffSectionInteractive from '@/components/website/StaffSectionInteractive';
import { PublicStaffData } from '@/lib/publicSiteData';

interface StaffSectionWrapperProps {
  initialStaff: PublicStaffData[];
}

export default function StaffSectionWrapper({ initialStaff }: StaffSectionWrapperProps) {
  return <StaffSectionInteractive initialStaff={initialStaff} />;
}
