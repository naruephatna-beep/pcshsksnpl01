import React from 'react';
import {
  LessonPlan,
  Teacher,
  isTeacherAdmin,
  PlanStatusConfig,
  PlanTypeDeadlineConfig,
  isPlanOwnedByTeacher,
  isSameTeacherIdentity,
} from '../types';
import { formatGoogleDriveImageUrl, getInitials } from '../utils/imageUtils';
import {
  getPlanStatusInfo,
  checkSubmissionTimeliness,
  formatThaiDateTime,
  formatThaiShortDate,
  classifyDocumentType,
} from '../utils/deadlineUtils';
import { resolvePrimaryPlanFileUrl } from '../utils/fileLinkUtils';
import {
  FileText,
  Clock,
  CheckCircle2,
  AlertTriangle,
  ExternalLink,
  Printer,
  UserCheck,
  Trash2,
  RotateCcw,
  Edit,
  Award,
} from 'lucide-react';

interface LessonPlanTableRowProps {
  plan: LessonPlan;
  currentTeacher: Teacher;
  onOpenReceipt: (plan: LessonPlan) => void;
  onOpenReview: (plan: LessonPlan) => void;
  onDeletePlan: (planId: string) => void;
  onEditPlan?: (plan: LessonPlan) => void;
  onResubmitPlan?: (plan: LessonPlan) => void;
  onOpenCertificate?: (plan: LessonPlan) => void;
  statusConfigs?: PlanStatusConfig[];
  deadlineConfigs?: PlanTypeDeadlineConfig[];
  canReview?: boolean;
}

export const LessonPlanTableRow: React.FC<LessonPlanTableRowProps> = ({
  plan,
  currentTeacher,
  onOpenReceipt,
  onOpenReview,
  onDeletePlan,
  onEditPlan,
  onResubmitPlan,
  onOpenCertificate,
  statusConfigs,
  deadlineConfigs,
  canReview: canReviewProp,
}) => {
  const photoUrl = formatGoogleDriveImageUrl(plan.teacher_photo);
  const isAdmin = isTeacherAdmin(currentTeacher);
  const isOwner = isPlanOwnedByTeacher(plan, currentTeacher);
  const isDirectlyAssigned = isSameTeacherIdentity(
    plan.assigned_reviewer_id,
    plan.assigned_reviewer_name,
    currentTeacher
  );
  const canReview = canReviewProp !== undefined ? canReviewProp : (isAdmin || isDirectlyAssigned);

  const timeliness = checkSubmissionTimeliness(plan.plan_type, plan.submitted_at, deadlineConfigs);
  const isLate = plan.is_late !== undefined ? plan.is_late : timeliness.isLate;
  const statusInfo = getPlanStatusInfo(plan.status, statusConfigs);
  const docMeta = classifyDocumentType(plan.plan_type);
  const resolvedFileUrl = resolvePrimaryPlanFileUrl(plan);

  return (
    <tr className="hover:bg-slate-50/80 transition-colors border-b border-slate-100 last:border-b-0 text-xs">
      {/* 1. Subject & Title */}
      <td className="py-3 px-3.5 sm:px-4">
        <div className="flex items-center gap-2">
          <span className="px-1.5 py-0.5 rounded font-mono font-bold bg-slate-900 text-white text-[11px] shrink-0">
            {plan.subject_code}
          </span>
          <div className="min-w-0">
            <div className="font-bold text-slate-900 truncate max-w-[220px]" title={plan.plan_title}>
              {plan.plan_title}
            </div>
            <div className="text-[11px] text-slate-400 truncate max-w-[220px]">
              {plan.subject_name}
            </div>
          </div>
        </div>
      </td>

      {/* 2. Teacher */}
      <td className="py-3 px-3 hidden sm:table-cell">
        <div className="flex items-center gap-2 min-w-0">
          <div className="w-7 h-7 rounded-lg overflow-hidden bg-slate-100 border border-slate-200 flex items-center justify-center shrink-0">
            {photoUrl ? (
              <img src={photoUrl} alt={plan.teacher_name} className="w-full h-full object-cover" />
            ) : (
              <span className="text-[10px] font-bold text-slate-700">
                {getInitials(plan.teacher_name)}
              </span>
            )}
          </div>
          <div className="min-w-0">
            <div className="font-semibold text-slate-800 truncate max-w-[140px]">
              {plan.teacher_name}
            </div>
            <div className="text-[10px] text-slate-400 font-mono truncate max-w-[160px]">
              {plan.teacher_id} · {plan.learning_area}{plan.branch ? ` (${plan.branch})` : ''}
            </div>
          </div>
        </div>
      </td>

      {/* 3. Document Type & Term */}
      <td className="py-3 px-3 hidden md:table-cell">
        <div className="flex items-center gap-1.5 flex-wrap">
          <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-bold border ${docMeta.badgeClass}`}>
            <span>{docMeta.shortBadge}</span>
          </span>
        </div>
        <div className="text-[11px] text-slate-500 font-medium mt-1">
          {plan.grade_level} · เทอม {plan.semester}/{plan.academic_year}
        </div>
      </td>

      {/* 4. Submission Date & Timeliness */}
      <td className="py-3 px-3 whitespace-nowrap hidden lg:table-cell">
        <div className="text-slate-700 font-mono tabular-nums text-[11px]">
          {formatThaiShortDate(plan.submitted_at)}
        </div>
        <div>
          {isLate ? (
            <span className="text-amber-700 font-semibold text-[10px] inline-flex items-center gap-1">
              <Clock className="w-3 h-3" />
              <span>ส่งช้า</span>
            </span>
          ) : (
            <span className="text-emerald-700 font-medium text-[10px] inline-flex items-center gap-1">
              <CheckCircle2 className="w-3 h-3" />
              <span>ตรงเวลา</span>
            </span>
          )}
        </div>
      </td>

      {/* 5. Status Badge */}
      <td className="py-3 px-3 whitespace-nowrap">
        <span
          className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[11px] font-bold border ${statusInfo.style.badge}`}
        >
          <span>{statusInfo.label}</span>
          {plan.status === 'approved' && plan.total_score ? (
            <span className="font-mono tabular-nums text-[10px]">({plan.total_score}%)</span>
          ) : null}
        </span>
        {plan.current_stage_order && plan.status !== 'approved' && (
          <div className="text-[10px] text-amber-800 font-medium mt-0.5 tabular-nums">
            ขั้นที่ {plan.current_stage_order}
            {plan.assigned_reviewer_name ? ` · ${plan.assigned_reviewer_name.split(' ')[0]}` : ''}
          </div>
        )}
      </td>

      {/* 6. Actions */}
      <td className="py-3 px-3 text-right whitespace-nowrap">
        <div className="inline-flex items-center gap-1.5 justify-end">
          {/* File link */}
          {resolvedFileUrl ? (
            <a
              href={resolvedFileUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="p-2 bg-slate-100 hover:bg-slate-200 text-slate-700 hover:text-slate-900 rounded-lg transition-colors inline-flex items-center cursor-pointer"
              title="เปิดดูไฟล์เอกสาร"
            >
              <FileText className="w-3.5 h-3.5" />
            </a>
          ) : (
            <span
              className="p-2 bg-rose-50 text-rose-400 rounded-lg inline-flex items-center cursor-not-allowed"
              title="ไม่พบลิงก์ไฟล์"
            >
              <FileText className="w-3.5 h-3.5" />
            </span>
          )}

          {/* Receipt */}
          <button
            onClick={() => onOpenReceipt(plan)}
            className="p-2 text-slate-600 hover:text-slate-900 hover:bg-slate-100 rounded-lg transition-colors cursor-pointer"
            title="พิมพ์ใบตอบรับ"
          >
            <Printer className="w-3.5 h-3.5" />
          </button>

          {/* Certificate button for approved plans */}
          {plan.status === 'approved' && onOpenCertificate && (
            <button
              onClick={() => onOpenCertificate(plan)}
              className="p-2 text-amber-600 hover:text-amber-800 hover:bg-amber-50 rounded-lg transition-colors cursor-pointer"
              title="ดูและพิมพ์วุฒิบัตร / เกียรติบัตร ว.PA"
            >
              <Award className="w-3.5 h-3.5 text-amber-600" />
            </button>
          )}

          {/* If plan needs revision, show single prominent 'แก้ไขและส่งตรวจใหม่' button */}
          {plan.status === 'needs_revision' && (isAdmin || isOwner) && onResubmitPlan ? (
            <button
              onClick={() => onResubmitPlan(plan)}
              className="px-2.5 py-1.5 bg-gradient-to-r from-amber-500 to-orange-500 hover:from-amber-600 hover:to-orange-600 text-slate-950 font-bold rounded-lg text-xs flex items-center gap-1.5 shadow-xs transition-colors cursor-pointer"
              title="ดูข้อเสนอแนะ แก้ไขไฟล์ และส่งตรวจใหม่อีกครั้ง"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>แก้ไขและส่งตรวจใหม่</span>
            </button>
          ) : (
            /* Edit standard button */
            (isAdmin || isOwner) && onEditPlan && (
              <button
                onClick={() => onEditPlan(plan)}
                className="p-2 text-slate-600 hover:text-slate-900 hover:bg-slate-100 rounded-lg transition-colors cursor-pointer"
                title="แก้ไขข้อมูลเอกสาร"
              >
                <Edit className="w-3.5 h-3.5" />
              </button>
            )
          )}

          {/* Review (Admin) */}
          {canReview && (
            <button
              onClick={() => onOpenReview(plan)}
              className="px-2.5 py-1.5 bg-[#0B1329] hover:bg-slate-800 text-white rounded-lg text-xs font-semibold transition-colors cursor-pointer flex items-center gap-1 shadow-2xs"
            >
              <UserCheck className="w-3 h-3 text-amber-400" />
              <span>{plan.status === 'submitted' || plan.status === 'late' ? 'ตรวจ' : 'ผล'}</span>
            </button>
          )}

          {/* Delete */}
          {(isAdmin || isOwner) && (
            <button
              onClick={() => onDeletePlan(plan.id)}
              className="p-2 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition-colors cursor-pointer"
              title="ลบ"
            >
              <Trash2 className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      </td>
    </tr>
  );
};
