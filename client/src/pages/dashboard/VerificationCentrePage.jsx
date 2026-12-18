import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { ShieldCheck } from 'lucide-react';
import { api, getApiErrorMessage } from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { formatInr, formatIstDateTime } from '../../utils/format';
import { Badge, statusBadgeTone } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import { Card } from '../../components/ui/Card';
import { ImageUploader } from '../../components/ui/ImageUploader';
import { Input, Select, Textarea } from '../../components/ui/Input';
import { LoadingState } from '../../components/ui/States';
import { VerificationBadges } from '../../components/ui/VerificationBadges';

export function VerificationCentrePage() {
  const { user, refreshUser } = useAuth();
  const toast = useToast();
  const queryClient = useQueryClient();

  const [phone, setPhone] = useState(user?.phone || '');
  const [otp, setOtp] = useState('');
  const [devOtpHint, setDevOtpHint] = useState('');

  const [docType, setDocType] = useState('COLLEGE_ID');
  const [institutionName, setInstitutionName] = useState('');
  const [notes, setNotes] = useState('');
  const [docs, setDocs] = useState([]);

  const { data, isLoading } = useQuery({
    queryKey: ['verification-status'],
    queryFn: async () => (await api.get('/verification/me')).data?.data,
  });

  const requestOtpMutation = useMutation({
    mutationFn: async () => (await api.post('/verification/phone/request-otp', { phone })).data,
    onSuccess: (res) => {
      toast.success('OTP generated');
      if (res?.data?.devOtp) setDevOtpHint(res.data.devOtp);
    },
    onError: (err) => toast.error(getApiErrorMessage(err)),
  });

  const verifyOtpMutation = useMutation({
    mutationFn: async () => api.post('/verification/phone/verify-otp', { otp }),
    onSuccess: () => {
      refreshUser();
      queryClient.invalidateQueries({ queryKey: ['verification-status'] });
      setDevOtpHint('');
      setOtp('');
      toast.success('Phone verified!');
    },
    onError: (err) => toast.error(getApiErrorMessage(err)),
  });

  const submitDocMutation = useMutation({
    mutationFn: async () =>
      api.post('/verification/submit', {
        type: docType,
        documentUrls: docs,
        institutionName,
        notes,
      }),
    onSuccess: () => {
      refreshUser();
      queryClient.invalidateQueries({ queryKey: ['verification-status'] });
      setDocs([]);
      setNotes('');
      toast.success('Verification documents submitted for review');
    },
    onError: (err) => toast.error(getApiErrorMessage(err)),
  });

  if (isLoading) return <LoadingState message="Loading verification centre..." />;

  return (
    <div className="space-y-6 max-w-4xl">
      <div>
        <h1 className="text-2xl font-bold">Verification Centre</h1>
        <p className="text-sm text-[#525B56]">
          Separate verification levels unlock higher-value rentals. We never store raw Aadhaar numbers or biometric data.
        </p>
      </div>

      <Card className="space-y-3">
        <div className="flex items-center gap-2">
          <ShieldCheck className="h-5 w-5 text-[#2F6F5E]" />
          <h2 className="text-base font-semibold">Your Active Verification Badges</h2>
        </div>
        <VerificationBadges verification={data?.verification} />
        <p className="text-xs text-[#6B736E]">
          Current Bhopal thresholds: Phone/College/Identity required above{' '}
          {formatInr(data?.thresholds?.requireIdentityAboveInr)} replacement value; High-Value or Identity approval required above{' '}
          {formatInr(data?.thresholds?.highValueThresholdInr)}.
        </p>
      </Card>

      {/* Phone OTP Verification */}
      <Card className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-base font-semibold">Phone OTP Verification</h2>
          <Badge tone={data?.verification?.phoneVerified ? 'sage' : 'neutral'}>
            {data?.verification?.phoneVerified ? 'Verified' : 'Not Verified'}
          </Badge>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 items-end">
          <Input
            label="Indian Mobile Number"
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            placeholder="9826012345"
          />
          <Button
            variant="secondary"
            loading={requestOtpMutation.isPending}
            onClick={() => requestOtpMutation.mutate()}
          >
            Send OTP
          </Button>
        </div>

        {devOtpHint && (
          <p className="text-xs rounded-lg bg-[#FDF4E7] border border-[#F3DFBC] px-3 py-2 text-[#7B4B0D]">
            Local Dev OTP: <span className="font-mono font-bold">{devOtpHint}</span>
          </p>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 items-end">
          <Input
            label="Enter 6-digit OTP"
            value={otp}
            onChange={(e) => setOtp(e.target.value)}
            placeholder="123456"
          />
          <Button
            loading={verifyOtpMutation.isPending}
            disabled={otp.length !== 6}
            onClick={() => verifyOtpMutation.mutate()}
          >
            Verify OTP
          </Button>
        </div>
      </Card>

      {/* Document Submission */}
      <Card className="space-y-4">
        <h2 className="text-base font-semibold">
          College ID, Address, or Identity Review Submission
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <Select
            label="Verification Level"
            value={docType}
            onChange={(e) => setDocType(e.target.value)}
          >
            <option value="COLLEGE_ID">College ID (e.g. MANIT, RGPV, IIFM, BSSS)</option>
            <option value="ADDRESS">Local Address Proof</option>
            <option value="IDENTITY">Identity Verification Review</option>
            <option value="HIGH_VALUE">High-Value Rental Clearance</option>
          </Select>
          <Input
            label="College / Reference Name (optional)"
            value={institutionName}
            onChange={(e) => setInstitutionName(e.target.value)}
            placeholder="e.g. MANIT Bhopal"
          />
        </div>

        <Textarea
          label="Notes (do NOT enter raw Aadhaar numbers)"
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
          rows={2}
        />

        <ImageUploader
          label="Upload Private Supporting Document (JPEG/PNG/WEBP/PDF)"
          endpoint="/uploads/private"
          fieldName="files"
          accept="image/jpeg,image/png,image/webp,application/pdf"
          maxFiles={3}
          files={docs}
          onChange={setDocs}
        />

        <Button
          loading={submitDocMutation.isPending}
          disabled={!docs.length}
          onClick={() => submitDocMutation.mutate()}
        >
          Submit for Review
        </Button>
      </Card>

      {/* Submission History */}
      {data?.records?.length > 0 && (
        <Card className="space-y-3">
          <h2 className="text-base font-semibold">Verification History</h2>
          <div className="space-y-2">
            {data.records.map((rec) => (
              <div
                key={rec._id}
                className="flex flex-wrap items-center justify-between gap-2 border-t border-[#E4DFD7] pt-2.5 text-sm"
              >
                <div>
                  <span className="font-medium">{rec.type.replace('_', ' ')}</span>
                  <span className="text-xs text-[#6B736E] ml-2">
                    ({rec.provider}) · {formatIstDateTime(rec.createdAt)}
                  </span>
                  {rec.reviewNote && (
                    <p className="text-xs text-[#525B56]">{rec.reviewNote}</p>
                  )}
                </div>
                <Badge tone={statusBadgeTone(rec.status)}>{rec.status}</Badge>
              </div>
            ))}
          </div>
        </Card>
      )}
    </div>
  );
}

