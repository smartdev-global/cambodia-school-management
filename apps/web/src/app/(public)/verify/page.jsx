import { VerifyCertificateClient } from '@/components/public/VerifyCertificateClient';
import { PublicPageHero } from '@/components/public/PublicPageHero';

export const metadata = {
  title: 'Verify Certificate',
  description: 'Verify the authenticity of any official school certificate using its Certificate ID or Verification Code.',
};

export default async function VerifyCertificatePage({ searchParams }) {
  const sp = await searchParams;
  const initialCode = typeof sp?.code === 'string' ? sp.code : '';

  return (
    <div>
      <PublicPageHero
        maxWidth="max-w-4xl"
        align="center"
        badge={{ en: 'Certificate Verification', km: 'ផ្ទៀងផ្ទាត់វិញ្ញាបនបត្រ' }}
        title={{ en: 'Verify Official School Certificates', km: 'ផ្ទៀងផ្ទាត់វិញ្ញាបនបត្រផ្លូវការរបស់សាលា' }}
        subtitle={{
          en: 'Parents, schools, and employers can instantly confirm whether a certificate issued by our academy is genuine.',
          km: 'មាតាបិតា សាលារៀន និងស្ថាប័ននានាអាចផ្ទៀងផ្ទាត់ភាពត្រឹមត្រូវនៃវិញ្ញាបនបត្រដែលចេញដោយសាលារបស់យើងភ្លាមៗ។',
        }}
      />

      <div className="max-w-4xl mx-auto px-4 -mt-6 relative z-10 pb-16">
        <VerifyCertificateClient initialCode={initialCode} />
      </div>
    </div>
  );
}
