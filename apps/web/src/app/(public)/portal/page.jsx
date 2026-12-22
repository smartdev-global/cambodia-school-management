import { ParentPortalClient } from '@/components/public/ParentPortalClient';
import { PublicPageHero } from '@/components/public/PublicPageHero';

export const metadata = {
  title: 'Parent & Student Portal',
  description: 'Check student timetable, attendance, exam grades, tuition invoices, issued certificates, and submit leave requests online.',
};

export default function ParentPortalPage() {
  return (
    <div>
      <PublicPageHero
        maxWidth="max-w-6xl"
        badge={{ en: 'Parent & Student Portal', km: 'ប្រព័ន្ធមាតាបិតា និងសិស្ស' }}
        title={{ en: 'Student Progress & Parent Self-Service', km: 'តាមដានការសិក្សា និងវត្តមានសិស្ស' }}
        subtitle={{
          en: 'View weekly class timetables, attendance records, exam grades, tuition invoices, certificates, and submit leave requests anytime.',
          km: 'ពិនិត្យកាលវិភាគសិក្សា វត្តមាន ពិន្ទុប្រឡង វិក្កយបត្រ វិញ្ញាបនបត្រ និងដាក់សំណើសុំច្បាប់ឈប់សម្រាកតាមអនឡាញ។',
        }}
      />

      <div className="max-w-6xl mx-auto px-4 -mt-6 relative z-10 pb-16">
        <ParentPortalClient />
      </div>
    </div>
  );
}
