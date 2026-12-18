const TONES = {
  neutral: 'bg-[#F3EFE8] text-[#454D48] border-[#E4DFD7]',
  sage: 'bg-[#E9F2EE] text-[#225447] border-[#CBE0D7]',
  amber: 'bg-[#FDF4E7] text-[#945B12] border-[#F3DFBC]',
  terra: 'bg-[#FBF0EC] text-[#9E4327] border-[#F0D1C6]',
  danger: 'bg-[#FDECEC] text-[#9B2920] border-[#F5C6C2]',
};

export function Badge({ children, tone = 'neutral', className = '' }) {
  return (
    <span
      className={`inline-flex items-center gap-1 rounded-md border px-2 py-0.5 text-xs font-medium ${
        TONES[tone] || TONES.neutral
      } ${className}`}
    >
      {children}
    </span>
  );
}

// eslint-disable-next-line react-refresh/only-export-components
export function statusBadgeTone(status) {
  switch (status) {
    case 'PUBLISHED':
    case 'APPROVED':
    case 'CONFIRMED':
    case 'COMPLETED':
    case 'ACTIVE':
    case 'RESOLVED':
    case 'REFUNDED':
    case 'RECORDED':
      return 'sage';
    case 'REQUESTED':
    case 'PENDING':
    case 'UNDER_REVIEW':
    case 'RETURN_PENDING':
    case 'IN_PROGRESS':
    case 'EVIDENCE_COLLECTION':
    case 'REFUND_PENDING':
    case 'EXPECTED':
      return 'amber';
    case 'PAUSED':
    case 'DRAFT':
    case 'CANCELLED':
    case 'EXPIRED':
    case 'CLOSED':
    case 'NOT_SUBMITTED':
    case 'NOT_REQUIRED':
      return 'neutral';
    case 'REJECTED':
    case 'DISPUTED':
    case 'SUSPENDED':
    case 'UNDER_DISPUTE':
    case 'RESUBMISSION_REQUIRED':
      return 'danger';
    default:
      return 'neutral';
  }
}
