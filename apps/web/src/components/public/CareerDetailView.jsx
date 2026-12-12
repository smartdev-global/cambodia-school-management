'use client';

import { useState } from 'react';
import Link from 'next/link';
import {
  ArrowLeft,
  MapPin,
  Clock,
  Calendar,
  Users,
  Upload,
  CheckCircle2,
  FileText,
  Sparkles,
  X,
} from 'lucide-react';
import { useLanguage } from '@/context/LanguageContext';
import { useToast } from '@/context/ToastContext';
import { t, getApiBase, stripDangerousHtml, resolveMediaUrl } from '@/lib/api';
import { formatDate } from '@/lib/format';
import { isValidEmail, isValidPhone } from '@/lib/validators';
import { ContentBlocksView } from './ContentBlocksView';

export function CareerDetailView({ job }) {
  const { lang } = useLanguage();
  const { toast } = useToast();

  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [specialization, setSpecialization] = useState('');
  const [yearsOfExperience, setYearsOfExperience] = useState('1');
  const [skillsText, setSkillsText] = useState('');
  const [portfolioUrl, setPortfolioUrl] = useState('');
  const [attachments, setAttachments] = useState([]);
  const [coverLetter, setCoverLetter] = useState('');
  const [uploadingCv, setUploadingCv] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [showErrors, setShowErrors] = useState(false);
  const [submittedApp, setSubmittedApp] = useState(null);

  const fullNameInvalid = showErrors && !fullName.trim();
  const emailInvalid = showErrors && !isValidEmail(email);
  const phoneInvalid = showErrors && !isValidPhone(phone);

  const handleCvUpload = async (e) => {
    const files = Array.from(e.target.files || []);
    if (files.length === 0) return;
    setUploadingCv(true);
    try {
      const uploaded = [];
      for (const file of files) {
        const formData = new FormData();
        formData.append('file', file);
        const res = await fetch(`${getApiBase()}/public/careers/upload-cv`, {
          method: 'POST',
          body: formData,
        });
        const json = await res.json();
        if (!res.ok || !json?.data?.url) {
          throw new Error(json?.message || `Failed to upload ${file.name}`);
        }
        uploaded.push({
          url: json.data.url,
          name: json.data.originalName || file.name,
        });
      }
      setAttachments((prev) => [...prev, ...uploaded]);
      toast.success(
        lang === 'km'
          ? `បានបញ្ចូលឯកសារចំនួន ${uploaded.length} ជោគជ័យ`
          : `Uploaded ${uploaded.length} file(s) successfully`
      );
    } catch (err) {
      toast.error(err.message || 'Failed to upload file');
    } finally {
      setUploadingCv(false);
      e.target.value = '';
    }
  };

  const removeAttachment = (idx) => {
    setAttachments((prev) => prev.filter((_, i) => i !== idx));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setShowErrors(true);
    if (!fullName.trim() || !isValidEmail(email) || !isValidPhone(phone)) {
      toast.error(
        lang === 'km'
          ? 'សូមបំពេញឈ្មោះ អ៊ីមែល និងលេខទូរស័ព្ទឱ្យបានត្រឹមត្រូវ'
          : 'Please enter a valid full name, email, and phone number.'
      );
      return;
    }

    setSubmitting(true);
    try {
      const skills = skillsText
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean);

      const res = await fetch(`${getApiBase()}/public/careers/${job.slug}/apply`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          fullName: fullName.trim(),
          email: email.trim(),
          phone: phone.trim(),
          specialization: specialization.trim(),
          yearsOfExperience: Number(yearsOfExperience || 0),
          skills,
          portfolioUrl: portfolioUrl.trim(),
          resumeUrl: attachments[0]?.url || '',
          attachments,
          coverLetter: coverLetter.trim(),
        }),
      });
      const json = await res.json();
      if (!res.ok || !json?.data) {
        throw new Error(json?.message || 'Failed to submit application');
      }
      setSubmittedApp(json.data);
      toast.success(lang === 'km' ? 'បានដាក់ពាក្យសុំការងារជោគជ័យ!' : 'Application submitted!');
    } catch (err) {
      toast.error(err.message || 'Submission failed');
    } finally {
      setSubmitting(false);
    }
  };

  const heroBgUrl = job.coverImage ? resolveMediaUrl(job.coverImage) : '';

  return (
    <div className="bg-slate-50 min-h-screen">
      <section
        style={
          heroBgUrl
            ? {
                backgroundImage: `linear-gradient(120deg, rgba(10, 37, 88, 0.86) 0%, rgba(21, 66, 150, 0.76) 100%), url("${heroBgUrl}")`,
                backgroundSize: 'cover',
                backgroundPosition: 'center',
              }
            : {
                background: 'linear-gradient(90deg, var(--brand-primary, #0a2558) 0%, var(--brand-secondary, #1d6ef5) 100%)',
              }
        }
        className="text-white py-14"
      >
        <div className="max-w-7xl mx-auto px-4 space-y-4">
          <Link href="/careers" className="inline-flex items-center gap-1.5 text-xs font-semibold text-blue-100 hover:text-white">
            <ArrowLeft className="w-3.5 h-3.5" />
            {lang === 'km' ? 'ត្រឡប់ទៅបញ្ជីការងារ' : 'Back to Careers'}
          </Link>

          <div className="flex flex-wrap items-center gap-2">
            {job.isFeatured && (
              <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[#facc15] text-[#0a2558] text-xs font-bold">
                <Sparkles className="w-3 h-3" /> {lang === 'km' ? 'មុខតំណែងសំខាន់' : 'Featured Role'}
              </span>
            )}
            <span className="px-2.5 py-1 rounded-full bg-white/15 text-xs font-semibold">
              {job.experienceLevel?.toUpperCase() || 'MID'}
            </span>
          </div>

          <h1 className="text-2xl sm:text-4xl font-extrabold tracking-tight">{t(job.title, lang)}</h1>

          <div className="flex flex-wrap items-center gap-4 text-xs sm:text-sm text-blue-100">
            {t(job.location, lang) && (
              <span className="inline-flex items-center gap-1.5">
                <MapPin className="w-4 h-4 text-[#facc15]" /> {t(job.location, lang)}
              </span>
            )}
            <span className="inline-flex items-center gap-1.5">
              <Clock className="w-4 h-4 text-[#facc15]" /> {job.employmentType?.replace('_', ' ')}
            </span>
            <span className="inline-flex items-center gap-1.5">
              <Users className="w-4 h-4 text-[#facc15]" /> {job.openings || 1}{' '}
              {lang === 'km' ? 'នាក់' : 'openings'}
            </span>
            {job.deadline && (
              <span className="inline-flex items-center gap-1.5">
                <Calendar className="w-4 h-4 text-[#facc15]" />
                {lang === 'km' ? 'ផុតកំណត់៖ ' : 'Deadline: '}
                {formatDate(job.deadline, lang)}
              </span>
            )}
          </div>
        </div>
      </section>

      <div className="max-w-7xl mx-auto px-4 py-10 grid grid-cols-1 lg:grid-cols-12 gap-8">
        {/* Left: Job Details */}
        <div className="lg:col-span-7 space-y-6">
          <div className="bg-white rounded-2xl border border-slate-200 p-6 sm:p-8 shadow-sm space-y-6">
            {job.salaryRange && (
              <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-bold">
                {lang === 'km' ? 'ប្រាក់បៀវត្សរ៍៖ ' : 'Salary: '} {job.salaryRange}
              </div>
            )}

            {Array.isArray(job.techStack) && job.techStack.length > 0 && (
              <div>
                <h2 className="text-sm font-bold text-[#0a2558] mb-2">
                  {lang === 'km' ? 'ជំនាញបច្ចេកវិទ្យាដែលត្រូវការ' : 'Tech Stack & Tools'}
                </h2>
                <div className="flex flex-wrap gap-2">
                  {job.techStack.map((tag) => (
                    <span
                      key={tag}
                      className="px-3 py-1 rounded-full bg-blue-50 text-[#1d6ef5] text-xs font-bold"
                    >
                      {tag}
                    </span>
                  ))}
                </div>
              </div>
            )}

            {Array.isArray(job.contentBlocks) && job.contentBlocks.length > 0 ? (
              <div>
                <h2 className="text-lg font-extrabold text-[#0a2558] mb-3">
                  {lang === 'km' ? 'ការពិពណ៌នាអំពីការងារ' : 'Role Overview & Responsibilities'}
                </h2>
                <ContentBlocksView blocks={job.contentBlocks} />
              </div>
            ) : (
              t(job.description, lang) && (
                <div>
                  <h2 className="text-lg font-extrabold text-[#0a2558] mb-2">
                    {lang === 'km' ? 'ការពិពណ៌នាអំពីការងារ' : 'Role Overview & Responsibilities'}
                  </h2>
                  <div
                    className="prose prose-sm max-w-none text-slate-700"
                    dangerouslySetInnerHTML={{ __html: stripDangerousHtml(t(job.description, lang)) }}
                  />
                </div>
              )
            )}

            {t(job.requirements, lang) && (
              <div>
                <h2 className="text-lg font-extrabold text-[#0a2558] mb-2">
                  {lang === 'km' ? 'លក្ខខណ្ឌតម្រូវ' : 'Qualifications & Requirements'}
                </h2>
                <div
                  className="prose prose-sm max-w-none text-slate-700"
                  dangerouslySetInnerHTML={{ __html: stripDangerousHtml(t(job.requirements, lang)) }}
                />
              </div>
            )}
          </div>
        </div>

        {/* Right: Application Form */}
        <div className="lg:col-span-5">
          <div className="bg-white rounded-2xl border border-slate-200 p-6 sm:p-7 shadow-sm sticky top-24">
            {submittedApp ? (
              <div className="text-center py-6 space-y-4">
                <div className="w-14 h-14 rounded-2xl bg-emerald-50 text-emerald-600 flex items-center justify-center mx-auto">
                  <CheckCircle2 className="w-8 h-8" />
                </div>
                <h2 className="text-xl font-extrabold text-[#0a2558]">
                  {lang === 'km' ? 'បានដាក់ពាក្យជោគជ័យ!' : 'Application Received!'}
                </h2>
                <p className="text-xs sm:text-sm text-slate-600">
                  {lang === 'km'
                    ? 'សូមរក្សាទុកលេខកូដខាងក្រោមដើម្បីតាមដានស្ថានភាពពាក្យសុំរបស់អ្នក៖'
                    : 'Save your tracking code below to check your interview and hiring status anytime:'}
                </p>
                <div className="px-4 py-3 rounded-xl bg-slate-100 border border-slate-200 font-mono text-lg font-extrabold text-[#1d6ef5]">
                  {submittedApp.applicationCode}
                </div>
                <Link
                  href="/careers"
                  className="inline-flex items-center justify-center px-5 py-2.5 rounded-xl bg-[#0a2558] text-white text-xs font-bold hover:bg-[#154296] transition"
                >
                  {lang === 'km' ? 'ត្រឡប់ទៅបញ្ជីការងារ' : 'Back to Careers'}
                </Link>
              </div>
            ) : (
              <form noValidate onSubmit={handleSubmit} className="space-y-4">
                <div>
                  <h2 className="text-lg font-extrabold text-[#0a2558]">
                    {lang === 'km' ? 'ដាក់ពាក្យសុំបង្រៀន' : 'Apply for this Position'}
                  </h2>
                  <p className="text-xs text-slate-500 mt-0.5">
                    {lang === 'km'
                      ? 'បំពេញព័ត៌មាន និងភ្ជាប់ប្រវត្តិរូបសង្ខេប (CV) របស់អ្នក។'
                      : 'Submit your teaching profile, tech skills, and CV (PDF/JPG/PNG).'}
                  </p>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    {lang === 'km' ? 'ឈ្មោះពេញ' : 'Full Name'} <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="text"
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder={lang === 'km' ? 'បញ្ចូលឈ្មោះពេញ...' : 'Enter your full name...'}
                    className={`w-full px-3.5 py-2 rounded-xl border text-sm focus:outline-none focus:ring-2 ${
                      fullNameInvalid
                        ? 'border-rose-500 focus:ring-rose-200'
                        : 'border-slate-200 focus:ring-[#1d6ef5]/25'
                    }`}
                  />
                  {fullNameInvalid && (
                    <p className="text-[11px] text-rose-600 mt-1">
                      {lang === 'km' ? 'សូមបញ្ចូលឈ្មោះពេញ' : 'Full name is required'}
                    </p>
                  )}
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      Email <span className="text-rose-500">*</span>
                    </label>
                    <input
                      type="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="name@example.com"
                      className={`w-full px-3.5 py-2 rounded-xl border text-sm focus:outline-none focus:ring-2 ${
                        emailInvalid
                          ? 'border-rose-500 focus:ring-rose-200'
                          : 'border-slate-200 focus:ring-[#1d6ef5]/25'
                      }`}
                    />
                    {emailInvalid && (
                      <p className="text-[11px] text-rose-600 mt-1">
                        {lang === 'km' ? 'សូមបញ្ចូលអ៊ីមែលឱ្យបានត្រឹមត្រូវ' : 'Valid email is required'}
                      </p>
                    )}
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      {lang === 'km' ? 'លេខទូរស័ព្ទ' : 'Phone'} <span className="text-rose-500">*</span>
                    </label>
                    <input
                      type="text"
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      placeholder="+855 12 345 678"
                      className={`w-full px-3.5 py-2 rounded-xl border text-sm focus:outline-none focus:ring-2 ${
                        phoneInvalid
                          ? 'border-rose-500 focus:ring-rose-200'
                          : 'border-slate-200 focus:ring-[#1d6ef5]/25'
                      }`}
                    />
                    {phoneInvalid && (
                      <p className="text-[11px] text-rose-600 mt-1">
                        {lang === 'km' ? 'សូមបញ្ចូលលេខទូរស័ព្ទឱ្យបានត្រឹមត្រូវ' : 'Valid phone number is required'}
                      </p>
                    )}
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      {lang === 'km' ? 'ជំនាញឯកទេស' : 'Specialization'}
                    </label>
                    <input
                      type="text"
                      value={specialization}
                      onChange={(e) => setSpecialization(e.target.value)}
                      placeholder="e.g. Robotics / Python"
                      className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-[#1d6ef5]/25"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      {lang === 'km' ? 'បទពិសោធន៍ (ឆ្នាំ)' : 'Experience (Years)'}
                    </label>
                    <input
                      type="number"
                      min="0"
                      max="50"
                      value={yearsOfExperience}
                      onChange={(e) => setYearsOfExperience(e.target.value)}
                      className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-[#1d6ef5]/25"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    {lang === 'km' ? 'ជំនាញបច្ចេកវិទ្យា (បំបែកដោយសញ្ញាក្បៀស)' : 'Tech Skills (comma-separated)'}
                  </label>
                  <input
                    type="text"
                    value={skillsText}
                    onChange={(e) => setSkillsText(e.target.value)}
                    placeholder="Python, Arduino, Scratch, Web Dev"
                    className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-[#1d6ef5]/25"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    GitHub / LinkedIn / Teaching Demo URL
                  </label>
                  <input
                    type="url"
                    value={portfolioUrl}
                    onChange={(e) => setPortfolioUrl(e.target.value)}
                    placeholder="https://github.com/username"
                    className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-[#1d6ef5]/25"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    {lang === 'km'
                      ? 'ភ្ជាប់ CV / Cover Letter / វិញ្ញាបនបត្រ (PDF, JPG, PNG)'
                      : 'Upload CV / Cover Letter / Certificates (PDF, JPG, PNG)'}
                  </label>
                  <label className="flex items-center justify-center gap-2 px-4 py-3 rounded-xl border-2 border-dashed border-slate-200 hover:border-[#1d6ef5] bg-slate-50 cursor-pointer text-xs font-semibold text-slate-600 transition">
                    <Upload className="w-4 h-4 text-[#1d6ef5]" />
                    <span>
                      {uploadingCv
                        ? lang === 'km'
                          ? 'កំពុងបញ្ចូល...'
                          : 'Uploading files...'
                        : lang === 'km'
                          ? 'ជ្រើសរើសឯកសារច្រើនបាន (អតិបរមា 5MB/ឯកសារ)'
                          : 'Choose one or more files (max 5MB each)'}
                    </span>
                    <input
                      type="file"
                      accept=".pdf,.jpg,.jpeg,.png"
                      multiple
                      onChange={handleCvUpload}
                      className="hidden"
                    />
                  </label>
                  {attachments.length > 0 && (
                    <div className="mt-2 space-y-1.5">
                      {attachments.map((file, idx) => (
                        <div
                          key={`${file.url}-${idx}`}
                          className="flex items-center justify-between gap-2 px-3 py-1.5 rounded-lg bg-emerald-50 border border-emerald-200 text-xs text-emerald-800"
                        >
                          <a
                            href={file.url}
                            target="_blank"
                            rel="noreferrer"
                            className="inline-flex items-center gap-1.5 truncate font-semibold hover:underline"
                          >
                            <FileText className="w-3.5 h-3.5 shrink-0" />
                            <span className="truncate">{file.name || `Attachment ${idx + 1}`}</span>
                          </a>
                          <button
                            type="button"
                            onClick={() => removeAttachment(idx)}
                            className="p-0.5 rounded hover:bg-emerald-100 text-emerald-700 cursor-pointer shrink-0"
                            title="Remove file"
                          >
                            <X className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    {lang === 'km' ? 'សារណែនាំខ្លួន' : 'Cover Note'}
                  </label>
                  <textarea
                    rows={3}
                    value={coverLetter}
                    onChange={(e) => setCoverLetter(e.target.value)}
                    placeholder={
                      lang === 'km'
                        ? 'សូមរៀបរាប់សង្ខេបអំពីបទពិសោធន៍បង្រៀនបច្ចេកវិទ្យារបស់អ្នក...'
                        : 'Briefly share your tech teaching experience...'
                    }
                    className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-[#1d6ef5]/25"
                  />
                </div>

                <button
                  type="submit"
                  disabled={submitting || uploadingCv}
                  className="w-full py-3 rounded-xl bg-[#0a2558] hover:bg-[#154296] text-white text-sm font-bold transition disabled:opacity-60 cursor-pointer"
                >
                  {submitting
                    ? lang === 'km'
                      ? 'កំពុងបញ្ជូន...'
                      : 'Submitting...'
                    : lang === 'km'
                      ? 'ដាក់ពាក្យឥឡូវនេះ'
                      : 'Submit Application'}
                </button>
              </form>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
