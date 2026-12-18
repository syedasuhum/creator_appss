import { useEffect, useRef, useState } from 'react';
import { Apple, ArrowLeft, Chrome, Eye, EyeOff, Mail, Smartphone, X } from 'lucide-react';
import type { ClipboardEvent, KeyboardEvent } from 'react';
import { Button, Field, Input, Spinner } from '@/components/ui';
import { authenticateCreator, createCreatorAccount, getCreatorAccount } from '@/lib/auth';
import { useApp } from '@/lib/AppContext';
import type { AuthMethod, AuthMode } from '@/lib/types';

const COUNTRIES = [
  { code: '+1', label: 'US' },
  { code: '+44', label: 'UK' },
  { code: '+91', label: 'IN' },
  { code: '+49', label: 'DE' },
  { code: '+33', label: 'FR' },
  { code: '+971', label: 'AE' },
  { code: '+61', label: 'AU' },
  { code: '+81', label: 'JP' },
];

type Step = 'credentials' | 'password' | 'otp' | 'signup_details' | 'forgot_request' | 'forgot_inbox';

export function AuthModal({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { signIn } = useApp();
  const [mode, setMode] = useState<AuthMode>('signin');
  const [method, setMethod] = useState<AuthMethod>('email');
  const [step, setStep] = useState<Step>('credentials');
  const [email, setEmail] = useState('');
  const [countryCode, setCountryCode] = useState('+1');
  const [phone, setPhone] = useState('');
  const [identifier, setIdentifier] = useState('');
  const [otp, setOtp] = useState(['', '', '', '', '', '']);
  const [fullName, setFullName] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [passwordVisible, setPasswordVisible] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [resendIn, setResendIn] = useState(0);
  const otpRefs = useRef<Array<HTMLInputElement | null>>([]);

  useEffect(() => {
    if (!open) return;
    setStep('credentials');
    setOtp(['', '', '', '', '', '']);
    setPassword('');
    setConfirmPassword('');
    setPasswordVisible(false);
    setError('');
    setResendIn(0);
    (async () => {
      try {
        const state = await getCreatorAccount();
        setMode(state.exists ? 'signin' : 'signup');
      } catch {
        setMode('signin');
      }
    })();
  }, [open]);

  useEffect(() => {
    if (resendIn <= 0) return;
    const timer = window.setTimeout(() => setResendIn((seconds) => seconds - 1), 1000);
    return () => window.clearTimeout(timer);
  }, [resendIn]);

  if (!open) return null;

  const currentIdentifier = method === 'email' ? email.trim() : `${countryCode}${phone.trim()}`;
  const emailValid = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim());
  const mobileValid = phone.trim().replace(/\D/g, '').length >= 7;
  const credentialsValid = method === 'email' ? emailValid : mobileValid;

  const beginAuthentication = async () => {
    setError('');
    if (!credentialsValid) {
      setError(method === 'email' ? 'Enter a valid email address to continue.' : 'Enter a valid mobile number to continue.');
      return;
    }

    if (method === 'mobile') {
      setIdentifier(currentIdentifier);
      setOtp(['', '', '', '', '', '']);
      setStep('otp');
      setResendIn(30);
      return;
    }

    setLoading(true);
    try {
      const state = await getCreatorAccount();
      const emailMatchesAccount =
        state.exists &&
        state.account?.identifier_type === 'email' &&
        state.account.identifier.toLowerCase() === currentIdentifier.toLowerCase();
      setMode(emailMatchesAccount ? 'signin' : 'signup');

      setIdentifier(currentIdentifier);
      setPassword('');
      setPasswordVisible(false);
      setStep('password');
    } catch {
      setError('Could not continue right now. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const finishEmailSignIn = async () => {
    if (!password) {
      setError('Enter your password to continue.');
      return;
    }
    setLoading(true);
    setError('');
    try {
      const valid = await authenticateCreator(identifier, password);
      if (!valid) {
        setError('The password you entered is incorrect.');
        return;
      }
      const state = await getCreatorAccount();
      signIn(state.account?.full_name ?? 'Creator');
      onClose();
    } catch {
      setError('Sign in failed. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const createEmailAccount = async () => {
    if (password.length < 8) {
      setError('Use at least 8 characters with letters, numbers, and symbols.');
      return;
    }
    setLoading(true);
    setError('');
    try {
      const nameFromEmail = identifier.split('@')[0] || 'Creator';
      await createCreatorAccount({
        identifier,
        identifier_type: 'email',
        full_name: nameFromEmail,
        password,
      });
      signIn(nameFromEmail);
      onClose();
    } catch {
      setError('Could not create your account. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const finishMobileSignIn = async () => {
    setLoading(true);
    setError('');
    try {
      const state = await getCreatorAccount();
      if (!state.exists || !state.account) {
        setError('Creator account not found.');
        return;
      }
      signIn(state.account.full_name || 'Creator');
      onClose();
    } catch {
      setError('Sign in failed. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleOtpChange = (index: number, value: string) => {
    const digit = value.replace(/\D/g, '').slice(-1);
    const next = [...otp];
    next[index] = digit;
    setOtp(next);
    setError('');
    if (digit && index < 5) otpRefs.current[index + 1]?.focus();
  };

  const handleOtpKeyDown = (index: number, event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key === 'Backspace' && !otp[index] && index > 0) otpRefs.current[index - 1]?.focus();
  };

  const handleOtpPaste = (event: ClipboardEvent<HTMLDivElement>) => {
    event.preventDefault();
    const digits = event.clipboardData.getData('text').replace(/\D/g, '').slice(0, 6);
    if (!digits) return;
    setOtp(digits.padEnd(6, '').split('').slice(0, 6));
    otpRefs.current[Math.min(digits.length, 5)]?.focus();
  };

  const verifyOtp = () => {
    if (otp.join('').length !== 6) {
      setError('Enter the 6-digit verification code.');
      return;
    }
    if (mode === 'signup') {
      setStep('signup_details');
      return;
    }
    void finishMobileSignIn();
  };

  const completeMobileSignUp = async () => {
    setError('');
    if (!fullName.trim()) {
      setError('Enter your full name.');
      return;
    }
    if (password.length < 6) {
      setError('Password must be at least 6 characters.');
      return;
    }
    if (password !== confirmPassword) {
      setError('Passwords do not match.');
      return;
    }

    setLoading(true);
    try {
      await createCreatorAccount({
        identifier,
        identifier_type: 'mobile',
        full_name: fullName.trim(),
        password,
      });
      signIn(fullName.trim());
      onClose();
    } catch {
      setError('Could not create your account. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const showError = (message: string) => setError(message);
  const goBackToCredentials = () => {
    setError('');
    setStep('credentials');
  };
  const goBackToPassword = () => {
    setError('');
    setStep('password');
  };

  const renderEmailSummary = () => (
    <div className="mt-5 flex items-center justify-between rounded-[8px] bg-[#f1f0ec] px-3.5 py-3 text-[14px] text-[#4f4f59]">
      <span className="truncate">{identifier}</span>
      <button onClick={goBackToCredentials} className="ml-3 font-semibold text-[#363641] hover:underline">
        Edit
      </button>
    </div>
  );

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-white/75 px-4 py-6 backdrop-blur-[7px]">
      <button className="absolute inset-0 cursor-default" aria-label="Close sign in dialog" onClick={onClose} />
      <div className="relative w-full max-w-[494px] overflow-y-auto rounded-[22px] border border-[#dedee3] bg-white shadow-[0_14px_35px_rgba(28,28,36,0.13)] animate-auth-card max-h-[calc(100vh-48px)]">
        <button
          onClick={onClose}
          aria-label="Close"
          className="absolute right-4 top-4 z-10 rounded-full p-1.5 text-[#a0a0aa] transition-colors hover:bg-[#f5f5f6] hover:text-[#33333d]"
        >
          <X size={17} />
        </button>

        <div className="px-10 pb-7 pt-11 sm:px-[42px] sm:pt-11">
          {step === 'credentials' && (
            <>
              <div className="flex flex-col items-center text-center">
                <div className="auth-avatar-placeholder" aria-hidden="true" />
                <h2 className="mt-6 text-[19px] font-semibold tracking-[-0.02em] text-[#363641]">Welcome to Creators.app</h2>
                <p className="mt-1 text-[14px] leading-5 text-[#6e6e78]">Please sign in or sign up below.</p>
              </div>
              <div className="mt-6">
                <div className="mb-4 flex items-center justify-between px-0.5 text-[14px] font-semibold text-[#5d5d68]">
                  <span>{method === 'email' ? 'Email' : 'Mobile Number'}</span>
                  <button
                    type="button"
                    onClick={() => {
                      setMethod(method === 'email' ? 'mobile' : 'email');
                      setError('');
                    }}
                    className="inline-flex items-center gap-1.5 text-[#5d5d68] transition-colors hover:text-[#25252e]"
                  >
                    {method === 'email' ? <Smartphone size={14} strokeWidth={2.2} /> : <Mail size={14} strokeWidth={2.2} />}
                    Use {method === 'email' ? 'Mobile Number' : 'Email'}
                  </button>
                </div>
                {method === 'email' ? (
                  <Input
                    type="email"
                    value={email}
                    onChange={(event) => {
                      setEmail(event.target.value);
                      setError('');
                    }}
                    placeholder="you@email.com"
                    autoFocus
                    className="h-[51px] rounded-[8px] border-[#e1e1e6] px-3.5 text-[14px] shadow-none placeholder:text-[#9999a3] focus:border-[#b9b9c1] focus:ring-0"
                  />
                ) : (
                  <div className="flex gap-2">
                    <select
                      value={countryCode}
                      onChange={(event) => setCountryCode(event.target.value)}
                      className="h-[51px] w-[94px] rounded-[8px] border border-[#e1e1e6] bg-white px-3 text-[14px] text-[#4c4c57] outline-none focus:border-[#b9b9c1]"
                    >
                      {COUNTRIES.map((country) => (
                        <option key={country.code} value={country.code}>
                          {country.label} {country.code}
                        </option>
                      ))}
                    </select>
                    <Input
                      type="tel"
                      value={phone}
                      onChange={(event) => {
                        setPhone(event.target.value.replace(/[^\d\s-]/g, ''));
                        setError('');
                      }}
                      placeholder="555 000 1234"
                      autoFocus
                      className="h-[51px] rounded-[8px] border-[#e1e1e6] px-3.5 text-[14px] shadow-none placeholder:text-[#9999a3] focus:border-[#b9b9c1] focus:ring-0"
                    />
                  </div>
                )}
                <Button
                  disabled={!credentialsValid || loading}
                  onClick={() => void beginAuthentication()}
                  className="mt-[21px] h-[44px] w-full rounded-[8px] bg-[#dedee2] text-[14px] font-semibold text-[#a3a3ab] shadow-none hover:bg-[#d4d4d8] disabled:bg-[#dedee2] disabled:text-[#a3a3ab]"
                >
                  {loading ? <Spinner className="border-[#b9b9be] border-t-[#88888f]" /> : method === 'mobile' ? 'Send Code' : 'Continue with Email'}
                </Button>
                <div className="mt-5 flex items-center justify-center gap-3 text-[12px] text-[#9999a2]">
                  <span className="h-px flex-1 bg-[#eeeeef]" />
                  <span>{mode === 'signin' ? 'New to Creators.app?' : 'Already have an account?'}</span>
                  <span className="h-px flex-1 bg-[#eeeeef]" />
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setMode(mode === 'signin' ? 'signup' : 'signin');
                    setError('');
                  }}
                  className="mx-auto mt-2 block text-[13px] font-semibold text-[#393943] hover:underline"
                >
                  {mode === 'signin' ? 'Sign up' : 'Sign in'}
                </button>
                {error && <p className="mt-3 text-center text-[13px] text-red-600">{error}</p>}
              </div>
            </>
          )}

          {step === 'password' && (
            <div>
              <button
                onClick={goBackToCredentials}
                className="rounded-full p-1 text-[#777781] transition-colors hover:bg-[#f5f5f6] hover:text-[#363641]"
                aria-label="Back"
              >
                <ArrowLeft size={18} />
              </button>
              {renderEmailSummary()}
              <h2 className="mt-6 text-[16px] font-semibold text-[#363641]">
                {mode === 'signup' ? 'Create a password' : 'Enter your password'}
              </h2>
              <p className="mt-1 text-[14px] text-[#74747e]">
                {mode === 'signup' ? "You're creating a new Creators.app account." : 'Welcome back! Enter your password to continue.'}
              </p>
              <div className="relative mt-5">
                <Input
                  type={passwordVisible ? 'text' : 'password'}
                  value={password}
                  onChange={(event) => {
                    setPassword(event.target.value);
                    setError('');
                  }}
                  placeholder={mode === 'signup' ? 'Create a password' : 'Enter your password'}
                  autoFocus
                  className="h-[49px] rounded-[8px] border-[#dedee4] pr-12 text-[14px] shadow-none focus:border-[#8a8a94] focus:ring-0"
                  onKeyDown={(event) => {
                    if (event.key === 'Enter') {
                      if (mode === 'signup') void createEmailAccount();
                      else void finishEmailSignIn();
                    }
                  }}
                />
                <button
                  type="button"
                  onClick={() => setPasswordVisible((visible) => !visible)}
                  aria-label={passwordVisible ? 'Hide password' : 'Show password'}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-[#777781] hover:text-[#363641]"
                >
                  {passwordVisible ? <EyeOff size={18} /> : <Eye size={18} />}
                </button>
              </div>
              {mode === 'signup' ? (
                <p className="mt-2 text-[11px] text-[#777781]">Use 8+ characters with a mix of letters, numbers &amp; symbols.</p>
              ) : (
                <div className="mt-2 flex justify-end">
                  <button
                    type="button"
                    onClick={() => {
                      setError('');
                      setStep('forgot_request');
                    }}
                    className="text-[13px] font-semibold text-[#363641] hover:underline"
                  >
                    Forgot password?
                  </button>
                </div>
              )}
              {error && <p className="mt-3 text-[13px] text-red-600">{error}</p>}
              <Button
                onClick={() => void (mode === 'signup' ? createEmailAccount() : finishEmailSignIn())}
                disabled={loading || (mode === 'signup' ? password.length < 8 : !password)}
                className="mt-5 h-[42px] w-full rounded-[8px] text-[14px] font-semibold"
              >
                {loading ? <Spinner className="border-white/40 border-t-white" /> : mode === 'signup' ? 'Create Account' : 'Log In'}
              </Button>
            </div>
          )}

          {step === 'forgot_request' && (
            <div>
              <button
                onClick={goBackToPassword}
                className="rounded-full p-1 text-[#777781] transition-colors hover:bg-[#f5f5f6] hover:text-[#363641]"
                aria-label="Back"
              >
                <ArrowLeft size={18} />
              </button>
              {renderEmailSummary()}
              <h2 className="mt-6 text-[16px] font-semibold text-[#363641]">Reset your password</h2>
              <p className="mt-1 text-[14px] text-[#74747e]">We'll send a reset link to the email above.</p>
              <Button
                onClick={() => setStep('forgot_inbox')}
                className="mt-6 h-[42px] w-full rounded-[8px] text-[14px] font-semibold"
              >
                Send Reset Link
              </Button>
            </div>
          )}

          {step === 'forgot_inbox' && (
            <div>
              <button
                onClick={goBackToPassword}
                className="rounded-full p-1 text-[#777781] transition-colors hover:bg-[#f5f5f6] hover:text-[#363641]"
                aria-label="Back"
              >
                <ArrowLeft size={18} />
              </button>
              {renderEmailSummary()}
              <h2 className="mt-6 text-[16px] font-semibold text-[#363641]">Check your inbox</h2>
              <p className="mt-1 text-[14px] leading-5 text-[#74747e]">We've sent a password reset link to {identifier}.</p>
              <p className="mt-3 rounded-lg bg-[#fff8e7] px-3 py-2 text-center text-[11px] text-[#8a6b2d]">Demo mode: reset email delivery is not connected yet.</p>
              <Button onClick={goBackToPassword} className="mt-5 h-[42px] w-full rounded-[8px] text-[14px] font-semibold">
                Back to Log In
              </Button>
              <button
                onClick={() => setStep('forgot_request')}
                className="mx-auto mt-4 block text-[13px] font-semibold text-[#363641] hover:underline"
              >
                Didn't get it? Resend link
              </button>
            </div>
          )}

          {step === 'otp' && (
            <div>
              <button
                onClick={goBackToCredentials}
                className="mb-5 inline-flex items-center gap-1 text-[13px] text-[#70707a] hover:text-[#2e2e37]"
              >
                <ArrowLeft size={14} />
                Back
              </button>
              <div className="flex flex-col items-center text-center">
                <div className="auth-avatar-placeholder h-12 w-12" />
                <h2 className="mt-4 text-[16px] font-semibold text-[#363641]">Enter verification code</h2>
                <p className="mt-1 text-[14px] leading-5 text-[#666671]">
                  Enter the 6-digit code sent to <span className="font-semibold text-[#363641]">{identifier}</span>.
                </p>
              </div>
              <p className="mt-4 rounded-lg bg-[#fff8e7] px-3 py-2 text-center text-[11px] text-[#8a6b2d]">Demo mode: any 6-digit code is accepted until email or SMS delivery is connected.</p>
              <div className="mt-5 flex justify-center gap-2" onPaste={handleOtpPaste}>
                {otp.map((digit, index) => (
                  <input
                    key={index}
                    ref={(element) => {
                      otpRefs.current[index] = element;
                    }}
                    value={digit}
                    onChange={(event) => handleOtpChange(index, event.target.value)}
                    onKeyDown={(event) => handleOtpKeyDown(index, event)}
                    inputMode="numeric"
                    autoComplete="one-time-code"
                    maxLength={1}
                    className="h-12 w-10 rounded-[8px] border border-[#dfdfe4] text-center text-[18px] font-semibold text-[#363641] outline-none focus:border-[#777781] focus:ring-1 focus:ring-[#777781] sm:w-11"
                  />
                ))}
              </div>
              {error && <p className="mt-3 text-center text-[13px] text-red-600">{error}</p>}
              <Button onClick={verifyOtp} disabled={loading} className="mt-5 h-11 w-full rounded-[8px] text-[14px]">
                {loading ? <Spinner className="border-white/40 border-t-white" /> : 'Verify'}
              </Button>
              <p className="mt-4 text-center text-[13px] text-[#777781]">
                {resendIn > 0 ? `Resend OTP in ${resendIn}s` : (
                  <button
                    className="font-semibold text-[#363641] hover:underline"
                    onClick={() => {
                      setOtp(['', '', '', '', '', '']);
                      setResendIn(30);
                    }}
                  >
                    Resend OTP
                  </button>
                )}
              </p>
            </div>
          )}

          {step === 'signup_details' && (
            <div className="space-y-3.5">
              <button onClick={() => setStep('otp')} className="inline-flex items-center gap-1 text-[13px] text-[#70707a] hover:text-[#2e2e37]">
                <ArrowLeft size={14} />
                Back
              </button>
              <h2 className="pt-2 text-[16px] font-semibold text-[#363641]">Create your account</h2>
              <Field label="Full Name">
                <Input value={fullName} onChange={(event) => setFullName(event.target.value)} placeholder="Your name" />
              </Field>
              <Field label="Password">
                <Input type="password" value={password} onChange={(event) => setPassword(event.target.value)} placeholder="At least 6 characters" />
              </Field>
              <Field label="Confirm Password">
                <Input type="password" value={confirmPassword} onChange={(event) => setConfirmPassword(event.target.value)} placeholder="Re-enter your password" />
              </Field>
              {error && <p className="text-[13px] text-red-600">{error}</p>}
              <Button className="mt-2 h-11 w-full rounded-[8px] text-[14px]" onClick={() => void completeMobileSignUp()} disabled={loading}>
                {loading ? <Spinner className="border-white/40 border-t-white" /> : 'Create Account'}
              </Button>
            </div>
          )}
        </div>

        {step === 'credentials' && (
          <div className="border-t border-[#eeeeef] px-10 py-7 sm:px-[42px]">
            <div className="space-y-2.5">
              <Button variant="secondary" className="h-[39px] w-full rounded-[8px] border-[#e3e3e7] text-[14px] font-semibold text-[#3e3e48] shadow-none hover:bg-[#fafafa]" onClick={() => showError('Google sign-in is coming soon.')}>
                <Chrome size={18} className="text-[#4285f4]" />
                Sign in with Google
              </Button>
              <Button variant="secondary" className="h-[39px] w-full rounded-[8px] border-[#e3e3e7] text-[14px] font-semibold text-[#3e3e48] shadow-none hover:bg-[#fafafa]" onClick={() => showError('Apple sign-in is coming soon.')}>
                <Apple size={18} className="fill-black text-black" />
                Sign in with Apple
              </Button>
            </div>
            {error && <p className="mt-3 text-center text-[13px] text-red-600">{error}</p>}
          </div>
        )}
      </div>
    </div>
  );
}
