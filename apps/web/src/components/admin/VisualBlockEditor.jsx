'use client';

import { useState } from 'react';
import {
  AlignLeft,
  AlignCenter,
  AlignRight,
  AlignJustify,
  ArrowUp,
  ArrowDown,
  Bold,
  Italic,
  Underline,
  Strikethrough,
  Copy,
  RotateCcw,
  Trash2,
  List,
  Image as ImageIcon,
  Link as LinkIcon,
  Type,
  Smartphone,
  Monitor,
  MousePointerClick,
  Video,
  ListCollapse,
  Megaphone,
  Minus,
  Plus,
  LayoutGrid,
  Columns2,
  BarChart3,
  Table2,
  Undo2,
  Redo2,
  GripVertical,
  Sparkles,
  Images,
  Quote,
  ListOrdered,
  Users,
  FileDown,
  MapPin,
} from 'lucide-react';
import { MobilePhoneFrame, BlockRenderer } from './MobilePreviewFrame';
import { ImageUploadField } from './ImageUploadField';
import { CambodiaAddressPicker, formatCambodiaAddress } from '@/components/CambodiaAddressPicker';
import { resolveMediaUrl } from '@/lib/api';

const BLOCK_TOOLS = [
  { type: 'content', label: 'Content', badge: 'C', cat: 'text', icon: Type },
  { type: 'bullet', label: 'Bullet', badge: '•', cat: 'text', icon: List },
  { type: 'button', label: 'Button', badge: 'B', cat: 'text', icon: MousePointerClick },
  { type: 'h1', label: 'H1', badge: 'H1', cat: 'text', textIcon: 'H₁' },
  { type: 'h2', label: 'H2', badge: 'H2', cat: 'text', textIcon: 'H₂' },
  { type: 'h3', label: 'H3', badge: 'H3', cat: 'text', textIcon: 'H₃' },
  { type: 'h4', label: 'H4', badge: 'H4', cat: 'text', textIcon: 'H₄' },
  { type: 'h5', label: 'H5', badge: 'H5', cat: 'text', textIcon: 'H₅' },
  { type: 'link', label: 'Link', badge: 'L', cat: 'text', icon: LinkIcon },
  { type: 'image', label: 'Image', badge: 'I', cat: 'media', icon: ImageIcon },
  { type: 'video', label: 'Video', badge: 'V', cat: 'media', icon: Video },
  { type: 'gallery', label: 'Gallery', badge: 'GL', cat: 'media', icon: Images },
  { type: 'accordion', label: 'Accordion', badge: 'A', cat: 'layout', icon: ListCollapse },
  { type: 'advertising', label: 'Advertising', badge: 'AD', cat: 'school', icon: Megaphone },
  { type: 'cards', label: 'Cards Grid', badge: 'CG', cat: 'layout', icon: LayoutGrid },
  { type: 'split', label: 'Split Layout', badge: 'SL', cat: 'layout', icon: Columns2 },
  { type: 'stats', label: 'Stats Row', badge: 'ST', cat: 'layout', icon: BarChart3 },
  { type: 'table', label: 'Table / Fee', badge: 'TB', cat: 'layout', icon: Table2 },
  { type: 'divider', label: 'Divider', badge: '—', cat: 'layout', icon: Minus },
  { type: 'testimonial', label: 'Testimonial', badge: 'QT', cat: 'school', icon: Quote },
  { type: 'timeline', label: 'Timeline', badge: 'TL', cat: 'school', icon: ListOrdered },
  { type: 'team', label: 'Team / Mentor', badge: 'TM', cat: 'school', icon: Users },
  { type: 'download', label: 'File Download', badge: 'DL', cat: 'media', icon: FileDown },
  { type: 'map', label: 'Map / Campus', badge: 'MP', cat: 'school', icon: MapPin },
];

const TEXT_COLORS = ['#0f172a', '#334155', '#64748b', '#e11d48', '#2563eb', '#10b981', '#d97706', '#6d4aff'];
const BG_FILLS = ['', '#f8fafc', '#eff6ff', '#fff1f2', '#ecfdf5', '#fefce8', '#0f172a'];
const ACCENT_BARS = ['', '#e11d48', '#2563eb', '#10b981', '#d97706', '#0f172a'];

const CALLOUT_PRESETS = [
  { id: 'none', label: 'None', dot: 'bg-slate-400' },
  { id: 'info', label: 'Info Box', dot: 'bg-blue-600' },
  { id: 'quote', label: 'Quote Callout', dot: 'bg-rose-600' },
  { id: 'tip', label: 'Pro Tip', dot: 'bg-emerald-600' },
  { id: 'warning', label: 'Warning Note', dot: 'bg-amber-600' },
  { id: 'dark', label: 'Dark Card', dot: 'bg-slate-900' },
];

export function createBlock(type = 'content', overrides = {}) {
  const defaults = {
    content: { textEn: 'Enter paragraph content here. Customize typography, alignment, and spacing from the right inspector panel.', textKm: '' },
    bullet: { textEn: 'First key point\nSecond key point', textKm: '' },
    button: { textEn: 'Request More Information', textKm: 'ស្នើសុំព័ត៌មានបន្ថែម', url: '/admissions' },
    h1: { textEn: 'Main Section Heading', textKm: '' },
    h2: { textEn: 'Subheading Title', textKm: '' },
    h3: { textEn: 'Section Heading', textKm: '' },
    h4: { textEn: 'Topic Heading', textKm: '' },
    h5: { textEn: 'Small Label Heading', textKm: '' },
    link: { textEn: 'Visit Resource →', textKm: 'មើលឯកសារ →', url: '/' },
    image: { textEn: '', textKm: '', url: '' },
    video: { textEn: 'Campus Video Tour', textKm: '', url: 'https://www.youtube.com/embed/dQw4w9WgXcQ' },
    accordion: {
      textEn: 'What are the admission requirements?',
      textKm: 'តើមានលក្ខខណ្ឌចុះឈ្មោះអ្វីខ្លះ?',
      bodyEn: 'Students need a completed application form, birth certificate copy, and previous academic transcript.',
      bodyKm: 'សិស្សត្រូវមានពាក្យស្នើសុំចូលរៀន សំបុត្រកំណើត និងព្រឹត្តិបត្រពិន្ទុ។',
    },
    advertising: {
      textEn: '2026–2027 Admissions Now Open',
      textKm: 'ការចុះឈ្មោះឆ្នាំសិក្សា ២០២៦–២០២៧ បើកហើយ',
      subtitleEn: 'Limited scholarship seats available for STEM & Bilingual Programs.',
      subtitleKm: 'មានអាហារូបករណ៍ពិសេសសម្រាប់សិស្សពូកែ។',
      url: '/admissions',
    },
    cards: {
      textEn: 'Featured Highlights',
      textKm: 'ចំណុចសំខាន់ៗ',
      columns: 3,
      cardAlign: 'left',
      items: [
        {
          badgeEn: 'Track 01',
          badgeKm: 'កម្មវិធី ០១',
          titleEn: 'Hands-On Learning',
          titleKm: 'ការរៀនតាមរយៈការអនុវត្តផ្ទាល់',
          descEn: 'Students build real projects every week with mentor guidance.',
          descKm: 'សិស្សបង្កើតគម្រោងជាក់ស្តែងរៀងរាល់សប្តាហ៍។',
          imageUrl: '',
          url: '/admissions',
          ctaLabelEn: 'Learn More',
          ctaLabelKm: 'ស្វែងយល់បន្ថែម',
        },
      ],
    },
    split: {
      textEn: 'Modern STEM & AI Approach',
      textKm: 'វិធីសាស្ត្រសិក្សា STEM និង AI ទំនើប',
      bodyEn: 'Our curriculum blends theoretical foundations with practical engineering challenges for ages 6 to 18.',
      bodyKm: 'កម្មវិធីសិក្សាបញ្ចូលទ្រឹស្តី និងការអនុវត្តវិស្វកម្មជាក់ស្តែងសម្រាប់អាយុ ៦–១៨ ឆ្នាំ។',
      mediaPosition: 'left',
      url: '',
      subtitleEn: 'Apply Now',
      subtitleKm: 'ដាក់ពាក្យឥឡូវនេះ',
      items: [{ ctaUrl: '/admissions' }],
    },
    stats: {
      textEn: 'Key Program Metrics',
      textKm: 'សូចនាករសំខាន់ៗ',
      columns: 3,
      items: [
        { value: '6–18', labelEn: 'Age Range (Years)', labelKm: 'កម្រិតអាយុសិស្ស' },
        { value: '100%', labelEn: 'Project-Based Labs', labelKm: 'អនុវត្តផ្ទាល់ក្នុង Lab' },
        { value: '15:1', labelEn: 'Student–Mentor Ratio', labelKm: 'សមាមាត្រសិស្ស-គ្រូ' },
      ],
    },
    table: {
      textEn: 'Schedule & Tuition Overview',
      textKm: 'តារាងកាលវិភាគ និងតម្លៃសិក្សា',
      items: [
        {
          headers: ['Program Track', 'Age Group', 'Tuition'],
          rows: [
            ['Creative Coding', 'Ages 6–18', '$120 / term'],
            ['Robotics & Automation', 'Ages 6–18', '$150 / term'],
          ],
        },
      ],
    },
    divider: {
      textEn: 'Section Divider',
      preset: 'solid',
    },
    gallery: {
      textEn: 'Campus & Lab Gallery',
      textKm: 'កម្រងរូបភាពសាលា និងបន្ទប់ពិសោធន៍',
      columns: 3,
      items: [
        { image: '', captionEn: 'Robotics Lab Session', captionKm: 'ម៉ោងអនុវត្តរ៉ូបូត' },
        { image: '', captionEn: 'Student Coding Showcase', captionKm: 'ការបង្ហាញស្នាដៃសរសេរកូដ' },
        { image: '', captionEn: 'Team Competition', captionKm: 'ការប្រកួតប្រជែងជាក្រុម' },
      ],
    },
    testimonial: {
      textEn: 'Our child built her first autonomous robot in just one term and gained real confidence in STEM.',
      textKm: 'កូនរបស់យើងបានបង្កើតរ៉ូបូតដំបូងក្នុងរយៈពេលតែមួយវគ្គ និងមានទំនុកចិត្តខ្ពស់លើផ្នែក STEM។',
      subtitleEn: 'Sokha Chan',
      subtitleKm: 'Parent • Grade 6',
      url: '',
    },
    timeline: {
      textEn: 'Learning Roadmap',
      textKm: 'ដំណើរការសិក្សា',
      items: [
        { step: 'Step 1', titleEn: 'Foundation & Logic', titleKm: 'មូលដ្ឋានគ្រឹះ និងតក្កវិទ្យា', descEn: 'Visual coding, sensors, and problem solving.', descKm: '' },
        { step: 'Step 2', titleEn: 'Hardware & Prototyping', titleKm: 'គ្រឿងអេឡិចត្រូនិច និងគម្រូ', descEn: 'Build circuits, motors, and smart IoT devices.', descKm: '' },
        { step: 'Step 3', titleEn: 'AI & Competition Ready', titleKm: 'AI និងការប្រកួតប្រជែង', descEn: 'Deploy real projects and join national/global events.', descKm: '' },
      ],
    },
    team: {
      textEn: 'Meet Our Mentors',
      textKm: 'គ្រូបង្រៀន និងអ្នកណែនាំ',
      columns: 3,
      items: [
        { image: '', nameEn: 'Dara Sok', roleEn: 'Lead Robotics Mentor', roleKm: 'គ្រូបង្រៀនរ៉ូបូត', bioEn: '10+ years in STEM & embedded systems.' },
        { image: '', nameEn: 'Vanna Chea', roleEn: 'AI & Python Instructor', roleKm: 'គ្រូបង្រៀន AI និង Python', bioEn: 'Specializes in computer vision & youth AI.' },
      ],
    },
    download: {
      textEn: '2026–2027 Program Brochure & Syllabus',
      textKm: 'ឯកសារកម្មវិធីសិក្សា ២០២៦–២០២៧',
      bodyEn: 'Download the full curriculum guide, class schedule, and fee structure (PDF).',
      bodyKm: 'ទាញយកឯកសារកម្មវិធីសិក្សា កាលវិភាគ និងតម្លៃសិក្សា។',
      subtitleEn: 'Download PDF',
      subtitleKm: 'ទាញយក PDF',
      url: '',
    },
    map: {
      textEn: 'Siem Reap Campus Location',
      textKm: 'ទីតាំងសាលា ខេត្តសៀមរាប',
      subtitleEn: 'Wat Bo Village, Sala Kamreuk, Siem Reap',
      subtitleKm: 'ភូមិវត្តបូព៌ សង្កាត់សាលាកំរើក ក្រុងសៀមរាប',
      url: 'https://maps.google.com/maps?q=Siem+Reap+Cambodia&t=&z=14&ie=UTF8&iwloc=&output=embed',
      height: 300,
    },
  }[type] || { textEn: '' };

  return {
    id: `blk_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
    type,
    align: 'left',
    preset: 'none',
    color: '',
    bgColor: '',
    accentBarColor: '',
    containerMode: 'normal',
    fontSize: '',
    lineHeight: '',
    letterSpacing: '',
    bold: false,
    italic: false,
    underline: false,
    strikethrough: false,
    marginTop: 0,
    marginBottom: 8,
    marginLeft: 0,
    marginRight: 0,
    width: 0,
    height: 0,
    url: '',
    bodyEn: '',
    bodyKm: '',
    subtitleEn: '',
    subtitleKm: '',
    columns: 3,
    cardAlign: 'left',
    mediaPosition: 'left',
    items: [],
    ...defaults,
    ...overrides,
  };
}

export function htmlToInitialBlocks(htmlEn = '', htmlKm = '') {
  const strip = (s) => String(s || '').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
  const cleanEn = strip(htmlEn);
  const cleanKm = strip(htmlKm);
  if (!cleanEn && !cleanKm) {
    return [createBlock('content')];
  }
  return [createBlock('content', { textEn: cleanEn || 'Content', textKm: cleanKm })];
}

export function blocksToBilingualHtml(blocks = []) {
  const renderLang = (langKey) =>
    blocks
      .map((b) => {
        const text = (langKey === 'km' && b.textKm ? b.textKm : b.textEn) || '';
        const esc = text
          .replace(/&/g, '&amp;')
          .replace(/</g, '&lt;')
          .replace(/>/g, '&gt;');
        if (b.type === 'h1') return `<h1>${esc}</h1>`;
        if (b.type === 'h2') return `<h2>${esc}</h2>`;
        if (b.type === 'h3') return `<h3>${esc}</h3>`;
        if (b.type === 'h4') return `<h4>${esc}</h4>`;
        if (b.type === 'h5') return `<h5>${esc}</h5>`;
        if (b.type === 'bullet') {
          const items = esc.split('\n').filter(Boolean).map((l) => `<li>${l}</li>`).join('');
          return `<ul>${items}</ul>`;
        }
        if (b.type === 'image' && b.url) {
          return `<figure><img src="${b.url}" alt="${esc}" /></figure>`;
        }
        if (b.type === 'accordion') {
          const body = (langKey === 'km' && b.bodyKm ? b.bodyKm : b.bodyEn) || '';
          return `<div><h4>${esc}</h4><p>${body}</p></div>`;
        }
        if (b.type === 'advertising') {
          const sub = (langKey === 'km' && b.subtitleKm ? b.subtitleKm : b.subtitleEn) || '';
          return `<div><h3>${esc}</h3><p>${sub}</p><p><a href="${b.url || '/admissions'}"><strong>Learn More</strong></a></p></div>`;
        }
        if (b.type === 'button' || b.type === 'link') {
          return `<p><a href="${b.url || '#'}"><strong>${esc}</strong></a></p>`;
        }
        if (b.type === 'divider') {
          return '<hr/>';
        }
        if (b.type === 'table') {
          const td = b.items?.[0] || { headers: [], rows: [] };
          const ths = (td.headers || []).map((h) => `<th>${String(h || '')}</th>`).join('');
          const trs = (td.rows || [])
            .map((r) => `<tr>${(Array.isArray(r) ? r : []).map((c) => `<td>${String(c || '')}</td>`).join('')}</tr>`)
            .join('');
          return `<div>${esc ? `<h3>${esc}</h3>` : ''}<table><thead><tr>${ths}</tr></thead><tbody>${trs}</tbody></table></div>`;
        }
        if (b.type === 'cards' || b.type === 'stats') {
          const list = (b.items || [])
            .map((it) => `<li><strong>${it.titleEn || it.value || ''}</strong> ${it.descEn || it.labelEn || ''}</li>`)
            .join('');
          return `<div>${esc ? `<h3>${esc}</h3>` : ''}<ul>${list}</ul></div>`;
        }
        if (b.type === 'split') {
          const body = (langKey === 'km' && b.bodyKm ? b.bodyKm : b.bodyEn) || '';
          return `<div><h3>${esc}</h3><p>${body}</p></div>`;
        }
        if (b.type === 'testimonial') {
          return `<blockquote><p>${esc}</p><footer>${b.subtitleEn || ''} (${b.subtitleKm || ''})</footer></blockquote>`;
        }
        if (b.type === 'timeline') {
          const steps = (b.items || []).map((it) => `<li><strong>${it.step || ''}: ${it.titleEn || ''}</strong> — ${it.descEn || ''}</li>`).join('');
          return `<div><h3>${esc}</h3><ol>${steps}</ol></div>`;
        }
        if (b.type === 'team') {
          const members = (b.items || []).map((it) => `<li><strong>${it.nameEn || ''}</strong> (${it.roleEn || ''})</li>`).join('');
          return `<div><h3>${esc}</h3><ul>${members}</ul></div>`;
        }
        if (b.type === 'download') {
          return `<div><h3>${esc}</h3><p><a href="${b.url || '#'}">${b.subtitleEn || 'Download File'}</a></p></div>`;
        }
        if (b.type === 'gallery') {
          const imgs = (b.items || []).filter((it) => it.image).map((it) => `<figure><img src="${it.image}" alt="${it.captionEn || ''}" /></figure>`).join('');
          return `<div><h3>${esc}</h3>${imgs}</div>`;
        }
        if (b.type === 'map') {
          return `<div><h3>${esc}</h3><p>${b.subtitleEn || ''}</p></div>`;
        }
        return `<p>${esc.replace(/\n/g, '<br/>')}</p>`;
      })
      .join('\n');

  return {
    en: renderLang('en'),
    km: renderLang('km'),
  };
}

function NumberStepper({ label, value = 0, onChange, step = 4, min = 0, max = 400 }) {
  return (
    <div>
      <span className="block text-[10px] font-semibold text-slate-500 mb-1">{label}</span>
      <div className="flex items-center rounded-xl border border-slate-200 bg-slate-50/70 overflow-hidden">
        <button
          type="button"
          onClick={() => onChange(Math.max(min, Number(value || 0) - step))}
          className="px-2.5 py-1.5 text-slate-500 hover:bg-slate-200/70 transition"
        >
          <Minus className="w-3 h-3" />
        </button>
        <input
          type="number"
          value={value ?? 0}
          onChange={(e) => onChange(Math.max(min, Math.min(max, Number(e.target.value || 0))))}
          className="w-full text-center text-xs font-bold text-slate-800 bg-transparent focus:outline-none py-1"
        />
        <button
          type="button"
          onClick={() => onChange(Math.min(max, Number(value || 0) + step))}
          className="px-2.5 py-1.5 text-slate-500 hover:bg-slate-200/70 transition"
        >
          <Plus className="w-3 h-3" />
        </button>
      </div>
    </div>
  );
}

export function VisualBlockEditor({
  blocks,
  onChange,
  titleEn,
  titleKm,
  excerptEn,
  categoryLabel,
  coverImage,
}) {
  const [selectedId, setSelectedId] = useState(blocks[0]?.id || null);
  const [previewMode, setPreviewMode] = useState('mobile');
  const [toolFilter, setToolFilter] = useState('all');
  const [past, setPast] = useState([]);
  const [future, setFuture] = useState([]);
  const [dragIdx, setDragIdx] = useState(null);
  const [dragOverIdx, setDragOverIdx] = useState(null);

  const activeIndex = blocks.findIndex((b) => b.id === selectedId);
  const resolvedIndex = activeIndex >= 0 ? activeIndex : 0;
  const activeBlock = blocks[resolvedIndex] || null;

  const commitBlocks = (nextBlocks) => {
    setPast((prev) => [...prev.slice(-29), blocks]);
    setFuture([]);
    onChange(nextBlocks);
  };

  const undo = () => {
    if (past.length === 0) return;
    const previous = past[past.length - 1];
    setPast((prev) => prev.slice(0, -1));
    setFuture((prev) => [blocks, ...prev.slice(0, 29)]);
    onChange(previous);
  };

  const redo = () => {
    if (future.length === 0) return;
    const next = future[0];
    setFuture((prev) => prev.slice(1));
    setPast((prev) => [...prev.slice(-29), blocks]);
    onChange(next);
  };

  const updateBlock = (id, patch) => {
    commitBlocks(blocks.map((b) => (b.id === id ? { ...b, ...patch } : b)));
  };

  const addBlock = (type) => {
    const nb = createBlock(type);
    commitBlocks([...blocks, nb]);
    setSelectedId(nb.id);
  };

  const insertPreset = (presetKey) => {
    let added = [];
    if (presetKey === 'program') {
      added = [
        createBlock('h2', { textEn: 'Curriculum & Learning Outcomes', textKm: 'កម្មវិធីសិក្សា និងលទ្ធផលរំពឹងទុក' }),
        createBlock('stats'),
        createBlock('cards', { columns: 2 }),
        createBlock('advertising'),
      ];
    } else if (presetKey === 'tuition') {
      added = [
        createBlock('h2', { textEn: 'Tuition & Class Schedule', textKm: 'តម្លៃសិក្សា និងកាលវិភាគ' }),
        createBlock('table'),
        createBlock('button', { textEn: 'Apply for Admission', textKm: 'ដាក់ពាក្យចូលរៀន', url: '/admissions' }),
      ];
    } else if (presetKey === 'faq') {
      added = [
        createBlock('h2', { textEn: 'Frequently Asked Questions', textKm: 'សំណួរដែលសួរញឹកញាប់' }),
        createBlock('accordion'),
        createBlock('accordion', {
          textEn: 'Are computers and robotics kits provided?',
          textKm: 'តើសាលាមានផ្តល់ជូនកុំព្យូទ័រ និងឧបករណ៍រ៉ូបូតទេ?',
          bodyEn: 'Yes! All lab workstations, robotics kits, and IoT sensors are provided on campus.',
          bodyKm: 'បាទ/ចាស! សាលាផ្តល់ជូនឧបករណ៍សិក្សាគ្រប់គ្រាន់ក្នុងបន្ទប់ពិសោធន៍។',
        }),
      ];
    }
    if (added.length > 0) {
      commitBlocks([...blocks, ...added]);
      setSelectedId(added[0].id);
    }
  };

  const moveBlock = (idx, dir) => {
    const target = idx + dir;
    if (target < 0 || target >= blocks.length) return;
    const copy = [...blocks];
    const [item] = copy.splice(idx, 1);
    copy.splice(target, 0, item);
    commitBlocks(copy);
  };

  const reorderBlock = (fromIdx, toIdx) => {
    if (fromIdx === null || toIdx === null || fromIdx === toIdx) return;
    const copy = [...blocks];
    const [moved] = copy.splice(fromIdx, 1);
    copy.splice(toIdx, 0, moved);
    commitBlocks(copy);
  };

  const removeBlock = (id) => {
    const next = blocks.filter((b) => b.id !== id);
    commitBlocks(next);
    if (selectedId === id) setSelectedId(next[0]?.id || null);
  };

  const cloneBlock = (blk) => {
    const copy = { ...blk, id: `blk_${Date.now()}_${Math.random().toString(36).slice(2, 6)}` };
    const idx = blocks.findIndex((b) => b.id === blk.id);
    const next = [...blocks];
    next.splice(idx + 1, 0, copy);
    commitBlocks(next);
    setSelectedId(copy.id);
  };

  const resetBlockStyle = (blk) => {
    updateBlock(blk.id, {
      align: 'left',
      preset: 'none',
      color: '',
      bgColor: '',
      accentBarColor: '',
      containerMode: 'normal',
      fontSize: '',
      lineHeight: '',
      letterSpacing: '',
      bold: false,
      italic: false,
      underline: false,
      strikethrough: false,
      marginTop: 0,
      marginBottom: 8,
      marginLeft: 0,
      marginRight: 0,
      width: 0,
      height: 0,
    });
  };

  const transformText = (mode) => {
    if (!activeBlock) return;
    const raw = activeBlock.textEn || '';
    let next = raw;
    if (mode === 'upper') next = raw.toUpperCase();
    else if (mode === 'lower') next = raw.toLowerCase();
    else if (mode === 'title') next = raw.replace(/\b\w/g, (c) => c.toUpperCase());
    else if (mode === 'clean') next = raw.replace(/#/g, '').replace(/\s+/g, ' ').trim();
    updateBlock(activeBlock.id, { textEn: next });
  };

  const wordsCount = (activeBlock?.textEn || '').trim()
    ? (activeBlock?.textEn || '').trim().split(/\s+/).length
    : 0;
  const charsCount = (activeBlock?.textEn || '').length;

  return (
    <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
      {/* LEFT PANEL: LAYOUT & TOOLBAR */}
      <div
        onDragOver={(e) => e.preventDefault()}
        onDrop={(e) => {
          const toolType = e.dataTransfer.getData('text/block-type');
          if (toolType) addBlock(toolType);
        }}
        className="xl:col-span-3 bg-white rounded-2xl border border-slate-200 p-4 space-y-5 shadow-sm"
      >
        <div>
          <div className="flex items-center justify-between mb-2.5">
            <div className="flex items-center gap-1.5">
              <span className="text-[11px] font-extrabold uppercase tracking-wider text-slate-500">Layout</span>
              <span className="px-2 py-0.5 rounded-full bg-slate-100 text-[10px] font-bold text-slate-600">
                {blocks.length}
              </span>
            </div>
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={undo}
                disabled={past.length === 0}
                title="Undo"
                className="p-1 rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-50 disabled:opacity-35 cursor-pointer"
              >
                <Undo2 className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={redo}
                disabled={future.length === 0}
                title="Redo"
                className="p-1 rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-50 disabled:opacity-35 cursor-pointer"
              >
                <Redo2 className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
          <div className="space-y-1.5 max-h-56 overflow-y-auto pr-1">
            {blocks.map((b, idx) => {
              const toolMeta = BLOCK_TOOLS.find((t) => t.type === b.type);
              const isSelected = activeBlock?.id === b.id;
              return (
                <div
                  key={b.id}
                  draggable
                  onDragStart={(e) => {
                    e.stopPropagation();
                    setDragIdx(idx);
                  }}
                  onDragOver={(e) => {
                    e.preventDefault();
                    if (dragIdx !== null) setDragOverIdx(idx);
                  }}
                  onDrop={(e) => {
                    e.preventDefault();
                    e.stopPropagation();
                    if (dragIdx !== null) {
                      reorderBlock(dragIdx, idx);
                    }
                    setDragIdx(null);
                    setDragOverIdx(null);
                  }}
                  onDragEnd={() => {
                    setDragIdx(null);
                    setDragOverIdx(null);
                  }}
                  onClick={() => setSelectedId(b.id)}
                  className={`flex items-center justify-between gap-2 px-2.5 py-2 rounded-xl border text-xs cursor-pointer transition ${
                    dragOverIdx === idx && dragIdx !== idx
                      ? 'border-blue-500 bg-blue-50'
                      : isSelected
                        ? 'border-rose-300 bg-rose-50/70 text-rose-900 font-semibold'
                        : 'border-slate-200 hover:bg-slate-50 text-slate-700'
                  }`}
                >
                  <div className="flex items-center gap-1.5 min-w-0">
                    <GripVertical className="w-3 h-3 text-slate-400 shrink-0 cursor-grab" />
                    <span
                      className={`w-5 h-5 rounded-md text-[10px] font-extrabold flex items-center justify-center shrink-0 ${
                        isSelected ? 'bg-rose-600 text-white' : 'bg-slate-100 text-slate-600'
                      }`}
                    >
                      {toolMeta?.badge || 'B'}
                    </span>
                    <span className="truncate capitalize">
                      {b.type}: {b.textEn?.slice(0, 16) || 'Untitled'}
                    </span>
                  </div>
                  <div className="flex items-center gap-0.5 shrink-0">
                    <button type="button" onClick={(e) => { e.stopPropagation(); moveBlock(idx, -1); }} className="p-0.5 hover:text-blue-600">
                      <ArrowUp className="w-3 h-3" />
                    </button>
                    <button type="button" onClick={(e) => { e.stopPropagation(); moveBlock(idx, 1); }} className="p-0.5 hover:text-blue-600">
                      <ArrowDown className="w-3 h-3" />
                    </button>
                    <button type="button" onClick={(e) => { e.stopPropagation(); removeBlock(b.id); }} className="p-0.5 hover:text-rose-600">
                      <Trash2 className="w-3 h-3" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        <div className="pt-3 border-t border-slate-100">
          <div className="flex items-center justify-between mb-2">
            <span className="text-[11px] font-extrabold uppercase tracking-wider text-slate-500">Toolbar</span>
            <span className="text-[10px] text-slate-400">Drag or click to add</span>
          </div>
          <div className="flex flex-wrap gap-1 mb-2.5">
            {[
              { id: 'all', label: 'All' },
              { id: 'text', label: 'Text' },
              { id: 'media', label: 'Media' },
              { id: 'layout', label: 'Layout' },
              { id: 'school', label: 'School' },
            ].map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setToolFilter(tab.id)}
                className={`px-2 py-1 rounded-lg text-[10px] font-bold transition cursor-pointer ${
                  toolFilter === tab.id ? 'bg-[#0a2558] text-white' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
          <div className="grid grid-cols-3 gap-2">
            {BLOCK_TOOLS.filter((t) => toolFilter === 'all' || t.cat === toolFilter).map((tool) => {
              const Icon = tool.icon;
              return (
                <button
                  key={tool.type}
                  type="button"
                  draggable
                  onDragStart={(e) => e.dataTransfer.setData('text/block-type', tool.type)}
                  onClick={() => addBlock(tool.type)}
                  className="flex flex-col items-center justify-center gap-1 p-2.5 rounded-xl border border-slate-200 hover:border-[#1d6ef5] hover:bg-blue-50/50 text-slate-700 hover:text-[#1d6ef5] transition cursor-grab active:cursor-grabbing"
                >
                  {Icon ? <Icon className="w-4 h-4" /> : <span className="text-xs font-extrabold">{tool.textIcon}</span>}
                  <span className="text-[10px] font-semibold">{tool.label}</span>
                </button>
              );
            })}
          </div>
          <div className="mt-3 pt-3 border-t border-slate-100 space-y-1.5">
            <div className="flex items-center gap-1 text-[10px] font-extrabold uppercase tracking-wider text-[#1d6ef5]">
              <Sparkles className="w-3 h-3" /> Quick Section Presets
            </div>
            <div className="grid grid-cols-3 gap-1.5">
              <button
                type="button"
                onClick={() => insertPreset('program')}
                className="px-2 py-1.5 rounded-lg bg-blue-50 hover:bg-blue-100 text-[#0a2558] text-[10px] font-bold transition cursor-pointer"
              >
                + Program
              </button>
              <button
                type="button"
                onClick={() => insertPreset('tuition')}
                className="px-2 py-1.5 rounded-lg bg-emerald-50 hover:bg-emerald-100 text-emerald-800 text-[10px] font-bold transition cursor-pointer"
              >
                + Tuition
              </button>
              <button
                type="button"
                onClick={() => insertPreset('faq')}
                className="px-2 py-1.5 rounded-lg bg-amber-50 hover:bg-amber-100 text-amber-800 text-[10px] font-bold transition cursor-pointer"
              >
                + FAQ Set
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* CENTER PANEL: MOBILE FRAME / WEB ARTICLE PREVIEW */}
      <div
        onDragOver={(e) => e.preventDefault()}
        onDrop={(e) => {
          const toolType = e.dataTransfer.getData('text/block-type');
          if (toolType) addBlock(toolType);
        }}
        className="xl:col-span-5 flex flex-col items-center space-y-4"
      >
        <div className="inline-flex items-center rounded-xl bg-white border border-slate-200 p-1 shadow-sm">
          <button
            type="button"
            onClick={() => setPreviewMode('mobile')}
            className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-bold transition ${
              previewMode === 'mobile' ? 'bg-[#0a2558] text-white' : 'text-slate-600 hover:bg-slate-50'
            }`}
          >
            <Smartphone className="w-3.5 h-3.5" /> Mobile Frame
          </button>
          <button
            type="button"
            onClick={() => setPreviewMode('web')}
            className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-bold transition ${
              previewMode === 'web' ? 'bg-[#0a2558] text-white' : 'text-slate-600 hover:bg-slate-50'
            }`}
          >
            <Monitor className="w-3.5 h-3.5" /> Web Article
          </button>
        </div>

        {previewMode === 'mobile' ? (
          <MobilePhoneFrame
            titleEn={titleEn}
            titleKm={titleKm}
            excerptEn={excerptEn}
            categoryLabel={categoryLabel}
            coverImage={coverImage}
            blocks={blocks}
            selectedBlockId={activeBlock?.id}
            onSelectBlock={setSelectedId}
            onCloneBlock={cloneBlock}
            onDeleteBlock={removeBlock}
            onReorderBlock={reorderBlock}
            onDropNewBlock={(type) => addBlock(type)}
          />
        ) : (
          <div className="w-full bg-white rounded-2xl border border-slate-200 p-6 shadow-sm space-y-4 max-h-[620px] overflow-y-auto">
            {coverImage && (
              <img src={resolveMediaUrl(coverImage)} alt="" className="w-full h-48 object-cover rounded-xl" />
            )}
            <h2 className="text-xl font-extrabold text-[#0a2558]">{titleEn || 'Untitled Headline'}</h2>
            {titleKm && <p className="text-sm font-semibold text-[#1d6ef5] font-khmer">{titleKm}</p>}
            <div className="space-y-2.5 pt-2">
              {blocks.map((blk, webIdx) => {
                const isWebSelected = activeBlock?.id === blk.id;
                return (
                  <div
                    key={blk.id}
                    draggable
                    onDragStart={() => setDragIndex(webIdx)}
                    onDragOver={(e) => {
                      e.preventDefault();
                      setDropIndex(webIdx);
                    }}
                    onDrop={(e) => {
                      e.preventDefault();
                      e.stopPropagation();
                      const toolType = e.dataTransfer.getData('text/block-type');
                      if (toolType) {
                        addBlock(toolType);
                      } else if (dragIndex !== null && dragIndex !== webIdx) {
                        reorderBlock(dragIndex, webIdx);
                      }
                      setDragIndex(null);
                      setDropIndex(null);
                    }}
                    onDragEnd={() => {
                      setDragIndex(null);
                      setDropIndex(null);
                    }}
                    onClick={() => setSelectedId(blk.id)}
                    className={`relative rounded-xl p-2.5 cursor-grab active:cursor-grabbing transition ${
                      dropIndex === webIdx && dragIndex !== webIdx
                        ? 'ring-2 ring-dashed ring-[#1d6ef5] bg-blue-50/40'
                        : isWebSelected
                          ? 'ring-2 ring-blue-500 bg-blue-50/20'
                          : 'hover:bg-slate-50'
                    }`}
                  >
                    {isWebSelected && (
                      <div
                        onClick={(e) => e.stopPropagation()}
                        className="mb-1.5 flex justify-end"
                      >
                        <div className="inline-flex items-center gap-1 rounded-xl bg-rose-50 border border-rose-200 px-2 py-1 shadow-md">
                          <button
                            type="button"
                            onClick={() => cloneBlock(blk)}
                            title="Clone block"
                            className="p-1 rounded-lg hover:bg-rose-100 text-rose-600 transition cursor-pointer"
                          >
                            <Copy className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => removeBlock(blk.id)}
                            title="Delete block"
                            className="p-1 rounded-lg hover:bg-rose-100 text-rose-600 transition cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    )}
                    <BlockRenderer block={blk} />
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>

      {/* RIGHT PANEL: ACTIVE BLOCK INSPECTOR */}
      <div className="xl:col-span-4 bg-white rounded-2xl border border-slate-200 px-5 pb-5 pt-0 space-y-4 shadow-sm max-h-[720px] overflow-y-auto">
        {!activeBlock ? (
          <p className="text-xs text-slate-500 py-14 text-center">Select or add a block to edit its properties.</p>
        ) : (
          <>
            {/* Inspector Header */}
            <div className="sticky top-0 z-10 bg-white/95 backdrop-blur-sm -mx-5 px-5 pt-4 pb-3 flex items-center justify-between gap-2 border-b border-slate-100">
              <div className="min-w-0">
                <div className="text-[10px] font-extrabold uppercase tracking-wider text-rose-600">
                  Inspector • #{resolvedIndex + 1} of {blocks.length}
                </div>
                <div className="text-sm font-bold text-[#0a2558] capitalize mt-0.5 truncate">{activeBlock.type} Block</div>
              </div>
              <div className="flex items-center gap-1.5 shrink-0">
                <button
                  type="button"
                  onClick={() => cloneBlock(activeBlock)}
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-slate-200 bg-white text-[11px] font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
                  title="Clone block"
                >
                  <Copy className="w-3 h-3" /> Clone
                </button>
                <button
                  type="button"
                  onClick={() => resetBlockStyle(activeBlock)}
                  className="p-1.5 rounded-lg border border-slate-200 bg-white text-slate-600 hover:bg-slate-50 cursor-pointer"
                  title="Reset styles"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => removeBlock(activeBlock.id)}
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-rose-200 bg-rose-50 text-rose-700 text-[11px] font-semibold hover:bg-rose-100 cursor-pointer"
                >
                  <Trash2 className="w-3 h-3" /> Remove
                </button>
              </div>
            </div>

            {/* Block Type Switcher */}
            <div className="flex items-center gap-2.5 bg-slate-50/90 px-3 py-2 rounded-xl border border-slate-200/80">
              <span className="text-[11px] font-bold text-slate-500 shrink-0">Block Type</span>
              <select
                value={activeBlock.type}
                onChange={(e) => {
                  const nextType = e.target.value;
                  const patch = { type: nextType };
                  if (['table', 'cards', 'stats', 'gallery', 'timeline', 'team'].includes(nextType) && (!activeBlock.items || activeBlock.items.length === 0)) {
                    const tpl = createBlock(nextType);
                    patch.items = tpl.items;
                    if (!activeBlock.textEn) patch.textEn = tpl.textEn;
                    if (!activeBlock.textKm && tpl.textKm) patch.textKm = tpl.textKm;
                  }
                  if (nextType === 'divider' && (!activeBlock.preset || activeBlock.preset === 'none')) {
                    patch.preset = 'solid';
                  }
                  updateBlock(activeBlock.id, patch);
                }}
                className="flex-1 min-w-0 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-bold text-slate-800 focus:outline-none focus:ring-2 focus:ring-[#1d6ef5]/25"
              >
                {BLOCK_TOOLS.map((t) => (
                  <option key={t.type} value={t.type}>
                    {t.label} ({t.type.toUpperCase()})
                  </option>
                ))}
              </select>
            </div>

            {/* Block Text Content + Case Transforms */}
            <div>
              <div className="flex items-center justify-between mb-1">
                <label className="text-xs font-bold text-slate-700">Block Text Content (EN)</label>
                <span className="text-[10px] text-slate-400">
                  {wordsCount} words • {charsCount} chars
                </span>
              </div>
              <textarea
                rows={3}
                value={activeBlock.textEn || ''}
                onChange={(e) => updateBlock(activeBlock.id, { textEn: e.target.value })}
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs focus:outline-none focus:ring-2 focus:ring-[#1d6ef5]"
              />
              <div className="flex flex-wrap gap-1.5 mt-1.5">
                {[
                  { id: 'upper', label: 'AA' },
                  { id: 'title', label: 'Aa' },
                  { id: 'lower', label: 'aa' },
                  { id: 'clean', label: 'Clean #' },
                ].map((tr) => (
                  <button
                    key={tr.id}
                    type="button"
                    onClick={() => transformText(tr.id)}
                    className="px-2 py-0.5 rounded-md border border-slate-200 bg-slate-50 hover:bg-slate-100 text-[10px] font-bold text-slate-700"
                  >
                    {tr.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Khmer Translation */}
            <div>
              <label className="block text-xs font-bold text-[#1d6ef5] mb-1">Khmer Translation (Optional)</label>
              <textarea
                rows={2}
                value={activeBlock.textKm || ''}
                onChange={(e) => updateBlock(activeBlock.id, { textKm: e.target.value })}
                placeholder="បន្ថែមអត្ថបទភាសាខ្មែរសម្រាប់ប្លុកនេះ..."
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs font-khmer focus:outline-none focus:ring-2 focus:ring-[#1d6ef5]"
              />
            </div>

            {/* Type-Specific Controls */}
            {activeBlock.type === 'image' && (
              <ImageUploadField
                label="Block Image"
                folder="contents"
                value={activeBlock.url || ''}
                onChange={(url) => updateBlock(activeBlock.id, { url })}
              />
            )}

            {(activeBlock.type === 'button' || activeBlock.type === 'link' || activeBlock.type === 'video' || activeBlock.type === 'advertising') && (
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  {activeBlock.type === 'video' ? 'Video Embed URL (YouTube / Vimeo)' : 'Target URL'}
                </label>
                <input
                  type="text"
                  value={activeBlock.url || ''}
                  onChange={(e) => updateBlock(activeBlock.id, { url: e.target.value })}
                  placeholder={activeBlock.type === 'video' ? 'https://www.youtube.com/embed/...' : '/admissions'}
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs focus:outline-none focus:ring-2 focus:ring-[#1d6ef5]"
                />
              </div>
            )}

            {activeBlock.type === 'accordion' && (
              <div className="space-y-2 p-3 rounded-xl bg-slate-50 border border-slate-200">
                <label className="block text-xs font-bold text-slate-700">Accordion Answer / Content (EN)</label>
                <textarea
                  rows={2}
                  value={activeBlock.bodyEn || ''}
                  onChange={(e) => updateBlock(activeBlock.id, { bodyEn: e.target.value })}
                  className="w-full rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs bg-white"
                />
                <label className="block text-xs font-bold text-[#1d6ef5]">Accordion Answer (KM)</label>
                <textarea
                  rows={2}
                  value={activeBlock.bodyKm || ''}
                  onChange={(e) => updateBlock(activeBlock.id, { bodyKm: e.target.value })}
                  className="w-full rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs font-khmer bg-white"
                />
              </div>
            )}

            {activeBlock.type === 'advertising' && (
              <div className="space-y-2 p-3 rounded-xl bg-blue-50/60 border border-blue-200">
                <label className="block text-xs font-bold text-[#0a2558]">Promo Subtitle (EN)</label>
                <input
                  type="text"
                  value={activeBlock.subtitleEn || ''}
                  onChange={(e) => updateBlock(activeBlock.id, { subtitleEn: e.target.value })}
                  className="w-full rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs bg-white"
                />
                <label className="block text-xs font-bold text-[#1d6ef5]">Promo Subtitle (KM)</label>
                <input
                  type="text"
                  value={activeBlock.subtitleKm || ''}
                  onChange={(e) => updateBlock(activeBlock.id, { subtitleKm: e.target.value })}
                  className="w-full rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs font-khmer bg-white"
                />
              </div>
            )}

            {activeBlock.type === 'cards' && (
              <div className="space-y-3 p-3 rounded-xl bg-slate-50 border border-slate-200">
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="block text-[10px] font-bold uppercase text-slate-500 mb-1">Columns</label>
                    <select
                      value={activeBlock.columns || 3}
                      onChange={(e) => updateBlock(activeBlock.id, { columns: Number(e.target.value) })}
                      className="w-full rounded-lg border border-slate-300 px-2 py-1.5 text-xs bg-white font-semibold"
                    >
                      {[1, 2, 3, 4].map((c) => (
                        <option key={c} value={c}>{c} Col</option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-[10px] font-bold uppercase text-slate-500 mb-1">Card Align</label>
                    <select
                      value={activeBlock.cardAlign || 'left'}
                      onChange={(e) => updateBlock(activeBlock.id, { cardAlign: e.target.value })}
                      className="w-full rounded-lg border border-slate-300 px-2 py-1.5 text-xs bg-white font-semibold"
                    >
                      <option value="left">Left</option>
                      <option value="center">Center</option>
                      <option value="right">Right</option>
                    </select>
                  </div>
                </div>

                <div className="flex items-center justify-between pt-1">
                  <span className="text-xs font-bold text-[#0a2558]">Cards ({(activeBlock.items || []).length})</span>
                  <button
                    type="button"
                    onClick={() =>
                      updateBlock(activeBlock.id, {
                        items: [
                          ...(activeBlock.items || []),
                          { badgeEn: '', badgeKm: '', titleEn: 'New Card', titleKm: '', descEn: '', descKm: '', imageUrl: '', url: '', ctaLabelEn: 'Learn More', ctaLabelKm: '' },
                        ],
                      })
                    }
                    className="px-2.5 py-1 rounded-lg bg-[#1d6ef5] text-white text-[11px] font-bold"
                  >
                    + Add Card
                  </button>
                </div>

                <div className="space-y-2.5">
                  {(activeBlock.items || []).map((card, cIdx) => {
                    const updateCard = (patch) => {
                      const next = [...(activeBlock.items || [])];
                      next[cIdx] = { ...next[cIdx], ...patch };
                      updateBlock(activeBlock.id, { items: next });
                    };
                    return (
                      <div key={cIdx} className="p-2.5 rounded-xl bg-white border border-slate-200 space-y-2">
                        <div className="flex items-center justify-between">
                          <span className="text-[11px] font-bold text-slate-600">Card #{cIdx + 1}</span>
                          <button
                            type="button"
                            onClick={() => updateBlock(activeBlock.id, { items: (activeBlock.items || []).filter((_, i) => i !== cIdx) })}
                            className="text-[11px] text-rose-600 font-semibold"
                          >
                            Remove
                          </button>
                        </div>
                        <ImageUploadField
                          label="Card Image (Optional)"
                          folder="pages"
                          value={card.imageUrl || ''}
                          onChange={(imageUrl) => updateCard({ imageUrl })}
                        />
                        <div className="grid grid-cols-2 gap-1.5">
                          <input type="text" placeholder="Badge (EN)" value={card.badgeEn || ''} onChange={(e) => updateCard({ badgeEn: e.target.value })} className="rounded-lg border border-slate-200 px-2 py-1 text-xs" />
                          <input type="text" placeholder="Badge (KM)" value={card.badgeKm || ''} onChange={(e) => updateCard({ badgeKm: e.target.value })} className="rounded-lg border border-slate-200 px-2 py-1 text-xs font-khmer" />
                        </div>
                        <div className="grid grid-cols-2 gap-1.5">
                          <input type="text" placeholder="Title (EN)" value={card.titleEn || ''} onChange={(e) => updateCard({ titleEn: e.target.value })} className="rounded-lg border border-slate-200 px-2 py-1 text-xs font-semibold" />
                          <input type="text" placeholder="Title (KM)" value={card.titleKm || ''} onChange={(e) => updateCard({ titleKm: e.target.value })} className="rounded-lg border border-slate-200 px-2 py-1 text-xs font-khmer" />
                        </div>
                        <textarea rows={2} placeholder="Description (EN)" value={card.descEn || ''} onChange={(e) => updateCard({ descEn: e.target.value })} className="w-full rounded-lg border border-slate-200 px-2 py-1 text-xs" />
                        <textarea rows={2} placeholder="Description (KM)" value={card.descKm || ''} onChange={(e) => updateCard({ descKm: e.target.value })} className="w-full rounded-lg border border-slate-200 px-2 py-1 text-xs font-khmer" />
                        <div className="grid grid-cols-2 gap-1.5">
                          <input type="text" placeholder="Link URL (/admissions)" value={card.url || ''} onChange={(e) => updateCard({ url: e.target.value })} className="rounded-lg border border-slate-200 px-2 py-1 text-xs" />
                          <input type="text" placeholder="CTA Label (EN)" value={card.ctaLabelEn || ''} onChange={(e) => updateCard({ ctaLabelEn: e.target.value })} className="rounded-lg border border-slate-200 px-2 py-1 text-xs" />
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {activeBlock.type === 'split' && (
              <div className="space-y-2.5 p-3 rounded-xl bg-slate-50 border border-slate-200">
                <div>
                  <label className="block text-[10px] font-bold uppercase text-slate-500 mb-1">Image Position</label>
                  <select
                    value={activeBlock.mediaPosition || 'left'}
                    onChange={(e) => updateBlock(activeBlock.id, { mediaPosition: e.target.value })}
                    className="w-full rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs bg-white font-semibold"
                  >
                    <option value="left">Image Left • Content Right</option>
                    <option value="right">Content Left • Image Right</option>
                  </select>
                </div>
                <ImageUploadField
                  label="Split Section Image"
                  folder="pages"
                  value={activeBlock.url || ''}
                  onChange={(url) => updateBlock(activeBlock.id, { url })}
                />
                <label className="block text-xs font-bold text-slate-700">Body Content (EN)</label>
                <textarea rows={2} value={activeBlock.bodyEn || ''} onChange={(e) => updateBlock(activeBlock.id, { bodyEn: e.target.value })} className="w-full rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs bg-white" />
                <label className="block text-xs font-bold text-[#1d6ef5]">Body Content (KM)</label>
                <textarea rows={2} value={activeBlock.bodyKm || ''} onChange={(e) => updateBlock(activeBlock.id, { bodyKm: e.target.value })} className="w-full rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs font-khmer bg-white" />
                <div className="grid grid-cols-2 gap-1.5">
                  <input type="text" placeholder="CTA Label (EN)" value={activeBlock.subtitleEn || ''} onChange={(e) => updateBlock(activeBlock.id, { subtitleEn: e.target.value })} className="rounded-lg border border-slate-200 px-2 py-1 text-xs bg-white" />
                  <input type="text" placeholder="CTA URL (/admissions)" value={activeBlock.items?.[0]?.ctaUrl || ''} onChange={(e) => updateBlock(activeBlock.id, { items: [{ ctaUrl: e.target.value }] })} className="rounded-lg border border-slate-200 px-2 py-1 text-xs bg-white" />
                </div>
              </div>
            )}

            {activeBlock.type === 'divider' && (
              <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 space-y-2">
                <label className="block text-[10px] font-bold uppercase text-slate-500">Divider Style</label>
                <select
                  value={activeBlock.preset || 'solid'}
                  onChange={(e) => updateBlock(activeBlock.id, { preset: e.target.value })}
                  className="w-full rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs bg-white font-semibold"
                >
                  <option value="solid">Solid Line</option>
                  <option value="dashed">Dashed Line</option>
                  <option value="gradient">Brand Gradient Accent</option>
                </select>
              </div>
            )}

            {activeBlock.type === 'table' && (() => {
              const tableData = activeBlock.items?.[0] || {
                headers: ['Column 1', 'Column 2', 'Column 3'],
                rows: [['Value 1', 'Value 2', 'Value 3']],
              };
              const setTable = (nextTable) => updateBlock(activeBlock.id, { items: [nextTable] });
              return (
                <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 space-y-2.5">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-[#0a2558]">Table Builder</span>
                    <div className="flex gap-1">
                      <button
                        type="button"
                        onClick={() => setTable({
                          headers: [...tableData.headers, `Col ${tableData.headers.length + 1}`],
                          rows: tableData.rows.map((r) => [...r, '']),
                        })}
                        className="px-2 py-1 rounded bg-white border border-slate-200 text-[10px] font-bold"
                      >
                        + Col
                      </button>
                      <button
                        type="button"
                        onClick={() => setTable({
                          ...tableData,
                          rows: [...tableData.rows, tableData.headers.map(() => '')],
                        })}
                        className="px-2 py-1 rounded bg-[#1d6ef5] text-white text-[10px] font-bold"
                      >
                        + Row
                      </button>
                    </div>
                  </div>
                  <div className="space-y-1.5 overflow-x-auto">
                    <div className="flex gap-1">
                      {tableData.headers.map((h, hIdx) => (
                        <input
                          key={hIdx}
                          type="text"
                          value={h}
                          onChange={(e) => {
                            const nextH = [...tableData.headers];
                            nextH[hIdx] = e.target.value;
                            setTable({ ...tableData, headers: nextH });
                          }}
                          className="min-w-[70px] flex-1 rounded border border-slate-300 bg-blue-50 px-1.5 py-1 text-[11px] font-bold"
                        />
                      ))}
                    </div>
                    {tableData.rows.map((row, rIdx) => (
                      <div key={rIdx} className="flex gap-1 items-center">
                        {row.map((cell, cIdx) => (
                          <input
                            key={cIdx}
                            type="text"
                            value={cell}
                            onChange={(e) => {
                              const nextR = tableData.rows.map((r, ri) =>
                                ri === rIdx ? r.map((v, ci) => (ci === cIdx ? e.target.value : v)) : r
                              );
                              setTable({ ...tableData, rows: nextR });
                            }}
                            className="min-w-[70px] flex-1 rounded border border-slate-200 bg-white px-1.5 py-1 text-[11px]"
                          />
                        ))}
                        <button
                          type="button"
                          onClick={() => setTable({ ...tableData, rows: tableData.rows.filter((_, i) => i !== rIdx) })}
                          className="text-rose-600 text-xs font-bold px-1"
                        >
                          ×
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              );
            })()}

            {activeBlock.type === 'stats' && (
              <div className="space-y-2.5 p-3 rounded-xl bg-slate-50 border border-slate-200">
                <div className="flex items-center justify-between">
                  <select
                    value={activeBlock.columns || 3}
                    onChange={(e) => updateBlock(activeBlock.id, { columns: Number(e.target.value) })}
                    className="rounded-lg border border-slate-300 px-2 py-1 text-xs bg-white font-semibold"
                  >
                    {[2, 3, 4].map((c) => (
                      <option key={c} value={c}>{c} Columns</option>
                    ))}
                  </select>
                  <button
                    type="button"
                    onClick={() => updateBlock(activeBlock.id, { items: [...(activeBlock.items || []), { value: '100%', labelEn: 'Metric', labelKm: '' }] })}
                    className="px-2.5 py-1 rounded-lg bg-[#1d6ef5] text-white text-[11px] font-bold"
                  >
                    + Add Stat
                  </button>
                </div>
                {(activeBlock.items || []).map((st, sIdx) => {
                  const updateStat = (patch) => {
                    const next = [...(activeBlock.items || [])];
                    next[sIdx] = { ...next[sIdx], ...patch };
                    updateBlock(activeBlock.id, { items: next });
                  };
                  return (
                    <div key={sIdx} className="p-2 rounded-lg bg-white border border-slate-200 space-y-1.5">
                      <div className="flex items-center gap-1.5">
                        <input type="text" placeholder="Value (e.g. 99%)" value={st.value || ''} onChange={(e) => updateStat({ value: e.target.value })} className="w-24 rounded border border-slate-200 px-2 py-1 text-xs font-bold" />
                        <input type="text" placeholder="Label (EN)" value={st.labelEn || ''} onChange={(e) => updateStat({ labelEn: e.target.value })} className="flex-1 rounded border border-slate-200 px-2 py-1 text-xs" />
                        <button type="button" onClick={() => updateBlock(activeBlock.id, { items: (activeBlock.items || []).filter((_, i) => i !== sIdx) })} className="text-[11px] text-rose-600 font-bold px-1">×</button>
                      </div>
                      <input type="text" placeholder="Label (KM)" value={st.labelKm || ''} onChange={(e) => updateStat({ labelKm: e.target.value })} className="w-full rounded border border-slate-200 px-2 py-1 text-xs font-khmer" />
                    </div>
                  );
                })}
              </div>
            )}

            {activeBlock.type === 'gallery' && (
              <div className="space-y-2.5 p-3 rounded-xl bg-slate-50 border border-slate-200">
                <div className="flex items-center justify-between">
                  <select
                    value={activeBlock.columns || 3}
                    onChange={(e) => updateBlock(activeBlock.id, { columns: Number(e.target.value) })}
                    className="rounded-lg border border-slate-300 px-2 py-1 text-xs bg-white font-semibold"
                  >
                    {[2, 3, 4].map((c) => (
                      <option key={c} value={c}>{c} Columns</option>
                    ))}
                  </select>
                  <button
                    type="button"
                    onClick={() =>
                      updateBlock(activeBlock.id, {
                        items: [...(activeBlock.items || []), { image: '', captionEn: 'Photo', captionKm: '' }],
                      })
                    }
                    className="px-2.5 py-1 rounded-lg bg-[#1d6ef5] text-white text-[11px] font-bold"
                  >
                    + Add Photo
                  </button>
                </div>
                {(activeBlock.items || []).map((it, gIdx) => {
                  const updatePhoto = (patch) => {
                    const next = [...(activeBlock.items || [])];
                    next[gIdx] = { ...next[gIdx], ...patch };
                    updateBlock(activeBlock.id, { items: next });
                  };
                  return (
                    <div key={gIdx} className="p-2.5 rounded-lg bg-white border border-slate-200 space-y-2">
                      <div className="flex items-center justify-between text-[11px] font-bold text-[#0a2558]">
                        <span>Photo #{gIdx + 1}</span>
                        <button
                          type="button"
                          onClick={() => updateBlock(activeBlock.id, { items: (activeBlock.items || []).filter((_, i) => i !== gIdx) })}
                          className="text-rose-600"
                        >
                          Remove
                        </button>
                      </div>
                      <ImageUploadField label="Image" value={it.image || ''} onChange={(val) => updatePhoto({ image: val })} category="gallery" />
                      <input type="text" placeholder="Caption (EN)" value={it.captionEn || ''} onChange={(e) => updatePhoto({ captionEn: e.target.value })} className="w-full rounded border border-slate-200 px-2 py-1 text-xs" />
                      <input type="text" placeholder="Caption (KM)" value={it.captionKm || ''} onChange={(e) => updatePhoto({ captionKm: e.target.value })} className="w-full rounded border border-slate-200 px-2 py-1 text-xs font-khmer" />
                    </div>
                  );
                })}
              </div>
            )}

            {activeBlock.type === 'testimonial' && (
              <div className="space-y-2.5 p-3 rounded-xl bg-slate-50 border border-slate-200">
                <input
                  type="text"
                  placeholder="Author Name (e.g. Sokha Chan)"
                  value={activeBlock.subtitleEn || ''}
                  onChange={(e) => updateBlock(activeBlock.id, { subtitleEn: e.target.value })}
                  className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-bold"
                />
                <input
                  type="text"
                  placeholder="Role / Grade (e.g. Parent • Grade 6)"
                  value={activeBlock.subtitleKm || ''}
                  onChange={(e) => updateBlock(activeBlock.id, { subtitleKm: e.target.value })}
                  className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs"
                />
                <ImageUploadField
                  label="Avatar Photo (Optional)"
                  value={activeBlock.url || ''}
                  onChange={(val) => updateBlock(activeBlock.id, { url: val })}
                  category="testimonials"
                />
              </div>
            )}

            {activeBlock.type === 'timeline' && (
              <div className="space-y-2.5 p-3 rounded-xl bg-slate-50 border border-slate-200">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-[#0a2558]">Timeline Steps</span>
                  <button
                    type="button"
                    onClick={() =>
                      updateBlock(activeBlock.id, {
                        items: [
                          ...(activeBlock.items || []),
                          { step: `Step ${(activeBlock.items || []).length + 1}`, titleEn: 'Milestone', titleKm: '', descEn: '', descKm: '' },
                        ],
                      })
                    }
                    className="px-2.5 py-1 rounded-lg bg-[#1d6ef5] text-white text-[11px] font-bold"
                  >
                    + Add Step
                  </button>
                </div>
                {(activeBlock.items || []).map((st, tIdx) => {
                  const updateStepItem = (patch) => {
                    const next = [...(activeBlock.items || [])];
                    next[tIdx] = { ...next[tIdx], ...patch };
                    updateBlock(activeBlock.id, { items: next });
                  };
                  return (
                    <div key={tIdx} className="p-2.5 rounded-lg bg-white border border-slate-200 space-y-1.5">
                      <div className="flex items-center gap-1.5">
                        <input type="text" placeholder="Badge" value={st.step || ''} onChange={(e) => updateStepItem({ step: e.target.value })} className="w-20 rounded border border-slate-200 px-2 py-1 text-xs font-bold" />
                        <input type="text" placeholder="Title (EN)" value={st.titleEn || ''} onChange={(e) => updateStepItem({ titleEn: e.target.value })} className="flex-1 rounded border border-slate-200 px-2 py-1 text-xs font-semibold" />
                        <button type="button" onClick={() => updateBlock(activeBlock.id, { items: (activeBlock.items || []).filter((_, i) => i !== tIdx) })} className="text-rose-600 text-xs font-bold px-1">×</button>
                      </div>
                      <input type="text" placeholder="Title (KM)" value={st.titleKm || ''} onChange={(e) => updateStepItem({ titleKm: e.target.value })} className="w-full rounded border border-slate-200 px-2 py-1 text-xs font-khmer" />
                      <textarea rows={2} placeholder="Description (EN)" value={st.descEn || ''} onChange={(e) => updateStepItem({ descEn: e.target.value })} className="w-full rounded border border-slate-200 px-2 py-1 text-xs" />
                    </div>
                  );
                })}
              </div>
            )}

            {activeBlock.type === 'team' && (
              <div className="space-y-2.5 p-3 rounded-xl bg-slate-50 border border-slate-200">
                <div className="flex items-center justify-between">
                  <select
                    value={activeBlock.columns || 3}
                    onChange={(e) => updateBlock(activeBlock.id, { columns: Number(e.target.value) })}
                    className="rounded-lg border border-slate-300 px-2 py-1 text-xs bg-white font-semibold"
                  >
                    {[2, 3, 4].map((c) => (
                      <option key={c} value={c}>{c} Columns</option>
                    ))}
                  </select>
                  <button
                    type="button"
                    onClick={() =>
                      updateBlock(activeBlock.id, {
                        items: [...(activeBlock.items || []), { image: '', nameEn: 'Mentor Name', roleEn: 'Instructor', roleKm: '', bioEn: '' }],
                      })
                    }
                    className="px-2.5 py-1 rounded-lg bg-[#1d6ef5] text-white text-[11px] font-bold"
                  >
                    + Add Member
                  </button>
                </div>
                {(activeBlock.items || []).map((m, mIdx) => {
                  const updateMember = (patch) => {
                    const next = [...(activeBlock.items || [])];
                    next[mIdx] = { ...next[mIdx], ...patch };
                    updateBlock(activeBlock.id, { items: next });
                  };
                  return (
                    <div key={mIdx} className="p-2.5 rounded-lg bg-white border border-slate-200 space-y-1.5">
                      <div className="flex items-center justify-between text-[11px] font-bold text-[#0a2558]">
                        <span>Member #{mIdx + 1}</span>
                        <button type="button" onClick={() => updateBlock(activeBlock.id, { items: (activeBlock.items || []).filter((_, i) => i !== mIdx) })} className="text-rose-600">Remove</button>
                      </div>
                      <ImageUploadField label="Photo" value={m.image || ''} onChange={(val) => updateMember({ image: val })} category="teachers" />
                      <input type="text" placeholder="Full Name" value={m.nameEn || ''} onChange={(e) => updateMember({ nameEn: e.target.value })} className="w-full rounded border border-slate-200 px-2 py-1 text-xs font-bold" />
                      <input type="text" placeholder="Role (EN)" value={m.roleEn || ''} onChange={(e) => updateMember({ roleEn: e.target.value })} className="w-full rounded border border-slate-200 px-2 py-1 text-xs" />
                      <input type="text" placeholder="Role (KM)" value={m.roleKm || ''} onChange={(e) => updateMember({ roleKm: e.target.value })} className="w-full rounded border border-slate-200 px-2 py-1 text-xs font-khmer" />
                      <textarea rows={2} placeholder="Short Bio" value={m.bioEn || ''} onChange={(e) => updateMember({ bioEn: e.target.value })} className="w-full rounded border border-slate-200 px-2 py-1 text-xs" />
                    </div>
                  );
                })}
              </div>
            )}

            {activeBlock.type === 'download' && (
              <div className="space-y-2.5 p-3 rounded-xl bg-slate-50 border border-slate-200">
                <ImageUploadField
                  label="PDF / Document File"
                  allowFile
                  accept=".pdf,image/*"
                  folder="documents"
                  value={activeBlock.url || ''}
                  onChange={(val) => updateBlock(activeBlock.id, { url: val })}
                />
                <input
                  type="text"
                  placeholder="Button Label (EN)"
                  value={activeBlock.subtitleEn || ''}
                  onChange={(e) => updateBlock(activeBlock.id, { subtitleEn: e.target.value })}
                  className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs"
                />
                <input
                  type="text"
                  placeholder="Button Label (KM)"
                  value={activeBlock.subtitleKm || ''}
                  onChange={(e) => updateBlock(activeBlock.id, { subtitleKm: e.target.value })}
                  className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-khmer"
                />
                <textarea
                  rows={2}
                  placeholder="Description (EN)"
                  value={activeBlock.bodyEn || ''}
                  onChange={(e) => updateBlock(activeBlock.id, { bodyEn: e.target.value })}
                  className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs"
                />
              </div>
            )}

            {activeBlock.type === 'map' && (
              <div className="space-y-3 p-3 rounded-xl bg-slate-50 border border-slate-200">
                <div className="grid grid-cols-1 gap-2">
                  <input
                    type="text"
                    placeholder="Campus Address (EN)"
                    value={activeBlock.subtitleEn || ''}
                    onChange={(e) => updateBlock(activeBlock.id, { subtitleEn: e.target.value })}
                    className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs"
                  />
                  <input
                    type="text"
                    placeholder="Campus Address (KM)"
                    value={activeBlock.subtitleKm || ''}
                    onChange={(e) => updateBlock(activeBlock.id, { subtitleKm: e.target.value })}
                    className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-khmer"
                  />
                </div>
                <CambodiaAddressPicker
                  label="Quick Fill Campus Address from Cambodia MEF Dataset"
                  value={activeBlock.items?.[0] || undefined}
                  onChange={(addr) => {
                    const addrEn = formatCambodiaAddress(addr, 'en');
                    const addrKm = formatCambodiaAddress(addr, 'km');
                    const embedUrl =
                      addr.mapEmbedUrl ||
                      (addr.gpsCoords
                        ? `https://maps.google.com/maps?q=${encodeURIComponent(addr.gpsCoords)}&z=15&output=embed`
                        : addrEn
                          ? `https://maps.google.com/maps?q=${encodeURIComponent(addrEn)}&z=14&output=embed`
                          : activeBlock.url || '');
                    updateBlock(activeBlock.id, {
                      items: [addr],
                      subtitleEn: addrEn || activeBlock.subtitleEn || '',
                      subtitleKm: addrKm || activeBlock.subtitleKm || '',
                      url: embedUrl,
                    });
                  }}
                />
                <input
                  type="text"
                  placeholder="Google Maps Embed URL"
                  value={activeBlock.url || ''}
                  onChange={(e) => updateBlock(activeBlock.id, { url: e.target.value })}
                  className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-[11px] font-mono text-slate-600"
                />
              </div>
            )}

            {/* Text Style */}
            <div className="space-y-2.5 pt-2 border-t border-slate-100">
              <label className="block text-[11px] font-bold text-slate-700">Text Style</label>
              <div className="flex flex-wrap items-center gap-1.5">
                {[
                  { key: 'underline', icon: Underline },
                  { key: 'strikethrough', icon: Strikethrough },
                  { key: 'italic', icon: Italic },
                  { key: 'bold', icon: Bold },
                ].map((s) => {
                  const Icon = s.icon;
                  return (
                    <button
                      key={s.key}
                      type="button"
                      onClick={() => updateBlock(activeBlock.id, { [s.key]: !activeBlock[s.key] })}
                      className={`p-2 rounded-lg border text-xs transition ${
                        activeBlock[s.key]
                          ? 'bg-[#0a2558] text-white border-[#0a2558]'
                          : 'border-slate-200 text-slate-600 hover:bg-slate-50'
                      }`}
                    >
                      <Icon className="w-3.5 h-3.5" />
                    </button>
                  );
                })}
                <select
                  value={activeBlock.fontSize || ''}
                  onChange={(e) => updateBlock(activeBlock.id, { fontSize: e.target.value })}
                  className="flex-1 min-w-[100px] rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs bg-white"
                >
                  <option value="">Font Size</option>
                  {['12px', '14px', '16px', '18px', '20px', '24px', '28px', '32px'].map((sz) => (
                    <option key={sz} value={sz}>{sz}</option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <span className="block text-[10px] font-semibold text-slate-500 mb-1">Line Height</span>
                  <select
                    value={activeBlock.lineHeight || ''}
                    onChange={(e) => updateBlock(activeBlock.id, { lineHeight: e.target.value })}
                    className="w-full rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs bg-white"
                  >
                    <option value="">Default</option>
                    <option value="1.25">Tight (1.25)</option>
                    <option value="1.5">Normal (1.5)</option>
                    <option value="1.75">Relaxed (1.75)</option>
                    <option value="2">Loose (2.0)</option>
                  </select>
                </div>
                <div>
                  <span className="block text-[10px] font-semibold text-slate-500 mb-1">Letter Spacing</span>
                  <select
                    value={activeBlock.letterSpacing || ''}
                    onChange={(e) => updateBlock(activeBlock.id, { letterSpacing: e.target.value })}
                    className="w-full rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs bg-white"
                  >
                    <option value="">Normal</option>
                    <option value="-0.02em">Tight</option>
                    <option value="0.04em">Wide</option>
                    <option value="0.08em">Wider</option>
                  </select>
                </div>
              </div>

              <div>
                <span className="block text-[10px] font-semibold text-slate-500 mb-1.5">Text Color</span>
                <div className="flex flex-wrap items-center gap-2">
                  {TEXT_COLORS.map((c) => (
                    <button
                      key={c}
                      type="button"
                      onClick={() => updateBlock(activeBlock.id, { color: c })}
                      style={{ backgroundColor: c }}
                      className={`w-6 h-6 rounded-full border-2 transition ${
                        activeBlock.color === c ? 'border-slate-900 scale-110' : 'border-white shadow-sm'
                      }`}
                    />
                  ))}
                  <input
                    type="color"
                    value={activeBlock.color || '#0f172a'}
                    onChange={(e) => updateBlock(activeBlock.id, { color: e.target.value })}
                    className="w-6 h-6 rounded border border-slate-200 cursor-pointer"
                    title="Custom color"
                  />
                </div>
              </div>
            </div>

            {/* Alignment */}
            <div className="pt-2 border-t border-slate-100">
              <label className="block text-[11px] font-bold text-slate-700 mb-1.5">Alignment</label>
              <div className="inline-flex gap-1 bg-slate-50 p-1 rounded-xl border border-slate-200">
                {[
                  { key: 'left', icon: AlignLeft },
                  { key: 'center', icon: AlignCenter },
                  { key: 'right', icon: AlignRight },
                  { key: 'justify', icon: AlignJustify },
                ].map((a) => {
                  const Icon = a.icon;
                  return (
                    <button
                      key={a.key}
                      type="button"
                      onClick={() => updateBlock(activeBlock.id, { align: a.key })}
                      className={`p-2 rounded-lg text-xs transition ${
                        activeBlock.align === a.key
                          ? 'bg-rose-50 text-rose-700 border border-rose-200'
                          : 'text-slate-600 hover:bg-white'
                      }`}
                    >
                      <Icon className="w-3.5 h-3.5" />
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Container Fill + Presets */}
            <div className="space-y-2.5 pt-2 border-t border-slate-100">
              <div className="flex items-center justify-between">
                <label className="text-[11px] font-bold text-slate-700">Container Fill</label>
                <div className="inline-flex rounded-lg border border-slate-200 p-0.5 bg-slate-50 text-[10px] font-bold">
                  {['compact', 'normal', 'boxed'].map((m) => (
                    <button
                      key={m}
                      type="button"
                      onClick={() => updateBlock(activeBlock.id, { containerMode: m })}
                      className={`px-2 py-0.5 rounded-md capitalize transition ${
                        (activeBlock.containerMode || 'normal') === m ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-500'
                      }`}
                    >
                      {m}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <span className="block text-[10px] font-semibold text-slate-500 mb-1.5">Callout &amp; Highlight Preset</span>
                <div className="grid grid-cols-3 gap-1.5">
                  {CALLOUT_PRESETS.map((p) => (
                    <button
                      key={p.id}
                      type="button"
                      onClick={() => updateBlock(activeBlock.id, { preset: p.id })}
                      className={`flex items-center gap-1.5 px-2 py-1.5 rounded-lg border text-[10px] font-semibold transition ${
                        (activeBlock.preset || 'none') === p.id
                          ? 'border-[#1d6ef5] bg-blue-50 text-[#1d6ef5]'
                          : 'border-slate-200 text-slate-600 hover:bg-slate-50'
                      }`}
                    >
                      <span className={`w-2 h-2 rounded-full shrink-0 ${p.dot}`} />
                      <span className="truncate">{p.label}</span>
                    </button>
                  ))}
                </div>
              </div>

              <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-2.5 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-[10px] font-semibold text-slate-600">Background Fill</span>
                  <div className="flex gap-1.5">
                    {BG_FILLS.map((bg, i) => (
                      <button
                        key={i}
                        type="button"
                        onClick={() => updateBlock(activeBlock.id, { bgColor: bg })}
                        style={{ backgroundColor: bg || '#ffffff' }}
                        className={`w-5 h-5 rounded-md border ${
                          (activeBlock.bgColor || '') === bg ? 'border-rose-500 ring-1 ring-rose-300' : 'border-slate-300'
                        }`}
                      />
                    ))}
                  </div>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-[10px] font-semibold text-slate-600">Left Accent Quote Bar</span>
                  <div className="flex gap-1.5">
                    {ACCENT_BARS.map((bar, i) => (
                      <button
                        key={i}
                        type="button"
                        onClick={() => updateBlock(activeBlock.id, { accentBarColor: bar })}
                        style={{ backgroundColor: bar || '#ffffff' }}
                        className={`w-5 h-5 rounded-md border ${
                          (activeBlock.accentBarColor || '') === bar ? 'border-rose-500 ring-1 ring-rose-300' : 'border-slate-300'
                        }`}
                      />
                    ))}
                  </div>
                </div>
              </div>
            </div>

            {/* Spacing & Dimensions */}
            <div className="grid grid-cols-2 gap-2.5 pt-2 border-t border-slate-100">
              <NumberStepper label="Top (px)" value={activeBlock.marginTop} onChange={(v) => updateBlock(activeBlock.id, { marginTop: v })} />
              <NumberStepper label="Bottom (px)" value={activeBlock.marginBottom} onChange={(v) => updateBlock(activeBlock.id, { marginBottom: v })} />
              <NumberStepper label="Left (px)" value={activeBlock.marginLeft} onChange={(v) => updateBlock(activeBlock.id, { marginLeft: v })} />
              <NumberStepper label="Right (px)" value={activeBlock.marginRight} onChange={(v) => updateBlock(activeBlock.id, { marginRight: v })} />
              <NumberStepper label="Height (px, 0=auto)" value={activeBlock.height} step={10} max={800} onChange={(v) => updateBlock(activeBlock.id, { height: v })} />
              <NumberStepper label="Width (px, 0=auto)" value={activeBlock.width} step={10} max={800} onChange={(v) => updateBlock(activeBlock.id, { width: v })} />
            </div>
          </>
        )}
      </div>
    </div>
  );
}
