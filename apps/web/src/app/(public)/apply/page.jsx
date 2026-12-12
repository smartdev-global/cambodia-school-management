import { EnrollmentWizard } from '@/components/public/EnrollmentWizard';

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
      <section className="bg-gradient-to-r from-[#0a2558] via-[#154296] to-[#1d6ef5] text-white py-12 lg:py-16">
        <div className="max-w-5xl mx-auto px-4 animate-fade-up">
          <span className="inline-block px-3 py-1 rounded-full bg-white/10 text-[#facc15] text-xs font-bold uppercase tracking-wider mb-3 border border-white/20">
            Online Admissions
          </span>
          <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight">
            Student Enrollment &amp; Application Portal
          </h1>
          <p className="text-slate-200 text-base mt-3 max-w-2xl leading-relaxed">
            Complete our 4-step bilingual enrollment wizard to apply for upcoming classes, or enter your reference code to track your application progress.
          </p>
        </div>
      </section>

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
