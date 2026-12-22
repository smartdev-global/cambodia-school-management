import { EnrollmentWizard } from '@/components/public/EnrollmentWizard';
import { PublicPageHero } from '@/components/public/PublicPageHero';

export const metadata = {
  title: 'Online Student Enrollment & Application Status',
  description: 'Apply online for STEM, Robotics, AI, and School Programs or track your admission application status.',
};

export default async function ApplyOnlinePage({ searchParams }) {
  const sp = await searchParams;
  const initialProgram = typeof sp?.program === 'string' ? sp.program : '';
  const initialShift = typeof sp?.shift === 'string' ? sp.shift : '';
  const initialBranch = typeof sp?.branch === 'string' ? sp.branch : '';

  return (
    <div>
      <PublicPageHero
        maxWidth="max-w-5xl"
        badge={{ en: 'Online Admissions', km: 'ការចុះឈ្មោះតាមអនឡាញ' }}
        title={{ en: 'Student Enrollment & Application Portal', km: 'ចុះឈ្មោះសិស្ស និងតាមដានពាក្យស្នើសុំ' }}
        subtitle={{
          en: 'Complete our 4-step bilingual enrollment wizard to apply for upcoming classes, or enter your reference code to track your application progress.',
          km: 'បំពេញទម្រង់ចុះឈ្មោះសិស្ស ៤ ជំហាន ដើម្បីដាក់ពាក្យចូលរៀន ឬបញ្ចូលលេខកូដយោង ដើម្បីតាមដានស្ថានភាពពាក្យស្នើសុំ។',
        }}
      />

      <div className="max-w-5xl mx-auto px-4 -mt-6 relative z-10 pb-14">
        <EnrollmentWizard
          initialProgram={initialProgram}
          initialShift={initialShift}
          initialBranch={initialBranch}
        />
      </div>
    </div>
  );
}
