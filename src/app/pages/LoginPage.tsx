import React, { useState, useRef, useEffect } from 'react';
import { Button } from '../components/Button';
import { Card } from '../components/Card';
import { Mail, Lock, ArrowLeft, Shield, Users, Calendar, Phone, Hash, CheckCircle } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { sendPasswordResetEmail } from 'firebase/auth';
import { auth } from '../../../utils/firebase/config';

interface LoginPageProps {
  onNavigate: (page: string) => void;
}

export function LoginPage({ onNavigate }: LoginPageProps) {
  const [loginMode, setLoginMode] = useState<'membercode' | 'email' | 'phone'>('membercode');
  const [memberCode, setMemberCode] = useState('');
  const [memberPassword, setMemberPassword] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [phoneNumber, setPhoneNumber] = useState('');
  const [otp, setOtp] = useState('');
  const [otpSent, setOtpSent] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [retryCount, setRetryCount] = useState(0);
  const [phoneInfo, setPhoneInfo] = useState('');
  const [resendTimer, setResendTimer] = useState(0);
  const [resetEmailSent, setResetEmailSent] = useState(false);
  const [showForgotPassword, setShowForgotPassword] = useState(false);
  const [resetEmail, setResetEmail] = useState('');
  
  const { signIn, signInWithMemberCode, signInWithPhone, verifyOtp, isAdmin } = useAuth();
  const recaptchaRef = useRef<HTMLDivElement>(null);

  // Resend timer countdown
  useEffect(() => {
    if (resendTimer > 0) {
      const timer = setTimeout(() => setResendTimer(resendTimer - 1), 1000);
      return () => clearTimeout(timer);
    }
  }, [resendTimer]);

  // Member code login handler
  const handleMemberCodeLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      const code = memberCode.trim().toUpperCase();
      const pwd = memberPassword || `DPCG@${code}`;
      console.log('🔐 Member code login for:', code);

      const result = await signInWithMemberCode(code, pwd);

      if (result.error) {
        const errorMsg = result.error.message || '';
        const errorCode = result.error.code || '';
        console.error('❌ Member code login failed:', errorCode, errorMsg);

        if (errorCode === 'auth/user-not-found' || errorCode === 'auth/invalid-credential') {
          setError(`No account found for member code "${code}". Please check your code or ask the administrator to create your account.`);
        } else if (errorCode === 'auth/too-many-requests') {
          setError('Too many login attempts. Please wait a few minutes and try again.');
        } else {
          setError(errorMsg || 'Login failed. Please try again.');
        }
        setLoading(false);
      } else {
        console.log('✅ Member code login successful, redirecting...');
        onNavigate('dashboard');
        setLoading(false);
      }
    } catch (err: any) {
      console.error('❌ Member code login exception:', err);
      setError('An unexpected error occurred. Please try again.');
      setLoading(false);
    }
  };

  const handleEmailLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      // Normalize email before sending
      const normalizedEmail = email.trim().toLowerCase();
      console.log('🔐 Login form submitted for:', normalizedEmail);
      
      const result = await signIn(normalizedEmail, password);
      
      if (result.error) {
        const errorMsg = result.error.message || '';
        const errorCode = result.error.code || '';
        console.error('❌ Login failed:', errorCode, errorMsg);
        
        // Use error code for routing since messages may change
        if (errorCode === 'auth/invalid-credential' || errorCode === 'auth/wrong-password') {
          // The AuthContext now provides context-aware messages based on the Firestore pre-check
          // It distinguishes between "genuinely wrong password" and "account not created yet"
          setError(errorMsg);
        } else if (errorCode === 'member-not-found') {
          setError(errorMsg);
        } else if (errorCode === 'account-not-created') {
          setError(errorMsg);
        } else if (errorCode === 'auth/user-not-found') {
          setError('No login account found for this email. Please contact the administrator.');
        } else if (errorCode === 'auth/too-many-requests') {
          setError('Too many failed login attempts. Please wait a few minutes before trying again.');
        } else if (errorMsg.includes('timeout') || errorMsg.includes('Connection timeout')) {
          setError('Connection timed out. Please check your internet connection and try again.');
          setRetryCount(prev => prev + 1);
        } else if (errorMsg.includes('Network error') || errorMsg.includes('fetch')) {
          setError('Network error. Please check your internet connection and try again.');
          setRetryCount(prev => prev + 1);
        } else {
          setError(errorMsg || 'An unexpected error occurred. Please try again.');
        }
        setLoading(false);
      } else {
        console.log('✅ Login successful, redirecting...');
        if (normalizedEmail === 'admin@dpcg.club') {
          onNavigate('admin');
        } else {
          onNavigate('dashboard');
        }
        setLoading(false);
      }
    } catch (err: any) {
      console.error('❌ Login exception:', err);
      setError('An unexpected error occurred. Please try again later.');
      setLoading(false);
    }
  };

  const handleSendOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    // Format phone number with +91 prefix
    let formattedPhone = phoneNumber.trim();
    if (!formattedPhone.startsWith('+')) {
      formattedPhone = `+91${formattedPhone.replace(/^0/, '')}`;
    }

    if (formattedPhone.length < 12) {
      setError('Please enter a valid 10-digit mobile number.');
      setLoading(false);
      return;
    }

    try {
      const result = await signInWithPhone(formattedPhone, 'recaptcha-container');
      
      if (result.error) {
        setError(result.error.message || 'Failed to send OTP. Please try again.');
        setLoading(false);
      } else {
        setOtpSent(true);
        setPhoneInfo(formattedPhone);
        setResendTimer(30); // 30 second cooldown
        setLoading(false);
      }
    } catch (err: any) {
      console.error('❌ Phone auth error:', err);
      setError(err.message || 'Failed to send OTP. Please check the phone number and try again.');
      setLoading(false);
    }
  };

  const handleVerifyOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      const result = await verifyOtp(otp);
      
      if (result.error) {
        setError(result.error.message || 'Invalid OTP. Please try again.');
        setLoading(false);
      } else {
        console.log('✅ Phone login successful, redirecting...');
        onNavigate('dashboard');
        setLoading(false);
      }
    } catch (err: any) {
      console.error('❌ OTP verification error:', err);
      setError('Invalid OTP. Please try again.');
      setLoading(false);
    }
  };

  const handleForgotPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      await sendPasswordResetEmail(auth, resetEmail);
      setResetEmailSent(true);
      setLoading(false);
    } catch (err: any) {
      console.error('❌ Password reset error:', err);
      setError(err.message || 'Failed to send password reset email. Please try again.');
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-900 via-blue-800 to-blue-950 relative overflow-hidden">
      {/* Decorative Elements */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        <div className="absolute -top-40 -right-40 w-80 h-80 bg-[var(--color-accent)] rounded-full opacity-10 blur-3xl"></div>
        <div className="absolute -bottom-40 -left-40 w-96 h-96 bg-blue-500 rounded-full opacity-10 blur-3xl"></div>
        <div className="absolute top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2 w-[600px] h-[600px] bg-gradient-to-r from-blue-600 to-purple-600 rounded-full opacity-5 blur-3xl"></div>
      </div>

      <div className="relative z-10 min-h-screen flex items-center justify-center py-12 px-4 sm:px-6 lg:px-8">
        <div className="w-full max-w-6xl">
          {/* Back Button */}
          <button
            onClick={() => onNavigate('home')}
            className="flex items-center space-x-2 text-blue-200 hover:text-white mb-8 transition-all duration-300 hover:translate-x-1 group"
          >
            <ArrowLeft className="w-5 h-5 group-hover:-translate-x-1 transition-transform duration-300" />
            <span>Back to Home</span>
          </button>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 lg:gap-12">
            {/* Left Side - Branding & Features */}
            <div className="flex flex-col justify-center space-y-8 text-white">
              <div className="space-y-6">
                <div className="w-32 h-32 bg-[var(--color-accent)] rounded-full flex items-center justify-center text-white font-bold text-4xl transition-transform duration-500 hover:scale-110 drop-shadow-2xl">
                  DPCG
                </div>
                <div>
                  <h1 className="text-white mb-4">Welcome Back</h1>
                  <p className="text-xl text-blue-200 max-w-md">
                    Login with your Member Code, email, or mobile number
                  </p>
                </div>
              </div>

              <div className="space-y-6">
                <div className="flex items-start space-x-4 group">
                  <div className="w-12 h-12 bg-[var(--color-accent)]/20 backdrop-blur-sm rounded-xl flex items-center justify-center flex-shrink-0 group-hover:bg-[var(--color-accent)]/30 transition-all duration-300">
                    <Calendar className="w-6 h-6 text-[var(--color-accent)]" />
                  </div>
                  <div>
                    <h4 className="mb-1">Easy Booking</h4>
                    <p className="text-sm text-blue-300">
                      Book facilities and manage your schedule effortlessly
                    </p>
                  </div>
                </div>

                <div className="flex items-start space-x-4 group">
                  <div className="w-12 h-12 bg-[var(--color-accent)]/20 backdrop-blur-sm rounded-xl flex items-center justify-center flex-shrink-0 group-hover:bg-[var(--color-accent)]/30 transition-all duration-300">
                    <Shield className="w-6 h-6 text-[var(--color-accent)]" />
                  </div>
                  <div>
                    <h4 className="mb-1">Secure Payments</h4>
                    <p className="text-sm text-blue-300">
                      Track and manage your membership fees securely
                    </p>
                  </div>
                </div>

                <div className="flex items-start space-x-4 group">
                  <div className="w-12 h-12 bg-[var(--color-accent)]/20 backdrop-blur-sm rounded-xl flex items-center justify-center flex-shrink-0 group-hover:bg-[var(--color-accent)]/30 transition-all duration-300">
                    <Users className="w-6 h-6 text-[var(--color-accent)]" />
                  </div>
                  <div>
                    <h4 className="mb-1">Member Benefits</h4>
                    <p className="text-sm text-blue-300">
                      Access exclusive facilities and community events
                    </p>
                  </div>
                </div>
              </div>

              <div className="flex items-center space-x-4 pt-8 border-t border-blue-700/50">
                <div className="flex items-center space-x-2 text-sm text-blue-300">
                  <Shield className="w-5 h-5" />
                  <span>SINCE 1931</span>
                </div>
                <div className="h-4 w-px bg-blue-700"></div>
                <div className="text-sm text-blue-300">
                  <span className="font-semibold text-[var(--color-accent)]">1200+</span> Members
                </div>
              </div>
            </div>

            {/* Right Side - Login Form */}
            <div className="flex items-center">
              <Card className="w-full backdrop-blur-lg bg-white/95 shadow-2xl border-0 transform transition-all duration-300 hover:shadow-[0_20px_60px_rgba(212,175,55,0.3)]">
                <div className="text-center mb-6">
                  <h2 className="mb-2">Member Login</h2>
                  <p className="text-[var(--color-text-secondary)]">
                    Access your member dashboard
                  </p>
                </div>

                {/* Login Mode Toggle */}
                <div className="flex mb-6 bg-gray-100 rounded-xl p-1">
                  <button
                    onClick={() => { setLoginMode('membercode'); setError(''); setOtpSent(false); }}
                    className={`flex-1 flex items-center justify-center gap-2 py-2.5 rounded-lg text-sm font-medium transition-all ${
                      loginMode === 'membercode'
                        ? 'bg-white text-[var(--color-primary)] shadow-sm'
                        : 'text-gray-500 hover:text-gray-700'
                    }`}
                  >
                    <Hash className="w-4 h-4" />
                    Member Code
                  </button>
                  <button
                    onClick={() => { setLoginMode('email'); setError(''); setOtpSent(false); }}
                    className={`flex-1 flex items-center justify-center gap-2 py-2.5 rounded-lg text-sm font-medium transition-all ${
                      loginMode === 'email'
                        ? 'bg-white text-[var(--color-primary)] shadow-sm'
                        : 'text-gray-500 hover:text-gray-700'
                    }`}
                  >
                    <Mail className="w-4 h-4" />
                    Email
                  </button>
                  <button
                    onClick={() => { setLoginMode('phone'); setError(''); setOtpSent(false); }}
                    className={`flex-1 flex items-center justify-center gap-2 py-2.5 rounded-lg text-sm font-medium transition-all ${
                      loginMode === 'phone'
                        ? 'bg-white text-[var(--color-primary)] shadow-sm'
                        : 'text-gray-500 hover:text-gray-700'
                    }`}
                  >
                    <Phone className="w-4 h-4" />
                    Mobile
                  </button>
                </div>

                {/* Error Message */}
                {error && (
                  <div className="mb-4 p-3 bg-red-50 border border-red-200 rounded-lg text-red-800 text-sm">
                    {error}
                    {(error.includes('No member found') || error.includes('No login account')) && (
                      <div className="mt-2 pt-2 border-t border-red-300">
                        <p className="text-xs text-red-600 mb-1">Are you an administrator?</p>
                        <button
                          type="button"
                          onClick={() => onNavigate('quick-setup')}
                          className="text-red-900 font-semibold hover:text-red-700 underline"
                        >
                          Go to Admin Setup
                        </button>
                      </div>
                    )}
                    {error.includes('account has not been created yet') && (
                      <div className="mt-2 pt-2 border-t border-red-300">
                        <p className="text-xs text-red-600">
                          The administrator needs to create your login account using the Bulk Account Creator in the Admin Panel.
                        </p>
                      </div>
                    )}
                    {(error.includes('not been properly created') || error.includes('Bulk Account Creator')) && !error.includes('Incorrect password') && (
                      <div className="mt-2 pt-2 border-t border-red-300">
                        <p className="text-xs text-red-600">
                          The administrator needs to run the Bulk Account Creator from Admin Panel → Account Setup to create Firebase login accounts for all members.
                        </p>
                      </div>
                    )}
                    {error.includes('Incorrect password') && (
                      <div className="mt-2 pt-2 border-t border-red-300">
                        <button
                          type="button"
                          onClick={() => { setShowForgotPassword(true); setResetEmail(email); setError(''); setResetEmailSent(false); }}
                          className="text-red-900 font-semibold hover:text-red-700 underline"
                        >
                          Reset your password via email
                        </button>
                      </div>
                    )}
                  </div>
                )}

                {/* Member Code Login Form */}
                {loginMode === 'membercode' && (
                  <form onSubmit={handleMemberCodeLogin} className="space-y-5">
                    <div>
                      <label htmlFor="membercode" className="block text-sm mb-2 font-medium">
                        Member Code
                      </label>
                      <div className="relative">
                        <Hash className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-[var(--color-text-secondary)]" />
                        <input
                          id="membercode"
                          type="text"
                          value={memberCode}
                          onChange={(e) => setMemberCode(e.target.value.toUpperCase())}
                          className="w-full pl-12 pr-4 py-3.5 border-2 border-[var(--color-border)] rounded-xl focus:outline-none focus:ring-2 focus:ring-[var(--color-primary)] focus:border-transparent text-base uppercase transition-all duration-300"
                          placeholder="e.g. O00667"
                          required
                        />
                      </div>
                    </div>

                    <div>
                      <label htmlFor="memberpassword" className="block text-sm mb-2 font-medium">
                        Password
                      </label>
                      <div className="relative">
                        <Lock className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-[var(--color-text-secondary)]" />
                        <input
                          id="memberpassword"
                          type="password"
                          value={memberPassword}
                          onChange={(e) => setMemberPassword(e.target.value)}
                          className="w-full pl-12 pr-4 py-3.5 border-2 border-[var(--color-border)] rounded-xl focus:outline-none focus:ring-2 focus:ring-[var(--color-primary)] focus:border-transparent text-base transition-all duration-300"
                          placeholder="••••••••"
                          required
                        />
                      </div>
                      <p className="text-xs text-gray-400 mt-1.5">
                        Default password: <strong>DPCG@</strong> followed by your member code
                      </p>
                    </div>

                    <div className="flex items-center justify-between text-sm">
                      <label className="flex items-center group cursor-pointer">
                        <input type="checkbox" className="mr-2 w-4 h-4 rounded border-gray-300 text-[var(--color-primary)] focus:ring-[var(--color-primary)] cursor-pointer" />
                        <span className="group-hover:text-[var(--color-primary)] transition-colors">Remember me</span>
                      </label>
                      <button
                        type="button"
                        onClick={() => { setShowForgotPassword(true); setResetEmail(email); setError(''); setResetEmailSent(false); }}
                        className="text-[var(--color-primary)] hover:text-[var(--color-accent)] transition-colors duration-300 font-medium"
                      >
                        Forgot password?
                      </button>
                    </div>

                    <Button type="submit" className="w-full shadow-lg hover:shadow-xl" size="lg" disabled={loading}>
                      {loading ? 'Signing In...' : 'Sign In'}
                    </Button>
                  </form>
                )}

                {/* Email Login Form */}
                {loginMode === 'email' && !showForgotPassword && (
                  <form onSubmit={handleEmailLogin} className="space-y-5">
                    <div>
                      <label htmlFor="email" className="block text-sm mb-2 font-medium">
                        Email Address
                      </label>
                      <div className="relative">
                        <Mail className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-[var(--color-text-secondary)]" />
                        <input
                          id="email"
                          type="email"
                          value={email}
                          onChange={(e) => setEmail(e.target.value)}
                          className="w-full pl-12 pr-4 py-3.5 border-2 border-[var(--color-border)] rounded-xl focus:outline-none focus:ring-2 focus:ring-[var(--color-primary)] focus:border-transparent text-base transition-all duration-300"
                          placeholder="member@email.com"
                          required
                        />
                      </div>
                    </div>

                    <div>
                      <label htmlFor="password" className="block text-sm mb-2 font-medium">
                        Password
                      </label>
                      <div className="relative">
                        <Lock className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-[var(--color-text-secondary)]" />
                        <input
                          id="password"
                          type="password"
                          value={password}
                          onChange={(e) => setPassword(e.target.value)}
                          className="w-full pl-12 pr-4 py-3.5 border-2 border-[var(--color-border)] rounded-xl focus:outline-none focus:ring-2 focus:ring-[var(--color-primary)] focus:border-transparent text-base transition-all duration-300"
                          placeholder="••••••••"
                          required
                        />
                      </div>
                    </div>

                    <div className="flex items-center justify-between text-sm">
                      <label className="flex items-center group cursor-pointer">
                        <input type="checkbox" className="mr-2 w-4 h-4 rounded border-gray-300 text-[var(--color-primary)] focus:ring-[var(--color-primary)] cursor-pointer" />
                        <span className="group-hover:text-[var(--color-primary)] transition-colors">Remember me</span>
                      </label>
                      <button
                        type="button"
                        onClick={() => { setShowForgotPassword(true); setResetEmail(email); setError(''); setResetEmailSent(false); }}
                        className="text-[var(--color-primary)] hover:text-[var(--color-accent)] transition-colors duration-300 font-medium"
                      >
                        Forgot password?
                      </button>
                    </div>

                    <Button type="submit" className="w-full shadow-lg hover:shadow-xl" size="lg" disabled={loading}>
                      {loading ? 'Signing In...' : 'Sign In'}
                    </Button>
                  </form>
                )}

                {/* Forgot Password Form */}
                {loginMode === 'email' && showForgotPassword && (
                  <div className="space-y-5">
                    {resetEmailSent ? (
                      <div className="text-center space-y-4">
                        <div className="w-16 h-16 bg-green-100 rounded-full flex items-center justify-center mx-auto">
                          <CheckCircle className="w-8 h-8 text-green-600" />
                        </div>
                        <div>
                          <h3 className="text-lg font-semibold mb-2">Check Your Email</h3>
                          <p className="text-sm text-[var(--color-text-secondary)]">
                            We've sent a password reset link to <strong>{resetEmail}</strong>. 
                            Please check your inbox and spam folder.
                          </p>
                        </div>
                        <Button
                          type="button"
                          variant="outline"
                          className="w-full"
                          onClick={() => { setShowForgotPassword(false); setResetEmailSent(false); }}
                        >
                          Back to Login
                        </Button>
                      </div>
                    ) : (
                      <form onSubmit={handleForgotPassword} className="space-y-5">
                        <div className="text-center mb-2">
                          <h3 className="text-lg font-semibold mb-1">Reset Password</h3>
                          <p className="text-sm text-[var(--color-text-secondary)]">
                            Enter your email and we'll send you a reset link
                          </p>
                        </div>
                        <div>
                          <label htmlFor="reset-email" className="block text-sm mb-2 font-medium">
                            Email Address
                          </label>
                          <div className="relative">
                            <Mail className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-[var(--color-text-secondary)]" />
                            <input
                              id="reset-email"
                              type="email"
                              value={resetEmail}
                              onChange={(e) => setResetEmail(e.target.value)}
                              className="w-full pl-12 pr-4 py-3.5 border-2 border-[var(--color-border)] rounded-xl focus:outline-none focus:ring-2 focus:ring-[var(--color-primary)] focus:border-transparent text-base transition-all duration-300"
                              placeholder="member@email.com"
                              required
                              autoFocus
                            />
                          </div>
                        </div>
                        <Button type="submit" className="w-full shadow-lg hover:shadow-xl" size="lg" disabled={loading}>
                          {loading ? 'Sending...' : 'Send Reset Link'}
                        </Button>
                        <button
                          type="button"
                          onClick={() => { setShowForgotPassword(false); setError(''); }}
                          className="w-full text-center text-sm text-[var(--color-primary)] hover:text-[var(--color-accent)] font-medium"
                        >
                          Back to Login
                        </button>
                      </form>
                    )}
                  </div>
                )}

                {/* Phone Login Form */}
                {loginMode === 'phone' && !otpSent && (
                  <form onSubmit={handleSendOtp} className="space-y-5">
                    <div>
                      <label htmlFor="phone" className="block text-sm mb-2 font-medium">
                        Mobile Number
                      </label>
                      <div className="relative">
                        <div className="absolute left-4 top-1/2 -translate-y-1/2 flex items-center gap-1 text-gray-500 text-sm font-medium">
                          <span>+91</span>
                        </div>
                        <input
                          id="phone"
                          type="tel"
                          value={phoneNumber}
                          onChange={(e) => setPhoneNumber(e.target.value.replace(/\D/g, '').slice(0, 10))}
                          className="w-full pl-16 pr-4 py-3.5 border-2 border-[var(--color-border)] rounded-xl focus:outline-none focus:ring-2 focus:ring-[var(--color-primary)] focus:border-transparent text-base transition-all duration-300"
                          placeholder="9876543210"
                          required
                          maxLength={10}
                        />
                      </div>
                      <p className="text-xs text-gray-500 mt-1.5">
                        Enter your 10-digit mobile number registered with DPCG
                      </p>
                    </div>

                    {/* reCAPTCHA container */}
                    <div id="recaptcha-container"></div>

                    <Button type="submit" className="w-full shadow-lg hover:shadow-xl" size="lg" disabled={loading}>
                      {loading ? 'Sending OTP...' : 'Send OTP'}
                    </Button>

                    <div className="p-3 bg-blue-50 border border-blue-200 rounded-lg text-sm text-blue-800">
                      <strong>How it works:</strong> We'll send a 6-digit OTP to your mobile number.
                      No password needed. Your account is linked to your registered mobile number.
                    </div>
                  </form>
                )}

                {/* OTP Verification Form */}
                {loginMode === 'phone' && otpSent && (
                  <form onSubmit={handleVerifyOtp} className="space-y-5">
                    <div className="p-3 bg-green-50 border border-green-200 rounded-lg text-sm text-green-800 text-center">
                      OTP sent to <strong>{phoneInfo}</strong>
                    </div>

                    <div>
                      <label htmlFor="otp" className="block text-sm mb-2 font-medium">
                        Enter 6-Digit OTP
                      </label>
                      <div className="relative">
                        <Hash className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-[var(--color-text-secondary)]" />
                        <input
                          id="otp"
                          type="text"
                          value={otp}
                          onChange={(e) => setOtp(e.target.value.replace(/\D/g, '').slice(0, 6))}
                          className="w-full pl-12 pr-4 py-3.5 border-2 border-[var(--color-border)] rounded-xl focus:outline-none focus:ring-2 focus:ring-[var(--color-primary)] focus:border-transparent text-base text-center tracking-[0.5em] font-mono transition-all duration-300"
                          placeholder="• • • • • •"
                          required
                          maxLength={6}
                          autoFocus
                        />
                      </div>
                    </div>

                    <Button type="submit" className="w-full shadow-lg hover:shadow-xl" size="lg" disabled={loading || otp.length < 6}>
                      {loading ? 'Verifying...' : 'Verify & Sign In'}
                    </Button>

                    <div className="flex items-center justify-between text-sm">
                      <button
                        type="button"
                        onClick={() => { setOtpSent(false); setOtp(''); setError(''); setResendTimer(0); }}
                        className="text-[var(--color-primary)] hover:text-[var(--color-accent)] font-medium"
                      >
                        Change Number
                      </button>
                      <button
                        type="button"
                        disabled={resendTimer > 0}
                        onClick={async () => {
                          setOtp('');
                          setError('');
                          setOtpSent(false);
                          setResendTimer(0);
                          // Re-send OTP with a small delay to let state reset
                          setLoading(true);
                          let formattedPhone = phoneNumber.trim();
                          if (!formattedPhone.startsWith('+')) {
                            formattedPhone = `+91${formattedPhone.replace(/^0/, '')}`;
                          }
                          try {
                            const result = await signInWithPhone(formattedPhone, 'recaptcha-container');
                            if (result.error) {
                              setError(result.error.message || 'Failed to resend OTP.');
                            } else {
                              setOtpSent(true);
                              setPhoneInfo(formattedPhone);
                              setResendTimer(30);
                            }
                          } catch (err: any) {
                            setError(err.message || 'Failed to resend OTP.');
                          }
                          setLoading(false);
                        }}
                        className={`font-medium ${resendTimer > 0 ? 'text-gray-400 cursor-not-allowed' : 'text-[var(--color-primary)] hover:text-[var(--color-accent)]'}`}
                      >
                        {resendTimer > 0 ? `Resend in ${resendTimer}s` : 'Resend OTP'}
                      </button>
                    </div>
                  </form>
                )}

                {/* Contact Support */}
                <div className="mt-6 text-center text-sm text-[var(--color-text-secondary)]">
                  Need help?{' '}
                  <button 
                    onClick={() => onNavigate('contact')}
                    className="text-[var(--color-primary)] hover:text-[var(--color-accent)] transition-colors font-medium"
                  >
                    Contact Support
                  </button>
                </div>
              </Card>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}