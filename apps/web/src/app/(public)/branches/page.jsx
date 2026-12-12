import { BranchesClient } from '@/components/public/BranchesClient';
import { getApiBase } from '@/lib/api';

export const metadata = {
  title: 'Our Campuses & School Branches',
  description: 'Explore our school campuses across Cambodia with contact information, Google Maps directions, and direct online enrollment.',
};

async function fetchPublicBranches() {
  try {
    const res = await fetch(`${getApiBase()}/public/branches`, {
      next: { revalidate: 60 },
    });
    if (!res.ok) return [];
    const json = await res.json();
    return Array.isArray(json?.data) ? json.data : [];
  } catch {
    return [];
  }
}

export default async function PublicBranchesPage() {
  const branches = await fetchPublicBranches();

  return (
    <div>
      <section className="bg-gradient-to-r from-[#0a2558] via-[#154296] to-[#1d6ef5] text-white py-12 lg:py-16">
        <div className="max-w-6xl mx-auto px-4 animate-fade-up">
          <span className="inline-block px-3 py-1 rounded-full bg-white/10 text-[#facc15] text-xs font-bold uppercase tracking-wider mb-3 border border-white/20">
            Our Campuses
          </span>
          <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight">
            School Branches &amp; Locations
          </h1>
          <p className="text-slate-200 text-base mt-3 max-w-2xl leading-relaxed">
            Find the campus nearest to your family, view contact details and Google Maps directions, or apply online directly at your preferred branch.
          </p>
        </div>
      </section>

      <div className="max-w-6xl mx-auto px-4 -mt-6 relative z-10 pb-16">
        <BranchesClient branches={branches} />
      </div>
    </div>
  );
}
