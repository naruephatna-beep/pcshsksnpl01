import React, { useState } from 'react';
import {
  LessonPlan,
  Teacher,
  PlanStatus,
  RubricScore,
  PlanStatusConfig,
  PlanTypeDeadlineConfig,
  EvaluationType,
  ReviewWorkflowConfig,
  StageReviewRecord,
  FileReviewResult,
} from '../types';
import {
  getSavedStatusConfigs,
  getPlanEvaluationType,
  classifyDocumentType,
} from '../utils/deadlineUtils';
import {
  getLocalWorkflows,
  getWorkflowForPlan,
  advancePlanStage,
} from '../services/departmentWorkflowService';
import {
  extractAllFileLinksFromPlan,
  getEmbedPreviewUrl,
  getExternalLinkDescription,
  isHomeOrInvalidDriveUrl,
  isValidHttpFileUrl,
  resolvePrimaryPlanFileUrl,
} from '../utils/fileLinkUtils';
import {
  X,
  CheckCircle,
  AlertTriangle,
  FileText,
  Star,
  ExternalLink,
  Award,
  MessageSquare,
  UserCheck,
  Tag,
  ChevronDown,
  ChevronUp,
  Info,
  Mail,
  Send,
  Sparkles,
  Eye,
  Zap,
  Clock,
} from 'lucide-react';
import {
  sendAcademicEmailOneClick,
  generateReviewEmailHtml,
  ACADEMIC_SENDER_EMAIL,
} from '../services/emailService';
import { AcademicEmailModal } from './AcademicEmailModal';
import { useModalEscape } from '../utils/useModalEscape';

interface ReviewPlanModalProps {
  plan: LessonPlan;
  reviewer: Teacher;
  isOpen: boolean;
  onClose: () => void;
  onSaveReview: (updatedPlan: LessonPlan) => Promise<any> | any;
  statusConfigs?: PlanStatusConfig[];
  deadlineConfigs?: PlanTypeDeadlineConfig[];
  teachers?: Teacher[];
  workflow?: ReviewWorkflowConfig;
  workflows?: ReviewWorkflowConfig[];
}

export const ReviewPlanModal: React.FC<ReviewPlanModalProps> = ({
  plan,
  reviewer,
  isOpen,
  onClose,
  onSaveReview,
  statusConfigs,
  deadlineConfigs,
  teachers,
  workflow,
  workflows,
}) => {
  const allStatuses = statusConfigs || getSavedStatusConfigs();
  const activeWorkflow = workflow || getWorkflowForPlan(plan, workflows || getLocalWorkflows());
  const currentStageOrder = plan.current_stage_order || 1;
  const currentStage =
    activeWorkflow?.stages?.find((s) => s.order === currentStageOrder) ||
    activeWorkflow?.stages?.[0];

  const [status, setStatus] = useState<PlanStatus>(
    plan.status === 'submitted' ? 'approved' : plan.status
  );
  const [comment, setComment] = useState(plan.review_comment || '');
  const [rubrics, setRubrics] = useState<RubricScore>(
    plan.rubric_scores || {
      standards: 5,
      activities: 5,
      media: 4,
      assessment: 4,
      recording: 5,
    }
  );
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [showSubmittedDetails, setShowSubmittedDetails] = useState(true);
  const [sendEmailNotification, setSendEmailNotification] = useState(true);
  const [isEmailModalOpen, setIsEmailModalOpen] = useState(false);
  const [isSendingDirectEmail, setIsSendingDirectEmail] = useState(false);
  const [directMailStatus, setDirectMailStatus] = useState<string | null>(null);
  const [validationError, setValidationError] = useState<string | null>(null);

  useModalEscape(isOpen, onClose, isSubmitting || isEmailModalOpen || isSendingDirectEmail);

  const parsedFormFields = React.useMemo(() => {
    if (!plan.notes) return null;
    try {
      const parsed = JSON.parse(plan.notes);
      if (typeof parsed === 'object' && parsed !== null && Object.keys(parsed).length > 0) {
        return parsed as Record<string, any>;
      }
    } catch {
      // not json
    }
    return null;
  }, [plan.notes]);

  // Extract all attached files (scanning _attachments, file_url, dynamic form values, and title)
  const attachedFiles = React.useMemo(() => {
    return extractAllFileLinksFromPlan(plan);
  }, [plan]);

  const [activeFileIndex, setActiveFileIndex] = useState(0);
  const currentPreviewFile = attachedFiles[activeFileIndex] || attachedFiles[0] || null;
  const primaryResolvedUrl = currentPreviewFile?.file_url || resolvePrimaryPlanFileUrl(plan);
  const activeExternalInfo = React.useMemo(
    () => getExternalLinkDescription(primaryResolvedUrl),
    [primaryResolvedUrl]
  );

  // User-Friendly: Side-by-Side Split View (PDF preview alongside review criteria)
  const embedPreviewUrl = React.useMemo(() => {
    return getEmbedPreviewUrl(primaryResolvedUrl);
  }, [primaryResolvedUrl]);

  const [isSplitView, setIsSplitView] = useState<boolean>(Boolean(embedPreviewUrl));

  // Quick feedback presets to save teachers typing time
  const QUICK_FEEDBACK_PRESETS = [
    '✓ ผ่านเกณฑ์การประเมิน แผนการจัดการเรียนรู้มีความละเอียด ครบถ้วนตามมาตรฐาน',
    '✓ กิจกรรมการเรียนรู้และการวัดประเมินผลสอดคล้องกับตัวชี้วัดเป็นอย่างดี',
    '✓ สื่อ นวัตกรรม และแหล่งเรียนรู้มีความหลากหลาย น่าสนใจ ส่งเสริมผู้เรียน',
    '⚠️ ขอให้ปรับปรุงเกณฑ์การวัดและประเมินผลรูบริกให้ชัดเจนยิ่งขึ้น',
    '⚠️ ขอให้ระบุระยะเวลาในแต่ละกิจกรรมให้สอดคล้องกับคาบเรียน',
  ];

  const handleAppendPreset = (presetText: string) => {
    setComment((prev) => {
      if (!prev.trim()) return presetText;
      if (prev.includes(presetText)) return prev;
      return `${prev}\n${presetText}`;
    });
  };

  const targetTeacher = React.useMemo(() => {
    return teachers?.find((t) => t.Teacher_ID === plan.teacher_id);
  }, [teachers, plan.teacher_id]);
  const teacherEmail = (targetTeacher?.Email || '').trim();

  const initialEvalType =
    currentStage?.evaluation_mode ||
    plan.evaluation_type ||
    getPlanEvaluationType(plan.plan_type, deadlineConfigs);
  const [evaluationType, setEvaluationType] = useState<EvaluationType>(initialEvalType);
  const isApprovalOnly = evaluationType === 'approval_only';
  const docMeta = classifyDocumentType(plan.plan_type);
  const isResearch = docMeta.key === 'classroom_research' || (plan.plan_type || '').includes('วิจัย');

  const calcRubricScore = (r?: RubricScore) => {
    if (!r) return 100;
    return Math.round(
      ((r.standards + r.activities + r.media + r.assessment + r.recording) / 25) * 100
    );
  };

  // Form B: Per-file rubric evaluations & individual statuses for multi-file submissions
  const [fileReviews, setFileReviews] = useState<FileReviewResult[]>(() => {
    if (plan.file_reviews && Array.isArray(plan.file_reviews) && plan.file_reviews.length > 0) {
      return plan.file_reviews;
    }
    if (parsedFormFields && Array.isArray(parsedFormFields._file_reviews) && parsedFormFields._file_reviews.length > 0) {
      return parsedFormFields._file_reviews;
    }
    return attachedFiles.map((f, idx) => ({
      file_index: idx,
      file_name: f.file_name,
      file_url: f.file_url,
      file_size: f.file_size,
      status: (plan.status === 'needs_revision' ? 'needs_revision' : 'approved') as 'approved' | 'needs_revision',
      rubric_scores: plan.rubric_scores || {
        standards: 5,
        activities: 5,
        media: 4,
        assessment: 4,
        recording: 5,
      },
      total_score: plan.total_score || 92,
      comment: '',
    }));
  });

  // Keep file reviews list synced if attachedFiles changes (including URL updates on resubmit)
  React.useEffect(() => {
    if (attachedFiles.length > 0) {
      setFileReviews((prev) => {
        const isExactMatch =
          prev.length === attachedFiles.length &&
          attachedFiles.every(
            (f, idx) =>
              prev[idx]?.file_url === f.file_url && prev[idx]?.file_name === f.file_name
          );
        if (isExactMatch) return prev;

        return attachedFiles.map((f, idx) => {
          const existing = prev[idx] || prev.find((p) => p.file_url === f.file_url);
          if (existing) {
            return {
              ...existing,
              file_index: idx,
              file_name: f.file_name,
              file_url: f.file_url,
              file_size: f.file_size ?? existing.file_size,
            };
          }
          return {
            file_index: idx,
            file_name: f.file_name,
            file_url: f.file_url,
            file_size: f.file_size,
            status: 'approved',
            rubric_scores: { standards: 5, activities: 5, media: 4, assessment: 4, recording: 5 },
            total_score: 92,
            comment: '',
          };
        });
      });
    }
  }, [attachedFiles]);

  const handleUpdateFileStatus = (index: number, newStatus: 'approved' | 'needs_revision') => {
    setFileReviews((prev) => {
      const updatedList = prev.map((item, idx) =>
        idx === index ? { ...item, status: newStatus } : item
      );
      // Auto-update overall status: if any file is needs_revision -> needs_revision, else approved
      const hasAnyRejected = updatedList.some((item) => item.status === 'needs_revision');
      setStatus(hasAnyRejected ? 'needs_revision' : 'approved');
      return updatedList;
    });
  };

  const handleUpdateFileRubric = (index: number, key: keyof RubricScore, val: number) => {
    setFileReviews((prev) =>
      prev.map((item, idx) => {
        if (idx !== index) return item;
        const currentRubrics = item.rubric_scores || {
          standards: 5,
          activities: 5,
          media: 4,
          assessment: 4,
          recording: 5,
        };
        const newRubrics = { ...currentRubrics, [key]: val };
        const newScore = calcRubricScore(newRubrics);
        return {
          ...item,
          rubric_scores: newRubrics,
          total_score: newScore,
        };
      })
    );
  };

  const handleUpdateFileComment = (index: number, val: string) => {
    setFileReviews((prev) =>
      prev.map((item, idx) => (idx === index ? { ...item, comment: val } : item))
    );
  };

  const handleBatchApproveAllFiles = () => {
    setFileReviews((prev) =>
      prev.map((item) => ({
        ...item,
        status: 'approved',
        rubric_scores: { standards: 5, activities: 5, media: 5, assessment: 5, recording: 5 },
        total_score: 100,
      }))
    );
    setStatus('approved');
  };

  const handleBatchRejectAllFiles = () => {
    setFileReviews((prev) =>
      prev.map((item) => ({
        ...item,
        status: 'needs_revision',
      }))
    );
    setStatus('needs_revision');
  };

  const rubricCriteria = React.useMemo(() => {
    return isResearch
      ? [
          { key: 'standards' as const, label: '1. ความชัดเจนของสภาพปัญหาและความสำคัญของประเด็นการวิจัย' },
          { key: 'activities' as const, label: '2. วัตถุประสงค์และกลุ่มเป้าหมายนักเรียนที่ชัดเจนและสอดคล้อง' },
          { key: 'media' as const, label: '3. นวัตกรรม/วิธีดำเนินการวิจัยและการจัดกิจกรรมแก้ปัญหา' },
          { key: 'assessment' as const, label: '4. เครื่องมือการวิจัยและการเก็บรวบรวมข้อมูลตามสภาพจริง' },
          { key: 'recording' as const, label: '5. การสรุปผล ประโยชน์ และการสะท้อนคิดเพื่อพัฒนาการเรียนรู้' },
        ]
      : [
          { key: 'standards' as const, label: '1. ความสอดคล้องของมาตรฐานการเรียนรู้และตัวชี้วัด' },
          { key: 'activities' as const, label: '2. การจัดกิจกรรมการเรียนรู้เชิงรุก (Active Learning)' },
          { key: 'media' as const, label: '3. สื่อ นวัตกรรม เทคโนโลยี และแหล่งเรียนรู้' },
          { key: 'assessment' as const, label: '4. เครื่องมือการวัดผลและประเมินผลตามสภาพจริง' },
          { key: 'recording' as const, label: '5. บันทึกผลหลังสอนและการสะท้อนคิด (Reflection)' },
        ];
  }, [isResearch]);

  if (!isOpen) return null;

  const totalRubricScore = calcRubricScore(rubrics);

  const multiFileAverageScore =
    fileReviews.length > 0
      ? Math.round(
          fileReviews.reduce(
            (sum, f) => sum + (f.total_score || calcRubricScore(f.rubric_scores)),
            0
          ) / fileReviews.length
        )
      : totalRubricScore;

  const effectiveTotalScore = attachedFiles.length > 1 ? multiFileAverageScore : totalRubricScore;

  const handleQuickApprove = async () => {
    setStatus('approved');
    const autoNote = comment.trim() || 'อนุมัติการใช้แผนการจัดการเรียนรู้ ผ่านตามเกณฑ์มาตรฐานเรียบร้อยแล้ว';
    setComment(autoNote);
    setIsSubmitting(true);

    const now = new Date();
    const dateStr = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')} ${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;

    const quickApprovedFileReviews: FileReviewResult[] = attachedFiles.map((f, idx) => ({
      file_index: idx,
      file_name: f.file_name,
      file_url: f.file_url,
      file_size: f.file_size,
      status: 'approved',
      rubric_scores: { standards: 5, activities: 5, media: 5, assessment: 5, recording: 5 },
      total_score: 100,
      comment: 'ผ่านเกณฑ์มาตรฐานสมบูรณ์',
      reviewed_at: dateStr,
      reviewed_by: reviewer.Teacher_ID,
      reviewer_name: `${reviewer.Name} (${reviewer.position})`,
    }));

    let finalNotes = plan.notes;
    try {
      const cur = plan.notes ? JSON.parse(plan.notes) : {};
      if (typeof cur === 'object' && cur !== null) {
        cur._file_reviews = quickApprovedFileReviews;
        finalNotes = JSON.stringify(cur);
      }
    } catch {
      finalNotes = JSON.stringify({
        _raw_notes: plan.notes,
        _file_reviews: quickApprovedFileReviews,
      });
    }

    const reviewRecord: StageReviewRecord = {
      stage_id: currentStage?.id || `stage_${currentStageOrder}`,
      stage_order: currentStageOrder,
      stage_title: currentStage?.title || `ขั้นที่ ${currentStageOrder}`,
      evaluation_mode: isApprovalOnly ? 'approval_only' : 'rubric_score',
      reviewer_id: reviewer.Teacher_ID,
      reviewer_name: `${reviewer.Name} (${reviewer.position})`,
      reviewed_at: dateStr,
      status: 'approved',
      comment: autoNote,
      rubric_scores: isApprovalOnly ? undefined : rubrics,
      total_score: isApprovalOnly ? undefined : 100,
    };

    let updated: LessonPlan;
    if (activeWorkflow && activeWorkflow.stages.length > 0) {
      updated = advancePlanStage(plan, activeWorkflow, reviewRecord, reviewer);
      updated.file_reviews = quickApprovedFileReviews;
      updated.notes = finalNotes;
    } else {
      const existingReviews = plan.stage_reviews || [];
      updated = {
        ...plan,
        status: 'approved',
        reviewed_by: reviewer.Teacher_ID,
        reviewer_name: `${reviewer.Name} (${reviewer.position})`,
        reviewed_at: dateStr,
        review_comment: autoNote,
        rubric_scores: isApprovalOnly ? undefined : rubrics,
        total_score: isApprovalOnly ? undefined : 100,
        evaluation_type: isApprovalOnly ? 'approval_only' : 'rubric_score',
        file_reviews: quickApprovedFileReviews,
        notes: finalNotes,
        stage_reviews: [
          ...existingReviews.filter((r) => r.stage_id !== reviewRecord.stage_id),
          reviewRecord,
        ],
      };
    }

    try {
      await onSaveReview(updated);
      onClose();
    } catch (err) {
      console.error(err);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setValidationError(null);

    const isMultiFile = attachedFiles.length > 1;
    const isOverallRevision = status === 'needs_revision';
    const hasRejectedFiles = isMultiFile && fileReviews.some((f) => f.status === 'needs_revision');
    const hasPendingFiles = isMultiFile && fileReviews.some((f) => f.status === 'pending');

    if (status === 'approved' && hasRejectedFiles) {
      setValidationError(
        '⚠️ ไม่สามารถอนุมัติภาพรวมได้ เนื่องจากยังมีไฟล์ที่ถูกตั้งเป็น "ตีกลับให้แก้ไข" กรุณากด "✅ ให้ผ่านไฟล์นี้" ให้ครบทุกไฟล์ก่อน'
      );
      return;
    }

    if (status === 'approved' && hasPendingFiles) {
      setValidationError(
        '⚠️ มีไฟล์ที่ครูส่งแก้ไขใหม่ (รอตรวจใหม่) ยังไม่ได้ตัดสินผล กรุณากด "✅ ให้ผ่านไฟล์นี้" หรือ "⚠️ ตีกลับให้แก้ไฟล์นี้" ในแต่ละไฟล์ให้ครบก่อนบันทึก'
      );
      return;
    }

    // Item 4: Enforce feedback when rejecting/needs_revision
    if (isOverallRevision || hasRejectedFiles) {
      const hasGeneralComment = comment.trim().length > 0;
      const hasAnyFileComment =
        isMultiFile &&
        fileReviews.some((f) => f.status === 'needs_revision' && f.comment && f.comment.trim().length > 0);

      if (!hasGeneralComment && !hasAnyFileComment) {
        setValidationError(
          '⚠️ ไม่สามารถบันทึกได้: กรุณาระบุข้อเสนอแนะหรือจุดที่ต้องปรับปรุงแก้ไข เพื่อให้คุณครูทราบแนวทางแก้ไข'
        );
        return;
      }
    }

    setIsSubmitting(true);

    const now = new Date();
    const dateStr = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')} ${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;

    const finalFileReviews: FileReviewResult[] | undefined =
      attachedFiles.length > 1
        ? fileReviews.map((fr) => ({
            ...fr,
            reviewed_at: dateStr,
            reviewed_by: reviewer.Teacher_ID,
            reviewer_name: `${reviewer.Name} (${reviewer.position})`,
          }))
        : undefined;

    let finalNotes = plan.notes;
    if (finalFileReviews && finalFileReviews.length > 0) {
      try {
        const cur = plan.notes ? JSON.parse(plan.notes) : {};
        if (typeof cur === 'object' && cur !== null) {
          cur._file_reviews = finalFileReviews;
          finalNotes = JSON.stringify(cur);
        }
      } catch {
        finalNotes = JSON.stringify({
          _raw_notes: plan.notes,
          _file_reviews: finalFileReviews,
        });
      }
    }

    // Prepare compiled comment summary if multi-file
    let compiledComment = comment.trim();
    if (attachedFiles.length > 1 && finalFileReviews && finalFileReviews.length > 0) {
      const approvedCount = finalFileReviews.filter((f) => f.status === 'approved').length;
      const breakdownRows = finalFileReviews.map((fr, idx) => {
        const stLabel =
          fr.status === 'approved'
            ? '✓ ผ่าน'
            : fr.status === 'pending'
            ? '⏳ รอตรวจใหม่'
            : '⚠️ ตีกลับให้แก้ไข';
        const scoreText = !isApprovalOnly && fr.total_score !== undefined ? ` (${fr.total_score}%)` : '';
        const noteText = fr.comment?.trim() ? ` - ข้อเสนอแนะ: ${fr.comment.trim()}` : '';
        return `${idx + 1}. [${stLabel}${scoreText}] ${fr.file_name}${noteText}`;
      });
      const summaryHeader = `[ผลตรวจแยกรายไฟล์: ผ่าน ${approvedCount}/${finalFileReviews.length} ไฟล์]`;
      const perFileBlock = `${summaryHeader}\n${breakdownRows.join('\n')}`;

      if (!compiledComment) {
        compiledComment = perFileBlock;
      } else if (!compiledComment.includes('[ผลตรวจแยกรายไฟล์:')) {
        compiledComment = `${compiledComment}\n\n${perFileBlock}`;
      }
    }

    const reviewRecord: StageReviewRecord = {
      stage_id: currentStage?.id || `stage_${currentStageOrder}`,
      stage_order: currentStageOrder,
      stage_title: currentStage?.title || `ขั้นที่ ${currentStageOrder}`,
      evaluation_mode: isApprovalOnly ? 'approval_only' : 'rubric_score',
      reviewer_id: reviewer.Teacher_ID,
      reviewer_name: `${reviewer.Name} (${reviewer.position})`,
      reviewed_at: dateStr,
      status: (status === 'approved' ? 'approved' : status === 'needs_revision' ? 'needs_revision' : status) as any,
      comment: compiledComment,
      rubric_scores: isApprovalOnly ? undefined : rubrics,
      total_score: isApprovalOnly ? undefined : effectiveTotalScore,
    };

    let updated: LessonPlan;
    if (activeWorkflow && activeWorkflow.stages.length > 0) {
      updated = advancePlanStage(plan, activeWorkflow, reviewRecord, reviewer);
      if (finalFileReviews) updated.file_reviews = finalFileReviews;
      if (finalNotes) updated.notes = finalNotes;
    } else {
      const existingReviews = plan.stage_reviews || [];
      updated = {
        ...plan,
        status,
        reviewed_by: reviewer.Teacher_ID,
        reviewer_name: `${reviewer.Name} (${reviewer.position})`,
        reviewed_at: dateStr,
        review_comment: compiledComment,
        rubric_scores: isApprovalOnly ? undefined : rubrics,
        total_score: isApprovalOnly ? undefined : effectiveTotalScore,
        evaluation_type: isApprovalOnly ? 'approval_only' : 'rubric_score',
        file_reviews: finalFileReviews,
        notes: finalNotes,
        stage_reviews: [
          ...existingReviews.filter((r) => r.stage_id !== reviewRecord.stage_id),
          reviewRecord,
        ],
      };
    }

    try {
      await onSaveReview(updated);

      // 1-Click Academic Email notification
      if (sendEmailNotification && teacherEmail) {
        const currentStatusObj = allStatuses.find((s) => s.id === status);
        const statusLabel =
          currentStatusObj?.label ||
          (status === 'approved' ? 'อนุมัติ' : status === 'needs_revision' ? 'ส่งกลับแก้ไข' : status);
        const reviewMail = generateReviewEmailHtml({
          plan: updated,
          reviewer,
          statusLabel,
          comment: compiledComment,
          rubricScore: isApprovalOnly ? undefined : effectiveTotalScore,
        });

        sendAcademicEmailOneClick({
          to: teacherEmail,
          subject: reviewMail.subject,
          htmlBody: reviewMail.html,
          body: reviewMail.plainText,
        }).catch((err) => {
          console.warn('Could not dispatch review email:', err);
        });
      }

      onClose();
    } catch (err) {
      console.error(err);
    } finally {
      setIsSubmitting(false);
    }
  };

  const updateRubric = (key: keyof RubricScore, val: number) => {
    setRubrics((prev) => ({ ...prev, [key]: val }));
  };

  const currentStatusObj = allStatuses.find((s) => s.id === status);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="review-plan-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-xs p-2 sm:p-4"
    >
      <div className={`w-full bg-white rounded-2xl shadow-2xl border border-slate-200 overflow-hidden flex flex-col transition-all duration-300 animate-in fade-in zoom-in-95 ${
        isSplitView && attachedFiles.length > 0 ? 'max-w-6xl w-full h-[92vh]' : 'max-w-2xl max-h-[92vh] sm:max-h-[88vh]'
      }`}>
        {/* Pinned Header */}
        <div className="relative bg-[#0B1329] p-4 sm:p-5 text-white shrink-0 border-b border-slate-800">
          <div className="absolute top-3.5 right-3.5 sm:top-4 sm:right-4 flex items-center gap-2">
            {attachedFiles.length > 0 && (
              <button
                type="button"
                onClick={() => setIsSplitView(!isSplitView)}
                className={`hidden md:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                  isSplitView
                    ? 'bg-amber-400 text-slate-950 shadow-xs'
                    : 'bg-white/10 text-slate-200 hover:bg-white/20'
                }`}
                title="สลับมุมมอง: ดูเอกสารคู่กับแบบตรวจข้างๆ กัน"
              >
                <Eye className="w-3.5 h-3.5" />
                <span>{isSplitView ? 'โหมดแยกจอคู่' : 'แยกจอเปิดไฟล์'}</span>
              </button>
            )}
            <button
              onClick={onClose}
              className="text-slate-400 hover:text-white bg-white/5 hover:bg-white/15 p-2 rounded-xl transition-colors active:scale-95 cursor-pointer"
              aria-label="ปิดหน้าต่าง"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-amber-400/15 ring-1 ring-amber-400/30 rounded-xl flex items-center justify-center shrink-0">
              <UserCheck className="w-5 h-5 text-amber-400" />
            </div>
            <div className="min-w-0 pr-8">
              <span className="text-[11px] sm:text-xs uppercase tracking-wider font-semibold text-purple-200 block truncate">
                {isResearch ? 'Classroom Action Research Review' : 'Academic Review'}
              </span>
              <h2 id="review-plan-modal-title" className="text-base sm:text-lg font-bold truncate">
                {isResearch ? 'ตรวจและประเมินงานวิจัยในชั้นเรียน' : `ตรวจและประเมิน${docMeta.label || 'แผนการจัดการเรียนรู้'}`}
              </h2>
            </div>
          </div>

          <div className="mt-2.5 flex items-center gap-2 sm:gap-3 text-xs bg-white/10 backdrop-blur-sm px-3 py-1.5 rounded-xl flex-wrap">
            <span className="text-purple-200 font-medium">ผู้ตรวจ:</span>
            <span className="font-semibold truncate max-w-[150px]">{reviewer.Name}</span>
            <span className="font-mono bg-white/20 px-1.5 py-0.5 rounded text-[10px]">
              {reviewer.Teacher_ID}
            </span>
            <span className="hidden sm:inline text-purple-200">·</span>
            <span className="truncate max-w-[160px] text-purple-100">{reviewer.position}</span>
          </div>
        </div>

        {/* Main Body with Split View option */}
        <div className="flex-1 flex flex-col lg:flex-row min-h-0 overflow-hidden bg-white">
          {/* Left Panel: Embedded PDF / Google Drive Viewer (Desktop Split View) */}
          {isSplitView && attachedFiles.length > 0 && (
            <div className="hidden lg:flex lg:w-1/2 flex-col border-r border-slate-200 bg-slate-900 shrink-0 h-full relative">
              <div className="flex flex-col bg-slate-950 text-white text-xs border-b border-slate-800 shrink-0">
                <div className="flex items-center justify-between px-3.5 py-2.5">
                  <div className="flex items-center gap-2 truncate">
                    <FileText className="w-4 h-4 text-amber-400 shrink-0" />
                    <span className="font-bold truncate text-slate-200">
                      {currentPreviewFile?.file_name || plan.file_name || 'ไฟล์เอกสาร'}
                    </span>
                    {attachedFiles.length > 1 && (
                      <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-indigo-600 text-white shrink-0">
                        {activeFileIndex + 1}/{attachedFiles.length}
                      </span>
                    )}
                  </div>
                  {primaryResolvedUrl && (
                    <a
                      href={primaryResolvedUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="px-2.5 py-1 bg-white/10 hover:bg-white/20 text-indigo-200 hover:text-white rounded-lg text-[11px] font-semibold flex items-center gap-1 transition-colors shrink-0"
                    >
                      <span>เปิดเต็มจอ</span>
                      <ExternalLink className="w-3 h-3" />
                    </a>
                  )}
                </div>

                {/* Multi-file preview tabs if > 1 attachment */}
                {attachedFiles.length > 1 && (
                  <div className="flex items-center gap-1.5 px-3 py-2 overflow-x-auto scrollbar-thin scrollbar-thumb-slate-700 border-t border-slate-800/80 bg-slate-900">
                    <span className="text-[10px] text-amber-300 font-bold shrink-0 flex items-center gap-1">
                      <span>ไฟล์แนบ ({attachedFiles.length} ไฟล์):</span>
                    </span>
                    {attachedFiles.map((file, idx) => (
                      <button
                        key={idx}
                        type="button"
                        onClick={() => setActiveFileIndex(idx)}
                        className={`px-2.5 py-1 rounded-lg text-[11px] font-bold transition-all shrink-0 flex items-center gap-1.5 cursor-pointer ${
                          activeFileIndex === idx
                            ? 'bg-amber-400 text-slate-950 shadow-sm ring-2 ring-white/40'
                            : 'bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700'
                        }`}
                        title={file.file_name}
                      >
                        <FileText className="w-3 h-3 shrink-0" />
                        <span className="max-w-[140px] truncate">{idx + 1}. {file.file_name}</span>
                      </button>
                    ))}
                  </div>
                )}
              </div>
              <div className="flex-1 w-full h-full relative bg-slate-950 flex items-center justify-center">
                {embedPreviewUrl ? (
                  <iframe
                    key={embedPreviewUrl}
                    src={embedPreviewUrl}
                    title="PDF Preview"
                    className="w-full h-full border-0"
                    allow="autoplay"
                    loading="lazy"
                  />
                ) : (
                  <div className="p-6 max-w-md text-center space-y-4">
                    <div className={`w-14 h-14 mx-auto rounded-2xl flex items-center justify-center ${
                      activeExternalInfo.isInvalidHome ? 'bg-amber-500/20 text-amber-300' : 'bg-indigo-500/20 text-indigo-300'
                    }`}>
                      <ExternalLink className="w-7 h-7" />
                    </div>
                    <div className="space-y-1.5">
                      <h4 className="text-sm font-bold text-white">
                        {activeExternalInfo.isInvalidHome ? 'ไม่สามารถพรีวิวไฟล์นี้ได้' : 'ลิงก์นี้ต้องเปิดดูในแท็บใหม่'}
                      </h4>
                      <p className="text-xs text-slate-300 leading-relaxed">
                        {activeExternalInfo.label}
                      </p>
                    </div>
                    {primaryResolvedUrl && (
                      <a
                        href={primaryResolvedUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-bold text-xs shadow-lg transition-all"
                      >
                        <span>เปิดดูงานในแท็บใหม่ทันที</span>
                        <ExternalLink className="w-4 h-4" />
                      </a>
                    )}
                  </div>
                )}
              </div>
            </div>
          )}

          {/* Right/Main Panel: Scrollable Review Controls */}
          <div className="flex-1 overflow-y-auto min-h-0 p-4 sm:p-6 space-y-4 sm:space-y-5 bg-white">
            {/* Compact Mobile / Tablet File Access & Preview (< lg screens where split-pane is hidden) */}
            {attachedFiles.length > 0 && (
              <div className="lg:hidden rounded-2xl border border-indigo-200 bg-indigo-50/60 p-3 space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <div className="min-w-0 flex items-center gap-2">
                    <FileText className="w-4 h-4 text-indigo-600 shrink-0" />
                    <span className="text-xs font-bold text-indigo-950 truncate">
                      {currentPreviewFile?.file_name || plan.file_name || 'ไฟล์เอกสาร'}
                    </span>
                  </div>
                  {primaryResolvedUrl && (
                    <a
                      href={primaryResolvedUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="px-3 py-1.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-bold flex items-center gap-1 shrink-0 shadow-xs"
                    >
                      <span>เปิดไฟล์</span>
                      <ExternalLink className="w-3.5 h-3.5" />
                    </a>
                  )}
                </div>
                {isSplitView && embedPreviewUrl && (
                  <div className="w-full h-64 rounded-xl overflow-hidden border border-slate-200 bg-slate-950">
                    <iframe
                      key={`mobile-${embedPreviewUrl}`}
                      src={embedPreviewUrl}
                      title="Mobile PDF Preview"
                      className="w-full h-full border-0"
                      allow="autoplay"
                      loading="lazy"
                    />
                  </div>
                )}
              </div>
            )}

            {/* 1-Click Quick Approve Banner */}
            <div className="p-3.5 sm:p-4 rounded-2xl bg-emerald-50/80 border border-emerald-200/90 flex items-center justify-between gap-3">
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <span className="w-2 h-2 rounded-full bg-emerald-500" />
                  <h4 className="text-xs sm:text-sm font-bold text-emerald-950">
                    อนุมัติทันทีใน 1 คลิก (Quick Approve)
                  </h4>
                </div>
                <p className="text-[11px] text-slate-600 mt-0.5 line-clamp-1">
                  หากตรวจดูแล้วว่าเอกสารถูกต้องตามเกณฑ์ สามารถกดอนุมัติได้ทันที
                </p>
              </div>
              <button
                type="button"
                onClick={handleQuickApprove}
                disabled={isSubmitting}
                className="px-3.5 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold shadow-xs transition-all active:scale-95 cursor-pointer shrink-0 flex items-center gap-1.5"
              >
                <CheckCircle className="w-4 h-4" />
                <span>อนุมัติทันที</span>
              </button>
            </div>

            {/* Multi-Stage Approval Pipeline Breadcrumbs */}
            {activeWorkflow && activeWorkflow.stages.length > 0 && (
            <div className="bg-[#0B1329] text-white p-4 rounded-2xl border border-slate-800 space-y-2.5">
              <div className="flex items-center justify-between text-xs">
                <div className="flex items-center gap-2">
                  <span className="w-2 h-2 rounded-full bg-amber-400 animate-pulse" />
                  <span className="font-bold text-amber-400">
                    สายงานอนุมัติ: {activeWorkflow.name}
                  </span>
                </div>
                <span className="text-slate-400 font-mono text-[11px]">
                  ขั้นที่ {currentStageOrder} จาก {activeWorkflow.stages.length} ขั้น
                </span>
              </div>

              {/* Progress Steps */}
              <div className="flex items-center gap-2 overflow-x-auto pb-1">
                {activeWorkflow.stages.map((st, idx) => {
                  const isPast = st.order < currentStageOrder;
                  const isCurrent = st.order === currentStageOrder;
                  const isModeApproval = st.evaluation_mode === 'approval_only';

                  return (
                    <React.Fragment key={st.id}>
                      <div
                        className={`px-3 py-1.5 rounded-xl text-xs flex items-center gap-2 shrink-0 transition-all ${
                          isPast
                            ? 'bg-emerald-950/80 text-emerald-300 border border-emerald-500/40 font-semibold'
                            : isCurrent
                            ? 'bg-amber-400 text-slate-950 font-bold shadow-md shadow-amber-400/20 ring-2 ring-white/30'
                            : 'bg-slate-800/80 text-slate-400 border border-slate-700/60'
                        }`}
                      >
                        <span className="w-4 h-4 rounded-full flex items-center justify-center text-[10px] bg-black/20 font-black">
                          {isPast ? '✓' : st.order}
                        </span>
                        <div className="text-left">
                          <p className="truncate max-w-[150px] leading-tight">{st.title}</p>
                          <p className={`text-[9px] ${isCurrent ? 'text-slate-900 font-semibold' : 'text-slate-400'}`}>
                            {isModeApproval ? 'แบบกดอนุมัติ' : 'แบบให้คะแนนรูบริก'}
                          </p>
                        </div>
                      </div>
                      {idx < activeWorkflow.stages.length - 1 && (
                        <span className="text-slate-600 text-xs font-bold">→</span>
                      )}
                    </React.Fragment>
                  );
                })}
              </div>
            </div>
          )}

          {/* Plan Summary Card */}
          <div className="p-3.5 sm:p-4 rounded-2xl border border-slate-200 bg-slate-50/70 space-y-3">
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-1.5 flex-wrap mb-1.5">
                  <span className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-md text-[11px] font-bold border ${docMeta.badgeClass}`}>
                    <span>{docMeta.shortBadge}</span>
                  </span>
                  <span className="inline-block px-2 py-0.5 rounded-md text-[11px] font-mono font-bold bg-indigo-100 text-indigo-700">
                    {plan.subject_code} - {plan.subject_name}
                  </span>
                  <button
                    type="button"
                    onClick={() => setEvaluationType(isApprovalOnly ? 'rubric_score' : 'approval_only')}
                    className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-md text-[10px] font-bold border transition-all cursor-pointer hover:shadow-xs active:scale-95 ${
                      isApprovalOnly
                        ? 'bg-purple-50 hover:bg-purple-100 text-purple-700 border-purple-200'
                        : 'bg-amber-50 hover:bg-amber-100 text-amber-800 border-amber-200'
                    }`}
                    title="คลิกเพื่อสลับระหว่าง: ตรวจแค่อนุมัติ vs ตรวจให้คะแนนรูบริก"
                  >
                    {isApprovalOnly ? (
                      <>
                        <CheckCircle className="w-3 h-3 text-purple-600" />
                        <span>ตรวจแค่อนุมัติ (คลิกเพื่อสลับเป็นให้คะแนน)</span>
                      </>
                    ) : (
                      <>
                        <Award className="w-3 h-3 text-amber-600" />
                        <span>ตรวจให้คะแนนรูบริก 100 (คลิกเพื่อสลับเป็นตรวจแค่อนุมัติ)</span>
                      </>
                    )}
                  </button>
                </div>
                <h3 className="text-sm sm:text-base font-bold text-slate-800 line-clamp-2">{plan.plan_title}</h3>
                <p className="text-[11px] sm:text-xs text-slate-500 mt-1">
                  ครูผู้สอน: <strong className="text-slate-700">{plan.teacher_name}</strong> ({plan.teacher_id}) · {plan.learning_area} · ชั้น {plan.grade_level}
                </p>
              </div>
              <div className="flex flex-col items-end shrink-0">
                {attachedFiles.length === 0 ? (
                  <span className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-rose-50 text-rose-700 border border-rose-200 rounded-xl text-xs font-semibold">
                    <AlertTriangle className="w-3.5 h-3.5" />
                    <span>ไม่พบลิงก์ไฟล์</span>
                  </span>
                ) : attachedFiles.length === 1 ? (
                  <a
                    href={attachedFiles[0].file_url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold shadow-xs transition-colors active:scale-95 cursor-pointer ${
                      isHomeOrInvalidDriveUrl(attachedFiles[0].file_url)
                        ? 'bg-amber-500 hover:bg-amber-600 text-slate-950'
                        : 'bg-indigo-600 hover:bg-indigo-700 text-white'
                    }`}
                    title={activeExternalInfo.label}
                  >
                    <FileText className="w-3.5 h-3.5" />
                    <span>{isHomeOrInvalidDriveUrl(attachedFiles[0].file_url) ? 'เปิดลิงก์ (หน้า Home Drive)' : 'เปิดดูไฟล์'}</span>
                    <ExternalLink className="w-3 h-3" />
                  </a>
                ) : (
                  <div className="flex flex-col items-end gap-1.5">
                    <div className="flex items-center gap-1.5 flex-wrap justify-end">
                      <span className="text-[10px] font-bold text-indigo-700 bg-indigo-50 border border-indigo-200 px-2.5 py-0.5 rounded-full">
                        แนบทั้งหมด {attachedFiles.length} ไฟล์
                      </span>
                      {primaryResolvedUrl && (
                        <a
                          href={primaryResolvedUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 px-2.5 py-1 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg text-[11px] font-bold shadow-xs transition-colors"
                          title={`เปิดไฟล์ที่เลือกอยู่ (${activeFileIndex + 1}) ในแท็บใหม่`}
                        >
                          <span>เปิดดูไฟล์ที่ {activeFileIndex + 1}</span>
                          <ExternalLink className="w-3 h-3" />
                        </a>
                      )}
                    </div>
                    <div className="flex items-center gap-1.5 flex-wrap justify-end max-w-xs">
                      {attachedFiles.map((file, idx) => (
                        <div key={idx} className="inline-flex items-center rounded-lg overflow-hidden border border-slate-200 bg-white shadow-2xs">
                          <button
                            type="button"
                            onClick={() => {
                              setActiveFileIndex(idx);
                              setIsSplitView(true);
                            }}
                            className={`inline-flex items-center gap-1 px-2 py-1 text-[10px] font-bold transition-all cursor-pointer ${
                              activeFileIndex === idx
                                ? 'bg-amber-400 text-slate-950'
                                : 'bg-slate-50 hover:bg-slate-100 text-slate-700'
                            }`}
                            title={`เลือกพรีวิวไฟล์ที่ ${idx + 1}: ${file.file_name}`}
                          >
                            <FileText className="w-2.5 h-2.5" />
                            <span>ไฟล์ {idx + 1}</span>
                          </button>
                          <a
                            href={file.file_url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="px-1.5 py-1 bg-indigo-50 hover:bg-indigo-100 text-indigo-700 border-l border-slate-200 transition-colors flex items-center"
                            title={`เปิดแท็บใหม่ทันที: ${file.file_name}`}
                          >
                            <ExternalLink className="w-3 h-3" />
                          </a>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
                <span className="text-[10px] text-slate-400 mt-1">
                  {activeExternalInfo.isInvalidHome ? 'ตรวจสอบลิงก์ก่อนอนุมัติ' : 'สิทธิ์: ทุกคนที่มีลิงก์'}
                </span>
              </div>
            </div>

            {/* Dynamic Form Details (Collapsible & Scrollable if long) */}
            {parsedFormFields && Object.keys(parsedFormFields).filter((k) => k !== '_attachments' && k !== '_file_reviews').length > 0 && (
              <div className="mt-2 rounded-xl border border-slate-200 bg-white overflow-hidden">
                <button
                  type="button"
                  onClick={() => setShowSubmittedDetails(!showSubmittedDetails)}
                  className="w-full px-3 py-2 bg-slate-50 hover:bg-slate-100/80 transition-colors flex items-center justify-between text-xs font-bold text-slate-700 cursor-pointer"
                >
                  <span className="flex items-center gap-1.5">
                    <span className="w-1.5 h-3 rounded-full bg-purple-600"></span>
                    <span>
                      รายละเอียดข้อมูลที่ครูกรอกส่ง ({Object.keys(parsedFormFields).filter((k) => k !== '_attachments' && k !== '_file_reviews').length} รายการ)
                    </span>
                  </span>
                  <span className="flex items-center gap-1 text-[11px] text-indigo-600 font-semibold">
                    <span>{showSubmittedDetails ? 'ย่อข้อมูล' : 'แสดงรายละเอียด'}</span>
                    {showSubmittedDetails ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
                  </span>
                </button>
                {showSubmittedDetails && (
                  <div className="p-3 border-t border-slate-100 max-h-56 overflow-y-auto space-y-2">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-slate-600 text-[11px]">
                      {Object.entries(parsedFormFields).map(([key, value]) => {
                        if (key === '_attachments' || key === '_file_reviews') return null;
                        if (typeof value !== 'string' && typeof value !== 'number') return null;
                        const labelMap: Record<string, string> = {
                          fld_teacher_name: 'ครูผู้สอน',
                          fld_learning_area: 'กลุ่มสาระฯ',
                          fld_research_format: 'รูปแบบวิจัย',
                          fld_subject: 'วิชา',
                          fld_content_topic: 'เนื้อหา/เรื่อง',
                          fld_target_students: 'กลุ่มเป้าหมาย',
                          fld_research_issue: 'ประเด็นการวิจัย',
                          fld_methodology: 'วิธีการดำเนินงาน',
                          fld_title: 'หัวข้อ',
                        };
                        const fieldLabel = labelMap[key] || key.replace(/^fld_/, '');
                        const isLongText = String(value).length > 60;
                        return (
                          <div
                            key={key}
                            className={`bg-slate-50/80 p-2.5 rounded-lg border border-slate-100 ${
                              isLongText ? 'sm:col-span-2' : ''
                            }`}
                          >
                            <span className="font-bold text-slate-700 block mb-0.5">{fieldLabel}:</span>
                            {isValidHttpFileUrl(value) ? (
                              <a
                                href={String(value).trim()}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="text-indigo-600 hover:text-indigo-800 underline font-semibold inline-flex items-center gap-1 break-all"
                              >
                                <span>{String(value)}</span>
                                <ExternalLink className="w-3 h-3 shrink-0" />
                              </a>
                            ) : (
                              <span className="text-slate-800 break-words leading-relaxed">{String(value)}</span>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Review Form Form Element with ID */}
          <form id="reviewPlanForm" onSubmit={handleSubmit} className="space-y-4 sm:space-y-5">
            {attachedFiles.length > 1 ? (
              /* =========================================================================
                 FORM B: MULTI-FILE PER-FILE RUBRIC EVALUATION & STATUS TRACKING
                 ========================================================================= */
              <div className="space-y-4">
                {/* Multi-File Header Bar */}
                <div className="p-3.5 sm:p-4 rounded-2xl bg-slate-50/90 border border-slate-200 space-y-2.5">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span className="p-1.5 bg-slate-900 text-amber-400 rounded-lg">
                        <FileText className="w-4 h-4" />
                      </span>
                      <div>
                        <h4 className="text-xs sm:text-sm font-bold text-slate-900 flex items-center gap-1.5">
                          <span>ตรวจและประเมินแยกรายไฟล์ ({attachedFiles.length} ไฟล์)</span>
                          <span className="px-2 py-0.5 rounded-md text-[10px] font-bold bg-indigo-50 text-indigo-700 ring-1 ring-indigo-200">
                            แบบ B: แยกคะแนนรูบริกและสถานะ
                          </span>
                        </h4>
                        <p className="text-[11px] text-slate-600 mt-0.5">
                          คลิกเลือกแต่ละไฟล์ด้านล่างเพื่อให้คะแนนรูบริกและเลือกว่าผ่านหรือส่งกลับแก้ไขแยกกันได้
                        </p>
                      </div>
                    </div>

                    {/* Quick Batch Actions */}
                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        onClick={handleBatchApproveAllFiles}
                        className="px-2.5 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold shadow-2xs transition-all active:scale-95 cursor-pointer flex items-center gap-1"
                        title="ปรับทุกไฟล์เป็น 'ผ่าน' และให้คะแนนเต็ม 100%"
                      >
                        <CheckCircle className="w-3.5 h-3.5" />
                        <span>ให้ผ่านทุกไฟล์</span>
                      </button>
                      <button
                        type="button"
                        onClick={handleBatchRejectAllFiles}
                        className="px-2.5 py-1.5 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 text-xs font-bold shadow-2xs transition-all active:scale-95 cursor-pointer flex items-center gap-1"
                        title="ปรับทุกไฟล์เป็น 'ส่งกลับแก้ไข'"
                      >
                        <AlertTriangle className="w-3.5 h-3.5 text-rose-600" />
                        <span>ตีกลับทุกไฟล์</span>
                      </button>
                    </div>
                  </div>

                  {/* Overall Quick Stats Chips */}
                  <div className="flex items-center gap-2 pt-1 border-t border-purple-200/60 text-xs flex-wrap">
                    <span className="text-[11px] text-slate-500 font-medium">สรุปเบื้องต้น:</span>
                    <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-md font-bold text-[11px] bg-emerald-100 text-emerald-800 border border-emerald-300">
                      <CheckCircle className="w-3 h-3 text-emerald-600" />
                      <span>ผ่าน {fileReviews.filter((f) => f.status === 'approved').length} ไฟล์</span>
                    </span>
                    {fileReviews.some((f) => f.status === 'needs_revision') && (
                      <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-md font-bold text-[11px] bg-rose-100 text-rose-800 border border-rose-300">
                        <AlertTriangle className="w-3 h-3 text-rose-600" />
                        <span>ตีกลับแก้ไข {fileReviews.filter((f) => f.status === 'needs_revision').length} ไฟล์</span>
                      </span>
                    )}
                    {!isApprovalOnly && (
                      <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-md font-bold text-[11px] bg-indigo-100 text-indigo-800 border border-indigo-300">
                        <Award className="w-3 h-3 text-indigo-600" />
                        <span>คะแนนรูบริกเฉลี่ย: {effectiveTotalScore}%</span>
                      </span>
                    )}
                  </div>
                </div>

                {/* File Navigation Tabs */}
                <div>
                  <div className="flex items-center justify-between mb-2">
                    <label className="text-xs font-bold uppercase tracking-wider text-slate-700 flex items-center gap-1.5">
                      <FileText className="w-3.5 h-3.5 text-indigo-600" />
                      <span>เลือกไฟล์ที่กำลังตรวจ ({attachedFiles.length} ไฟล์):</span>
                    </label>
                    <div className="flex items-center gap-2">
                      <span className="text-[11px] text-indigo-600 font-bold bg-indigo-50 px-2 py-0.5 rounded-md">
                        ไฟล์ที่ {activeFileIndex + 1} จาก {attachedFiles.length}
                      </span>
                      {attachedFiles.length > 1 && (
                        <div className="flex items-center gap-1">
                          <button
                            type="button"
                            disabled={activeFileIndex === 0}
                            onClick={() => setActiveFileIndex((prev) => Math.max(0, prev - 1))}
                            className="px-2 py-0.5 rounded text-xs bg-slate-100 hover:bg-slate-200 text-slate-700 disabled:opacity-30 disabled:cursor-not-allowed cursor-pointer font-bold"
                            title="ไฟล์ก่อนหน้า"
                          >
                            ◀ ก่อนหน้า
                          </button>
                          <button
                            type="button"
                            disabled={activeFileIndex >= attachedFiles.length - 1}
                            onClick={() => setActiveFileIndex((prev) => Math.min(attachedFiles.length - 1, prev + 1))}
                            className="px-2 py-0.5 rounded text-xs bg-slate-100 hover:bg-slate-200 text-slate-700 disabled:opacity-30 disabled:cursor-not-allowed cursor-pointer font-bold"
                            title="ไฟล์ถัดไป"
                          >
                            ถัดไป ▶
                          </button>
                        </div>
                      )}
                    </div>
                  </div>
                  <div className="flex items-center gap-2 overflow-x-auto pb-2 pt-0.5 scrollbar-thin scrollbar-thumb-slate-300">
                    {attachedFiles.map((file, idx) => {
                      const fr = fileReviews[idx] || fileReviews[0];
                      const isApproved = fr?.status === 'approved';
                      const isPending = fr?.status === 'pending';
                      const isSelected = activeFileIndex === idx;
                      const score = fr?.total_score ?? (fr?.rubric_scores ? calcRubricScore(fr.rubric_scores) : 100);

                      return (
                        <button
                          key={idx}
                          type="button"
                          onClick={() => {
                            setActiveFileIndex(idx);
                            setIsSplitView(true);
                          }}
                          className={`px-3 py-2 rounded-xl text-xs font-bold shrink-0 transition-all flex items-center gap-2 border cursor-pointer ${
                            isSelected
                              ? 'bg-slate-900 text-white border-slate-900 shadow-md ring-2 ring-indigo-500/30'
                              : 'bg-white hover:bg-slate-50 text-slate-700 border-slate-200'
                          }`}
                        >
                          <span className={`w-5 h-5 rounded-full flex items-center justify-center text-[10px] font-black ${
                            isSelected ? 'bg-white/20 text-white' : 'bg-slate-100 text-slate-600'
                          }`}>
                            {idx + 1}
                          </span>
                          <span className="truncate max-w-[150px]">{file.file_name}</span>
                          <span className={`px-1.5 py-0.5 rounded-md text-[10px] font-bold ${
                            isApproved
                              ? isSelected ? 'bg-emerald-500 text-white' : 'bg-emerald-100 text-emerald-800'
                              : isPending
                              ? isSelected ? 'bg-sky-500 text-white' : 'bg-sky-100 text-sky-800'
                              : isSelected ? 'bg-rose-500 text-white' : 'bg-rose-100 text-rose-800'
                          }`}>
                            {isApproved ? `✓ ผ่าน (${score}%)` : isPending ? '⏳ รอตรวจใหม่' : `⚠️ แก้ไข (${score}%)`}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Active File Detailed Review Box */}
                {(() => {
                  const currentReview = fileReviews[activeFileIndex] || fileReviews[0];
                  const currentFile = attachedFiles[activeFileIndex] || attachedFiles[0];
                  const isCurrentApproved = currentReview?.status === 'approved';
                  const isCurrentPending = currentReview?.status === 'pending';
                  const isCurrentRevision = currentReview?.status === 'needs_revision';
                  const currentScores = currentReview?.rubric_scores || rubrics;
                  const currentScorePercent = currentReview?.total_score ?? calcRubricScore(currentScores);

                  return (
                    <div className="p-4 sm:p-5 rounded-2xl border-2 border-indigo-200/80 bg-white shadow-xs space-y-4">
                      {/* Active File Header */}
                      <div className="flex items-start justify-between gap-3 pb-3 border-b border-slate-100">
                        <div className="min-w-0">
                          <div className="flex items-center gap-2 mb-1">
                            <span className="px-2 py-0.5 rounded-md text-[10px] font-mono font-bold bg-indigo-600 text-white">
                              ไฟล์ที่ {activeFileIndex + 1}
                            </span>
                            <span className="text-xs font-bold text-slate-800 truncate">
                              {currentFile?.file_name}
                            </span>
                            {isCurrentPending && (
                              <span className="px-2 py-0.5 rounded-md text-[10px] font-bold bg-sky-100 text-sky-800 border border-sky-200">
                                ⏳ ส่งแก้ไขใหม่ รอตรวจ
                              </span>
                            )}
                          </div>
                          {currentFile?.file_size && (
                            <span className="text-[11px] text-slate-400 font-mono">
                              ขนาดไฟล์: {currentFile.file_size}
                            </span>
                          )}
                        </div>
                        {currentFile && isValidHttpFileUrl(currentFile.file_url) && (
                          <a
                            href={currentFile.file_url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="px-2.5 py-1 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg text-xs font-semibold flex items-center gap-1 transition-colors shrink-0"
                          >
                            <span>เปิดดูเต็มจอ</span>
                            <ExternalLink className="w-3 h-3" />
                          </a>
                        )}
                      </div>

                      {isCurrentPending && (
                        <div className="p-2.5 rounded-xl bg-sky-50 border border-sky-200 text-xs text-sky-900 font-medium flex items-center gap-2">
                          <Clock className="w-4 h-4 text-sky-600 shrink-0" />
                          <span>ไฟล์นี้คุณครูส่งแก้ไขกลับมาใหม่ กรุณาตรวจสอบแล้วกดเลือกว่า &ldquo;ให้ผ่านไฟล์นี้&rdquo; หรือ &ldquo;ตีกลับให้แก้ไฟล์นี้&rdquo;</span>
                        </div>
                      )}

                      {/* File Decision: Approve vs Needs Revision */}
                      <div>
                        <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-2">
                          ผลการตรวจไฟล์นี้ <span className="text-rose-500">*</span>
                        </label>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                          <button
                            type="button"
                            onClick={() => handleUpdateFileStatus(activeFileIndex, 'approved')}
                            className={`flex items-center gap-3 p-3 rounded-xl border-2 text-left transition-all cursor-pointer ${
                              isCurrentApproved
                                ? 'border-emerald-500 bg-emerald-50/80 text-emerald-950 shadow-xs'
                                : 'border-slate-200 hover:border-slate-300 bg-white text-slate-700'
                            }`}
                          >
                            <div className={`w-5 h-5 rounded-full border-2 flex items-center justify-center shrink-0 ${
                              isCurrentApproved ? 'border-emerald-600 bg-emerald-600' : 'border-slate-300'
                            }`}>
                              {isCurrentApproved && <div className="w-2 h-2 rounded-full bg-white" />}
                            </div>
                            <div>
                              <div className="text-xs sm:text-sm font-bold flex items-center gap-1.5 text-emerald-950">
                                <CheckCircle className="w-4 h-4 text-emerald-600 shrink-0" />
                                <span>✅ ให้ผ่านไฟล์นี้ (Approved)</span>
                              </div>
                              <p className="text-[11px] text-slate-500 mt-0.5">
                                ไฟล์นี้มีความสมบูรณ์ สอดคล้องกับมาตรฐาน
                              </p>
                            </div>
                          </button>

                          <button
                            type="button"
                            onClick={() => handleUpdateFileStatus(activeFileIndex, 'needs_revision')}
                            className={`flex items-center gap-3 p-3 rounded-xl border-2 text-left transition-all cursor-pointer ${
                              isCurrentRevision
                                ? 'border-rose-500 bg-rose-50/80 text-rose-950 shadow-xs'
                                : 'border-slate-200 hover:border-slate-300 bg-white text-slate-700'
                            }`}
                          >
                            <div className={`w-5 h-5 rounded-full border-2 flex items-center justify-center shrink-0 ${
                              isCurrentRevision ? 'border-rose-600 bg-rose-600' : 'border-slate-300'
                            }`}>
                              {isCurrentRevision && <div className="w-2 h-2 rounded-full bg-white" />}
                            </div>
                            <div>
                              <div className="text-xs sm:text-sm font-bold flex items-center gap-1.5 text-rose-950">
                                <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0" />
                                <span>⚠️ ตีกลับให้แก้ไฟล์นี้ (Revise)</span>
                              </div>
                              <p className="text-[11px] text-slate-500 mt-0.5">
                                ไฟล์นี้ต้องปรับปรุงแก้ไขตามข้อเสนอแนะ
                              </p>
                            </div>
                          </button>
                        </div>
                      </div>

                      {/* File Rubric Scoring (5 Criteria) */}
                      {!isApprovalOnly && (
                        <div className="bg-slate-50/90 border border-slate-200/90 rounded-xl p-3.5 space-y-2.5">
                          <div className="flex items-center justify-between">
                            <h5 className="text-xs font-bold text-slate-700 uppercase tracking-wider flex items-center gap-1.5">
                              <Award className="w-3.5 h-3.5 text-indigo-600" />
                              <span>เกณฑ์การประเมินรูบริกสำหรับไฟล์นี้ (5 ด้าน)</span>
                            </h5>
                            <span className="px-2.5 py-0.5 rounded-lg text-xs font-bold bg-indigo-100 text-indigo-800 font-mono">
                              คะแนนไฟล์นี้: {currentScorePercent}%
                            </span>
                          </div>

                          <div className="space-y-2 pt-1 text-xs">
                            {rubricCriteria.map((item) => (
                              <div
                                key={item.key}
                                className="flex items-center justify-between bg-white p-2.5 rounded-xl border border-slate-200/70"
                              >
                                <span className="text-slate-700 font-medium text-[11px] sm:text-xs pr-2">
                                  {item.label}
                                </span>
                                <div className="flex items-center gap-1 shrink-0">
                                  {[1, 2, 3, 4, 5].map((score) => (
                                    <button
                                      type="button"
                                      key={score}
                                      onClick={() => handleUpdateFileRubric(activeFileIndex, item.key, score)}
                                      className={`w-7 h-7 rounded-lg font-bold text-xs transition-all cursor-pointer ${
                                        (currentScores[item.key] || 5) >= score
                                          ? 'bg-amber-400 text-slate-900 shadow-2xs ring-1 ring-amber-500/20'
                                          : 'bg-slate-100 text-slate-400 hover:bg-slate-200'
                                      }`}
                                    >
                                      {score}
                                    </button>
                                  ))}
                                </div>
                              </div>
                            ))}
                          </div>
                        </div>
                      )}

                      {/* File Specific Feedback */}
                      <div>
                        <div className="flex items-center justify-between mb-1.5">
                          <label className="text-xs font-bold text-slate-700 flex items-center gap-1.5">
                            <MessageSquare className="w-3.5 h-3.5 text-indigo-600" />
                            <span>ข้อเสนอแนะเฉพาะไฟล์ที่ {activeFileIndex + 1}</span>
                          </label>
                          <span className="text-[11px] text-slate-400">
                            (ข้อเสนอแนะนี้จะถูกส่งให้ครูทราบแยกรายไฟล์)
                          </span>
                        </div>

                        {/* Quick Presets for this file */}
                        <div className="flex items-center gap-1.5 flex-wrap mb-2">
                          <span className="text-[10px] text-slate-400 font-semibold shrink-0">คลิกด่วน:</span>
                          {[
                            '✓ เนื้อหาในไฟล์นี้ถูกต้อง ครบถ้วนตามมาตรฐาน',
                            '⚠️ ขอให้ปรับปรุงเกณฑ์การวัดและประเมินผลรูบริกในไฟล์นี้',
                            '⚠️ ขอให้ระบุรายละเอียดกิจกรรม Active Learning เพิ่มเติม',
                            '⚠️ ไม่สามารถเปิดดูไฟล์นี้ได้เนื่องจากยังไม่ได้เปิดสิทธิ์แชร์',
                          ].map((pst, pIdx) => (
                            <button
                              key={pIdx}
                              type="button"
                              onClick={() => {
                                const current = currentReview?.comment || '';
                                handleUpdateFileComment(
                                  activeFileIndex,
                                  current ? `${current}\n${pst}` : pst
                                );
                              }}
                              className="px-2 py-0.5 rounded-md text-[10px] font-medium bg-slate-100 hover:bg-purple-100 text-slate-700 hover:text-purple-900 border border-slate-200 transition-colors cursor-pointer text-left truncate max-w-[200px]"
                              title={pst}
                            >
                              {pst}
                            </button>
                          ))}
                        </div>

                        <textarea
                          rows={2}
                          value={currentReview?.comment || ''}
                          onChange={(e) => handleUpdateFileComment(activeFileIndex, e.target.value)}
                          placeholder={`ระบุข้อคิดเห็นหรือสิ่งที่ควรแก้ไขเฉพาะไฟล์ที่ ${activeFileIndex + 1}...`}
                          className="w-full px-3 py-2 border border-slate-300 rounded-xl text-xs focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-600"
                        />
                      </div>
                    </div>
                  );
                })()}

                {/* All-Files Summary Table (สรุปผลการตรวจทุกไฟล์ ณ ขณะนี้) */}
                <div className="rounded-2xl border border-slate-200 bg-slate-50/70 p-3.5 space-y-2.5">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-slate-700 uppercase tracking-wider flex items-center gap-1.5">
                      <span>ตารางสรุปผลการตรวจทุกไฟล์ ({attachedFiles.length} ไฟล์)</span>
                    </span>
                    <span className="text-[11px] text-slate-500 font-mono">
                      ผ่าน {fileReviews.filter((f) => f.status === 'approved').length}/{attachedFiles.length} ไฟล์
                    </span>
                  </div>

                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-xs bg-white rounded-xl border border-slate-200 overflow-hidden">
                      <thead className="bg-slate-100 text-slate-600 font-bold border-b border-slate-200">
                        <tr>
                          <th className="p-2.5 w-12 text-center">ลำดับ</th>
                          <th className="p-2.5">ชื่อไฟล์</th>
                          <th className="p-2.5 w-28 text-center">สถานะ</th>
                          {!isApprovalOnly && <th className="p-2.5 w-20 text-center">คะแนน</th>}
                          <th className="p-2.5">ข้อเสนอแนะเฉพาะไฟล์</th>
                          <th className="p-2.5 w-16 text-center">ตรวจ</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {attachedFiles.map((file, idx) => {
                          const fr = fileReviews[idx] || fileReviews[0];
                          const isApproved = fr?.status === 'approved';
                          const isPending = fr?.status === 'pending';
                          const score = fr?.total_score ?? (fr?.rubric_scores ? calcRubricScore(fr.rubric_scores) : 100);

                          return (
                            <tr
                              key={idx}
                              className={`hover:bg-slate-50/80 transition-colors ${
                                activeFileIndex === idx ? 'bg-indigo-50/40' : ''
                              }`}
                            >
                              <td className="p-2.5 text-center font-bold text-slate-500 font-mono">{idx + 1}</td>
                              <td className="p-2.5 font-medium text-slate-800 max-w-[180px] truncate" title={file.file_name}>
                                {file.file_name}
                              </td>
                              <td className="p-2.5 text-center">
                                <span className={`inline-block px-2 py-0.5 rounded-full text-[10px] font-bold ${
                                  isApproved
                                    ? 'bg-emerald-100 text-emerald-800 border border-emerald-300'
                                    : isPending
                                    ? 'bg-sky-100 text-sky-800 border border-sky-300'
                                    : 'bg-rose-100 text-rose-800 border border-rose-300'
                                }`}>
                                  {isApproved ? '✓ ผ่าน' : isPending ? '⏳ รอตรวจใหม่' : '⚠️ ตีกลับแก้ไข'}
                                </span>
                              </td>
                              {!isApprovalOnly && (
                                <td className="p-2.5 text-center font-mono font-bold text-slate-700">
                                  {isPending ? '-' : `${score}%`}
                                </td>
                              )}
                              <td className="p-2.5 text-slate-600 text-[11px] truncate max-w-[200px]" title={fr?.comment || '-'}>
                                {fr?.comment || <span className="text-slate-300 italic">-</span>}
                              </td>
                              <td className="p-2.5 text-center">
                                <button
                                  type="button"
                                  onClick={() => {
                                    setActiveFileIndex(idx);
                                    setIsSplitView(true);
                                  }}
                                  className="text-[11px] font-bold text-indigo-600 hover:text-indigo-800 underline cursor-pointer"
                                >
                                  {isPending ? 'ตรวจ' : 'แก้ไข'}
                                </button>
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>

                  {/* Overall Conclusion Notice */}
                  {fileReviews.some((f) => f.status === 'needs_revision') ? (
                    <div className="p-3 bg-amber-50 border border-amber-200 rounded-xl flex items-center gap-2 text-xs text-amber-900">
                      <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0" />
                      <span>
                        มี <strong>{fileReviews.filter((f) => f.status === 'needs_revision').length} ไฟล์</strong> ที่ต้องปรับปรุงแก้ไข ระบบจึงตั้งสถานะภาพรวมของทั้งคำขอเป็น <strong>&ldquo;ส่งกลับเพื่อปรับปรุงแก้ไข&rdquo;</strong> โดยอัตโนมัติ
                      </span>
                    </div>
                  ) : fileReviews.some((f) => f.status === 'pending') ? (
                    <div className="p-3 bg-sky-50 border border-sky-200 rounded-xl flex items-center gap-2 text-xs text-sky-900 font-medium">
                      <Clock className="w-4 h-4 text-sky-600 shrink-0" />
                      <span>
                        มี <strong>{fileReviews.filter((f) => f.status === 'pending').length} ไฟล์</strong> ที่คุณครูส่งแก้ไขใหม่ รอการตรวจสอบและกดตัดสินผลจากท่าน
                      </span>
                    </div>
                  ) : (
                    <div className="p-3 bg-emerald-50 border border-emerald-200 rounded-xl flex items-center gap-2 text-xs text-emerald-950 font-medium">
                      <CheckCircle className="w-4 h-4 text-emerald-600 shrink-0" />
                      <span>
                        เอกสารทุกไฟล์ (<strong>{attachedFiles.length} ไฟล์</strong>) ผ่านเกณฑ์การประเมินเรียบร้อยแล้ว สถานะภาพรวม: <strong>&ldquo;อนุมัติให้ใช้จัดการเรียนรู้ได้&rdquo;</strong>
                      </span>
                    </div>
                  )}
                </div>

                {/* Overall Submission Status Selection (Overrides allowed) */}
                <div className="pt-2 border-t border-slate-200">
                  <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-2">
                    สถานะภาพรวมของคำขอ <span className="text-rose-500">*</span>
                  </label>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 sm:gap-3">
                    <label
                      className={`flex items-center gap-3 p-3.5 rounded-2xl border-2 cursor-pointer transition-all ${
                        status === 'approved'
                          ? 'border-emerald-500 bg-emerald-50/80 text-emerald-900 shadow-sm'
                          : 'border-slate-200 bg-white hover:bg-slate-50 text-slate-700'
                      }`}
                    >
                      <input
                        type="radio"
                        name="review_status"
                        value="approved"
                        checked={status === 'approved'}
                        onChange={() => setStatus('approved')}
                        className="hidden"
                      />
                      <div
                        className={`w-5 h-5 rounded-full border-2 flex items-center justify-center ${
                          status === 'approved' ? 'border-emerald-600 bg-emerald-600' : 'border-slate-300'
                        }`}
                      >
                        {status === 'approved' && <div className="w-2 h-2 rounded-full bg-white"></div>}
                      </div>
                      <div>
                        <div className="text-sm font-bold flex items-center gap-1.5">
                          <CheckCircle className="w-4 h-4 text-emerald-600" />
                          {isResearch ? 'อนุมัติ / เห็นชอบประเด็นการวิจัย' : 'อนุมัติให้ใช้จัดการเรียนรู้ได้'}
                        </div>
                        <div className="text-xs text-slate-500 mt-0.5">
                          {isResearch
                            ? 'ประเด็นการวิจัยหรือรายงานมีความสมบูรณ์ สอดคล้องกับเป้าหมายพัฒนาผู้เรียน'
                            : 'แผนมีความสมบูรณ์ สอดคล้องกับหลักสูตร'}
                        </div>
                      </div>
                    </label>

                    <label
                      className={`flex items-center gap-3 p-3.5 rounded-2xl border-2 cursor-pointer transition-all ${
                        status === 'needs_revision'
                          ? 'border-amber-500 bg-amber-50/80 text-amber-900 shadow-sm'
                          : 'border-slate-200 bg-white hover:bg-slate-50 text-slate-700'
                      }`}
                    >
                      <input
                        type="radio"
                        name="review_status"
                        value="needs_revision"
                        checked={status === 'needs_revision'}
                        onChange={() => setStatus('needs_revision')}
                        className="hidden"
                      />
                      <div
                        className={`w-5 h-5 rounded-full border-2 flex items-center justify-center ${
                          status === 'needs_revision' ? 'border-amber-600 bg-amber-600' : 'border-slate-300'
                        }`}
                      >
                        {status === 'needs_revision' && <div className="w-2 h-2 rounded-full bg-white"></div>}
                      </div>
                      <div>
                        <div className="text-sm font-bold flex items-center gap-1.5">
                          <AlertTriangle className="w-4 h-4 text-amber-600" />
                          ส่งกลับเพื่อปรับปรุงแก้ไข
                        </div>
                        <div className="text-xs text-slate-500 mt-0.5">
                          ต้องปรับปรุงตามข้อเสนอแนะของไฟล์ที่ถูกตีกลับ
                        </div>
                      </div>
                    </label>
                  </div>
                </div>
              </div>
            ) : (
              /* =========================================================================
                 SINGLE-FILE SUBMISSIONS: STANDARD SINGLE-FILE RUBRIC & REVIEW UI
                 ========================================================================= */
              <>
                {/* Status Selection */}
                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-2">
                    ผลการพิจารณาตรวจสอบ <span className="text-rose-500">*</span>
                  </label>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 sm:gap-3">
                    <label
                      className={`flex items-center gap-3 p-3.5 rounded-2xl border-2 cursor-pointer transition-all ${
                        status === 'approved'
                          ? 'border-emerald-500 bg-emerald-50/80 text-emerald-900 shadow-sm'
                          : 'border-slate-200 bg-white hover:bg-slate-50 text-slate-700'
                      }`}
                    >
                      <input
                        type="radio"
                        name="review_status"
                        value="approved"
                        checked={status === 'approved'}
                        onChange={() => setStatus('approved')}
                        className="hidden"
                      />
                      <div
                        className={`w-5 h-5 rounded-full border-2 flex items-center justify-center ${
                          status === 'approved' ? 'border-emerald-600 bg-emerald-600' : 'border-slate-300'
                        }`}
                      >
                        {status === 'approved' && <div className="w-2 h-2 rounded-full bg-white"></div>}
                      </div>
                      <div>
                        <div className="text-sm font-bold flex items-center gap-1.5">
                          <CheckCircle className="w-4 h-4 text-emerald-600" />
                          {isResearch ? 'อนุมัติ / เห็นชอบประเด็นการวิจัย' : 'อนุมัติให้ใช้จัดการเรียนรู้ได้'}
                        </div>
                        <div className="text-xs text-slate-500 mt-0.5">
                          {isResearch
                            ? 'ประเด็นการวิจัยหรือรายงานมีความสมบูรณ์ สอดคล้องกับเป้าหมายพัฒนาผู้เรียน'
                            : 'แผนมีความสมบูรณ์ สอดคล้องกับหลักสูตร'}
                        </div>
                      </div>
                    </label>

                    <label
                      className={`flex items-center gap-3 p-3.5 rounded-2xl border-2 cursor-pointer transition-all ${
                        status === 'needs_revision'
                          ? 'border-amber-500 bg-amber-50/80 text-amber-900 shadow-sm'
                          : 'border-slate-200 bg-white hover:bg-slate-50 text-slate-700'
                      }`}
                    >
                      <input
                        type="radio"
                        name="review_status"
                        value="needs_revision"
                        checked={status === 'needs_revision'}
                        onChange={() => setStatus('needs_revision')}
                        className="hidden"
                      />
                      <div
                        className={`w-5 h-5 rounded-full border-2 flex items-center justify-center ${
                          status === 'needs_revision' ? 'border-amber-600 bg-amber-600' : 'border-slate-300'
                        }`}
                      >
                        {status === 'needs_revision' && <div className="w-2 h-2 rounded-full bg-white"></div>}
                      </div>
                      <div>
                        <div className="text-sm font-bold flex items-center gap-1.5">
                          <AlertTriangle className="w-4 h-4 text-amber-600" />
                          ส่งกลับเพื่อปรับปรุงแก้ไข
                        </div>
                        <div className="text-xs text-slate-500 mt-0.5">
                          ต้องปรับปรุงตามข้อเสนอแนะ
                        </div>
                      </div>
                    </label>
                  </div>

                  {/* Custom status selector for admin */}
                  <div className="mt-3 flex items-center justify-between gap-3 p-3 bg-slate-50 rounded-xl border border-slate-200 text-xs">
                    <span className="font-semibold text-slate-700 flex items-center gap-1.5">
                      <Tag className="w-3.5 h-3.5 text-indigo-600" />
                      <span>หรือระบุสถานะอื่นตามที่แอดมินกำหนด:</span>
                    </span>
                    <select
                      value={status}
                      onChange={(e) => setStatus(e.target.value)}
                      className="px-2.5 py-1.5 border border-slate-300 rounded-lg text-xs font-bold bg-white text-slate-800 shadow-2xs focus:ring-1 focus:ring-indigo-500"
                    >
                      {allStatuses.map((st) => (
                        <option key={st.id} value={st.id}>
                          {st.label} ({st.id})
                        </option>
                      ))}
                    </select>
                  </div>

                  {status === 'approved' && (
                    <div className="mt-3 p-3 bg-emerald-50 border border-emerald-200 rounded-xl flex items-center gap-2.5 text-xs text-emerald-950 font-medium">
                      <span className="text-base">📁</span>
                      <div>
                        <span className="font-bold text-emerald-900">สำรองไฟล์เข้า Google Drive อัตโนมัติ:</span>
                        <span className="text-emerald-800 ml-1">
                          เมื่อกดบันทึกผล ระบบจะคัดลอกไฟล์สำเนาไปเก็บในโฟลเดอร์ <strong className="font-mono bg-white px-1.5 py-0.5 rounded border border-emerald-300 text-emerald-950">ตรวจแล้ว/{plan.plan_type}_{plan.branch || (teachers?.find(t => t.Teacher_ID === plan.teacher_id)?.branch) || plan.learning_area}</strong> ใน Google Drive ทันที
                        </span>
                      </div>
                    </div>
                  )}
                </div>

                {/* Rubric Evaluation OR Approval-Only Notice */}
                {isApprovalOnly ? (
                  <div className="bg-indigo-50/70 border border-indigo-200/90 rounded-2xl p-4 text-xs text-indigo-950 space-y-2">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2 font-bold text-indigo-900">
                        <CheckCircle className="w-4 h-4 text-indigo-600" />
                        <span>รูปแบบการตรวจ: ตรวจพิจารณาอนุมัติ / ส่งกลับแก้ไข (ไม่คิดคะแนน)</span>
                      </div>
                      <button
                        type="button"
                        onClick={() => setEvaluationType('rubric_score')}
                        className="text-[11px] font-bold text-indigo-700 hover:text-indigo-900 underline cursor-pointer"
                      >
                        ต้องการให้คะแนนคลิกที่นี่
                      </button>
                    </div>
                    <p className="text-[11px] text-slate-600 leading-relaxed">
                      เอกสารประเภท <strong>&ldquo;{plan.plan_type}&rdquo;</strong> ถูกกำหนดให้ตรวจแบบอนุมัติการใช้งานโดยไม่ต้องกรอกคะแนนรูบริก ท่านสามารถเลือกผลการพิจารณาด้านบนและพิมพ์ข้อเสนอแนะได้ทันที (หรือคลิกปุ่มด้านบนเพื่อประเมินรูบริก 100 คะแนน)
                    </p>
                  </div>
                ) : (
                  <div className="bg-slate-50 border border-slate-200/80 rounded-2xl p-4 space-y-3">
                    <div className="flex items-center justify-between">
                      <h4 className="text-xs font-bold text-slate-700 uppercase tracking-wider flex items-center gap-1.5">
                        <Award className="w-4 h-4 text-indigo-600" />
                        {isResearch ? 'เกณฑ์การประเมินคุณภาพงานวิจัยในชั้นเรียน (5 ด้าน)' : 'เกณฑ์การประเมินคุณภาพแผน (5 ด้าน)'}
                      </h4>
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => setEvaluationType('approval_only')}
                          className="text-[10px] text-slate-500 hover:text-slate-800 underline cursor-pointer"
                        >
                          สลับเป็นตรวจแค่อนุมัติ
                        </button>
                        <div className="text-xs font-bold px-2.5 py-1 bg-indigo-100 text-indigo-800 rounded-lg">
                          คะแนนรวม: {totalRubricScore}%
                        </div>
                      </div>
                    </div>

                    <div className="space-y-2.5 pt-1 text-xs">
                      {rubricCriteria.map((item) => (
                        <div
                          key={item.key}
                          className="flex items-center justify-between bg-white p-2.5 rounded-xl border border-slate-200/60"
                        >
                          <span className="text-slate-700 font-medium">{item.label}</span>
                          <div className="flex items-center gap-1">
                            {[1, 2, 3, 4, 5].map((score) => (
                              <button
                                type="button"
                                key={score}
                                onClick={() => updateRubric(item.key, score)}
                                className={`w-7 h-7 rounded-lg font-bold text-xs transition-all cursor-pointer ${
                                  rubrics[item.key] >= score
                                    ? 'bg-amber-400 text-slate-900 shadow-sm'
                                    : 'bg-slate-100 text-slate-400 hover:bg-slate-200'
                                }`}
                              >
                                {score}
                              </button>
                            ))}
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </>
            )}

          {/* Validation Error Banner (Item 4) */}
          {validationError && (
            <div className="p-3.5 bg-rose-50 border-2 border-rose-300 rounded-2xl flex items-center gap-2.5 text-xs text-rose-800 font-bold shadow-xs animate-in fade-in">
              <AlertTriangle className="w-5 h-5 text-rose-600 shrink-0" />
              <span>{validationError}</span>
            </div>
          )}

          {/* Comment & Feedback */}
          <div>
            <div className="flex items-center justify-between mb-1.5 flex-wrap gap-1">
              <label className="text-xs font-bold uppercase tracking-wider text-slate-700 flex items-center gap-1.5">
                <MessageSquare className="w-4 h-4 text-indigo-600" />
                <span>ข้อเสนอแนะและข้อคิดเห็นของฝ่ายวิชาการ</span>
                {(status === 'needs_revision' || fileReviews.some((f) => f.status === 'needs_revision')) && (
                  <span className="text-rose-600 font-bold text-[11px] bg-rose-50 px-2 py-0.5 rounded-full border border-rose-200">
                    * บังคับระบุเมื่อส่งกลับแก้ไข
                  </span>
                )}
              </label>
              <div className="flex items-center gap-1.5 flex-wrap">
                <button
                  type="button"
                  onClick={() => {
                    setStatus('needs_revision');
                    setValidationError(null);
                    setComment(
                      'ไม่สามารถเปิดไฟล์ PDF ได้เนื่องจากยังไม่ได้เปิดสิทธิ์แชร์เป็น "ทุกคนที่มีลิงก์" (Anyone with the link) กรุณาเข้าไปใน Google Drive คลิกขวาที่ไฟล์ > แชร์ > การเข้าถึงทั่วไปเปลี่ยนเป็น "ทุกคนที่มีลิงก์" แล้วกดส่งใหม่อีกครั้งครับ/ค่ะ'
                    );
                  }}
                  className="text-[11px] font-bold text-amber-700 bg-amber-50 hover:bg-amber-100 border border-amber-200 px-2 py-0.5 rounded-lg transition-colors cursor-pointer flex items-center gap-1"
                  title="คลิกเพื่อใส่ข้อความแจ้งครูว่าไฟล์ PDF ติดสิทธิ์เข้าถึง"
                >
                  <span>⚠️ แจ้งไฟล์ติดสิทธิ์</span>
                </button>

                {isResearch ? (
                  <>
                    <button
                      type="button"
                      onClick={() => {
                        setStatus('approved');
                        setValidationError(null);
                        setComment(
                          'เห็นชอบประเด็นและกรอบการวิจัยในชั้นเรียน มีความชัดเจนและเหมาะสม สามารถดำเนินกิจกรรมวิจัยเพื่อพัฒนาคุณภาพผู้เรียนตามแผนได้ครับ/ค่ะ'
                        );
                      }}
                      className="text-[11px] font-bold text-emerald-700 bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 px-2 py-0.5 rounded-lg transition-colors cursor-pointer flex items-center gap-1"
                    >
                      <span>🔬 เห็นชอบประเด็นวิจัย</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setStatus('needs_revision');
                        setValidationError(null);
                        setComment(
                          'แนะนำให้นิยามตัวแปร นวัตกรรมที่ใช้แก้ปัญหา และเครื่องมือวัดผลให้ชัดเจนและสอดคล้องกับกลุ่มเป้าหมายยิ่งขึ้น แล้วส่งใหม่อีกครั้งครับ/ค่ะ'
                        );
                      }}
                      className="text-[11px] font-bold text-indigo-700 bg-indigo-50 hover:bg-indigo-100 border border-indigo-200 px-2 py-0.5 rounded-lg transition-colors cursor-pointer flex items-center gap-1"
                    >
                      <span>💡 แนะนำปรับประเด็น</span>
                    </button>
                  </>
                ) : (
                  <button
                    type="button"
                    onClick={() => {
                      setStatus('approved');
                      setValidationError(null);
                      setComment(
                        'แผนการจัดการเรียนรู้เชิงรุกมีความสมบูรณ์ จัดกิจกรรม Active Learning ได้น่าสนใจ สื่อและเครื่องมือวัดผลสอดคล้องกับตัวชี้วัด อนุมัติครับ/ค่ะ'
                      );
                    }}
                    className="text-[11px] font-bold text-emerald-700 bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 px-2 py-0.5 rounded-lg transition-colors cursor-pointer flex items-center gap-1"
                  >
                    <span>🌟 ชื่นชมแผนสมบูรณ์</span>
                  </button>
                )}
              </div>
            </div>

            {/* Quick Rejection Presets Bar (Shown prominently when needs_revision) */}
            {(status === 'needs_revision' || fileReviews.some((f) => f.status === 'needs_revision')) && (
              <div className="mb-2 p-2 rounded-xl bg-rose-50/70 border border-rose-200 text-xs space-y-1.5">
                <span className="text-[11px] font-bold text-rose-900 flex items-center gap-1">
                  <AlertTriangle className="w-3.5 h-3.5 text-rose-600" />
                  <span>คลิกเลือกเหตุผลการตีกลับด่วน (ช่วยกรรมการประหยัดเวลาพิมพ์):</span>
                </span>
                <div className="flex items-center gap-1.5 flex-wrap">
                  {[
                    '⚠️ ขอให้ปรับปรุงและระบุกิจกรรมการเรียนรู้ Active Learning ให้ละเอียดขึ้น',
                    '⚠️ ขอให้ระบุเกณฑ์การวัดและประเมินผลรูบริก (Rubric Assessment) ให้ชัดเจน',
                    '⚠️ ไม่สามารถเปิดดูไฟล์เอกสารได้เนื่องจากติดสิทธิ์แชร์ (Google Drive)',
                    '⚠️ เนื้อหาและใบงานยังไม่สอดคล้องกับตัวชี้วัดและมาตรฐานการเรียนรู้',
                    '⚠️ แนบไฟล์เอกสารไม่ครบถ้วน ขอให้แนบใบงาน/สื่อประกอบการสอนเพิ่มเติม',
                  ].map((rst, rIdx) => (
                    <button
                      key={rIdx}
                      type="button"
                      onClick={() => {
                        setValidationError(null);
                        handleAppendPreset(rst);
                      }}
                      className="px-2 py-1 rounded-lg text-[10px] font-bold bg-white hover:bg-rose-100 text-rose-800 border border-rose-200 transition-colors cursor-pointer text-left shadow-2xs"
                    >
                      {rst}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* Quick Feedback Presets for Fast 1-Click Commenting */}
            <div className="flex items-center gap-1.5 flex-wrap mb-2">
              <span className="text-[10px] text-slate-400 font-semibold shrink-0">ข้อความแนะนำ:</span>
              {QUICK_FEEDBACK_PRESETS.map((pst, idx) => (
                <button
                  key={idx}
                  type="button"
                  onClick={() => {
                    setValidationError(null);
                    handleAppendPreset(pst);
                  }}
                  className="px-2 py-0.5 rounded-md text-[10px] font-medium bg-slate-100 hover:bg-purple-100 text-slate-700 hover:text-purple-900 border border-slate-200/80 hover:border-purple-300 transition-colors cursor-pointer text-left truncate max-w-[220px]"
                  title={pst}
                >
                  {pst}
                </button>
              ))}
            </div>
            <textarea
              rows={3}
              value={comment}
              onChange={(e) => {
                setComment(e.target.value);
                if (validationError) setValidationError(null);
              }}
              placeholder={
                status === 'needs_revision' || fileReviews.some((f) => f.status === 'needs_revision')
                  ? '⚠️ บังคับระบุ: แจ้งคุณครูว่าควรแก้ไขจุดใด เช่น ปรับกิจกรรม Active Learning, แนบรูบริก, หรือเปิดสิทธิ์ Drive...'
                  : 'ระบุข้อเสนอแนะ จุดเด่น หรือสิ่งที่ควรเพิ่มเติมปรับปรุง เพื่อพัฒนาการจัดการเรียนรู้...'
              }
              className={`w-full px-3.5 py-2.5 rounded-xl text-sm transition-all focus:outline-none focus:ring-2 ${
                status === 'needs_revision' || fileReviews.some((f) => f.status === 'needs_revision')
                  ? 'border-2 border-rose-300 bg-rose-50/20 focus:border-rose-500 focus:ring-rose-500/20'
                  : 'border border-slate-300 focus:ring-indigo-500/20 focus:border-indigo-600'
              }`}
            />

            {/* 1-Click Academic Email Notification Option */}
            <div className="pt-2 border-t border-slate-200/80">
              <div className="p-3.5 rounded-2xl bg-slate-50/90 border border-slate-200 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2.5">
                <label className="flex items-center gap-2.5 cursor-pointer text-xs select-none">
                  <input
                    type="checkbox"
                    checked={sendEmailNotification}
                    onChange={(e) => setSendEmailNotification(e.target.checked)}
                    className="w-4 h-4 text-slate-900 rounded border-slate-300 focus:ring-slate-500 cursor-pointer"
                  />
                  <div className="min-w-0">
                    <span className="font-bold text-slate-900 flex items-center gap-1.5">
                      <Mail className="w-3.5 h-3.5 text-slate-700" />
                      <span>ส่งอีเมลแจ้งผลการตรวจให้ครูทันที (1 คลิกจากเมลวิชาการ)</span>
                    </span>
                    <span className="text-[11px] text-slate-600 block truncate font-mono">
                      {teacherEmail ? `ส่งไปที่: ${teacherEmail}` : 'ไม่พบอีเมลของคุณครูในระบบ'}
                    </span>
                  </div>
                </label>

                {teacherEmail && (
                  <div className="flex flex-col sm:flex-row items-end sm:items-center gap-1.5 shrink-0">
                    {directMailStatus && (
                      <span className="text-[11px] font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-lg border border-emerald-200 animate-in fade-in">
                        {directMailStatus}
                      </span>
                    )}
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        disabled={isSendingDirectEmail}
                        onClick={async () => {
                          setIsSendingDirectEmail(true);
                          setDirectMailStatus(null);
                          try {
                            const currentStatusObj = allStatuses.find((s) => s.id === status);
                            const statusLabel =
                              currentStatusObj?.label ||
                              (status === 'approved'
                                ? 'อนุมัติ'
                                : status === 'needs_revision'
                                ? 'ส่งกลับแก้ไข'
                                : status);
                            const reviewMail = generateReviewEmailHtml({
                              plan,
                              reviewer,
                              statusLabel,
                              comment: comment.trim(),
                              rubricScore: isApprovalOnly ? undefined : totalRubricScore,
                            });

                            const res = await sendAcademicEmailOneClick({
                              to: teacherEmail,
                              subject: reviewMail.subject,
                              htmlBody: reviewMail.html,
                              body: reviewMail.plainText,
                            });

                            if (res.success) {
                              setDirectMailStatus('⚡ ส่งผลการตรวจผ่าน Google Apps Script เรียบร้อยแล้ว!');
                            } else if (res.isLegacyScript) {
                              setDirectMailStatus('⚠️ Google Apps Script ปัจจุบันยังไม่อัปเดตคำสั่งส่งเมล (โปรดดูวิธีอัปเดตในปุ่มตัวอย่าง)');
                            } else {
                              setDirectMailStatus(`⚠️ ส่งไม่สำเร็จ: ${res.error}`);
                            }
                          } catch (err: any) {
                            setDirectMailStatus(`ข้อผิดพลาด: ${err?.message}`);
                          } finally {
                            setIsSendingDirectEmail(false);
                            setTimeout(() => setDirectMailStatus(null), 5000);
                          }
                        }}
                        className="px-3 py-1.5 rounded-xl bg-purple-700 hover:bg-purple-800 text-white text-[11px] font-bold flex items-center gap-1.5 transition-colors cursor-pointer shadow-2xs disabled:opacity-50"
                        title="กดครั้งเดียว ส่งอีเมลแจ้งผลตรวจให้ครูทันที"
                      >
                        {isSendingDirectEmail ? (
                          <div className="w-3 h-3 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                        ) : (
                          <Zap className="w-3 h-3 text-amber-300" />
                        )}
                        <span>{isSendingDirectEmail ? 'กำลังส่ง...' : '⚡ ส่งเมลทันที (1 คลิก)'}</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => setIsEmailModalOpen(true)}
                        className="px-2.5 py-1.5 rounded-xl border border-purple-300 bg-white hover:bg-purple-50 text-purple-900 text-[11px] font-bold flex items-center gap-1 transition-colors cursor-pointer shadow-2xs"
                      >
                        <Eye className="w-3 h-3 text-purple-600" />
                        <span>ตัวอย่าง</span>
                      </button>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>
        </form>
      </div>
    </div>

      {/* Pinned Sticky Footer - Always visible on screen */}
      <div className="shrink-0 border-t border-slate-200 bg-slate-50/95 backdrop-blur-xs px-4 sm:px-6 py-3 flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-2.5 z-10">
        <div className="flex items-center gap-2 text-xs">
          <span className="text-slate-500 hidden sm:inline">ผลการตรวจ:</span>
          <span
            className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg font-bold text-xs ${
              status === 'approved'
                ? 'bg-emerald-100 text-emerald-800 border border-emerald-300'
                : status === 'needs_revision'
                ? 'bg-amber-100 text-amber-800 border border-amber-300'
                : 'bg-indigo-100 text-indigo-800 border border-indigo-300'
            }`}
          >
            {status === 'approved' && <CheckCircle className="w-3.5 h-3.5 text-emerald-600" />}
            {status === 'needs_revision' && <AlertTriangle className="w-3.5 h-3.5 text-amber-600" />}
            <span>{currentStatusObj?.label || (status === 'approved' ? 'อนุมัติ' : status === 'needs_revision' ? 'ส่งกลับแก้ไข' : status)}</span>
            {!isApprovalOnly && (
              <span className="font-mono text-[11px] bg-white/70 px-1 rounded ml-1">
                {effectiveTotalScore}%
              </span>
            )}
          </span>
        </div>

        <div className="flex items-center justify-end gap-2 sm:gap-3">
          <button
            type="button"
            onClick={onClose}
            className="flex-1 sm:flex-none px-4 sm:px-5 py-2.5 rounded-xl border border-slate-300 bg-white text-slate-700 hover:bg-slate-100 font-bold text-xs sm:text-sm transition-colors text-center cursor-pointer active:scale-95 shadow-2xs"
          >
            ยกเลิก
          </button>
          <button
            type="submit"
            form="reviewPlanForm"
            disabled={isSubmitting}
            className="flex-1 sm:flex-none px-5 sm:px-6 py-2.5 rounded-xl bg-purple-700 hover:bg-purple-800 text-white font-bold text-xs sm:text-sm shadow-md shadow-purple-700/20 flex items-center justify-center gap-2 transition-all active:scale-95 disabled:opacity-70 cursor-pointer"
          >
            {isSubmitting ? (
              <>
                <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                <span>กำลังบันทึก...</span>
              </>
            ) : (
              <>
                <CheckCircle className="w-4 h-4" />
                <span>บันทึกผลการประเมิน</span>
              </>
            )}
          </button>
        </div>
      </div>
    </div>

    {/* 1-Click Academic Email Preview & Customizer Modal */}
    {isEmailModalOpen && teacherEmail && (
      <AcademicEmailModal
        isOpen={isEmailModalOpen}
        onClose={() => setIsEmailModalOpen(false)}
        defaultRecipient={{
          email: teacherEmail,
          name: targetTeacher?.Name || plan.teacher_name,
          teacherId: plan.teacher_id,
        }}
        defaultSubject={
          generateReviewEmailHtml({
            plan,
            reviewer,
            statusLabel: currentStatusObj?.label || (status === 'approved' ? 'อนุมัติ' : status === 'needs_revision' ? 'ส่งกลับแก้ไข' : status),
            comment: comment.trim(),
            rubricScore: isApprovalOnly ? undefined : effectiveTotalScore,
          }).subject
        }
        defaultHtml={
          generateReviewEmailHtml({
            plan,
            reviewer,
            statusLabel: currentStatusObj?.label || (status === 'approved' ? 'อนุมัติ' : status === 'needs_revision' ? 'ส่งกลับแก้ไข' : status),
            comment: comment.trim(),
            rubricScore: isApprovalOnly ? undefined : effectiveTotalScore,
          }).html
        }
        defaultPlainText={
          generateReviewEmailHtml({
            plan,
            reviewer,
            statusLabel: currentStatusObj?.label || (status === 'approved' ? 'อนุมัติ' : status === 'needs_revision' ? 'ส่งกลับแก้ไข' : status),
            comment: comment.trim(),
            rubricScore: isApprovalOnly ? undefined : effectiveTotalScore,
          }).plainText
        }
        categoryTitle="ส่งผลการตรวจเอกสารผ่านเมลวิชาการ"
      />
    )}
  </div>
);
};
