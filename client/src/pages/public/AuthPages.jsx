import { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { CheckCircle2, Mail } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { api, getApiErrorMessage } from '../../services/api';
import { Button } from '../../components/ui/Button';
import { Card } from '../../components/ui/Card';
import { Input, Select } from '../../components/ui/Input';
import { BHOPAL_AREAS } from '../../utils/format';

const loginSchema = z.object({
  email: z.string().email('Enter a valid email'),
  password: z.string().min(1, 'Password is required'),
});

export function LoginPage() {
  const { login } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();
  const location = useLocation();
  const from = location.state?.from || '/dashboard';

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm({ resolver: zodResolver(loginSchema) });

  const onSubmit = async (values) => {
    try {
      await login(values);
      toast.success('Welcome back!');
      navigate(from, { replace: true });
    } catch (err) {
      toast.error(getApiErrorMessage(err, 'Login failed'));
    }
  };

  return (
    <div className="mx-auto max-w-md px-4 py-12">
      <Card className="p-6 space-y-5">
        <div>
          <h1 className="text-2xl font-bold text-[#1F2421]">Log in to Saajha</h1>
          <p className="text-sm text-[#525B56] mt-1">
            Access your listings, bookings, and Bhopal community messages.
          </p>
        </div>

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <Input
            label="Email address"
            type="email"
            placeholder="you@example.com"
            error={errors.email?.message}
            {...register('email')}
          />
          <Input
            label="Password"
            type="password"
            placeholder="••••••••"
            error={errors.password?.message}
            {...register('password')}
          />
          <div className="flex justify-end">
            <Link to="/forgot-password" className="text-xs text-[#2F6F5E] hover:underline">
              Forgot password?
            </Link>
          </div>
          <Button type="submit" className="w-full" size="lg" loading={isSubmitting}>
            Log in
          </Button>
        </form>

        <p className="text-center text-xs text-[#525B56]">
          New to Saajha?{' '}
          <Link to="/register" className="font-semibold text-[#2F6F5E] hover:underline">
            Create an account
          </Link>
        </p>
      </Card>
    </div>
  );
}

const registerSchema = z.object({
  fullName: z.string().min(2, 'Enter your full name'),
  email: z.string().email('Enter a valid email'),
  password: z
    .string()
    .min(8, 'Minimum 8 characters')
    .regex(/[A-Za-z]/, 'Include a letter')
    .regex(/[0-9]/, 'Include a number'),
  phone: z
    .string()
    .regex(/^(\+91)?[6-9]\d{9}$/, 'Enter a valid 10-digit Indian phone number')
    .optional()
    .or(z.literal('')),
  city: z.string().min(2).default('Bhopal'),
  area: z.string().optional().default(''),
  termsAccepted: z.literal(true, {
    errorMap: () => ({ message: 'Please accept Terms and Privacy Policy' }),
  }),
});

export function RegisterPage() {
  const { register: registerUser } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();
  const [devToken, setDevToken] = useState('');

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(registerSchema),
    defaultValues: { city: 'Bhopal', area: 'Arera Colony', termsAccepted: false },
  });

  const onSubmit = async (values) => {
    try {
      const res = await registerUser(values);
      toast.success('Account created! Please verify your email.');
      if (res?.devVerificationToken) {
        setDevToken(res.devVerificationToken);
      } else {
        navigate('/dashboard');
      }
    } catch (err) {
      toast.error(getApiErrorMessage(err, 'Registration failed'));
    }
  };

  if (devToken) {
    return (
      <div className="mx-auto max-w-md px-4 py-12">
        <Card className="p-6 space-y-4">
          <div className="flex items-center gap-2 text-[#2F6F5E]">
            <Mail className="h-5 w-5" />
            <h2 className="text-lg font-bold">Verify your email (Local Dev)</h2>
          </div>
          <p className="text-sm text-[#525B56]">
            Your account has been created. Click below to complete email verification using the local dev token:
          </p>
          <Link to={`/verify-email?token=${devToken}`}>
            <Button className="w-full">Verify Email Now</Button>
          </Link>
        </Card>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-md px-4 py-10">
      <Card className="p-6 space-y-5">
        <div>
          <h1 className="text-2xl font-bold text-[#1F2421]">Join Saajha Bhopal</h1>
          <p className="text-sm text-[#525B56] mt-1">
            One account lets you both borrow and lend items with neighbors.
          </p>
        </div>

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-3.5">
          <Input
            label="Full name"
            placeholder="e.g. Rohan Tiwari"
            error={errors.fullName?.message}
            {...register('fullName')}
          />
          <Input
            label="Email address"
            type="email"
            placeholder="you@example.com"
            error={errors.email?.message}
            {...register('email')}
          />
          <Input
            label="Password"
            type="password"
            placeholder="Min 8 chars with letter & number"
            error={errors.password?.message}
            {...register('password')}
          />
          <Input
            label="Phone number (optional)"
            placeholder="10-digit Indian mobile"
            error={errors.phone?.message}
            {...register('phone')}
          />
          <div className="grid grid-cols-2 gap-3">
            <Input
              label="City"
              error={errors.city?.message}
              {...register('city')}
            />
            <Select label="Neighborhood" {...register('area')}>
              {BHOPAL_AREAS.map((area) => (
                <option key={area} value={area}>
                  {area}
                </option>
              ))}
            </Select>
          </div>

          <label className="flex items-start gap-2 text-xs text-[#525B56] pt-1">
            <input
              type="checkbox"
              className="mt-0.5 rounded border-[#D8D1C5]"
              {...register('termsAccepted')}
            />
            <span>
              I agree to the{' '}
              <Link to="/terms-and-privacy" className="text-[#2F6F5E] underline">
                Terms &amp; Privacy Policy
              </Link>
              .
            </span>
          </label>
          {errors.termsAccepted && (
            <p className="text-xs text-[#B9382C]">{errors.termsAccepted.message}</p>
          )}

          <Button type="submit" className="w-full" size="lg" loading={isSubmitting}>
            Create Account
          </Button>
        </form>

        <p className="text-center text-xs text-[#525B56]">
          Already registered?{' '}
          <Link to="/login" className="font-semibold text-[#2F6F5E] hover:underline">
            Log in
          </Link>
        </p>
      </Card>
    </div>
  );
}

export function VerifyEmailPage() {
  const [searchParams] = useSearchParams();
  const { refreshUser } = useAuth();
  const token = searchParams.get('token') || '';
  const [status, setStatus] = useState(token ? 'verifying' : 'idle');
  const [errorMsg, setErrorMsg] = useState('');
  const [resendEmail, setResendEmail] = useState('');
  const toast = useToast();

  useEffect(() => {
    if (!token) return;
    api
      .post('/auth/verify-email', { token })
      .then(() => {
        setStatus('verified');
        refreshUser();
      })
      .catch((err) => {
        setStatus('error');
        setErrorMsg(getApiErrorMessage(err, 'Verification failed'));
      });
  }, [token, refreshUser]);

  const handleResend = async (e) => {
    e.preventDefault();
    try {
      const { data } = await api.post('/auth/resend-verification', { email: resendEmail });
      toast.success('Verification email sent if account exists.');
      if (data?.data?.devVerificationToken) {
        window.location.href = `/verify-email?token=${data.data.devVerificationToken}`;
      }
    } catch (err) {
      toast.error(getApiErrorMessage(err));
    }
  };

  return (
    <div className="mx-auto max-w-md px-4 py-12">
      <Card className="p-6 space-y-4 text-center">
        {status === 'verifying' && <p className="text-sm text-[#525B56]">Verifying your email...</p>}
        {status === 'verified' && (
          <>
            <CheckCircle2 className="h-10 w-10 text-[#2F6F5E] mx-auto" />
            <h1 className="text-xl font-bold">Email Verified</h1>
            <p className="text-sm text-[#525B56]">
              Your email is verified. You can now publish listings and submit borrow requests.
            </p>
            <Link to="/dashboard">
              <Button className="w-full">Go to Dashboard</Button>
            </Link>
          </>
        )}
        {(status === 'error' || status === 'idle') && (
          <>
            <h1 className="text-xl font-bold">Email Verification</h1>
            {errorMsg && <p className="text-sm text-[#B9382C]">{errorMsg}</p>}
            <form onSubmit={handleResend} className="space-y-3 text-left">
              <Input
                label="Resend verification link"
                type="email"
                value={resendEmail}
                onChange={(e) => setResendEmail(e.target.value)}
                placeholder="you@example.com"
                required
              />
              <Button type="submit" className="w-full">
                Send Verification Link
              </Button>
            </form>
          </>
        )}
      </Card>
    </div>
  );
}

export function ForgotPasswordPage() {
  const [email, setEmail] = useState('');
  const [sent, setSent] = useState(false);
  const [devResetToken, setDevResetToken] = useState('');
  const toast = useToast();

  const onSubmit = async (e) => {
    e.preventDefault();
    try {
      const { data } = await api.post('/auth/forgot-password', { email });
      setSent(true);
      if (data?.data?.devResetToken) setDevResetToken(data.data.devResetToken);
    } catch (err) {
      toast.error(getApiErrorMessage(err));
    }
  };

  return (
    <div className="mx-auto max-w-md px-4 py-12">
      <Card className="p-6 space-y-4">
        <h1 className="text-xl font-bold">Forgot Password</h1>
        {sent ? (
          <div className="space-y-3 text-sm text-[#525B56]">
            <p>If an account exists for {email}, a reset link has been sent.</p>
            {devResetToken && (
              <Link to={`/reset-password?token=${devResetToken}`}>
                <Button className="w-full">Open Reset Link (Local Dev)</Button>
              </Link>
            )}
          </div>
        ) : (
          <form onSubmit={onSubmit} className="space-y-4">
            <Input
              label="Account email"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
            />
            <Button type="submit" className="w-full">
              Send Reset Link
            </Button>
          </form>
        )}
      </Card>
    </div>
  );
}

export function ResetPasswordPage() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const toast = useToast();
  const token = searchParams.get('token') || '';
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);

  const onSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      await api.post('/auth/reset-password', { token, password });
      toast.success('Password updated. Please log in.');
      navigate('/login');
    } catch (err) {
      toast.error(getApiErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="mx-auto max-w-md px-4 py-12">
      <Card className="p-6 space-y-4">
        <h1 className="text-xl font-bold">Set New Password</h1>
        <form onSubmit={onSubmit} className="space-y-4">
          <Input
            label="New password"
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="Minimum 8 chars with letter & number"
            required
          />
          <Button type="submit" className="w-full" loading={loading}>
            Reset Password
          </Button>
        </form>
      </Card>
    </div>
  );
}

