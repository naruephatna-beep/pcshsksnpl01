import {
  PlanTypeDeadlineConfig,
  PlanStatusConfig,
  StatusColor,
  LessonPlan,
  EvaluationType,
  AssignmentSubmission,
  DynamicFormField,
} from '../types';

export const STORAGE_KEY_DEADLINES = 'lp_deadline_configs';
export const STORAGE_KEY_STATUSES = 'lp_status_configs';
export const STORAGE_KEY_SUBMISSIONS = 'lp_assignment_submissions';

export const DEFAULT_DEADLINE_CONFIGS: PlanTypeDeadlineConfig[] = [
  {
    id: 'type_summary',
    name: 'แผนการจัดการเรียนรู้ฉบับย่อ',
    description: 'แผนการสอนแบบย่อ 1-2 หน้า สรุปจุดประสงค์ สาระการเรียนรู้ และกิจกรรมสำคัญ',
    academic_year: '2569',
    semester: '2',
    start_date: '2026-08-01',
    start_time: '08:30',
    end_date: '2026-08-16',
    end_time: '16:30',
    allow_late: true,
    is_active: true,
    evaluation_type: 'approval_only', // ตรวจแค่อนุมัติ/ไม่อนุมัติ ไม่ต้องให้คะแนน
    notes: 'ส่งก่อนเปิดภาคเรียนอย่างน้อย 1 สัปดาห์',
    sample_url: 'https://docs.google.com/document/d/1sample_summary_plan/edit?usp=sharing',
    sample_title: 'แบบฟอร์มแผนการสอนฉบับย่อ 1-2 หน้า (Google Docs)',
  },
  {
    id: 'type_full',
    name: 'แผนการจัดการเรียนรู้ฉบับสมบูรณ์',
    description: 'แผนการจัดการเรียนรู้เชิงรุก (Active Learning) ฉบับสมบูรณ์ พร้อมแบบวัดและประเมินผล',
    academic_year: '2569',
    semester: '2',
    start_date: '2026-08-01',
    start_time: '08:30',
    end_date: '2026-08-18',
    end_time: '23:59',
    allow_late: true,
    is_active: true,
    evaluation_type: 'rubric_score', // ตรวจแบบให้คะแนนรูบริก 100 คะแนน
    notes: 'ส่งไฟล์ PDF ทางลิงก์ พร้อมบันทึกข้อเสนอแนะและแบบรูบริกส์',
    sample_url: 'https://drive.google.com/file/d/1sample_active_learning_plan/view?usp=sharing',
    sample_title: 'ตัวอย่างแผนจัดการเรียนรู้เชิงรุก (Active Learning) ฉบับสมบูรณ์ (PDF)',
  },
  {
    id: 'type_classroom_research_2569_2',
    name: 'ประเด็นการวิจัยในชั้นเรียน ภาคเรียนที่ 2 ปีการศึกษา 2569',
    description: 'แบบเสนอประเด็นและกรอบการวิจัยในชั้นเรียน เพื่อพัฒนาคุณภาพผู้เรียนและแก้ปัญหาในการจัดการเรียนรู้',
    academic_year: '2569',
    semester: '2',
    start_date: '2026-10-01',
    start_time: '08:30',
    end_date: '2026-11-30',
    end_time: '16:30',
    allow_late: true,
    is_active: true,
    evaluation_type: 'approval_only',
    notes: 'ดึงข้อมูลครูอัตโนมัติ กรอกรายละเอียดประเด็นวิจัย และแนบเอกสารไฟล์ประกอบ',
    sample_url: 'https://docs.google.com/document/d/1sample_classroom_research_one_page/edit?usp=sharing',
    sample_title: 'แบบฟอร์มวิจัยในชั้นเรียนหน้าเดียว (Google Docs)',
    example_documents: [
      {
        title: 'แนวทางการเขียนประเด็นวิจัยในชั้นเรียน (PDF)',
        url: 'https://drive.google.com/file/d/1sample_research_guideline/view',
      },
    ],
    fields: [
      {
        id: 'fld_teacher_name',
        type: 'user_profile',
        label: 'ครูผู้สอน',
        description: 'ดึงชื่อและนามสกุลจากบัญชีผู้ใช้โดยอัตโนมัติ (อ่านอย่างเดียว)',
        required: true,
        profile_key: 'name',
        order: 1,
      },
      {
        id: 'fld_learning_area',
        type: 'user_profile',
        label: 'กลุ่มสาระการเรียนรู้',
        description: 'ดึงจากข้อมูลครูเดิมเมื่อมี (อ่านอย่างเดียว)',
        required: true,
        profile_key: 'learning_area',
        order: 2,
      },
      {
        id: 'fld_research_format',
        type: 'select',
        label: 'รูปแบบรายงานวิจัย',
        description: 'เลือกรูปแบบการจัดทำรายงานวิจัยในชั้นเรียน',
        required: true,
        options: [
          'วิจัยในชั้นเรียนแบบหน้าเดียว',
          'วิจัยในชั้นเรียนแบบกึ่งทางการ',
          'วิจัยในชั้นเรียนแบบ 5 บท',
        ],
        order: 3,
      },
      {
        id: 'fld_subject',
        type: 'text',
        label: 'รายวิชา',
        placeholder: 'เช่น ว31101 ฟิสิกส์ 1 หรือ ค22101 คณิตศาสตร์พื้นฐาน',
        required: true,
        order: 4,
      },
      {
        id: 'fld_content_topic',
        type: 'text',
        label: 'เนื้อหา / เรื่อง',
        placeholder: 'เช่น การเคลื่อนที่ในหนึ่งมิติ หรือ วงจรไฟฟ้า',
        required: true,
        order: 5,
      },
      {
        id: 'fld_target_students',
        type: 'text',
        label: 'นักเรียนกลุ่มเป้าหมาย',
        placeholder: 'เช่น นักเรียนชั้น ม.4/1 จำนวน 30 คน',
        required: true,
        order: 6,
      },
      {
        id: 'fld_research_issue',
        type: 'textarea',
        label: 'ประเด็นการวิจัย',
        description: 'ระบุว่าต้องการแก้ปัญหา ส่งเสริม หรือพัฒนาอะไร ในการจัดการเรียนรู้',
        placeholder: 'อธิบายปัญหาที่พบในชั้นเรียน หรือจุดที่ต้องการส่งเสริมพัฒนาการเรียนรู้...',
        required: true,
        order: 7,
      },
      {
        id: 'fld_methodology',
        type: 'textarea',
        label: 'วิธีการดำเนินงาน',
        description: 'ระบุว่าจะใช้วิธีใดในการแก้ปัญหา ส่งเสริม หรือพัฒนา (เช่น นวัตกรรม เทคนิคการสอน สื่อ)',
        placeholder: 'อธิบายกระบวนการ ขั้นตอน นวัตกรรม หรือเทคนิคการสอนที่จะนำมาใช้...',
        required: true,
        order: 8,
      },
      {
        id: 'fld_attachment',
        type: 'file',
        label: 'ลิงก์ไฟล์เอกสาร / แผนการสอน (PDF หรือ Google Drive)',
        description: 'ระบุลิงก์ไฟล์ PDF เช่น Google Drive, OneDrive หรือลิงก์ตรง .pdf (ตั้งค่าแชร์ให้ทุกคนที่มีลิงก์ดูได้ เพื่อประหยัดโควต้าเซิร์ฟเวอร์)',
        required: true,
        file_config: {
          submission_mode: 'link_only',
          require_link_only: true,
          allow_link: true,
          max_files: 1,
          allowed_types: ['.pdf'],
          max_size_mb: 25,
        },
        order: 9,
      },
    ],
  },
];

export const DEFAULT_STATUS_CONFIGS: PlanStatusConfig[] = [
  {
    id: 'submitted',
    label: 'รอตรวจ',
    color: 'amber',
    description: 'ส่งแผนแล้ว อยู่ระหว่างรอฝ่ายวิชาการ/ผู้ตรวจประเมินตรวจ',
    is_system: true,
  },
  {
    id: 'approved',
    label: 'อนุมัติแล้ว',
    color: 'emerald',
    description: 'แผนผ่านเกณฑ์การประเมินและได้รับอนุมัติการสอนเรียบร้อย',
    is_system: true,
  },
  {
    id: 'needs_revision',
    label: 'ส่งกลับแก้ไข',
    color: 'rose',
    description: 'มีข้อเสนอแนะจากผู้ตรวจ ครูผู้สอนต้องปรับปรุงแล้วส่งใหม่',
    is_system: true,
  },
  {
    id: 'late',
    label: 'ส่งล่าช้า (เลยกำหนด)',
    color: 'orange',
    description: 'ส่งแผนเกินวันและเวลาที่กำหนดไว้สำหรับประเภทเอกสารนี้',
    is_system: true,
  },
];

/**
 * Load saved deadline configs from LocalStorage or fall back to defaults
 */
export function getSavedDeadlineConfigs(): PlanTypeDeadlineConfig[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY_DEADLINES);
    if (raw) {
      const parsed: PlanTypeDeadlineConfig[] = JSON.parse(raw);
      if (Array.isArray(parsed) && parsed.length > 0) {
        return parsed;
      }
    }
  } catch (e) {
    console.error('Failed to parse deadline configs:', e);
  }
  return DEFAULT_DEADLINE_CONFIGS;
}

/**
 * Save deadline configs to LocalStorage
 */
export function saveDeadlineConfigs(configs: PlanTypeDeadlineConfig[]): void {
  try {
    localStorage.setItem(STORAGE_KEY_DEADLINES, JSON.stringify(configs));
  } catch (e) {
    console.error('Failed to save deadline configs:', e);
  }
}

/**
 * Load saved dynamic assignment submissions from LocalStorage
 */
export function getSavedSubmissions(): AssignmentSubmission[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY_SUBMISSIONS);
    if (raw) {
      const parsed: AssignmentSubmission[] = JSON.parse(raw);
      if (Array.isArray(parsed)) {
        return parsed;
      }
    }
  } catch (e) {
    console.error('Failed to parse submissions:', e);
  }
  return [];
}

/**
 * Save dynamic assignment submissions to LocalStorage
 */
export function saveSubmissions(submissions: AssignmentSubmission[]): void {
  try {
    localStorage.setItem(STORAGE_KEY_SUBMISSIONS, JSON.stringify(submissions));
  } catch (e) {
    console.error('Failed to save submissions:', e);
  }
}

/**
 * Determine evaluation type ('rubric_score' or 'approval_only') for a given plan type
 */
export function getPlanEvaluationType(
  planTypeOrName?: string,
  configs?: PlanTypeDeadlineConfig[]
): EvaluationType {
  if (!planTypeOrName) return 'rubric_score';
  const allConfigs = configs && configs.length > 0 ? configs : getSavedDeadlineConfigs();
  const trimmed = planTypeOrName.trim().toLowerCase();
  const found = allConfigs.find((c) => (c.name || '').trim().toLowerCase() === trimmed);
  if (found && found.evaluation_type) {
    return found.evaluation_type;
  }
  // Smart default: if the title mentions 'ฉบับย่อ' or 'ย่อ', default to 'approval_only', else 'rubric_score'
  if (trimmed.includes('ฉบับย่อ') || trimmed.includes('ย่อ')) {
    return 'approval_only';
  }
  return 'rubric_score';
}

/**
 * Load saved status configs from LocalStorage or fall back to defaults
 */
export function getSavedStatusConfigs(): PlanStatusConfig[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY_STATUSES);
    if (raw) {
      const parsed: PlanStatusConfig[] = JSON.parse(raw);
      if (Array.isArray(parsed) && parsed.length > 0) {
        return parsed;
      }
    }
  } catch (e) {
    console.error('Failed to parse status configs:', e);
  }
  return DEFAULT_STATUS_CONFIGS;
}

/**
 * Save status configs to LocalStorage
 */
export function saveStatusConfigs(configs: PlanStatusConfig[]): void {
  try {
    localStorage.setItem(STORAGE_KEY_STATUSES, JSON.stringify(configs));
  } catch (e) {
    console.error('Failed to save status configs:', e);
  }
}

/**
 * Parses date string (ISO, 'YYYY-MM-DD HH:mm', or legacy Thai BE 'D/M/YYYY HH:mm น.') safely to Date or null
 */
export function parseDateOrNull(dateStr?: string | Date | null): Date | null {
  if (!dateStr) return null;
  if (dateStr instanceof Date) {
    return isNaN(dateStr.getTime()) ? null : dateStr;
  }
  const clean = String(dateStr).trim();
  if (!clean) return null;

  // 1. Format: YYYY-MM-DD HH:mm(:ss)?
  if (/^\d{4}-\d{2}-\d{2}\s+\d{2}:\d{2}/.test(clean)) {
    const [d, t] = clean.split(/\s+/);
    const timePart = t.length === 5 ? `${t}:00` : t;
    const parsed = new Date(`${d}T${timePart}`);
    if (!isNaN(parsed.getTime())) return parsed;
  }

  // 2. Legacy Thai BE format: e.g. "3/12/2569 09:15 น. (ส่งแก้ไขใหม่)" or "3/12/2569"
  const thaiMatch = clean.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})(?:\s+(\d{1,2}):(\d{2}))?/);
  if (thaiMatch) {
    const day = Number(thaiMatch[1]);
    const month = Number(thaiMatch[2]);
    const rawYear = Number(thaiMatch[3]);
    const yearCE = rawYear >= 2400 ? rawYear - 543 : rawYear;
    const hour = thaiMatch[4] ? Number(thaiMatch[4]) : 0;
    const minute = thaiMatch[5] ? Number(thaiMatch[5]) : 0;
    const parsed = new Date(yearCE, month - 1, day, hour, minute, 0);
    if (!isNaN(parsed.getTime())) return parsed;
  }

  // 3. Standard Date / ISO fallback
  const d = new Date(clean);
  return isNaN(d.getTime()) ? null : d;
}

/**
 * Parses date string safely to Date (falls back to current Date when empty/invalid)
 */
export function parseDateSafe(dateStr?: string): Date {
  return parseDateOrNull(dateStr) || new Date();
}

/**
 * Returns numeric epoch ms for sorting (returns 0 if invalid/empty)
 */
export function parseDateTimestamp(dateStr?: string | Date | null): number {
  const d = parseDateOrNull(dateStr);
  return d ? d.getTime() : 0;
}

/**
 * Formats a Date or string into short Thai date e.g. "2 ธ.ค. 2569"
 */
export function formatThaiShortDate(dateInput?: Date | string | null): string {
  const d = parseDateOrNull(dateInput);
  if (!d) return '-';
  return d.toLocaleDateString('th-TH', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}

/**
 * Constructs a Date object from date (YYYY-MM-DD) and time (HH:mm)
 */
export function constructDateTime(dateStr: string, timeStr: string = '23:59'): Date {
  const time = timeStr && timeStr.trim() ? timeStr.trim() : '23:59';
  const cleanTime = time.length === 5 ? `${time}:00` : time;
  return new Date(`${dateStr}T${cleanTime}`);
}

/**
 * Formats a Date or ISO string into friendly Thai readable string
 * e.g. "16 ส.ค. 2569 เวลา 16:30 น."
 */
export function formatThaiDateTime(dateInput: Date | string): string {
  const d = parseDateOrNull(dateInput);
  if (!d) return '-';

  const day = d.getDate();
  const months = [
    'ม.ค.',
    'ก.พ.',
    'มี.ค.',
    'เม.ย.',
    'พ.ค.',
    'มิ.ย.',
    'ก.ค.',
    'ส.ค.',
    'ก.ย.',
    'ต.ค.',
    'พ.ย.',
    'ธ.ค.',
  ];
  const month = months[d.getMonth()];
  const yearBE = d.getFullYear() + (d.getFullYear() < 2500 ? 543 : 0);
  const hours = String(d.getHours()).padStart(2, '0');
  const minutes = String(d.getMinutes()).padStart(2, '0');

  return `${day} ${month} ${yearBE} เวลา ${hours}:${minutes} น.`;
}

/**
 * Formats a deadline configuration to friendly display
 */
export function formatDeadlineRange(config: PlanTypeDeadlineConfig): string {
  const startStr = `${config.start_date} ${config.start_time}`;
  const endStr = `${config.end_date} ${config.end_time}`;
  return `${formatThaiDateTime(startStr)} - ${formatThaiDateTime(endStr)}`;
}

export interface SubmissionTimelinessResult {
  isLate: boolean;
  delayText: string;
  diffMinutes: number;
  deadlineDate: Date | null;
  formattedDeadline: string;
  configFound: boolean;
  allowLate: boolean;
  hasStarted: boolean;
  startDate: Date | null;
}

/**
 * Checks whether a given plan submission is late according to the document type's deadline
 */
export function checkSubmissionTimeliness(
  planType: string,
  submittedAtInput: string | Date,
  configs?: PlanTypeDeadlineConfig[]
): SubmissionTimelinessResult {
  const deadlineConfigs = configs || getSavedDeadlineConfigs();
  const normalize = (val?: string) => String(val || '').trim().toLowerCase();
  const pType = normalize(planType);

  const targetConfig = deadlineConfigs.find((c) => {
    const cName = normalize(c.name);
    const cId = normalize(c.id);
    if (cName === pType || cId === pType) return true;
    if (cId === 'type_summary' && pType.includes('ย่อ')) return true;
    if (cId === 'type_full' && (pType.includes('สมบูรณ์') || pType.includes('active learning'))) return true;
    if ((cId.includes('research') || cName.includes('วิจัย')) && pType.includes('วิจัย')) return true;
    return false;
  });

  const subDate =
    typeof submittedAtInput === 'string'
      ? parseDateSafe(submittedAtInput)
      : submittedAtInput;

  if (!targetConfig) {
    return {
      isLate: false,
      delayText: 'ตรงเวลา',
      diffMinutes: 0,
      deadlineDate: null,
      formattedDeadline: 'ไม่ระบุกำหนดส่ง',
      configFound: false,
      allowLate: true,
      hasStarted: true,
      startDate: null,
    };
  }

  const deadlineDate = constructDateTime(
    targetConfig.end_date,
    targetConfig.end_time || '23:59'
  );
  const startDate = constructDateTime(
    targetConfig.start_date,
    targetConfig.start_time || '00:00'
  );

  const subTime = subDate.getTime();
  const deadTime = deadlineDate.getTime();
  const startTime = startDate.getTime();

  const isLate = subTime > deadTime;
  const hasStarted = subTime >= startTime;

  let delayText = 'ตรงเวลา';
  const diffMs = Math.abs(subTime - deadTime);
  const diffMinutes = Math.floor(diffMs / (1000 * 60));
  const diffHours = Math.floor(diffMinutes / 60);
  const diffDays = Math.floor(diffHours / 24);
  const remainingHours = diffHours % 24;

  if (isLate) {
    if (diffDays > 0) {
      delayText = `ส่งช้ากว่ากำหนด ${diffDays} วัน ${remainingHours > 0 ? `${remainingHours} ชม.` : ''}`.trim();
    } else if (diffHours > 0) {
      delayText = `ส่งช้ากว่ากำหนด ${diffHours} ชั่วโมง`;
    } else {
      delayText = `ส่งช้ากว่ากำหนด ${Math.max(1, diffMinutes)} นาที`;
    }
  } else {
    if (diffDays > 0) {
      delayText = `ส่งตรงเวลา (ก่อนกำหนด ${diffDays} วัน)`;
    } else {
      delayText = 'ส่งตรงเวลา';
    }
  }

  return {
    isLate,
    delayText,
    diffMinutes: isLate ? diffMinutes : -diffMinutes,
    deadlineDate,
    formattedDeadline: formatThaiDateTime(deadlineDate),
    configFound: true,
    allowLate: targetConfig.allow_late ?? true,
    hasStarted,
    startDate,
  };
}

/**
 * Checks if a plan is late (either explicitly flagged by admin or computed by deadline)
 */
export function isPlanLate(
  plan: LessonPlan,
  configs?: PlanTypeDeadlineConfig[]
): boolean {
  if (plan.is_late !== undefined) {
    return plan.is_late;
  }
  const result = checkSubmissionTimeliness(plan.plan_type, plan.submitted_at, configs);
  return result.isLate;
}

/**
 * Returns Tailwind color style classes for a given status color key
 */
export function getStatusStyle(color: StatusColor = 'indigo'): {
  bg: string;
  text: string;
  border: string;
  badge: string;
  dot: string;
} {
  switch (color) {
    case 'emerald':
      return {
        bg: 'bg-emerald-50',
        text: 'text-emerald-700',
        border: 'border-emerald-200',
        badge: 'bg-emerald-100 text-emerald-800 border-emerald-200',
        dot: 'bg-emerald-500',
      };
    case 'amber':
      return {
        bg: 'bg-amber-50',
        text: 'text-amber-700',
        border: 'border-amber-200',
        badge: 'bg-amber-100 text-amber-800 border-amber-200',
        dot: 'bg-amber-500',
      };
    case 'rose':
      return {
        bg: 'bg-rose-50',
        text: 'text-rose-700',
        border: 'border-rose-200',
        badge: 'bg-rose-100 text-rose-800 border-rose-200',
        dot: 'bg-rose-500',
      };
    case 'orange':
      return {
        bg: 'bg-orange-50',
        text: 'text-orange-700',
        border: 'border-orange-200',
        badge: 'bg-orange-100 text-orange-800 border-orange-200',
        dot: 'bg-orange-500',
      };
    case 'sky':
      return {
        bg: 'bg-sky-50',
        text: 'text-sky-700',
        border: 'border-sky-200',
        badge: 'bg-sky-100 text-sky-800 border-sky-200',
        dot: 'bg-sky-500',
      };
    case 'purple':
      return {
        bg: 'bg-purple-50',
        text: 'text-purple-700',
        border: 'border-purple-200',
        badge: 'bg-purple-100 text-purple-800 border-purple-200',
        dot: 'bg-purple-500',
      };
    case 'slate':
      return {
        bg: 'bg-slate-100',
        text: 'text-slate-700',
        border: 'border-slate-300',
        badge: 'bg-slate-200 text-slate-800 border-slate-300',
        dot: 'bg-slate-500',
      };
    case 'indigo':
    default:
      return {
        bg: 'bg-indigo-50',
        text: 'text-indigo-700',
        border: 'border-indigo-200',
        badge: 'bg-indigo-100 text-indigo-800 border-indigo-200',
        dot: 'bg-indigo-500',
      };
  }
}

/**
 * Returns formatted status info for a plan
 */
export function getPlanStatusInfo(
  statusId: string,
  statusConfigs?: PlanStatusConfig[]
): {
  id: string;
  label: string;
  color: StatusColor;
  style: ReturnType<typeof getStatusStyle>;
} {
  const configs = statusConfigs || getSavedStatusConfigs();
  const found = configs.find((c) => c.id === statusId);

  if (found) {
    return {
      id: found.id,
      label: found.label,
      color: found.color,
      style: getStatusStyle(found.color),
    };
  }

  // Fallback defaults if id matches traditional keys
  if (statusId === 'approved') {
    return {
      id: 'approved',
      label: 'อนุมัติแล้ว',
      color: 'emerald',
      style: getStatusStyle('emerald'),
    };
  }
  if (statusId === 'needs_revision') {
    return {
      id: 'needs_revision',
      label: 'ส่งกลับแก้ไข',
      color: 'rose',
      style: getStatusStyle('rose'),
    };
  }
  if (statusId === 'late') {
    return {
      id: 'late',
      label: 'ส่งล่าช้า (เลยกำหนด)',
      color: 'orange',
      style: getStatusStyle('orange'),
    };
  }

  return {
    id: statusId || 'submitted',
    label: statusId || 'รอตรวจ',
    color: 'amber',
    style: getStatusStyle('amber'),
  };
}

export interface TaskTimeStatus {
  isOverdue: boolean;
  days: number;
  hours: number;
  minutes: number;
  statusText: string; // e.g. "เลยกำหนดส่งแล้ว 5 วัน" หรือ "เหลือเวลาอีก 3 วัน 4 ชั่วโมง"
  badgeText: string; // e.g. "เลยกำหนด 5 วัน" หรือ "เหลือ 3 วัน"
  deadlineDate: Date;
  deadlineFormatted: string;
}

/**
 * Calculates whether a task is overdue, how many days it is overdue, or how much time remains
 */
export function calculateTaskTimeStatus(
  endDateStr: string,
  endTimeStr: string = '23:59'
): TaskTimeStatus {
  const deadlineDate = constructDateTime(endDateStr, endTimeStr);
  const now = new Date();
  const diffMs = deadlineDate.getTime() - now.getTime();
  const isOverdue = diffMs < 0;
  const absMs = Math.abs(diffMs);

  const days = Math.floor(absMs / (1000 * 60 * 60 * 24));
  const hours = Math.floor((absMs % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60));
  const minutes = Math.floor((absMs % (1000 * 60 * 60)) / (1000 * 60));

  let statusText = '';
  let badgeText = '';

  if (isOverdue) {
    if (days > 0) {
      statusText = `เลยกำหนดส่งแล้ว ${days} วัน ${hours > 0 ? `${hours} ชั่วโมง` : ''}`;
      badgeText = `เลยกำหนด ${days} วัน`;
    } else if (hours > 0) {
      statusText = `เลยกำหนดส่งแล้ว ${hours} ชั่วโมง ${minutes} นาที`;
      badgeText = `เลยกำหนด ${hours} ชม.`;
    } else {
      statusText = `เลยกำหนดส่งแล้ว ${minutes} นาที`;
      badgeText = `เลยกำหนด ${minutes} นาที`;
    }
  } else {
    if (days > 0) {
      statusText = `เหลือเวลาอีก ${days} วัน ${hours > 0 ? `${hours} ชั่วโมง` : ''}`;
      badgeText = `เหลือ ${days} วัน`;
    } else if (hours > 0) {
      statusText = `เหลือเวลาอีก ${hours} ชั่วโมง ${minutes} นาที`;
      badgeText = `เหลือ ${hours} ชม.`;
    } else {
      statusText = `เหลือเวลาอีก ${minutes} นาทีสุดท้าย`;
      badgeText = `เหลือ ${minutes} นาที`;
    }
  }

  return {
    isOverdue,
    days,
    hours,
    minutes,
    statusText,
    badgeText,
    deadlineDate,
    deadlineFormatted: formatThaiDateTime(deadlineDate),
  };
}

export const DEFAULT_ACADEMIC_SENDER = 'academics@pcshsksn.ac.th';

/**
 * Creates Google Webmail composer URL specifically targeting the school's academic account
 * (e.g. academics@pcshsksn.ac.th)
 */
export function buildGmailComposeUrl(
  to: string,
  subject: string,
  body: string,
  authUser: string = DEFAULT_ACADEMIC_SENDER
): string {
  const params = new URLSearchParams({
    view: 'cm',
    fs: '1',
    to,
    su: subject,
    body,
    authuser: authUser,
  });
  // Targeting /mail/u/{authUser}/ ensures Gmail switches to or loads the exact academic account
  return `https://mail.google.com/mail/u/${encodeURIComponent(authUser)}/?${params.toString()}`;
}


/**
 * Creates mailto link
 */
export function buildMailtoUrl(to: string, subject: string, body: string): string {
  return `mailto:${encodeURIComponent(to)}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
}

export type DocumentCategoryKey =
  | 'summary_plan'
  | 'full_plan'
  | 'classroom_research'
  | 'syllabus'
  | 'post_teaching'
  | 'general_academic';

export interface DocumentTypeMeta {
  key: DocumentCategoryKey;
  label: string;
  shortBadge: string;
  badgeClass: string;
  tagBg: string;
  accentColor: string;
}

/**
 * Classifies any planType or document title into clear, standardized document categories
 */
export function classifyDocumentType(planTypeOrName?: string): DocumentTypeMeta {
  const t = String(planTypeOrName || '').toLowerCase().trim();

  if (t.includes('วิจัย') || t.includes('research')) {
    return {
      key: 'classroom_research',
      label: 'ประเด็นการวิจัยในชั้นเรียน',
      shortBadge: 'วิจัยในชั้นเรียน',
      badgeClass: 'bg-purple-50 text-purple-800 border-purple-200',
      tagBg: 'bg-purple-600 text-white',
      accentColor: 'purple',
    };
  }

  if (t.includes('สมบูรณ์') || t.includes('active learning') || t.includes('full')) {
    return {
      key: 'full_plan',
      label: 'แผนการจัดการเรียนรู้ฉบับสมบูรณ์',
      shortBadge: 'แผนฯ ฉบับสมบูรณ์',
      badgeClass: 'bg-emerald-50 text-emerald-800 border-emerald-200',
      tagBg: 'bg-emerald-600 text-white',
      accentColor: 'emerald',
    };
  }

  if (t.includes('ย่อ') || t.includes('summary')) {
    return {
      key: 'summary_plan',
      label: 'แผนการจัดการเรียนรู้ฉบับย่อ',
      shortBadge: 'แผนฯ ฉบับย่อ',
      badgeClass: 'bg-sky-50 text-sky-800 border-sky-200',
      tagBg: 'bg-sky-600 text-white',
      accentColor: 'sky',
    };
  }

  if (t.includes('กำหนดการ') || t.includes('โครงการสอน') || t.includes('syllabus')) {
    return {
      key: 'syllabus',
      label: 'โครงการสอน / กำหนดการสอน',
      shortBadge: 'โครงการสอน',
      badgeClass: 'bg-amber-50 text-amber-800 border-amber-200',
      tagBg: 'bg-amber-600 text-white',
      accentColor: 'amber',
    };
  }

  if (t.includes('บันทึกหลังสอน') || t.includes('บันทึกหลังการสอน')) {
    return {
      key: 'post_teaching',
      label: 'บันทึกหลังการสอน',
      shortBadge: 'บันทึกหลังสอน',
      badgeClass: 'bg-rose-50 text-rose-800 border-rose-200',
      tagBg: 'bg-rose-600 text-white',
      accentColor: 'rose',
    };
  }

  return {
    key: 'general_academic',
    label: planTypeOrName || 'เอกสารวิชาการ',
    shortBadge: 'เอกสารวิชาการ',
    badgeClass: 'bg-indigo-50 text-indigo-800 border-indigo-200',
    tagBg: 'bg-indigo-600 text-white',
    accentColor: 'indigo',
  };
}

/**
 * Checks whether a given plan matches an assignment configuration accurately
 */
export function isPlanMatchingAssignment(
  plan: LessonPlan,
  config: PlanTypeDeadlineConfig
): boolean {
  const normalize = (val?: string) => String(val || '').trim().toLowerCase();
  const pType = normalize(plan.plan_type);
  const cfgName = normalize(config.name);
  const cfgId = normalize(config.id);

  // Direct exact match
  if (pType === cfgName || pType === cfgId) return true;

  // Notes contains config ID or name
  if (plan.notes && (plan.notes.includes(config.id) || plan.notes.includes(config.name))) {
    return true;
  }

  // Semantic category match
  if (cfgId === 'type_summary' && (pType.includes('ย่อ') || pType.includes('summary'))) {
    return true;
  }
  if (
    cfgId === 'type_full' &&
    (pType.includes('สมบูรณ์') || pType.includes('active learning') || pType.includes('full'))
  ) {
    return true;
  }
  if (
    (cfgId.includes('research') || cfgName.includes('วิจัย')) &&
    (pType.includes('วิจัย') || normalize(plan.plan_title).includes('วิจัย'))
  ) {
    return true;
  }

  return false;
}

