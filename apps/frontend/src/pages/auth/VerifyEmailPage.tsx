import { useEffect, useState, type FormEvent } from 'react';
import { Link, useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { AxiosError } from 'axios';
import { useAuth } from '../../store/AuthContext';
import { authService } from '../../services/auth.service';
import { Alert } from '../../components/ui/Alert';
import { Button } from '../../components/ui/Button';
import { Input } from '../../components/ui/Input';
import { OtpInput } from '../../components/ui/OtpInput';

const RESEND_COOLDOWN_SECONDS = 30;

function getErrorMessage(error: unknown, fallback: string): string {
  if (error instanceof AxiosError) {
    const msg = (error.response?.data as { message?: string } | undefined)?.message;
    if (msg) return msg;
  }
  return fallback;
}

export function VerifyEmailPage() {
  const { t } = useTranslation();
  const { verifyEmail } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [searchParams] = useSearchParams();

  const initialEmail =
    (location.state as { email?: string } | null)?.email ?? searchParams.get('email') ?? '';
  const initialNotice = (location.state as { notice?: string } | null)?.notice ?? null;

  const [email, setEmail] = useState(initialEmail);
  const [otp, setOtp] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isResending, setIsResending] = useState(false);
  const [resendCooldown, setResendCooldown] = useState(initialEmail ? RESEND_COOLDOWN_SECONDS : 0);
  const [error, setError] = useState<string | null>(null);
  const [infoMessage, setInfoMessage] = useState<string | null>(initialNotice);
  const [otpError, setOtpError] = useState<string | undefined>(undefined);

  useEffect(() => {
    if (resendCooldown <= 0) return;
    const timer = window.setInterval(() => {
      setResendCooldown((prev) => Math.max(0, prev - 1));
    }, 1000);
    return () => window.clearInterval(timer);
  }, [resendCooldown]);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setInfoMessage(null);
    setOtpError(undefined);

    const normalizedEmail = email.trim();
    if (!normalizedEmail) {
      setError(t('authentication.emailRequired'));
      return;
    }

    if (!/^\d{6}$/.test(otp)) {
      setOtpError(t('authentication.otpInvalidLength'));
      return;
    }

    setIsSubmitting(true);
    try {
      const user = await verifyEmail({ email: normalizedEmail, otp });
      navigate(user.role === 'ADMIN' ? '/admin' : '/dashboard', { replace: true });
    } catch (err) {
      setError(getErrorMessage(err, t('errors.generic')));
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleResend = async () => {
    if (resendCooldown > 0 || isResending) return;
    const normalizedEmail = email.trim();
    if (!normalizedEmail) {
      setError(t('authentication.emailRequired'));
      return;
    }

    setError(null);
    setInfoMessage(null);
    setIsResending(true);
    try {
      const result = await authService.resendVerificationOtp({ email: normalizedEmail });
      setOtp('');
      setInfoMessage(result.message || t('authentication.verificationOtpSent'));
      setResendCooldown(RESEND_COOLDOWN_SECONDS);
    } catch (err) {
      setError(getErrorMessage(err, t('errors.generic')));
    } finally {
      setIsResending(false);
    }
  };

  return (
    <>
      <h1 className="text-2xl font-bold text-slate-900">
        {t('authentication.verifyEmailTitle')}
      </h1>
      <p className="mt-1 text-sm text-slate-600">
        {email
          ? t('authentication.verifyEmailSubtitle', { email })
          : t('authentication.verifyEmailSubtitleNoEmail')}
      </p>

      {error ? (
        <Alert variant="error" className="mt-4">
          {error}
        </Alert>
      ) : null}

      {infoMessage ? (
        <Alert variant="success" className="mt-4">
          {infoMessage}
        </Alert>
      ) : null}

      <form onSubmit={handleSubmit} className="mt-6 space-y-4" noValidate>
        {!initialEmail ? (
          <Input
            id="verify-email-input"
            type="email"
            autoComplete="email"
            label={t('authentication.email')}
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
          />
        ) : null}

        <div>
          <label className="mb-2 block text-sm font-medium text-slate-700">
            {t('authentication.enterOtpLabel')}
          </label>
          <OtpInput
            value={otp}
            onChange={(val) => {
              setOtp(val);
              if (otpError) setOtpError(undefined);
            }}
            disabled={isSubmitting}
            error={otpError}
          />
        </div>

        <Button type="submit" size="lg" fullWidth isLoading={isSubmitting}>
          {isSubmitting ? t('common.loading') : t('authentication.verifyEmailAction')}
        </Button>

        <div className="flex items-center justify-end text-sm">
          <button
            type="button"
            onClick={handleResend}
            disabled={resendCooldown > 0 || isResending}
            className="font-medium text-indigo-600 hover:text-indigo-700 disabled:cursor-not-allowed disabled:text-slate-400"
          >
            {isResending
              ? t('common.loading')
              : resendCooldown > 0
                ? t('authentication.resendOtpIn', { seconds: resendCooldown })
                : t('authentication.resendOtp')}
          </button>
        </div>
      </form>

      <p className="mt-6 text-center text-sm text-slate-600">
        <Link to="/login" className="font-medium text-indigo-600 hover:text-indigo-700">
          {t('authentication.backToLogin')}
        </Link>
      </p>
    </>
  );
}

