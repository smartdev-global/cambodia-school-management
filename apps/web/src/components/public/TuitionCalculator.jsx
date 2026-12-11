'use client';

import { useMemo, useState } from 'react';
import Link from 'next/link';
import { Calculator, Sparkles, GraduationCap, ArrowRight, CheckCircle2 } from 'lucide-react';
import { useLanguage } from '@/context/LanguageContext';

const TRACKS = [
  {
    slug: 'creative-coding',
    minAge: 6,
    maxAge: 9,
    en: 'Creative Coding',
    km: 'ការសរសេរកូដច្នៃប្រឌិត',
    descEn: 'Block programming, interactive storytelling, Scratch & Python fundamentals.',
    descKm: 'ការសរសេរកូដបែបប្លុក ការបង្កើតហ្គេម និងមូលដ្ឋានគ្រឹះ Python។',
    baseMonthly: 45,
  },
  {
    slug: 'robotics-automation',
    minAge: 10,
    maxAge: 12,
    en: 'Robotics & Automation',
    km: 'រ៉ូបូត និងស្វ័យប្រវត្តិកម្ម',
    descEn: 'Mechanical design, sensors, autonomous navigation & robotics competitions.',
    descKm: 'ការរចនាម៉ាស៊ីន ឧបករណ៍ចាប់សញ្ញា និងការប្រកួតប្រជែងរ៉ូបូត។',
    baseMonthly: 55,
  },
  {
    slug: 'smart-devices-iot',
    minAge: 13,
    maxAge: 15,
    en: 'Smart Devices & IoT',
    km: 'ឧបករណ៍ឆ្លាតវៃ និង IoT',
    descEn: 'Arduino, ESP32, cloud telemetry, smart home & environmental sensors.',
    descKm: 'Arduino, ESP32 និងប្រព័ន្ធស្វ័យប្រវត្តិកម្មឆ្លាតវៃ។',
    baseMonthly: 65,
  },
  {
    slug: 'ai-future-tech',
    minAge: 16,
    maxAge: 18,
    en: 'AI & Future Technologies',
    km: 'បញ្ញាសិប្បនិម្មិត AI និងបច្ចេកវិទ្យាអនាគត',
    descEn: 'Machine Learning, Computer Vision, prompt engineering & applied AI projects.',
    descKm: 'Machine Learning, Computer Vision និងគម្រោង AI អនុវត្តផ្ទាល់។',
    baseMonthly: 75,
  },
];

const SHIFT_MULTIPLIER = {
  full_day: { factor: 1.5, en: 'Full Day (Mon–Fri)', km: 'ពេញមួយថ្ងៃ (ច័ន្ទ-សុក្រ)' },
  morning: { factor: 1.0, en: 'Morning Session', km: 'វេនព្រឹក' },
  afternoon: { factor: 1.0, en: 'Afternoon Session', km: 'វេនរសៀល' },
  weekend: { factor: 0.85, en: 'Weekend STEM Lab', km: 'ចុងសប្តាហ៍ (STEM Lab)' },
};

export function TuitionCalculator() {
  const { lang } = useLanguage();
  const isKm = lang === 'km';

  const [age, setAge] = useState(11);
  const [shift, setShift] = useState('weekend');
  const [billing, setBilling] = useState('term'); // monthly | term | annual
  const [siblings, setSiblings] = useState(0);

  const recommended = useMemo(() => {
    return TRACKS.find((t) => age >= t.minAge && age <= t.maxAge) || TRACKS[0];
  }, [age]);

  const pricing = useMemo(() => {
    const monthlyRate = recommended.baseMonthly * (SHIFT_MULTIPLIER[shift]?.factor || 1);
    const months = billing === 'annual' ? 10 : billing === 'term' ? 3 : 1;
    const subtotal = monthlyRate * months;
    const annualDiscount = billing === 'annual' ? subtotal * 0.1 : 0;
    const siblingDiscount = siblings > 0 ? (subtotal - annualDiscount) * 0.1 : 0;
    const total = Math.max(0, Math.round(subtotal - annualDiscount - siblingDiscount));
    return {
      monthlyRate: Math.round(monthlyRate),
      months,
      subtotal: Math.round(subtotal),
      annualDiscount: Math.round(annualDiscount),
      siblingDiscount: Math.round(siblingDiscount),
      total,
    };
  }, [recommended, shift, billing, siblings]);

  const applyHref = `/apply?program=${encodeURIComponent(recommended.slug)}&shift=${encodeURIComponent(shift)}`;

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
      <div className="lg:col-span-7 bg-white rounded-3xl border border-slate-200 p-6 sm:p-8 shadow-sm space-y-6">
        <div className="flex items-center gap-2.5 text-[#0a2558]">
          <Calculator className="w-5 h-5 text-[#1d6ef5]" />
          <h2 className="text-lg font-extrabold">
            {isKm ? 'គណនាតម្លៃសិក្សា និងស្វែងរកកម្មវិធីសិក្សា' : 'Customize Student Plan'}
          </h2>
        </div>

        {/* Age Slider */}
        <div>
          <div className="flex items-center justify-between text-xs font-bold text-slate-700 mb-2">
            <span>{isKm ? 'អាយុសិស្ស (៦ - ១៨ ឆ្នាំ)' : 'Student Age (6 – 18 years)'}</span>
            <span className="px-2.5 py-0.5 rounded-full bg-blue-50 text-[#1d6ef5] font-extrabold">
              {age} {isKm ? 'ឆ្នាំ' : 'yrs'}
            </span>
          </div>
          <input
            type="range"
            min={6}
            max={18}
            value={age}
            onChange={(e) => setAge(Number(e.target.value))}
            className="w-full accent-[#1d6ef5]"
          />
          <div className="flex justify-between text-[10px] text-slate-400 mt-1">
            <span>6 yrs</span>
            <span>10 yrs</span>
            <span>14 yrs</span>
            <span>18 yrs</span>
          </div>
        </div>

        {/* Study Shift */}
        <div>
          <label className="block text-xs font-bold text-slate-700 mb-2">
            {isKm ? 'វេនសិក្សា' : 'Preferred Study Shift'}
          </label>
          <div className="grid grid-cols-2 gap-2.5">
            {Object.entries(SHIFT_MULTIPLIER).map(([key, meta]) => (
              <button
                key={key}
                type="button"
                onClick={() => setShift(key)}
                className={`p-3 rounded-2xl border text-left text-xs font-bold transition cursor-pointer ${
                  shift === key
                    ? 'border-[#1d6ef5] bg-blue-50/70 text-[#0a2558] ring-2 ring-[#1d6ef5]/20'
                    : 'border-slate-200 text-slate-600 hover:border-slate-300'
                }`}
              >
                {isKm ? meta.km : meta.en}
              </button>
            ))}
          </div>
        </div>

        {/* Billing & Sibling Discount */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-2">
              {isKm ? 'រយៈពេលបង់ប្រាក់' : 'Billing Cycle'}
            </label>
            <select
              value={billing}
              onChange={(e) => setBilling(e.target.value)}
              className="w-full rounded-xl border border-slate-200 px-3 py-2.5 text-xs font-bold bg-white"
            >
              <option value="monthly">{isKm ? 'ប្រចាំខែ (១ ខែ)' : 'Monthly (1 Month)'}</option>
              <option value="term">{isKm ? 'ប្រចាំវគ្គ (៣ ខែ)' : 'Per Term (3 Months)'}</option>
              <option value="annual">{isKm ? 'ប្រចាំឆ្នាំ (បញ្ចុះ 10%)' : 'Annual (10% Off)'}</option>
            </select>
          </div>
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-2">
              {isKm ? 'បងប្អូនរៀនជាមួយគ្នា' : 'Sibling Enrollment'}
            </label>
            <select
              value={siblings}
              onChange={(e) => setSiblings(Number(e.target.value))}
              className="w-full rounded-xl border border-slate-200 px-3 py-2.5 text-xs font-bold bg-white"
            >
              <option value={0}>{isKm ? 'សិស្ស ១ នាក់ (គ្មានបញ្ចុះ)' : 'Single Student (0%)'}</option>
              <option value={1}>{isKm ? 'មានបងប្អូនរៀនជាមួយ (បញ្ចុះ 10%)' : 'With Sibling (10% Off)'}</option>
            </select>
          </div>
        </div>
      </div>

      {/* Live Estimate Summary Card */}
      <div className="lg:col-span-5 rounded-3xl bg-gradient-to-br from-[#0a2558] via-[#154296] to-[#1d6ef5] text-white p-6 sm:p-8 shadow-xl space-y-5">
        <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/15 text-[#facc15] text-[11px] font-bold uppercase tracking-wider">
          <Sparkles className="w-3.5 h-3.5" />
          {isKm ? 'កម្មវិធីសិក្សាដែលណែនាំ' : 'Recommended STEM Track'}
        </div>

        <div>
          <h3 className="text-xl font-extrabold">{isKm ? recommended.km : recommended.en}</h3>
          <p className="text-xs text-blue-100 mt-1 leading-relaxed">
            {isKm ? recommended.descKm : recommended.descEn}
          </p>
        </div>

        <div className="rounded-2xl bg-white/10 border border-white/15 p-4 space-y-2 text-xs">
          <div className="flex justify-between text-blue-100">
            <span>{isKm ? 'តម្លៃមូលដ្ឋានប្រចាំខែ' : 'Estimated Monthly Rate'}</span>
            <span className="font-bold text-white">${pricing.monthlyRate} / mo</span>
          </div>
          <div className="flex justify-between text-blue-100">
            <span>{isKm ? `សរុប (${pricing.months} ខែ)` : `Subtotal (${pricing.months} mo)`}</span>
            <span className="font-bold text-white">${pricing.subtotal}</span>
          </div>
          {pricing.annualDiscount > 0 && (
            <div className="flex justify-between text-emerald-300 font-semibold">
              <span>{isKm ? 'បញ្ចុះតម្លៃប្រចាំឆ្នាំ (10%)' : 'Annual Discount (10%)'}</span>
              <span>-${pricing.annualDiscount}</span>
            </div>
          )}
          {pricing.siblingDiscount > 0 && (
            <div className="flex justify-between text-emerald-300 font-semibold">
              <span>{isKm ? 'បញ្ចុះតម្លៃបងប្អូន (10%)' : 'Sibling Discount (10%)'}</span>
              <span>-${pricing.siblingDiscount}</span>
            </div>
          )}
          <div className="pt-2 border-t border-white/15 flex items-baseline justify-between">
            <span className="font-bold">{isKm ? 'តម្លៃប៉ាន់ស្មានសរុប' : 'Estimated Total'}</span>
            <span className="text-3xl font-extrabold text-[#facc15]">${pricing.total}</span>
          </div>
        </div>

        <ul className="space-y-1.5 text-xs text-blue-100">
          <li className="flex items-center gap-2"><CheckCircle2 className="w-3.5 h-3.5 text-[#facc15] shrink-0" /> {isKm ? 'រួមបញ្ចូលឧបករណ៍ Lab និងកុំព្យូទ័រ' : 'Includes robotics kits & computer lab access'}</li>
          <li className="flex items-center gap-2"><CheckCircle2 className="w-3.5 h-3.5 text-[#facc15] shrink-0" /> {isKm ? 'វិញ្ញាបនបត្របញ្ចប់វគ្គសិក្សា' : 'Certificate & project showcase portfolio'}</li>
        </ul>

        <Link
          href={applyHref}
          className="w-full inline-flex items-center justify-center gap-2 px-5 py-3 rounded-full bg-[#facc15] hover:brightness-105 text-[#0a2558] text-xs font-extrabold shadow-md transition"
        >
          <GraduationCap className="w-4 h-4" />
          {isKm ? 'ដាក់ពាក្យតាមកម្មវិធីនេះ' : 'Apply with This Plan'}
          <ArrowRight className="w-4 h-4" />
        </Link>
      </div>
    </div>
  );
}
