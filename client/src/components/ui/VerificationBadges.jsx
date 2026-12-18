import { BadgeCheck, GraduationCap, Mail, Phone, ShieldCheck, MapPin } from 'lucide-react';
import { Badge } from './Badge';

export function VerificationBadges({ verification = {}, compact = false }) {
  const badges = [];

  if (verification.emailVerified) {
    badges.push({ key: 'email', label: 'Email Verified', icon: Mail, tone: 'sage' });
  }
  if (verification.phoneVerified) {
    badges.push({ key: 'phone', label: 'Phone Verified', icon: Phone, tone: 'sage' });
  }
  if (verification.collegeIdStatus === 'APPROVED') {
    badges.push({
      key: 'college',
      label: 'College ID Verified',
      icon: GraduationCap,
      tone: 'sage',
    });
  }
  if (verification.identityStatus === 'APPROVED') {
    badges.push({
      key: 'identity',
      label: 'Identity Verified',
      icon: BadgeCheck,
      tone: 'sage',
    });
  }
  if (verification.addressStatus === 'APPROVED') {
    badges.push({ key: 'address', label: 'Address Verified', icon: MapPin, tone: 'sage' });
  }
  if (verification.highValueStatus === 'APPROVED') {
    badges.push({
      key: 'highValue',
      label: 'High-Value Approved',
      icon: ShieldCheck,
      tone: 'amber',
    });
  }

  if (!badges.length) {
    return compact ? null : (
      <Badge tone="neutral">Unverified profile</Badge>
    );
  }

  const visible = compact ? badges.slice(0, 2) : badges;
  return (
    <div className="flex flex-wrap gap-1.5">
      {visible.map((b) => {
        const Icon = b.icon;
        return (
          <Badge key={b.key} tone={b.tone}>
            <Icon className="h-3 w-3" />
            {b.label}
          </Badge>
        );
      })}
    </div>
  );
}

