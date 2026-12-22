import { TuitionCalculator } from '@/components/public/TuitionCalculator';
import { PublicPageHero } from '@/components/public/PublicPageHero';

export const metadata = {
  title: 'Tuition Fee & STEM Program Calculator',
  description: 'Find the recommended STEM, Coding, Robotics, or AI program by student age and estimate tuition fees.',
};

export default function TuitionCalculatorPage() {
  return (
    <div>
      <PublicPageHero
        maxWidth="max-w-5xl"
        badge={{ en: 'Tuition & Programs', km: 'តម្លៃសិក្សា និងកម្មវិធី' }}
        title={{ en: 'Tuition Fee & STEM Program Finder', km: 'គណនាតម្លៃសិក្សា និងជ្រើសរើសកម្មវិធី STEM' }}
        subtitle={{
          en: "Select your child's age, preferred study shift, and billing cycle to see the recommended STEM track and estimated tuition.",
          km: 'ជ្រើសរើសអាយុសិស្ស វេនសិក្សា និងវដ្តបង់ប្រាក់ ដើម្បីមើលកម្មវិធីសិក្សា STEM ដែលសមស្រប និងតម្លៃសិក្សាប៉ាន់ស្មាន។',
        }}
      />

      <div className="max-w-5xl mx-auto px-4 -mt-6 relative z-10 pb-14">
        <TuitionCalculator />
      </div>
    </div>
  );
}
