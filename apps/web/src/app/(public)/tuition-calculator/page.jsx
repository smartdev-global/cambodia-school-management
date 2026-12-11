import { TuitionCalculator } from '@/components/public/TuitionCalculator';

export const metadata = {
  title: 'Tuition Fee & STEM Program Calculator',
  description: 'Find the recommended STEM, Coding, Robotics, or AI program by student age and estimate tuition fees.',
};

export default function TuitionCalculatorPage() {
  return (
    <div>
      <section className="bg-gradient-to-r from-[#0a2558] via-[#154296] to-[#1d6ef5] text-white py-12 lg:py-16">
        <div className="max-w-5xl mx-auto px-4 animate-fade-up">
          <span className="inline-block px-3 py-1 rounded-full bg-white/10 text-[#facc15] text-xs font-bold uppercase tracking-wider mb-3 border border-white/20">
            Tuition &amp; Programs
          </span>
          <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight">
            Tuition Fee &amp; STEM Program Finder
          </h1>
          <p className="text-slate-200 text-base mt-3 max-w-2xl leading-relaxed">
            Select your child&apos;s age, preferred study shift, and billing cycle to see the recommended STEM track and estimated tuition.
          </p>
        </div>
      </section>

      <div className="max-w-5xl mx-auto px-4 -mt-6 relative z-10 pb-14">
        <TuitionCalculator />
      </div>
    </div>
  );
}
