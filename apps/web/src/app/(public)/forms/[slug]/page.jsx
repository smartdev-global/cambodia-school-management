import { notFound } from 'next/navigation';
import { fetchPublicApi } from '@/lib/api';
import { InquiryForm } from '@/components/public/InquiryForm';

export const dynamic = 'force-dynamic';

export async function generateMetadata({ params }) {
  const { slug } = await params;
  const res = await fetchPublicApi(`/forms/${slug}`, { tags: ['cms', 'forms'] });
  const form = res?.data;
  if (!form) return { title: 'Form Not Found' };
  return {
    title: form.title?.en || form.title?.km || 'Dynamic Form',
    description: form.description?.en || form.description?.km || '',
  };
}

export default async function DynamicFormPublicPage({ params }) {
  const { slug } = await params;
  const res = await fetchPublicApi(`/forms/${slug}`, { tags: ['cms', 'forms'], revalidate: 30 });
  if (!res?.data) notFound();
  const form = res.data;

  return (
    <div>
      <section className="bg-gradient-to-r from-[#0a2558] via-[#154296] to-[#1d6ef5] text-white py-12 lg:py-16">
        <div className="max-w-4xl mx-auto px-4 animate-fade-up">
          <span className="inline-block px-3 py-1 rounded-full bg-white/10 text-[#facc15] text-xs font-bold uppercase tracking-wider mb-3 border border-white/20">
            Online Form
          </span>
          <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight">
            {form.title?.en || form.title?.km}
          </h1>
          {(form.description?.en || form.description?.km) && (
            <p className="text-slate-200 text-base mt-3 max-w-2xl leading-relaxed">
              {form.description?.en || form.description?.km}
            </p>
          )}
        </div>
      </section>

      <div className="max-w-4xl mx-auto px-4 -mt-6 relative z-10 pb-12">
        <InquiryForm formSlug={form.slug} type={form.inquiryType || 'custom'} initialSchema={form} />
      </div>
    </div>
  );
}
