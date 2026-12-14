import React, { useState } from 'react';
import { useAppState } from '../context/AppContext';
import { btn, ErrorBanner, Field, inputClass, Logo, Segmented } from './ui';

/** Turn Firebase / wrapped errors into a sentence a person can act on. */
function friendlyAuthError(raw: string, zh: boolean): string {
  let text = raw;
  try {
    const parsed = JSON.parse(raw);
    if (parsed && typeof parsed.error === 'string') text = parsed.error;
  } catch (_) {}
  const code = (text.match(/auth\/[a-z-]+/) || [''])[0];
  const msg: Record<string, [string, string]> = {
    'auth/invalid-credential': ['That email or password is incorrect.', '電子郵件或密碼不正確。'],
    'auth/wrong-password': ['That email or password is incorrect.', '電子郵件或密碼不正確。'],
    'auth/user-not-found': ['No account uses that email. Create one below.', '此電子郵件尚未註冊，請先建立帳號。'],
    'auth/invalid-email': ['That email address doesn’t look right.', '電子郵件格式不正確。'],
    'auth/email-already-in-use': ['An account already uses that email. Sign in instead.', '此電子郵件已註冊，請直接登入。'],
    'auth/weak-password': ['Use a password with at least 6 characters.', '密碼至少需要 6 個字元。'],
    'auth/too-many-requests': ['Too many attempts. Wait a minute and try again.', '嘗試次數過多，請稍後再試。'],
    'auth/network-request-failed': ['No connection. Check your internet and try again.', '網路連線失敗，請檢查網路後再試。'],
    'auth/popup-closed-by-user': ['The Google window was closed before signing in.', 'Google 登入視窗在完成前被關閉。'],
    'auth/popup-blocked': ['Your browser blocked the Google window. Allow pop-ups for this site and try again.', '瀏覽器封鎖了 Google 登入視窗，請允許此網站的彈出視窗後再試。'],
    'auth/unauthorized-domain': ['Google sign-in isn’t enabled for this web address yet.', '此網址尚未啟用 Google 登入。'],
  };
  if (msg[code]) return zh ? msg[code][1] : msg[code][0];
  if (/profile record not found/i.test(text)) return zh ? '找不到此帳號的資料，請重新註冊。' : 'This account has no profile yet. Please create an account.';
  return zh ? '登入失敗，請再試一次。' : 'Sign-in didn’t work. Please try again.';
}

export default function LoginScreen() {
  const { login, register, loginWithGoogle, authError, clearAuthError, languagePreference, setLanguagePreference, tx } = useAppState();
  const zh = languagePreference === 'zh-TW';
  const [isRegister, setIsRegister] = useState(false);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const shownError = error || (authError ? friendlyAuthError(authError, zh) : null);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    clearAuthError();
    if (!email || !password) return setError(tx('Enter your email and password.', '請輸入電子郵件與密碼。'));
    if (isRegister && !name.trim()) return setError(tx('Enter your name.', '請輸入您的名字。'));
    setBusy(true);
    try {
      if (isRegister) await register(name.trim(), email.trim(), password);
      else await login(email.trim(), password);
    } catch (err: any) {
      setError(friendlyAuthError(err?.message || '', zh));
    } finally {
      setBusy(false);
    }
  };

  const google = async () => {
    setError(null);
    clearAuthError();
    setBusy(true);
    try {
      await loginWithGoogle();
    } catch (err: any) {
      setError(friendlyAuthError(err?.message || '', zh));
    } finally {
      setBusy(false);
    }
  };

  const switchMode = () => {
    setIsRegister(!isRegister);
    setError(null);
    clearAuthError();
    setPassword('');
  };

  return (
    <div className="min-h-screen flex flex-col items-center justify-center px-5 py-10">
      <div className="w-full max-w-[420px] flex flex-col gap-6">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <Logo size={40} />
            <span className="font-display text-2xl font-extrabold">DriveCare</span>
          </div>
          <Segmented
            label={tx('Language', '語言')}
            value={languagePreference}
            onChange={setLanguagePreference}
            options={[
              { value: 'en', label: 'EN' },
              { value: 'zh-TW', label: '中文' },
            ]}
          />
        </div>

        <section className="bg-white rounded-3xl p-6 sm:p-8 shadow-[0_1px_2px_rgba(0,0,0,.05)] flex flex-col gap-5">
          <div>
            <h1 className="font-display text-[28px] font-extrabold tracking-tight">{isRegister ? tx('Create your account', '建立帳號') : tx('Welcome back', '歡迎回來')}</h1>
            <p className="text-gray-600 mt-1">
              {isRegister ? tx('Keep every car’s services and reminders in one place.', '把每輛車的保養與提醒集中管理。') : tx('Sign in to see your garage.', '登入以查看您的車庫。')}
            </p>
          </div>

          {shownError && <ErrorBanner>{shownError}</ErrorBanner>}

          <button type="button" onClick={google} disabled={busy} className={`${btn.secondary} w-full h-12`}>
            <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24">
              <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" />
              <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" />
              <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" />
              <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" />
            </svg>
            {tx('Continue with Google', '使用 Google 繼續')}
          </button>

          <div className="flex items-center gap-3 text-xs font-semibold uppercase tracking-[0.1em] text-gray-500">
            <span className="flex-1 h-px bg-gray-200" />
            {tx('or with email', '或使用電子郵件')}
            <span className="flex-1 h-px bg-gray-200" />
          </div>

          <form onSubmit={submit} className="flex flex-col gap-4">
            {isRegister && (
              <Field label={tx('Your name', '您的名字')}>
                {(id) => <input id={id} autoComplete="name" value={name} onChange={(e) => setName(e.target.value)} className={inputClass} />}
              </Field>
            )}
            <Field label={tx('Email', '電子郵件')}>
              {(id) => <input id={id} type="email" autoComplete="email" inputMode="email" value={email} onChange={(e) => setEmail(e.target.value)} className={inputClass} />}
            </Field>
            <Field label={tx('Password', '密碼')} hint={isRegister ? tx('At least 6 characters', '至少 6 個字元') : undefined}>
              {(id) => (
                <input
                  id={id}
                  type="password"
                  autoComplete={isRegister ? 'new-password' : 'current-password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className={inputClass}
                />
              )}
            </Field>
            <button type="submit" disabled={busy} className={`${btn.primary} w-full h-12 text-[15px]`}>
              {busy ? tx('Please wait…', '請稍候…') : isRegister ? tx('Create account', '建立帳號') : tx('Sign in', '登入')}
            </button>
          </form>
        </section>

        <p className="text-center text-gray-600">
          {isRegister ? tx('Already have an account?', '已經有帳號了？') : tx('New to DriveCare?', '第一次使用 DriveCare？')}{' '}
          <button onClick={switchMode} className="font-bold text-brand hover:underline cursor-pointer">
            {isRegister ? tx('Sign in', '登入') : tx('Create an account', '建立帳號')}
          </button>
        </p>
      </div>
    </div>
  );
}
