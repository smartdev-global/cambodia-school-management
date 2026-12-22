import { BranchesClient } from '@/components/public/BranchesClient';
import { PublicPageHero } from '@/components/public/PublicPageHero';
import { fetchPublicApi } from '@/lib/api';

export const dynamic = 'force-dynamic';

export const metadata = {
  title: 'Our Campuses & School Branches',
  description: 'Explore our school campuses across Cambodia with contact information, Google Maps directions, and direct online enrollment.',
};

async function fetchPublicBranches() {
  const json = await fetchPublicApi('/branches', { tags: ['cms', 'branches'], revalidate: 0 });
  return Array.isArray(json?.data) ? json.data : [];
}

export default async function PublicBranchesPage() {
  const branches = await fetchPublicBranches();

  return (
    <div>
      <PublicPageHero
        maxWidth="max-w-6xl"
        badge={{ en: 'Our Campuses', km: 'សាខាសាលា' }}
        title={{ en: 'School Branches & Locations', km: 'សាខាសាលា និងទីតាំងសិក្សា' }}
        subtitle={{
          en: 'Find the campus nearest to your family, view contact details and Google Maps directions, or apply online directly at your preferred branch.',
          km: 'ស្វែងរកសាខាសាលាដែលនៅជិតគ្រួសារអ្នក មើលព័ត៌មានទំនាក់ទំនង ផែនទី Google Maps ឬដាក់ពាក្យចុះឈ្មោះតាមអនឡាញដោយផ្ទាល់។',
        }}
      />

      <div className="max-w-6xl mx-auto px-4 -mt-6 relative z-10 pb-16">
        <BranchesClient branches={branches} />
      </div>
    </div>
  );
}
