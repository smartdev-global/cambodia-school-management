import { VerifyCertificateClient } from '@/components/public/VerifyCertificateClient';

export const metadata = {
  title: 'Verify Certificate',
  description: 'Verify the authenticity of any official school certificate using its Certificate ID or Verification Code.',
};

export default async function VerifyCertificatePage({ searchParams }) {
  const sp = await searchParams;
  const initialCode = typeof sp?.code === 'string' ? sp.code : '';

  return (
    <div>
      <section className="bg-gradient-to-r from-[#0a2558] via-[#154296] to-[#1d6ef5] text-white py-12 lg:py-16">
        <div className="max-w-4xl mx-auto px-4 animate-fade-up text-center">
          <span className="inline-block px-3 py-1 rounded-full bg-white/10 text-[#facc15] text-xs font-bold uppercase tracking-wider mb-3 border border-white/20">
            Certificate Verification
          </span>
          <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight">
            Verify Official School Certificates
          </h1>
          <p className="text-slate-200 text-base mt-3 max-w-2xl mx-auto leading-relaxed">
            Parents, schools, and employers can instantly confirm whether a certificate issued by our academy is genuine.
          </p>
        </div>
      </section>

      <div className="max-w-4xl mx-auto px-4 -mt-6 relative z-10 pb-16">
        <VerifyCertificateClient initialCode={initialCode} />
      </div>
    </div>
  );
}
