import {
  DepartmentConfig,
  BranchConfig,
  ReviewWorkflowConfig,
  ReviewStageConfig,
  StageReviewRecord,
  Teacher,
  LessonPlan,
  isTeacherAdmin,
  isTeacherExecutive,
  isDepartmentHead,
  isBranchHead,
} from '../types';
import {
  fetchSystemSetting,
  saveSystemSetting,
  updateTeacherRecord,
  saveLocalTeachers,
  saveAllTeachers,
  getLocalTeachers,
} from './supabaseClient';

const STORAGE_KEY_DEPARTMENTS = 'lp_school_departments';
const STORAGE_KEY_BRANCHES = 'lp_school_branches';
const STORAGE_KEY_WORKFLOWS = 'lp_review_workflows';

// Standard 10 Learning Areas (กลุ่มสาระการเรียนรู้) of PCSHS Kalasin
export const DEFAULT_DEPARTMENTS: DepartmentConfig[] = [
  {
    id: 'dept_sci',
    name: 'วิทยาศาสตร์และเทคโนโลยี',
    code: 'SCI',
    color: '#0284C7', // Sky blue
    head_teacher_id: 'te001',
    head_teacher_name: 'นางสาวธัญญรัศท์ สุภษร',
    description: 'กลุ่มสาระการเรียนรู้วิทยาศาสตร์ ดาราศาสตร์ และเทคโนโลยีคอมพิวเตอร์',
  },
  {
    id: 'dept_math',
    name: 'คณิตศาสตร์',
    code: 'MATH',
    color: '#D97706', // Amber
    head_teacher_id: 'te004',
    head_teacher_name: 'นายสิทธิพงษ์ ฉลวยศรี',
    description: 'กลุ่มสาระการเรียนรู้คณิตศาสตร์และสถิติประยุกต์',
  },
  {
    id: 'dept_tha',
    name: 'ภาษาไทย',
    code: 'THA',
    color: '#EA580C', // Orange
    head_teacher_id: 'te021',
    head_teacher_name: 'นางสาวผกามาศ ขจรโมทย์',
    description: 'กลุ่มสาระการเรียนรู้ภาษาไทย วรรณคดี และการสื่อสาร',
  },
  {
    id: 'dept_eng',
    name: 'ภาษาต่างประเทศ',
    code: 'ENG',
    color: '#4F46E5', // Indigo
    head_teacher_id: 'te008',
    head_teacher_name: 'นายคฑาอินทร์ อารมณ์สวะ',
    description: 'กลุ่มสาระการเรียนรู้ภาษาอังกฤษ ภาษาญี่ปุ่น และภาษาที่สาม',
  },
  {
    id: 'dept_soc',
    name: 'สังคมศึกษา ศาสนา และวัฒนธรรม',
    code: 'SOC',
    color: '#16A34A', // Green
    head_teacher_id: 'te011',
    head_teacher_name: 'นางภคนันท์ ศิริบุญ',
    description: 'กลุ่มสาระการเรียนรู้สังคมศึกษา ประวัติศาสตร์ และหน้าที่พลเมือง',
  },
  {
    id: 'dept_hpe',
    name: 'สุขศึกษาและพลศึกษา',
    code: 'HPE',
    color: '#DC2626', // Red
    head_teacher_id: 'te018',
    head_teacher_name: 'สิบเอกอุดมศักดิ์ ทิพย์กระโทก',
    description: 'กลุ่มสาระการเรียนรู้สุขศึกษา พลศึกษา และสุขภาพองค์รวม',
  },
  {
    id: 'dept_art',
    name: 'ศิลปะ',
    code: 'ART',
    color: '#9333EA', // Purple
    head_teacher_id: 'te007',
    head_teacher_name: 'นายปิยะวัฒน์ พิมพ์ประสงค์',
    description: 'กลุ่มสาระการเรียนรู้ทัศนศิลป์ ดนตรี และนาฏศิลป์',
  },
  {
    id: 'dept_occ',
    name: 'การงานอาชีพ',
    code: 'OCC',
    color: '#CA8A04', // Yellow gold
    head_teacher_id: 'te022',
    head_teacher_name: 'นายศิรชัช ชนะค้า',
    description: 'กลุ่มสาระการเรียนรู้การงานอาชีพ ทักษะชีวิต และเทคโนโลยีการเกษตร',
  },
  {
    id: 'dept_act',
    name: 'กิจกรรมพัฒนาผู้เรียน',
    code: 'ACT',
    color: '#0D9488', // Teal
    head_teacher_id: 'te023',
    head_teacher_name: 'นางสาวชนัญดา แกล้วกล้า',
    description: 'กิจกรรมแนะแนว ลูกเสือ-เนตรนารี ชุมนุม และกิจกรรมจิตอาสา',
  },
  {
    id: 'dept_acad',
    name: 'กลุ่มบริหารงานวิชาการและสารสนเทศ',
    code: 'ACAD',
    color: '#1E293B', // Slate Navy
    head_teacher_id: 'admin01',
    head_teacher_name: 'ผู้ดูแลระบบกลาง (System Administrator)',
    description: 'ฝ่ายบริหารวิชาการ งานหลักสูตร วัดผล และทะเบียนสารสนเทศ',
  },
];

// Standard Academic Branches / Disciplines (กลุ่มสาขาวิชา) of PCSHS Kalasin
export const DEFAULT_BRANCHES: BranchConfig[] = [
  // ภายใต้กลุ่มสาระการเรียนรู้วิทยาศาสตร์และเทคโนโลยี
  {
    id: 'branch_tech',
    name: 'สาขาเทคโนโลยี',
    code: 'TECH',
    learning_area_id: 'dept_sci',
    learning_area_name: 'วิทยาศาสตร์และเทคโนโลยี',
    color: '#0EA5E9',
    head_teacher_id: 'te028',
    head_teacher_name: 'นายนฤพัทธ์ นามมงคุณ',
    description: 'สาขาวิชาเทคโนโลยี คอมพิวเตอร์ วิทยาการคำนวณ และนวัตกรรมดิจิทัล',
  },
  {
    id: 'branch_chem',
    name: 'สาขาเคมี',
    code: 'CHEM',
    learning_area_id: 'dept_sci',
    learning_area_name: 'วิทยาศาสตร์และเทคโนโลยี',
    color: '#0284C7',
    head_teacher_id: 'te001',
    head_teacher_name: 'นางสาวธัญญรัศท์ สุภษร',
    description: 'สาขาวิชาเคมีและเคมีประยุกต์',
  },
  {
    id: 'branch_phys',
    name: 'สาขาฟิสิกส์',
    code: 'PHYS',
    learning_area_id: 'dept_sci',
    learning_area_name: 'วิทยาศาสตร์และเทคโนโลยี',
    color: '#2563EB',
    head_teacher_id: 'te002',
    head_teacher_name: 'นายณัฐพล ไสยสาลี',
    description: 'สาขาวิชาฟิสิกส์และดาราศาสตร์ฟิสิกส์',
  },
  {
    id: 'branch_bio',
    name: 'สาขาชีววิทยา',
    code: 'BIO',
    learning_area_id: 'dept_sci',
    learning_area_name: 'วิทยาศาสตร์และเทคโนโลยี',
    color: '#059669',
    head_teacher_id: 'te005',
    head_teacher_name: 'นางสาวธนัญญา ทองด่านเหนือ',
    description: 'สาขาวิชาชีววิทยาและวิทยาศาสตร์ชีวภาพ',
  },
  {
    id: 'branch_astro',
    name: 'สาขาดาราศาสตร์และอวกาศ',
    code: 'ASTRO',
    learning_area_id: 'dept_sci',
    learning_area_name: 'วิทยาศาสตร์และเทคโนโลยี',
    color: '#6366F1',
    head_teacher_id: 'te014',
    head_teacher_name: 'นายอิสระพงษ์ ถิ่นวิมล',
    description: 'สาขาวิชาดาราศาสตร์ โลก และอวกาศ',
  },
  // ภายใต้กลุ่มสาระการเรียนรู้คณิตศาสตร์
  {
    id: 'branch_math',
    name: 'สาขาคณิตศาสตร์',
    code: 'MATH',
    learning_area_id: 'dept_math',
    learning_area_name: 'คณิตศาสตร์',
    color: '#D97706',
    head_teacher_id: 'te004',
    head_teacher_name: 'นายสิทธิพงษ์ ฉลวยศรี',
    description: 'สาขาวิชาคณิตศาสตร์และสถิติประยุกต์',
  },
  // ภายใต้กลุ่มสาระการเรียนรู้ภาษาไทย
  {
    id: 'branch_tha',
    name: 'สาขาภาษาไทย',
    code: 'THA',
    learning_area_id: 'dept_tha',
    learning_area_name: 'ภาษาไทย',
    color: '#EA580C',
    head_teacher_id: 'te021',
    head_teacher_name: 'นางสาวผกามาศ ขจรโมทย์',
    description: 'สาขาวิชาภาษาไทย วรรณคดี และการสื่อสาร',
  },
  // ภายใต้กลุ่มสาระการเรียนรู้ภาษาต่างประเทศ
  {
    id: 'branch_eng',
    name: 'สาขาภาษาต่างประเทศ',
    code: 'ENG',
    learning_area_id: 'dept_eng',
    learning_area_name: 'ภาษาต่างประเทศ',
    color: '#4F46E5',
    head_teacher_id: 'te008',
    head_teacher_name: 'นายคฑาอินทร์ อารมณ์สวะ',
    description: 'สาขาวิชาภาษาอังกฤษและภาษาต่างประเทศที่สอง',
  },
  // ภายใต้กลุ่มสาระการเรียนรู้สังคมศึกษาฯ
  {
    id: 'branch_soc',
    name: 'สาขาสังคมศึกษา',
    code: 'SOC',
    learning_area_id: 'dept_soc',
    learning_area_name: 'สังคมศึกษา ศาสนา และวัฒนธรรม',
    color: '#16A34A',
    head_teacher_id: 'te011',
    head_teacher_name: 'นางภคนันท์ ศิริบุญ',
    description: 'สาขาวิชาสังคมศึกษา ศาสนา วัฒนธรรม และประวัติศาสตร์',
  },
  // ภายใต้กลุ่มสาระการเรียนรู้สุขศึกษาและพลศึกษา
  {
    id: 'branch_hpe',
    name: 'สาขาสุขศึกษาและพลศึกษา',
    code: 'HPE',
    learning_area_id: 'dept_hpe',
    learning_area_name: 'สุขศึกษาและพลศึกษา',
    color: '#DC2626',
    head_teacher_id: 'te018',
    head_teacher_name: 'สิบเอกอุดมศักดิ์ ทิพย์กระโทก',
    description: 'สาขาวิชาสุขศึกษา พลศึกษา และสุขภาพองค์รวม',
  },
  // ภายใต้กลุ่มสาระการเรียนรู้ศิลปะ
  {
    id: 'branch_art',
    name: 'สาขาศิลปะ',
    code: 'ART',
    learning_area_id: 'dept_art',
    learning_area_name: 'ศิลปะ',
    color: '#9333EA',
    head_teacher_id: 'te007',
    head_teacher_name: 'นายปิยะวัฒน์ พิมพ์ประสงค์',
    description: 'สาขาวิชาทัศนศิลป์ ดนตรี และนาฏศิลป์',
  },
  // ภายใต้กลุ่มสาระการเรียนรู้การงานอาชีพ
  {
    id: 'branch_occ',
    name: 'สาขาการงานอาชีพ',
    code: 'OCC',
    learning_area_id: 'dept_occ',
    learning_area_name: 'การงานอาชีพ',
    color: '#CA8A04',
    head_teacher_id: 'te022',
    head_teacher_name: 'นายศิรชัช ชนะค้า',
    description: 'สาขาวิชาการงานอาชีพและทักษะชีวิต',
  },
  // ภายใต้กิจกรรมพัฒนาผู้เรียน
  {
    id: 'branch_act',
    name: 'สาขากิจกรรมพัฒนาผู้เรียน',
    code: 'ACT',
    learning_area_id: 'dept_act',
    learning_area_name: 'กิจกรรมพัฒนาผู้เรียน',
    color: '#0D9488',
    head_teacher_id: 'te023',
    head_teacher_name: 'นางสาวชนัญดา แกล้วกล้า',
    description: 'สาขาวิชาแนะแนวและกิจกรรมพัฒนาผู้เรียน',
  },
  // ภายใต้กลุ่มบริหารงานวิชาการ
  {
    id: 'branch_acad',
    name: 'สาขาวิชาการและสารสนเทศ',
    code: 'ACAD',
    learning_area_id: 'dept_acad',
    learning_area_name: 'กลุ่มบริหารงานวิชาการและสารสนเทศ',
    color: '#1E293B',
    head_teacher_id: 'admin01',
    head_teacher_name: 'ผู้ดูแลระบบกลาง (System Administrator)',
    description: 'สาขางานวิชาการ หลักสูตร วัดผล และสารสนเทศ',
  },
];

export const isTeacherInDept = (teacherDept?: string | null, deptName?: string | null): boolean => {
  const t = (teacherDept || '').trim().toLowerCase();
  const d = (deptName || '').trim().toLowerCase();
  if (!t || !d) return false;
  return t === d || t.includes(d) || d.includes(t);
};

export const isTeacherInBranch = (teacherBranch?: string | null, branchName?: string | null): boolean => {
  const t = (teacherBranch || '').trim().toLowerCase();
  const b = (branchName || '').trim().toLowerCase();
  if (!t || !b) return false;
  if (t === b) return true;

  // Clean common prefixes ("สาขาวิชา", "สาขา")
  const cleanT = t.replace(/^สาขาวิชา|^สาขา/, '').trim();
  const cleanB = b.replace(/^สาขาวิชา|^สาขา/, '').trim();

  if (cleanT && cleanB && cleanT === cleanB) return true;
  if (cleanT && cleanB && (cleanT.includes(cleanB) || cleanB.includes(cleanT))) return true;

  return t.includes(b) || b.includes(t);
};

/**
 * Checks if a teacher is the appointed Branch Head of the specific branch of a plan.
 * Strictly returns false when the plan (and its submitter) has no branch, preventing cross-branch leaks.
 */
export const isTeacherBranchHeadOfPlan = (
  teacher?: Teacher | null,
  plan?: LessonPlan | null,
  branches: BranchConfig[] = [],
  allTeachers?: Teacher[]
): boolean => {
  if (!teacher || !plan) return false;
  const submitter =
    allTeachers?.find((t) => isSameTeacherIdOrName(plan.teacher_id, plan.teacher_name, t)) || null;
  const planBranch = (plan.branch || submitter?.branch || '').trim();
  if (!planBranch) return false;

  // 1. Is teacher appointed head in matching branch in branches list?
  const matchedBranch = branches.find((b) => {
    if (!isSameTeacherIdOrName(b.head_teacher_id, b.head_teacher_name, teacher)) return false;
    return isTeacherInBranch(planBranch, b.name);
  });
  if (matchedBranch) return true;

  // 2. Is teacher flagged as is_head_of_branch or role head_of_branch with matching branch?
  const isHeadRole = teacher.is_head_of_branch === true || teacher.role === 'head_of_branch';
  if (isHeadRole && isTeacherInBranch(teacher.branch, planBranch)) {
    return true;
  }

  return false;
};

/**
 * Checks if a teacher is the appointed Department Head of the learning area of a plan.
 * Strictly returns false when the plan (and its submitter) has no learning area.
 */
export const isTeacherDeptHeadOfPlan = (
  teacher?: Teacher | null,
  plan?: LessonPlan | null,
  departments: DepartmentConfig[] = [],
  allTeachers?: Teacher[]
): boolean => {
  if (!teacher || !plan) return false;
  const submitter =
    allTeachers?.find((t) => isSameTeacherIdOrName(plan.teacher_id, plan.teacher_name, t)) || null;
  const planArea = (plan.learning_area || submitter?.Learning_Area || '').trim();
  if (!planArea) return false;

  // 1. Is teacher appointed head in matching department?
  const matchedDept = departments.find((d) => {
    if (!isSameTeacherIdOrName(d.head_teacher_id, d.head_teacher_name, teacher)) return false;
    return isTeacherInDept(planArea, d.name);
  });
  if (matchedDept) return true;

  // 2. Is teacher flagged as is_head_of_department or role head_of_department with matching area?
  const isHeadRole = teacher.is_head_of_department === true || teacher.role === 'head_of_department';
  if (isHeadRole && isTeacherInDept(teacher.Learning_Area, planArea)) {
    return true;
  }

  return false;
};

/**
 * Robust identity matcher: Matches a teacher against an ID, Name, or Email
 * Handles prefix removals (นาย, นาง, นางสาว, ดร., ครู), whitespace, case insensitivity.
 */
export const isSameTeacherIdOrName = (
  tId?: string,
  tName?: string,
  teacher?: Teacher | null
): boolean => {
  if (!teacher) return false;
  const targetId = String(tId || '').trim().toLowerCase();
  const targetName = String(tName || '').trim().toLowerCase();
  const myId = String(teacher.Teacher_ID || (teacher as any).teacher_id || '').trim().toLowerCase();
  const myEmail = String(teacher.Email || (teacher as any).email || '').trim().toLowerCase();
  const myName = String(teacher.Name || (teacher as any).name || '').trim().toLowerCase();

  // 1. Direct ID match
  if (targetId && myId && targetId === myId) return true;

  // 2. Email match
  if (targetId && myEmail && (targetId === myEmail || targetId.includes(myEmail) || myEmail.includes(targetId))) {
    return true;
  }

  // 3. Name match with title & position cleanup
  if (targetName && myName) {
    if (targetName === myName) return true;
    if (targetName.includes(myName) || myName.includes(targetName)) return true;

    const cleanTarget = targetName
      .replace(/^(นาย|นางสาว|นาง|ดร\.|ครู)\s*/, '')
      .replace(/\s*\(.*?\)/g, '')
      .trim();
    const cleanMine = myName
      .replace(/^(นาย|นางสาว|นาง|ดร\.|ครู)\s*/, '')
      .replace(/\s*\(.*?\)/g, '')
      .trim();

    if (cleanTarget && cleanMine && (cleanTarget === cleanMine || cleanTarget.includes(cleanMine) || cleanMine.includes(cleanTarget))) {
      return true;
    }
  }

  // 4. Target ID might be name
  if (targetId && myName && (targetId === myName || targetId.includes(myName) || myName.includes(targetId))) {
    return true;
  }

  // 5. Target name might be ID
  if (targetName && myId && targetName === myId) {
    return true;
  }

  return false;
};

/**
 * Checks if a teacher has already reviewed this plan (directly or in any stage).
 * When a plan is resubmitted (status is pending/submitted), prior needs_revision/rejected
 * records on the current stage and stale reviewed_by fields are ignored so the plan
 * returns to the reviewer's pending queue (backward-compatible with legacy resubmitted plans).
 */
export const hasTeacherReviewedPlan = (plan?: LessonPlan | null, teacher?: Teacher | null): boolean => {
  if (!teacher || !plan) return false;

  const isCompleted = isPlanReviewCompleted(plan);
  const currentStageOrder = plan.current_stage_order || 1;
  const stageReviews = Array.isArray(plan.stage_reviews) ? plan.stage_reviews : [];

  const matchedStageReview = stageReviews.some((r) => {
    if (!isSameTeacherIdOrName(r.reviewer_id, r.reviewer_name, teacher)) return false;
    if (
      !isCompleted &&
      r.stage_order === currentStageOrder &&
      (r.status === 'needs_revision' || r.status === 'rejected')
    ) {
      return false;
    }
    return true;
  });
  if (matchedStageReview) {
    return true;
  }

  if (isSameTeacherIdOrName(plan.reviewed_by, plan.reviewer_name, teacher)) {
    if (!isCompleted) {
      const hasCurrentStageRejection = stageReviews.some(
        (r) =>
          r.stage_order === currentStageOrder &&
          (r.status === 'needs_revision' || r.status === 'rejected') &&
          isSameTeacherIdOrName(r.reviewer_id, r.reviewer_name, teacher)
      );
      const isLegacyResubmitted =
        String(plan.submitted_at || '').includes('ส่งแก้ไขใหม่') ||
        String(plan.review_comment || '').includes('[ส่งใหม่') ||
        String(plan.admin_notes || '').includes('ส่งกลับแก้ไข:') ||
        String(plan.admin_notes || '').includes('ส่งแก้ไขใหม่');

      if (hasCurrentStageRejection || isLegacyResubmitted) {
        return false;
      }
    }
    return true;
  }

  return false;
};

/**
 * Checks if a plan has finished review or reached a terminal review state
 */
export const isPlanReviewCompleted = (plan?: LessonPlan | null): boolean => {
  if (!plan) return false;
  const s = String(plan.status || '').toLowerCase().trim();
  return (
    s === 'approved' ||
    s === 'passed' ||
    s === 'needs_revision' ||
    s === 'rejected' ||
    s === 'completed'
  );
};

export const STORAGE_KEY_WORKFLOW_ASSIGNMENTS = 'plan_workflow_assignments_v1';

export interface PlanWorkflowMeta {
  assigned_reviewer_id?: string;
  assigned_reviewer_name?: string;
  current_stage_order?: number;
  workflow_id?: string;
  stage_reviews?: StageReviewRecord[];
}

export function getLocalWorkflowAssignments(): Record<string, PlanWorkflowMeta> {
  try {
    const raw = localStorage.getItem(STORAGE_KEY_WORKFLOW_ASSIGNMENTS);
    if (raw) return JSON.parse(raw);
  } catch {}
  return {};
}

export function saveLocalWorkflowAssignments(assignments: Record<string, PlanWorkflowMeta>): void {
  try {
    localStorage.setItem(STORAGE_KEY_WORKFLOW_ASSIGNMENTS, JSON.stringify(assignments));
  } catch {}
}

// Default Workflows mapped to document types (มีทั้งหัวหน้ากลุ่มสาขา และ หัวหน้ากลุ่มสาระ)
export const DEFAULT_WORKFLOWS: ReviewWorkflowConfig[] = [
  {
    id: 'wf_summary_plan',
    name: 'สายงานตรวจแผนการจัดการเรียนรู้ฉบับย่อ (1 ลำดับขั้น)',
    description: 'ตรวจ 1 ขั้นตอน: หัวหน้ากลุ่มสาขาตรวจทานความถูกต้องและอนุมัติทันที',
    plan_type: 'แผนการจัดการเรียนรู้ฉบับย่อ',
    target_plan_types: ['แผนการจัดการเรียนรู้ฉบับย่อ', 'แผนย่อ', 'summary'],
    is_active: true,
    auto_assign_on_deadline: false,
    stages: [
      {
        id: 'stage_sum_1',
        order: 1,
        title: 'ขั้นที่ 1: หัวหน้ากลุ่มสาขาตรวจทานและอนุมัติ',
        description: 'หัวหน้ากลุ่มสาขาประจำวิชาของผู้ส่ง (เช่น หัวหน้าสาขาเทคโนโลยี/เคมี/ฟิสิกส์) ตรวจสอบความถูกต้องและอนุมัติ',
        evaluation_mode: 'approval_only', // 1. แบบกดอนุมัติ (Approve/Reject)
        reviewer_selection_type: 'role', // 2. ดึงจากตำแหน่ง
        assigned_role: 'submitter_branch_head', // หัวหน้ากลุ่มสาขาของผู้ส่ง
        scope_mode: 'own_group_only', // ตรวจเฉพาะคนของตัวเอง
        auto_assign_enabled: false,
      },
    ],
  },
  {
    id: 'wf_full_plan',
    name: 'สายงานตรวจแผนการจัดการเรียนรู้ฉบับสมบูรณ์ (4 ลำดับขั้น)',
    description: 'ตรวจ 4 ขั้นตอน: หัวหน้ากลุ่มสาขาตรวจทาน ➔ หัวหน้ากลุ่มสาระกลั่นกรอง ➔ คณะกรรมการประเมินรูบริก ➔ ผู้อำนวยการอนุมัติ',
    plan_type: 'แผนการจัดการเรียนรู้ฉบับสมบูรณ์',
    target_plan_types: ['แผนการจัดการเรียนรู้ฉบับสมบูรณ์', 'แผนสมบูรณ์', 'full'],
    is_active: true,
    auto_assign_on_deadline: true,
    stages: [
      {
        id: 'stage_full_1',
        order: 1,
        title: 'ขั้นที่ 1: หัวหน้ากลุ่มสาขาตรวจทานความถูกต้องเชิงลึก',
        description: 'หัวหน้ากลุ่มสาขาประจำวิชาของผู้ส่ง ตรวจสอบเนื้อหารายวิชา กิจกรรมการเรียนรู้ และสื่ออุปกรณ์เชิงลึก',
        evaluation_mode: 'approval_only',
        reviewer_selection_type: 'role',
        assigned_role: 'submitter_branch_head', // หัวหน้ากลุ่มสาขาของผู้ส่ง
        scope_mode: 'own_group_only', // ตรวจเฉพาะคนของตัวเอง
        auto_assign_enabled: false,
      },
      {
        id: 'stage_full_2',
        order: 2,
        title: 'ขั้นที่ 2: หัวหน้ากลุ่มสาระการเรียนรู้กลั่นกรองและรับรอง',
        description: 'หัวหน้ากลุ่มสาระการเรียนรู้ ตรวจสอบโครงสร้างแผนการสอนและมาตรฐานตัวชี้วัดในภาพรวมกลุ่มสาระ',
        evaluation_mode: 'approval_only',
        reviewer_selection_type: 'role',
        assigned_role: 'submitter_department_head', // หัวหน้ากลุ่มสาระของผู้ส่ง
        scope_mode: 'own_group_only', // ตรวจเฉพาะคนของตัวเอง
        auto_assign_enabled: false,
      },
      {
        id: 'stage_full_3',
        order: 3,
        title: 'ขั้นที่ 3: คณะกรรมการผู้ทรงคุณวุฒิประเมินเกณฑ์รูบริก',
        description: 'ผู้ตรวจประเมินให้คะแนนรูบริก 5 ด้านตามเกณฑ์วิชาการ ว.PA พร้อมให้ข้อเสนอแนะเชิงพัฒนา',
        evaluation_mode: 'rubric_score',
        reviewer_selection_type: 'role',
        assigned_role: 'all_department_heads',
        scope_mode: 'random_all', // ตรวจของทุกคนแบบสุ่มกระจายงานเท่ากัน
        auto_assign_enabled: true, // ระบบกระจายงานอัตโนมัติหารแบ่งเท่าๆ กัน
      },
      {
        id: 'stage_full_4',
        order: 4,
        title: 'ขั้นที่ 4: ผู้อำนวยการสถานศึกษาอนุมัติการใช้แผน',
        description: 'ฝ่ายบริหาร/ผู้อำนวยการ พิจารณาอนุมัติให้ใช้แผนการจัดการเรียนรู้ในห้องเรียนอย่างเป็นทางการ',
        evaluation_mode: 'approval_only',
        reviewer_selection_type: 'role',
        assigned_role: 'school_leadership',
        scope_mode: 'own_group_only',
        auto_assign_enabled: false,
      },
    ],
  },
  {
    id: 'wf_research_plan',
    name: 'สายงานตรวจรายงานการวิจัยในชั้นเรียน (CAR) (2 ลำดับขั้น)',
    description: 'ตรวจ 2 ขั้นตอน: คณะกรรมการวิชาการประเมินรูบริกงานวิจัย ➔ ผู้อำนวยการอนุมัติรับรอง',
    plan_type: 'รายงานการวิจัยในชั้นเรียน (CAR)',
    target_plan_types: ['รายงานการวิจัยในชั้นเรียน (CAR)', 'งานวิจัยในชั้นเรียน', 'วิจัยในชั้นเรียน', 'research', 'classroom_research'],
    is_active: true,
    auto_assign_on_deadline: true,
    stages: [
      {
        id: 'stage_res_1',
        order: 1,
        title: 'ขั้นที่ 1: คณะกรรมการงานวิจัยประเมินเกณฑ์รูบริก',
        description: 'ผู้ทรงคุณวุฒิประเมินระเบียบวิธีวิจัย การวิเคราะห์ผล และเครื่องมือนวัตกรรม',
        evaluation_mode: 'rubric_score',
        reviewer_selection_type: 'role',
        assigned_role: 'all_department_heads',
        scope_mode: 'random_cross_only', // สุ่มตรวจทุกคนแต่ไม่ตรวจกลุ่มของตนเอง (Cross-check)
        auto_assign_enabled: true,
      },
      {
        id: 'stage_res_2',
        order: 2,
        title: 'ขั้นที่ 2: ฝ่ายบริหาร/ผู้อำนวยการอนุมัติรับรองงานวิจัย',
        description: 'ผู้อำนวยการพิจารณาอนุมัติรับรองเพื่อใช้ในการพัฒนาการเรียนการสอนและประเมินผลงาน',
        evaluation_mode: 'approval_only',
        reviewer_selection_type: 'role',
        assigned_role: 'school_leadership',
        scope_mode: 'own_group_only',
        auto_assign_enabled: false,
      },
    ],
  },
  {
    id: 'wf_general_plan',
    name: 'สายงานตรวจเอกสารทั่วไป / รายงานโครงการ (1 ลำดับขั้น)',
    description: 'ตรวจ 1 ขั้นตอน: ผู้ดูแลระบบหรือหัวหน้างานตรวจสอบความเรียบร้อยและอนุมัติ',
    plan_type: 'เอกสารทั่วไป',
    target_plan_types: ['เอกสารทั่วไป', 'รายงานโครงการ', 'general', 'other'],
    is_active: true,
    auto_assign_on_deadline: false,
    stages: [
      {
        id: 'stage_gen_1',
        order: 1,
        title: 'ขั้นที่ 1: หัวหน้ากลุ่มสาระตรวจสอบและลงนามรับรอง',
        description: 'หัวหน้ากลุ่มสาระการเรียนรู้ตรวจสอบความเรียบร้อยของเอกสารและอนุมัติรับรองผลงาน',
        evaluation_mode: 'approval_only',
        reviewer_selection_type: 'role',
        assigned_role: 'submitter_department_head',
        scope_mode: 'own_group_only',
        auto_assign_enabled: false,
      },
    ],
  },
];

// ==========================================
// 1. Department Storage & Management Functions
// ==========================================

export function getLocalDepartments(): DepartmentConfig[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY_DEPARTMENTS);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed) && parsed.length > 0) {
        return parsed;
      }
    }
  } catch {}
  return DEFAULT_DEPARTMENTS;
}

export function saveLocalDepartments(depts: DepartmentConfig[]): void {
  localStorage.setItem(STORAGE_KEY_DEPARTMENTS, JSON.stringify(depts));
}

export async function getSavedDepartments(): Promise<DepartmentConfig[]> {
  const local = getLocalDepartments();
  try {
    const res = await fetchSystemSetting<DepartmentConfig[]>('school_departments', local);
    if (res.data && Array.isArray(res.data) && res.data.length > 0) {
      saveLocalDepartments(res.data);
      return res.data;
    }
  } catch (e) {
    console.warn('Error fetching departments from cloud:', e);
  }
  return local;
}

export async function saveDepartments(
  depts: DepartmentConfig[]
): Promise<{ success: boolean; isSupabase: boolean; error?: string }> {
  saveLocalDepartments(depts);
  try {
    return await saveSystemSetting('school_departments', depts);
  } catch (err: any) {
    return { success: false, isSupabase: false, error: err?.message };
  }
}

/**
 * Appoints a teacher as Head of Department (แต่งตั้งหัวหน้าสาขา)
 */
export async function appointDepartmentHead(
  deptId: string,
  teacherId: string,
  allTeachers: Teacher[],
  departments: DepartmentConfig[]
): Promise<{ success: boolean; updatedDepartments: DepartmentConfig[]; updatedTeachers: Teacher[] }> {
  const deptIdx = departments.findIndex((d) => d.id === deptId);
  if (deptIdx === -1) return { success: false, updatedDepartments: departments, updatedTeachers: allTeachers };

  const targetTeacher = allTeachers.find((t) => t.Teacher_ID === teacherId);
  if (!targetTeacher) return { success: false, updatedDepartments: departments, updatedTeachers: allTeachers };

  // Previous head of this department (if any)
  const prevHeadId = departments[deptIdx].head_teacher_id;

  const updatedTeachers = allTeachers.map((t) => {
    if (t.Teacher_ID === teacherId) {
      return {
        ...t,
        role: (t.role === 'admin' ? 'admin' : 'head_of_department') as any,
        is_head_of_department: true,
        department: departments[deptIdx].name,
      };
    }
    // Revert old head if different
    if (prevHeadId && t.Teacher_ID === prevHeadId && prevHeadId !== teacherId && t.role === 'head_of_department') {
      return {
        ...t,
        role: 'teacher' as any,
        is_head_of_department: false,
      };
    }
    return t;
  });

  const updatedDepartments = [...departments];
  updatedDepartments[deptIdx] = {
    ...updatedDepartments[deptIdx],
    head_teacher_id: targetTeacher.Teacher_ID,
    head_teacher_name: targetTeacher.Name,
  };

  // Persist
  await saveDepartments(updatedDepartments);
  await saveAllTeachers(updatedTeachers);

  return { success: true, updatedDepartments, updatedTeachers };
}

/**
 * Removes appointment of Head of Department
 */
export async function removeDepartmentHead(
  deptId: string,
  allTeachers: Teacher[],
  departments: DepartmentConfig[]
): Promise<{ success: boolean; updatedDepartments: DepartmentConfig[]; updatedTeachers: Teacher[] }> {
  const deptIdx = departments.findIndex((d) => d.id === deptId);
  if (deptIdx === -1) return { success: false, updatedDepartments: departments, updatedTeachers: allTeachers };

  const currentHeadId = departments[deptIdx].head_teacher_id;

  const updatedTeachers = allTeachers.map((t) => {
    if (currentHeadId && t.Teacher_ID === currentHeadId && t.role === 'head_of_department') {
      return {
        ...t,
        role: 'teacher' as any,
        is_head_of_department: false,
      };
    }
    return t;
  });

  const updatedDepartments = [...departments];
  updatedDepartments[deptIdx] = {
    ...updatedDepartments[deptIdx],
    head_teacher_id: undefined,
    head_teacher_name: undefined,
  };

  await saveDepartments(updatedDepartments);
  await saveAllTeachers(updatedTeachers);

  return { success: true, updatedDepartments, updatedTeachers };
}

/**
 * Assigns or moves a teacher to a department (กลุ่มสาระการเรียนรู้)
 */
export async function assignTeacherToDepartment(
  teacherId: string,
  departmentName: string,
  allTeachers: Teacher[]
): Promise<{ success: boolean; updatedTeachers: Teacher[] }> {
  const teacher = allTeachers.find((t) => t.Teacher_ID === teacherId);
  if (!teacher) return { success: false, updatedTeachers: allTeachers };

  const updatedTeachers = allTeachers.map((t) =>
    t.Teacher_ID === teacherId
      ? {
          ...t,
          Learning_Area: departmentName,
          department: departmentName,
        }
      : t
  );

  await saveAllTeachers(updatedTeachers);

  return { success: true, updatedTeachers };
}

// ==========================================
// 2. Branch (สาขาวิชา / กลุ่มสาขา) Storage & Management Functions
// ==========================================

export function getLocalBranches(): BranchConfig[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY_BRANCHES);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed) && parsed.length > 0) {
        return parsed;
      }
    }
  } catch {}
  return DEFAULT_BRANCHES;
}

export function saveLocalBranches(branches: BranchConfig[]): void {
  localStorage.setItem(STORAGE_KEY_BRANCHES, JSON.stringify(branches));
}

export async function getSavedBranches(): Promise<BranchConfig[]> {
  const local = getLocalBranches();
  try {
    const res = await fetchSystemSetting<BranchConfig[]>('school_branches', local);
    if (res.data && Array.isArray(res.data) && res.data.length > 0) {
      saveLocalBranches(res.data);
      return res.data;
    }
  } catch (e) {
    console.warn('Error fetching branches from cloud:', e);
  }
  return local;
}

export async function saveBranches(
  branches: BranchConfig[]
): Promise<{ success: boolean; isSupabase: boolean; error?: string }> {
  saveLocalBranches(branches);
  try {
    return await saveSystemSetting('school_branches', branches);
  } catch (err: any) {
    return { success: false, isSupabase: false, error: err?.message };
  }
}

/**
 * Appoints a teacher as Head of Branch (แต่งตั้งหัวหน้ากลุ่มสาขา / หัวหน้าสาขาวิชา)
 */
export async function appointBranchHead(
  branchId: string,
  teacherId: string,
  allTeachers: Teacher[],
  branches: BranchConfig[]
): Promise<{ success: boolean; updatedBranches: BranchConfig[]; updatedTeachers: Teacher[] }> {
  const branchIdx = branches.findIndex((b) => b.id === branchId);
  if (branchIdx === -1) return { success: false, updatedBranches: branches, updatedTeachers: allTeachers };

  const targetTeacher = allTeachers.find((t) => t.Teacher_ID === teacherId);
  if (!targetTeacher) return { success: false, updatedBranches: branches, updatedTeachers: allTeachers };

  const prevHeadId = branches[branchIdx].head_teacher_id;

  const updatedTeachers = allTeachers.map((t) => {
    if (t.Teacher_ID === teacherId) {
      return {
        ...t,
        role: (t.role === 'admin' ? 'admin' : t.role === 'head_of_department' ? 'head_of_department' : 'head_of_branch') as any,
        is_head_of_branch: true,
        branch: branches[branchIdx].name,
      };
    }
    // Revert old head if different and not department head
    if (prevHeadId && t.Teacher_ID === prevHeadId && prevHeadId !== teacherId && t.role === 'head_of_branch') {
      return {
        ...t,
        role: (t.is_head_of_department ? 'head_of_department' : 'teacher') as any,
        is_head_of_branch: false,
      };
    }
    return t;
  });

  const updatedBranches = [...branches];
  updatedBranches[branchIdx] = {
    ...updatedBranches[branchIdx],
    head_teacher_id: targetTeacher.Teacher_ID,
    head_teacher_name: targetTeacher.Name,
  };

  // Persist
  await saveBranches(updatedBranches);
  await saveAllTeachers(updatedTeachers);

  return { success: true, updatedBranches, updatedTeachers };
}

/**
 * Removes appointment of Head of Branch (ถอดถอนหัวหน้ากลุ่มสาขา)
 */
export async function removeBranchHead(
  branchId: string,
  allTeachers: Teacher[],
  branches: BranchConfig[]
): Promise<{ success: boolean; updatedBranches: BranchConfig[]; updatedTeachers: Teacher[] }> {
  const branchIdx = branches.findIndex((b) => b.id === branchId);
  if (branchIdx === -1) return { success: false, updatedBranches: branches, updatedTeachers: allTeachers };

  const currentHeadId = branches[branchIdx].head_teacher_id;

  const updatedTeachers = allTeachers.map((t) => {
    if (currentHeadId && t.Teacher_ID === currentHeadId) {
      return {
        ...t,
        role: (t.is_head_of_department ? 'head_of_department' : t.role === 'admin' ? 'admin' : 'teacher') as any,
        is_head_of_branch: false,
      };
    }
    return t;
  });

  const updatedBranches = [...branches];
  updatedBranches[branchIdx] = {
    ...updatedBranches[branchIdx],
    head_teacher_id: undefined,
    head_teacher_name: undefined,
  };

  await saveBranches(updatedBranches);
  await saveAllTeachers(updatedTeachers);

  return { success: true, updatedBranches, updatedTeachers };
}

/**
 * Assigns a teacher to a branch (สาขาวิชา)
 */
export async function assignTeacherToBranch(
  teacherId: string,
  branchName: string,
  allTeachers: Teacher[]
): Promise<{ success: boolean; updatedTeachers: Teacher[] }> {
  const teacher = allTeachers.find((t) => t.Teacher_ID === teacherId);
  if (!teacher) return { success: false, updatedTeachers: allTeachers };

  const isClearing = !branchName || !branchName.trim();

  const updatedTeachers = allTeachers.map((t) =>
    t.Teacher_ID === teacherId
      ? {
          ...t,
          branch: isClearing ? '' : branchName.trim(),
          branch_id: isClearing ? '' : t.branch_id,
          is_head_of_branch: isClearing ? false : t.is_head_of_branch,
        }
      : t
  );

  await saveAllTeachers(updatedTeachers);

  return { success: true, updatedTeachers };
}

/**
 * Assigns a teacher to both department and branch
 */
export async function assignTeacherToDepartmentAndBranch(
  teacherId: string,
  departmentName: string,
  branchName: string,
  allTeachers: Teacher[]
): Promise<{ success: boolean; updatedTeachers: Teacher[] }> {
  const teacher = allTeachers.find((t) => t.Teacher_ID === teacherId);
  if (!teacher) return { success: false, updatedTeachers: allTeachers };

  const isClearingBranch = !branchName || !branchName.trim();
  const isClearingDept = !departmentName || !departmentName.trim();

  const updatedTeachers = allTeachers.map((t) => {
    if (t.Teacher_ID === teacherId) {
      const isHeadDept = isClearingDept ? false : t.is_head_of_department;
      const isHeadBranch = isClearingBranch ? false : t.is_head_of_branch;
      return {
        ...t,
        Learning_Area: isClearingDept ? '' : departmentName.trim(),
        department: isClearingDept ? '' : departmentName.trim(),
        department_id: isClearingDept ? '' : t.department_id,
        branch: isClearingBranch ? '' : branchName.trim(),
        branch_id: isClearingBranch ? '' : t.branch_id,
        is_head_of_department: isHeadDept,
        is_head_of_branch: isHeadBranch,
        role: (
          t.role === 'admin'
            ? 'admin'
            : isHeadDept
            ? 'head_of_department'
            : isHeadBranch
            ? 'head_of_branch'
            : 'teacher'
        ) as any,
      };
    }
    return t;
  });

  await saveAllTeachers(updatedTeachers);

  return { success: true, updatedTeachers };
}

/**
 * Removes a teacher from a department (Learning Area)
 */
export async function removeTeacherFromDepartment(
  teacherId: string,
  allTeachers: Teacher[],
  departments: DepartmentConfig[]
): Promise<{ success: boolean; updatedTeachers: Teacher[]; updatedDepartments: DepartmentConfig[] }> {
  const teacher = allTeachers.find((t) => t.Teacher_ID === teacherId);
  if (!teacher) return { success: false, updatedTeachers: allTeachers, updatedDepartments: departments };

  let updatedDepartments = [...departments];
  const isHeadOfAny = departments.some((d) => d.head_teacher_id === teacherId);
  if (isHeadOfAny) {
    updatedDepartments = updatedDepartments.map((d) =>
      d.head_teacher_id === teacherId
        ? { ...d, head_teacher_id: undefined, head_teacher_name: undefined }
        : d
    );
    await saveDepartments(updatedDepartments);
  }

  const updatedTeachers = allTeachers.map((t) =>
    t.Teacher_ID === teacherId
      ? {
          ...t,
          Learning_Area: '',
          department: '',
          department_id: '',
          is_head_of_department: false,
          role: (t.is_head_of_branch ? 'head_of_branch' : t.role === 'admin' ? 'admin' : 'teacher') as any,
        }
      : t
  );

  await saveAllTeachers(updatedTeachers);

  return { success: true, updatedTeachers, updatedDepartments };
}

/**
 * Removes a teacher from a branch (Discipline)
 */
export async function removeTeacherFromBranch(
  teacherId: string,
  allTeachers: Teacher[],
  branches: BranchConfig[]
): Promise<{ success: boolean; updatedTeachers: Teacher[]; updatedBranches: BranchConfig[] }> {
  const teacher = allTeachers.find((t) => t.Teacher_ID === teacherId);
  if (!teacher) return { success: false, updatedTeachers: allTeachers, updatedBranches: branches };

  let updatedBranches = [...branches];
  const isHeadOfAny = branches.some((b) => b.head_teacher_id === teacherId);
  if (isHeadOfAny) {
    updatedBranches = updatedBranches.map((b) =>
      b.head_teacher_id === teacherId
        ? { ...b, head_teacher_id: undefined, head_teacher_name: undefined }
        : b
    );
    await saveBranches(updatedBranches);
  }

  const updatedTeachers = allTeachers.map((t) =>
    t.Teacher_ID === teacherId
      ? {
          ...t,
          branch: '',
          branch_id: '',
          is_head_of_branch: false,
          role: (t.is_head_of_department ? 'head_of_department' : t.role === 'admin' ? 'admin' : 'teacher') as any,
        }
      : t
  );

  await saveAllTeachers(updatedTeachers);

  return { success: true, updatedTeachers, updatedBranches };
}

// ==========================================
// 2. Workflow Storage & Engine Functions
// ==========================================

export function getLocalWorkflows(): ReviewWorkflowConfig[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY_WORKFLOWS);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed) && parsed.length > 0) {
        // If parsed list contains only 1 legacy workflow, merge with new presets so document types are ready
        if (parsed.length === 1 && parsed[0].id === 'wf_standard_3stages') {
          return DEFAULT_WORKFLOWS;
        }
        return parsed;
      }
    }
  } catch {}
  return DEFAULT_WORKFLOWS;
}

export function saveLocalWorkflows(workflows: ReviewWorkflowConfig[]): void {
  localStorage.setItem(STORAGE_KEY_WORKFLOWS, JSON.stringify(workflows));
}

export async function getSavedWorkflows(): Promise<ReviewWorkflowConfig[]> {
  const local = getLocalWorkflows();
  try {
    const res = await fetchSystemSetting<ReviewWorkflowConfig[]>('review_workflows', local);
    if (res.data && Array.isArray(res.data) && res.data.length > 0) {
      saveLocalWorkflows(res.data);
      return res.data;
    }
  } catch (e) {
    console.warn('Error fetching workflows from cloud:', e);
  }
  return local;
}

/**
 * Resolves the specific ReviewWorkflowConfig mapped to a plan based on:
 * 1. Plan's explicit workflow_id
 * 2. Document type exact match or target_plan_types inclusion
 * 3. Document title/type heuristic keyword matching (ย่อ, สมบูรณ์, วิจัย, etc.)
 * 4. Fallback to active or default workflow
 */
export function getWorkflowForPlan(
  plan?: { workflow_id?: string; plan_type?: string; plan_title?: string } | null,
  workflows: ReviewWorkflowConfig[] = getLocalWorkflows()
): ReviewWorkflowConfig {
  const currentWorkflows = workflows && workflows.length > 0 ? workflows : DEFAULT_WORKFLOWS;

  if (!plan) return currentWorkflows[0] || DEFAULT_WORKFLOWS[0];

  // 1. By explicit workflow_id
  if (plan.workflow_id) {
    const found = currentWorkflows.find((w) => w.id === plan.workflow_id);
    if (found) return found;
  }

  const pType = (plan.plan_type || plan.plan_title || '').trim().toLowerCase();

  // 2. Exact match in plan_type or target_plan_types (First priority for actual document types)
  for (const wf of currentWorkflows) {
    if (wf.plan_type && wf.plan_type !== 'all') {
      const wfType = wf.plan_type.trim().toLowerCase();
      if (pType === wfType) {
        return wf;
      }
    }
    if (Array.isArray(wf.target_plan_types)) {
      for (const t of wf.target_plan_types) {
        const lowerT = t.trim().toLowerCase();
        if (pType === lowerT) {
          return wf;
        }
      }
    }
  }

  // 3. Substring match if no exact match found
  for (const wf of currentWorkflows) {
    if (wf.plan_type && wf.plan_type !== 'all') {
      const wfType = wf.plan_type.trim().toLowerCase();
      if (pType.includes(wfType) || wfType.includes(pType)) {
        return wf;
      }
    }
    if (Array.isArray(wf.target_plan_types)) {
      for (const t of wf.target_plan_types) {
        const lowerT = t.trim().toLowerCase();
        if (pType.includes(lowerT) || lowerT.includes(pType)) {
          return wf;
        }
      }
    }
  }

  // 3. Keyword heuristic matching for standard document categories
  if (pType.includes('ย่อ')) {
    const summary = currentWorkflows.find(
      (w) => w.id === 'wf_summary_plan' || (w.plan_type && w.plan_type.includes('ย่อ'))
    );
    if (summary) return summary;
  }
  if (pType.includes('สมบูรณ์')) {
    const full = currentWorkflows.find(
      (w) => w.id === 'wf_full_plan' || (w.plan_type && w.plan_type.includes('สมบูรณ์'))
    );
    if (full) return full;
  }
  if (pType.includes('วิจัย') || pType.includes('car')) {
    const res = currentWorkflows.find(
      (w) =>
        w.id === 'wf_research_plan' ||
        (w.plan_type && (w.plan_type.includes('วิจัย') || w.plan_type.includes('car')))
    );
    if (res) return res;
  }

  // 4. Fallback to active workflow or first available
  return currentWorkflows.find((w) => w.is_active) || currentWorkflows[0] || DEFAULT_WORKFLOWS[0];
}

/**
 * Attaches the appropriate workflow metadata (workflow_id, total_stages, current_stage_order)
 * to a plan before submission or saving.
 */
export function assignWorkflowToPlan(
  plan: LessonPlan,
  workflows: ReviewWorkflowConfig[] = getLocalWorkflows(),
  allTeachers?: Teacher[],
  departments?: DepartmentConfig[],
  branches: BranchConfig[] = getLocalBranches()
): LessonPlan {
  const targetWf = getWorkflowForPlan(plan, workflows);
  const totalStages = targetWf?.stages?.length || 1;
  const currentStageOrder =
    plan.current_stage_order && plan.current_stage_order >= 1
      ? Math.min(plan.current_stage_order, totalStages)
      : 1;

  let assignedReviewerId = plan.assigned_reviewer_id;
  let assignedReviewerName = plan.assigned_reviewer_name;

  // Resolve reviewer for the current stage if not already assigned
  if (!assignedReviewerId && allTeachers && departments) {
    const stage1 = targetWf?.stages?.find((s) => s.order === currentStageOrder);
    if (stage1) {
      const candidates = resolveReviewersForStage(stage1, plan, allTeachers, departments, branches);
      if (stage1.scope_mode === 'own_group_only' || !stage1.scope_mode) {
        // In individual mode with multiple explicitly selected reviewers (e.g., all 3 admins),
        // leave assigned_reviewer_id unset so any selected individual can review; otherwise assign single head
        if (stage1.reviewer_selection_type !== 'individual' && candidates.length >= 1) {
          assignedReviewerId = candidates[0].Teacher_ID;
          assignedReviewerName = candidates[0].Name;
        } else if (stage1.reviewer_selection_type === 'individual' && candidates.length === 1) {
          assignedReviewerId = candidates[0].Teacher_ID;
          assignedReviewerName = candidates[0].Name;
        }
      } else if (candidates.length > 0) {
        // Automatically select 1 reviewer randomly among eligible candidates so tasks never duplicate
        const chosen = candidates[Math.floor(Math.random() * candidates.length)];
        assignedReviewerId = chosen.Teacher_ID;
        assignedReviewerName = chosen.Name;
      }
    }
  }

  return {
    ...plan,
    workflow_id: targetWf.id,
    total_stages: totalStages,
    current_stage_order: currentStageOrder,
    assigned_reviewer_id: assignedReviewerId,
    assigned_reviewer_name: assignedReviewerName,
    stage_reviews: plan.stage_reviews || [],
  };
}

export async function saveWorkflows(
  workflows: ReviewWorkflowConfig[]
): Promise<{ success: boolean; isSupabase: boolean; error?: string }> {
  saveLocalWorkflows(workflows);
  try {
    return await saveSystemSetting('review_workflows', workflows);
  } catch (err: any) {
    return { success: false, isSupabase: false, error: err?.message };
  }
}

/**
 * Resolves the eligible reviewer list for a specific plan at a specific stage.
 * Accurately honors stage.scope_mode:
 *  - 'own_group_only': หัวหน้าสาขา/หัวหน้ากลุ่มสาระตรวจเฉพาะคนของตนเองเท่านั้น
 *  - 'random_all': หัวหน้าสาขา/หัวหน้ากลุ่มสาระทุกคนมีสิทธิ์ตรวจ สุ่มกระจายงานเท่าๆ กัน
 *  - 'random_cross_only': สุ่มตรวจทุกคนแต่คัดกรองไม่ให้ตรวจคนในกลุ่มสาระ/สาขาของตนเอง (Cross-check)
 */
export function resolveReviewersForStage(
  stage: ReviewStageConfig,
  plan: LessonPlan,
  allTeachers: Teacher[],
  departments: DepartmentConfig[],
  branches: BranchConfig[] = getLocalBranches()
): Teacher[] {
  if (!stage) return [];

  const submitterTeacher = allTeachers.find((t) =>
    isSameTeacherIdOrName(plan.teacher_id, plan.teacher_name, t)
  );
  const planBranch = (plan.branch || submitterTeacher?.branch || '').trim();
  const planLearningArea = (plan.learning_area || submitterTeacher?.Learning_Area || '').trim();
  const scopeMode = stage.scope_mode || 'own_group_only';

  // Helper: Submitter's Department and Branch objects (strictly guard against empty strings matching via .includes(""))
  const submitterDept = planLearningArea
    ? departments.find((d) => isTeacherInDept(planLearningArea, d.name))
    : undefined;
  const submitterDeptHeadId = submitterDept?.head_teacher_id;

  const submitterBranchObj = planBranch
    ? branches.find((b) => isTeacherInBranch(planBranch, b.name))
    : undefined;
  const submitterBranchHeadId = submitterBranchObj?.head_teacher_id;

  // Strict invariant: Admin accounts (admin01, admin02, admin03, etc.) must NEVER
  // be included in role, department, branch, random, or fallback pools.
  // They are eligible ONLY when reviewer_selection_type === 'individual' and explicitly selected.
  const nonAdminTeachers = allTeachers.filter((t) => !isTeacherAdmin(t));

  // Helper: All Department Heads (excluding admins)
  const deptHeadIds = new Set(
    departments.map((d) => d.head_teacher_id).filter(Boolean) as string[]
  );
  const allDeptHeads = nonAdminTeachers.filter(
    (t) => deptHeadIds.has(t.Teacher_ID) || isDepartmentHead(t)
  );

  // Helper: All Branch Heads (excluding admins)
  const branchHeadIds = new Set(
    branches.map((b) => b.head_teacher_id).filter(Boolean) as string[]
  );
  const allBranchHeads = nonAdminTeachers.filter(
    (t) => branchHeadIds.has(t.Teacher_ID) || isBranchHead(t)
  );

  let result: Teacher[] = [];

  // 1. ระบุชื่อรายบุคคล (Specific Teachers - ONLY mode allowed to select admins)
  if (stage.reviewer_selection_type === 'individual') {
    if (!stage.assigned_teacher_ids || stage.assigned_teacher_ids.length === 0) {
      result = [];
    } else {
      const idSet = new Set(stage.assigned_teacher_ids);
      result = allTeachers.filter((t) => idSet.has(t.Teacher_ID));
    }
  }

  // 2. เลือกยกทั้งกลุ่มสาระการเรียนรู้ (Entire Learning Area - non-admins only)
  else if (stage.reviewer_selection_type === 'department') {
    const targetDepts = new Set(stage.assigned_departments || []);
    const isSubmitterDept = targetDepts.has('submitter_department');

    if (scopeMode === 'own_group_only') {
      result = planLearningArea
        ? nonAdminTeachers.filter(
            (t) => t.Learning_Area.trim().toLowerCase() === planLearningArea.toLowerCase()
          )
        : [];
    } else if (scopeMode === 'random_cross_only') {
      result = nonAdminTeachers.filter(
        (t) => !planLearningArea || t.Learning_Area.trim().toLowerCase() !== planLearningArea.toLowerCase()
      );
    } else {
      // random_all or custom department list
      result = nonAdminTeachers.filter((t) => {
        if (isSubmitterDept && planLearningArea && t.Learning_Area.trim().toLowerCase() === planLearningArea.toLowerCase()) {
          return true;
        }
        return targetDepts.has(t.Learning_Area.trim());
      });
    }
  }

  // 3. เลือกยกทั้งสาขาวิชา (Entire Branch - non-admins only)
  else if (stage.reviewer_selection_type === 'branch') {
    const assignedBranches = stage.assigned_branches || [];
    const targetBranches = new Set(assignedBranches);
    const isSubmitterBranch = targetBranches.has('submitter_branch');

    if (scopeMode === 'own_group_only') {
      result = nonAdminTeachers.filter(
        (t) => planBranch && isTeacherInBranch(t.branch, planBranch)
      );
      // Prioritize the appointed branch head first so assignWorkflowToPlan assigns directly to them when applicable
      if (submitterBranchHeadId && result.length > 1) {
        result.sort((a, b) => {
          const aIsHead = a.Teacher_ID === submitterBranchHeadId ? 1 : 0;
          const bIsHead = b.Teacher_ID === submitterBranchHeadId ? 1 : 0;
          return bIsHead - aIsHead;
        });
      }
    } else if (scopeMode === 'random_cross_only') {
      result = nonAdminTeachers.filter(
        (t) => !planBranch || !isTeacherInBranch(t.branch, planBranch)
      );
    } else {
      result = nonAdminTeachers.filter((t) => {
        const teacherBranch = (t.branch || '').trim();
        if (isSubmitterBranch && planBranch && isTeacherInBranch(teacherBranch, planBranch)) {
          return true;
        }
        return targetBranches.has(teacherBranch);
      });
    }
  }

  // 4. เลือกจากตำแหน่ง (Role / Position - non-admins only)
  else if (stage.reviewer_selection_type === 'role') {
    const role = stage.assigned_role;

    // A. หัวหน้ากลุ่มสาขา (Branch Head)
    if (role === 'submitter_branch_head' || role === 'all_branch_heads') {
      if (scopeMode === 'random_all') {
        // หัวหน้าสาขาทุกคนมีสิทธิ์ตรวจ สุ่มกระจายงานเท่ากัน
        result = allBranchHeads;
      } else if (scopeMode === 'random_cross_only') {
        // หัวหน้าสาขาทุกคน ยกเว้นสาขาของผู้ส่ง
        const crossHeads = allBranchHeads.filter(
          (t) =>
            t.Teacher_ID !== submitterBranchHeadId &&
            (!planBranch || (t.branch || '').trim().toLowerCase() !== planBranch.toLowerCase())
        );
        result = crossHeads.length > 0 ? crossHeads : allBranchHeads;
      } else {
        // own_group_only: หัวหน้าสาขาตรวจเฉพาะคนในสาขาของตนเอง (และอนุญาตให้หัวหน้าสาขาตรวจของตนเองได้เมื่อตั้งตรวจระดับสาขา)
        if (submitterBranchHeadId) {
          const head = nonAdminTeachers.find((t) => t.Teacher_ID === submitterBranchHeadId);
          if (head) result = [head];
        }

        if (result.length === 0 && planBranch) {
          const fallbackBranchHead = nonAdminTeachers.find(
            (t) =>
              isTeacherInBranch(t.branch, planBranch) &&
              (isBranchHead(t) || t.role === 'head_of_branch')
          );
          if (fallbackBranchHead) result = [fallbackBranchHead];
        }

        // Fallback to department head ONLY if no branch head exists at all for that branch
        if (result.length === 0 && submitterDeptHeadId && submitterDeptHeadId !== plan.teacher_id) {
          const deptHead = nonAdminTeachers.find((t) => t.Teacher_ID === submitterDeptHeadId);
          if (deptHead) result = [deptHead];
        }
      }
    }

    // B. หัวหน้ากลุ่มสาระ (Department Head)
    else if (role === 'submitter_department_head' || role === 'all_department_heads') {
      if (scopeMode === 'random_all') {
        // หัวหน้ากลุ่มสาระทุกคนมีสิทธิ์ตรวจ สุ่มกระจายงานเท่ากัน
        result = allDeptHeads;
      } else if (scopeMode === 'random_cross_only') {
        // หัวหน้ากลุ่มสาระทุกคน ยกเว้นกลุ่มสาระของผู้ส่ง (ประเมินข้ามกลุ่ม)
        const crossHeads = allDeptHeads.filter(
          (t) =>
            t.Teacher_ID !== submitterDeptHeadId &&
            (!planLearningArea || t.Learning_Area.trim().toLowerCase() !== planLearningArea.toLowerCase())
        );
        result = crossHeads.length > 0 ? crossHeads : allDeptHeads;
      } else {
        // own_group_only: ตรวจเฉพาะคนในกลุ่มสาระของตนเอง
        if (submitterDeptHeadId) {
          // If submitter is the department head themselves, escalate to non-admin school leadership
          if (submitterDeptHeadId === plan.teacher_id) {
            const leaders = nonAdminTeachers.filter(
              (t) =>
                (isTeacherExecutive(t) || t.role === 'academic_director') &&
                t.Teacher_ID !== plan.teacher_id
            );
            if (leaders.length > 0) result = leaders;
          } else {
            const head = nonAdminTeachers.find((t) => t.Teacher_ID === submitterDeptHeadId);
            if (head) result = [head];
          }
        }

        if (result.length === 0) {
          const fallbackHead = nonAdminTeachers.find(
            (t) =>
              t.Learning_Area.trim().toLowerCase() === planLearningArea.toLowerCase() &&
              (isDepartmentHead(t) || t.role === 'head_of_department') &&
              t.Teacher_ID !== plan.teacher_id
          );
          if (fallbackHead) result = [fallbackHead];
        }
      }
    }

    // C. ฝ่ายบริหารสถานศึกษา (Non-admin Executive / Academic Director)
    else if (role === 'school_leadership') {
      result = nonAdminTeachers.filter(
        (t) =>
          isTeacherExecutive(t) ||
          t.position?.includes('ผู้อำนวยการ') ||
          t.role === 'academic_director'
      );
    }

    // D. Legacy 'all_admins' role is intentionally disabled (admins are only assigned via 'individual')
    else if (role === 'all_admins' || (role as string) === 'admin') {
      result = [];
    }
  }

  // Enforce invariant: never return admins unless explicitly selected under 'individual'
  if (stage.reviewer_selection_type !== 'individual') {
    result = result.filter((t) => !isTeacherAdmin(t));
  }

  // Submitter should never evaluate their own plan, UNLESS they are the designated branch head or department head appointed for this own-group stage
  const isBranchScopedStage =
    (scopeMode === 'own_group_only') &&
    (stage.reviewer_selection_type === 'branch' ||
      stage.assigned_role === 'submitter_branch_head' ||
      stage.assigned_role === 'all_branch_heads' ||
      Boolean(stage.title?.includes('สาขา')));
  const isDesignatedBranchHead =
    isBranchScopedStage &&
    isTeacherBranchHeadOfPlan(submitterTeacher, plan, branches, allTeachers);

  const isDeptScopedStage =
    (scopeMode === 'own_group_only') &&
    (stage.reviewer_selection_type === 'department' ||
      stage.assigned_role === 'submitter_department_head' ||
      stage.assigned_role === 'all_department_heads' ||
      Boolean(stage.title?.includes('กลุ่มสาระ')));
  const isDesignatedDeptHead =
    isDeptScopedStage &&
    isTeacherDeptHeadOfPlan(submitterTeacher, plan, departments, allTeachers);

  if (!isDesignatedBranchHead && !isDesignatedDeptHead && result.length > 1 && plan.teacher_id) {
    const withoutSelf = result.filter((t) => t.Teacher_ID !== plan.teacher_id);
    if (withoutSelf.length > 0) {
      result = withoutSelf;
    }
  }

  return result;
}

/**
 * 4. ระบบกระจายงานอัตโนมัติ (Auto-assign / Workload Balancer)
 * Distributes plans in the specified stage evenly among eligible reviewers based on scope_mode.
 */
export function autoAssignPlansForStage(
  plans: LessonPlan[],
  stage: ReviewStageConfig,
  allTeachers: Teacher[],
  departments: DepartmentConfig[],
  branches: BranchConfig[] = getLocalBranches()
): {
  updatedPlans: LessonPlan[];
  assignedCount: number;
  reviewerWorkload: Record<string, { teacher: Teacher; count: number }>;
} {
  const currentStageOrder = stage.order;

  // 1. Find plans that are currently waiting in this exact stage
  let eligiblePlanIds = new Set(
    plans
      .filter((p) => {
        const planStage = p.current_stage_order || 1;
        return planStage === currentStageOrder && p.status !== 'approved' && p.status !== 'deleted';
      })
      .map((p) => p.id)
  );

  // 2. If no plans are specifically waiting at this stage yet, target all unapproved plans in the passed list
  const shouldSetStageOrder = eligiblePlanIds.size === 0;
  if (shouldSetStageOrder) {
    eligiblePlanIds = new Set(
      plans
        .filter((p) => p.status !== 'approved' && p.status !== 'deleted')
        .map((p) => p.id)
    );
  }

  if (eligiblePlanIds.size === 0) {
    return { updatedPlans: plans, assignedCount: 0, reviewerWorkload: {} };
  }

  // Track distribution per reviewer
  const workload: Record<string, { teacher: Teacher; count: number }> = {};

  // For each plan, find who is eligible according to stage config and scope_mode
  let actualAssignedCount = 0;
  const updatedPlans = plans.map((p) => {
    if (!eligiblePlanIds.has(p.id)) {
      return p;
    }

    // Resolve candidates
    const candidates = resolveReviewersForStage(stage, p, allTeachers, departments, branches);
    if (candidates.length === 0) return p;

    // Initialize workload tracking for newly discovered candidates with their existing pending assignments
    candidates.forEach((c) => {
      if (!workload[c.Teacher_ID]) {
        const existingCount = plans.filter(
          (other) =>
            isSameTeacherIdOrName(other.assigned_reviewer_id, other.assigned_reviewer_name, c) &&
            other.status !== 'approved' &&
            other.status !== 'deleted'
        ).length;
        workload[c.Teacher_ID] = { teacher: c, count: existingCount };
      }
    });

    // Select candidate with the MINIMUM currently assigned workload (balanced distribution)
    const sortedCandidates = [...candidates].sort((a, b) => {
      const countA = workload[a.Teacher_ID]?.count || 0;
      const countB = workload[b.Teacher_ID]?.count || 0;
      if (countA !== countB) return countA - countB;
      return Math.random() - 0.5;
    });

    const chosen = sortedCandidates[0];
    workload[chosen.Teacher_ID].count += 1;
    actualAssignedCount += 1;

    return {
      ...p,
      current_stage_order: shouldSetStageOrder ? currentStageOrder : (p.current_stage_order || currentStageOrder),
      assigned_reviewer_id: chosen.Teacher_ID,
      assigned_reviewer_name: chosen.Name,
    };
  });

  return {
    updatedPlans,
    assignedCount: actualAssignedCount,
    reviewerWorkload: workload,
  };
}

/**
 * Helper to advance a plan to next stage upon approval or handle revision
 */
export function advancePlanStage(
  plan: LessonPlan,
  workflow: ReviewWorkflowConfig,
  reviewRecord: StageReviewRecord,
  reviewer: Teacher,
  allTeachers: Teacher[] = getLocalTeachers(),
  departments: DepartmentConfig[] = getLocalDepartments(),
  branches: BranchConfig[] = getLocalBranches()
): LessonPlan {
  const currentReviews = plan.stage_reviews || [];
  const updatedReviews = [
    ...currentReviews.filter((r) => r.stage_id !== reviewRecord.stage_id),
    reviewRecord,
  ];

  const totalStages = workflow.stages.length;
  const currentStageOrder = plan.current_stage_order || 1;
  const reviewedAtStr = reviewRecord.reviewed_at || new Date().toISOString();

  // Case 1: Revision requested or rejected
  if (reviewRecord.status === 'needs_revision' || reviewRecord.status === 'rejected') {
    return {
      ...plan,
      status: 'needs_revision',
      reviewed_by: reviewer.Teacher_ID,
      reviewer_name: reviewer.Name,
      reviewed_at: reviewedAtStr,
      review_comment: reviewRecord.comment || plan.review_comment,
      rubric_scores: reviewRecord.rubric_scores || plan.rubric_scores,
      total_score: reviewRecord.total_score ?? plan.total_score,
      stage_reviews: updatedReviews,
      admin_notes: `ส่งกลับแก้ไข: ${reviewRecord.comment || 'กรุณาปรับปรุงตามข้อเสนอแนะ'}`,
    };
  }

  // Case 2: Advance to Next Stage if more stages remain
  const isFinalStage = currentStageOrder >= totalStages;

  if (!isFinalStage) {
    const nextStage = workflow.stages.find((s) => s.order === currentStageOrder + 1);
    let nextAssignedId: string | undefined = undefined;
    let nextAssignedName: string | undefined = undefined;

    if (nextStage && allTeachers && departments) {
      const candidates = resolveReviewersForStage(nextStage, plan, allTeachers, departments, branches);
      if (nextStage.scope_mode === 'own_group_only' || !nextStage.scope_mode) {
        if (nextStage.reviewer_selection_type !== 'individual' && candidates.length >= 1) {
          nextAssignedId = candidates[0].Teacher_ID;
          nextAssignedName = candidates[0].Name;
        } else if (nextStage.reviewer_selection_type === 'individual' && candidates.length === 1) {
          nextAssignedId = candidates[0].Teacher_ID;
          nextAssignedName = candidates[0].Name;
        }
      } else if (candidates.length > 0) {
        const chosen = candidates[Math.floor(Math.random() * candidates.length)];
        nextAssignedId = chosen.Teacher_ID;
        nextAssignedName = chosen.Name;
      }
    }

    return {
      ...plan,
      status: 'submitted', // Still pending in next stage for other reviewers
      current_stage_order: currentStageOrder + 1,
      total_stages: totalStages,
      reviewed_by: reviewer.Teacher_ID,
      reviewer_name: reviewer.Name,
      reviewed_at: reviewedAtStr,
      review_comment: reviewRecord.comment || plan.review_comment,
      rubric_scores: reviewRecord.rubric_scores || plan.rubric_scores,
      total_score: reviewRecord.total_score ?? plan.total_score,
      stage_reviews: updatedReviews,
      admin_notes: `ผ่านขั้นที่ ${currentStageOrder} (${reviewRecord.stage_title}) เรียบร้อยแล้ว กำลังรอ ${nextStage?.title || 'ขั้นถัดไป'}`,
      assigned_reviewer_id: nextAssignedId,
      assigned_reviewer_name: nextAssignedName,
    };
  }

  // Case 3: Final stage approved!
  return {
    ...plan,
    status: 'approved',
    current_stage_order: totalStages,
    total_stages: totalStages,
    reviewed_by: reviewer.Teacher_ID,
    reviewer_name: reviewer.Name,
    reviewed_at: reviewedAtStr,
    review_comment: reviewRecord.comment || plan.review_comment,
    rubric_scores: reviewRecord.rubric_scores || plan.rubric_scores,
    total_score: reviewRecord.total_score ?? plan.total_score,
    stage_reviews: updatedReviews,
    admin_notes: `ผ่านการอนุมัติเรียบร้อยแล้ว (${reviewRecord.stage_title})`,
  };
}

/**
 * Checks whether a teacher (specifically an admin) is allowed to review a stage.
 * Admins (admin01, admin02, admin03, etc.) are ONLY eligible when
 * stage.reviewer_selection_type === 'individual' AND explicitly included in assigned_teacher_ids.
 */
export function isAdminAllowedOnStage(
  stage: ReviewStageConfig | null | undefined,
  teacher: Teacher | null | undefined
): boolean {
  if (!stage || !teacher) return false;
  if (!isTeacherAdmin(teacher)) return true;
  if (stage.reviewer_selection_type !== 'individual') return false;
  return (stage.assigned_teacher_ids || []).some((id) =>
    isSameTeacherIdOrName(id, undefined, teacher)
  );
}

/**
 * Clears stale admin or mismatched own-group pending assignments on unapproved plans
 * without ever modifying completed plans, review scores, or stage_reviews history.
 * Also safely hydrates missing branch/learning_area from the submitter's teacher profile.
 */
export function sanitizeStaleAdminAssignments(
  plans: LessonPlan[],
  workflows: ReviewWorkflowConfig[] = getLocalWorkflows(),
  allTeachers: Teacher[] = getLocalTeachers(),
  departments: DepartmentConfig[] = getLocalDepartments(),
  branches: BranchConfig[] = getLocalBranches()
): { updatedPlans: LessonPlan[]; modifiedPlans: LessonPlan[] } {
  const modifiedPlans: LessonPlan[] = [];
  const updatedPlans = plans.map((origPlan) => {
    if (!origPlan || origPlan.status === 'deleted') {
      return origPlan;
    }

    // Safely hydrate missing branch / learning_area from teacher profile in memory (never overwrites existing non-empty values)
    const submitter = allTeachers.find((t) =>
      isSameTeacherIdOrName(origPlan.teacher_id, origPlan.teacher_name, t)
    );
    const p: LessonPlan =
      submitter && (!origPlan.branch || !origPlan.learning_area)
        ? {
            ...origPlan,
            branch: origPlan.branch || submitter.branch || '',
            learning_area: origPlan.learning_area || submitter.Learning_Area || '',
          }
        : origPlan;

    // NEVER modify completed/approved/needs_revision/rejected plans
    if (isPlanReviewCompleted(p)) {
      return p;
    }

    const wf = getWorkflowForPlan(p, workflows);
    const totalStages = wf?.stages?.length || 1;
    const stageOrder = Math.min(Math.max(p.current_stage_order || 1, 1), totalStages);
    const stage = wf?.stages?.find((s) => s.order === stageOrder);

    // 1. Check stale Admin assignments
    if (p.assigned_reviewer_id || p.assigned_reviewer_name) {
      const matchedReviewer = allTeachers.find((t) =>
        isSameTeacherIdOrName(p.assigned_reviewer_id, p.assigned_reviewer_name, t)
      );
      const rawIdLower = String(p.assigned_reviewer_id || '').trim().toLowerCase();
      const isAdminAssignee =
        (matchedReviewer && isTeacherAdmin(matchedReviewer)) ||
        rawIdLower === 'admin01' ||
        rawIdLower === 'admin02' ||
        rawIdLower === 'admin03' ||
        rawIdLower.startsWith('admin');

      if (isAdminAssignee) {
        const allowed = matchedReviewer
          ? isAdminAllowedOnStage(stage, matchedReviewer)
          : stage?.reviewer_selection_type === 'individual' &&
            (stage.assigned_teacher_ids || []).some(
              (id) => String(id || '').trim().toLowerCase() === rawIdLower
            );

        if (!allowed) {
          const cleared: LessonPlan = {
            ...p,
            assigned_reviewer_id: undefined,
            assigned_reviewer_name: undefined,
          };
          const reResolved = assignWorkflowToPlan(
            cleared,
            workflows,
            allTeachers,
            departments,
            branches
          );
          modifiedPlans.push(reResolved);
          return reResolved;
        }
      }
    }

    // 2. Enforce strict branch/department scoping on pending own_group_only role/branch/department stages
    // (fixes older pending plans that were misrouted due to empty-branch wildcard or branch-head self-escalation)
    const isStrictOwnGroupStage =
      Boolean(stage) &&
      (stage?.scope_mode === 'own_group_only' || !stage?.scope_mode) &&
      ((stage?.reviewer_selection_type === 'role' &&
        (stage.assigned_role === 'submitter_branch_head' ||
          stage.assigned_role === 'all_branch_heads' ||
          stage.assigned_role === 'submitter_department_head' ||
          stage.assigned_role === 'all_department_heads')) ||
        stage?.reviewer_selection_type === 'branch' ||
        stage?.reviewer_selection_type === 'department');

    if (isStrictOwnGroupStage && stage && (p.assigned_reviewer_id || p.assigned_reviewer_name)) {
      const expectedCandidates = resolveReviewersForStage(
        stage,
        p,
        allTeachers,
        departments,
        branches
      );
      const currentMatchesExpected = expectedCandidates.some((c) =>
        isSameTeacherIdOrName(p.assigned_reviewer_id, p.assigned_reviewer_name, c)
      );

      if (!currentMatchesExpected) {
        const cleared: LessonPlan = {
          ...p,
          assigned_reviewer_id: undefined,
          assigned_reviewer_name: undefined,
        };
        const reResolved = assignWorkflowToPlan(
          cleared,
          workflows,
          allTeachers,
          departments,
          branches
        );
        modifiedPlans.push(reResolved);
        return reResolved;
      }
    }

    return p;
  });

  return { updatedPlans, modifiedPlans };
}

