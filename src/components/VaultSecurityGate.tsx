import { useEffect, useState, type FormEvent } from 'react';
import {
  AlertTriangle,
  Eye,
  EyeOff,
  HelpCircle,
  KeyRound,
  Lock,
  ShieldAlert,
  ShieldCheck,
  Skull,
  Unlock,
} from 'lucide-react';
import type { UserRole } from '../types/vault';

type KeyId = 'admin' | 'accountant' | 'staff';

interface VaultKeySpec {
  id: KeyId;
  title: string;
  subtitle: string;
  email: string;
  password: string;
  mapsToRole: UserRole;
}

const VAULT_KEYS: VaultKeySpec[] = [
  {
    id: 'admin',
    title: 'Admin Key',
    subtitle: 'Principal / Full Access',
    email: 'admin@school.com',
    password: 'vault123',
    mapsToRole: 'admin',
  },
  {
    id: 'accountant',
    title: 'Accountant Key',
    subtitle: 'Chief Accountant / Full Access',
    email: 'accountant@school.com',
    password: 'vault123',
    mapsToRole: 'admin',
  },
  {
    id: 'staff',
    title: 'Staff Key',
    subtitle: 'View & Upload Only',
    email: 'staff@school.com',
    password: 'staff123',
    mapsToRole: 'staff',
  },
];

type GateMode = 'normal' | 'warning' | 'haunted' | 'unlocking';

interface VaultSecurityGateProps {
  onUnlock: (role: UserRole, keyTitle: string) => void;
}

export function VaultSecurityGate({ onUnlock }: VaultSecurityGateProps) {
  const [selectedKeyId, setSelectedKeyId] = useState<KeyId | null>(null);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showHelper, setShowHelper] = useState(false);

  const [failedAttempts, setFailedAttempts] = useState(0);
  const [mode, setMode] = useState<GateMode>('normal');
  const [isShaking, setIsShaking] = useState(false);
  const [showRedFlash, setShowRedFlash] = useState(false);
  const [lockoutSeconds, setLockoutSeconds] = useState(60);
  const [awaitingRetry, setAwaitingRetry] = useState(false);

  const selectedKey = VAULT_KEYS.find((k) => k.id === selectedKeyId) ?? null;

  // 60-second live countdown during Haunted Lockout Mode
  useEffect(() => {
    if (mode !== 'haunted') return;
    if (lockoutSeconds <= 0) {
      setFailedAttempts(0);
      setMode('normal');
      setLockoutSeconds(60);
      setAwaitingRetry(false);
      setPassword('');
      return;
    }
    const timer = window.setTimeout(() => {
      setLockoutSeconds((prev) => Math.max(0, prev - 1));
    }, 1000);
    return () => window.clearTimeout(timer);
  }, [mode, lockoutSeconds]);

  const handleSelectKey = (keySpec: VaultKeySpec) => {
    if (mode === 'haunted' || mode === 'unlocking') return;
    setSelectedKeyId(keySpec.id);
    setEmail('');
    setPassword('');
    setAwaitingRetry(false);
  };

  const triggerShakeAndFlash = () => {
    setIsShaking(false);
    setShowRedFlash(false);
    requestAnimationFrame(() => {
      setIsShaking(true);
      setShowRedFlash(true);
      window.setTimeout(() => setIsShaking(false), 620);
      window.setTimeout(() => setShowRedFlash(false), 580);
    });
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!selectedKey || mode === 'haunted' || mode === 'unlocking') return;

    const normalizedEmail = email.trim().toLowerCase();
    const isValid =
      normalizedEmail === selectedKey.email.toLowerCase() &&
      password === selectedKey.password;

    if (isValid) {
      setMode('unlocking');
      window.setTimeout(() => {
        onUnlock(selectedKey.mapsToRole, selectedKey.title);
      }, 760);
      return;
    }

    // Wrong credentials!
    const nextAttempts = failedAttempts + 1;
    setFailedAttempts(nextAttempts);
    triggerShakeAndFlash();

    if (nextAttempts === 1) {
      setMode('warning');
      setAwaitingRetry(true);
    } else {
      setMode('haunted');
      setLockoutSeconds(60);
      setAwaitingRetry(false);
    }
  };

  const handleTryAgain = () => {
    setAwaitingRetry(false);
    setPassword('');
  };

  const formattedTimer = `00:${String(lockoutSeconds).padStart(2, '0')}`;
  const isDarkGate = mode === 'warning' || mode === 'haunted';
  const isHaunted = mode === 'haunted';
  const isUnlocking = mode === 'unlocking';

  const bgStyle = isHaunted
    ? {
        background:
          'radial-gradient(circle at 50% 35%, #190509 0%, #090306 50%, #05070A 100%)',
      }
    : mode === 'warning'
      ? {
          background:
            'radial-gradient(circle at 50% 32%, #001830 0%, #0B1120 62%, #070B14 100%)',
        }
      : {
          background:
            'radial-gradient(circle at 50% 25%, #F4F8FC 0%, #EAF0F6 60%, #DFE9F3 100%)',
        };

  return (
    <div
      className="relative flex min-h-screen w-full flex-col items-center justify-center overflow-hidden px-4 py-10 transition-colors duration-700"
      style={bgStyle}
    >
      {/* Red flash overlay on wrong attempt */}
      {showRedFlash && (
        <div
          aria-hidden="true"
          className="animate-red-flash pointer-events-none fixed inset-0 z-40 bg-red-600/45"
        />
      )}

      {/* Haunted pulsing crimson vignette around viewport edges */}
      {isHaunted && (
        <div
          aria-hidden="true"
          className="animate-vignette-pulse pointer-events-none fixed inset-0 z-10"
          style={{
            boxShadow:
              'inset 0 0 120px 36px rgba(220, 38, 38, 0.45), inset 0 0 220px 70px rgba(0, 0, 0, 0.85)',
          }}
        />
      )}

      {/* Main Content */}
      <div className="relative z-20 flex w-full max-w-2xl flex-col items-center">
        {/* Title */}
        <div className="mb-6 text-center">
          <div
            className={`inline-flex items-center gap-2 rounded-full px-4 py-1.5 text-[12px] font-semibold tracking-wide transition-colors duration-500 ${
              isDarkGate
                ? 'border border-red-500/35 bg-red-950/50 text-red-300'
                : 'border border-[#D6E4F0] bg-[#F4F8FC] text-[#003262]'
            }`}
            style={
              isDarkGate
                ? undefined
                : {
                    boxShadow:
                      '-4px -4px 10px #FFFFFF, 4px 4px 10px rgba(0, 50, 98, 0.12)',
                  }
            }
          >
            {isHaunted ? (
              <Skull className="h-3.5 w-3.5" aria-hidden="true" />
            ) : mode === 'warning' ? (
              <ShieldAlert className="h-3.5 w-3.5" aria-hidden="true" />
            ) : (
              <ShieldCheck className="h-3.5 w-3.5 text-[#007FFF]" aria-hidden="true" />
            )}
            <span>
              {isHaunted
                ? 'Security Lockout Active'
                : mode === 'warning'
                  ? 'Unauthorized Attempt Detected'
                  : 'Private School Document Vault'}
            </span>
          </div>

          <h1
            className={`mt-4 text-[26px] font-bold tracking-tight transition-colors duration-500 sm:text-[32px] ${
              isDarkGate ? 'text-white' : 'text-[#003262]'
            }`}
          >
            {isHaunted
              ? 'Vault Locked Down'
              : mode === 'warning'
                ? 'Access Denied'
                : isUnlocking
                  ? 'Unlocking Vault...'
                  : 'Select Your Vault Key'}
          </h1>
          <p
            className={`mt-1.5 text-[13px] transition-colors duration-500 ${
              isDarkGate ? 'text-slate-300' : 'text-[#4A6582]'
            }`}
          >
            {isHaunted
              ? 'Too many failed authentication attempts. Wait for the security timer.'
              : mode === 'warning'
                ? 'Attempt 1 of 2 failed. One more wrong attempt triggers a 60-second lockout.'
                : 'Choose a tactile security key below to unlock encrypted school records.'}
          </p>
        </div>

        {/* Centerpiece 3D Padlock (Tala) */}
        <div className="relative mb-6 flex items-center justify-center">
          {/* Ambient Glow / Haunted Fog Aura behind Padlock */}
          {isHaunted ? (
            <div
              aria-hidden="true"
              className="animate-haunted-fog pointer-events-none absolute h-56 w-56 rounded-full"
              style={{
                background:
                  'radial-gradient(circle, rgba(220,38,38,0.48) 0%, rgba(127,29,29,0.22) 45%, transparent 72%)',
              }}
            />
          ) : isUnlocking ? (
            <div
              aria-hidden="true"
              className="pointer-events-none absolute h-52 w-52 rounded-full opacity-90 transition-opacity duration-500"
              style={{
                background:
                  'radial-gradient(circle, rgba(0,127,255,0.42) 0%, rgba(0,127,255,0.12) 48%, transparent 72%)',
              }}
            />
          ) : mode === 'warning' ? (
            <div
              aria-hidden="true"
              className="animate-glow-pulse pointer-events-none absolute h-48 w-48 rounded-full"
              style={{
                background:
                  'radial-gradient(circle, rgba(239,68,68,0.34) 0%, rgba(239,68,68,0.08) 52%, transparent 72%)',
              }}
            />
          ) : (
            <div
              aria-hidden="true"
              className="animate-glow-pulse pointer-events-none absolute h-44 w-44 rounded-full"
              style={{
                background:
                  'radial-gradient(circle, rgba(0,127,255,0.2) 0%, transparent 70%)',
              }}
            />
          )}

          {/* Tactile Pedestal Circle */}
          <div
            className={`relative flex h-40 w-40 items-center justify-center rounded-full transition-all duration-500 ${
              isShaking ? 'animate-lock-shake' : ''
            } ${isHaunted ? 'animate-haunted-flicker' : ''}`}
            style={{
              backgroundColor: isDarkGate ? '#0D1524' : '#EAF0F6',
              boxShadow: isHaunted
                ? '-8px -8px 22px rgba(220,38,38,0.14), 10px 10px 28px rgba(0,0,0,0.92), inset 2px 2px 6px rgba(239,68,68,0.18)'
                : mode === 'warning'
                  ? '-8px -8px 20px rgba(30,58,138,0.24), 10px 10px 26px rgba(0,0,0,0.72), inset 2px 2px 5px rgba(239,68,68,0.16)'
                  : '-10px -10px 22px #FFFFFF, 10px 10px 24px rgba(0,50,98,0.16)',
              border: isDarkGate
                ? '1px solid rgba(239,68,68,0.35)'
                : '1px solid rgba(214,228,240,0.75)',
            }}
          >
            <svg
              viewBox="0 0 120 132"
              className="h-28 w-28"
              role="img"
              aria-label={isUnlocking ? 'Unlocked vault padlock' : 'Locked vault padlock'}
            >
              <defs>
                <linearGradient id="shackleGrad" x1="0%" y1="0%" x2="100%" y2="100%">
                  <stop offset="0%" stopColor={isDarkGate ? '#FCA5A5' : '#DCE8F5'} />
                  <stop offset="50%" stopColor={isDarkGate ? '#991B1B' : '#8FAAC7'} />
                  <stop offset="100%" stopColor={isDarkGate ? '#450A0A' : '#003262'} />
                </linearGradient>
                <linearGradient id="lockBodyGrad" x1="0%" y1="0%" x2="100%" y2="100%">
                  <stop offset="0%" stopColor={isHaunted ? '#3B0A10' : mode === 'warning' ? '#2A1220' : '#0B4680'} />
                  <stop offset="55%" stopColor={isHaunted ? '#1A0407' : mode === 'warning' ? '#0E1C36' : '#003262'} />
                  <stop offset="100%" stopColor={isHaunted ? '#0B0204' : '#001F3F'} />
                </linearGradient>
                <radialGradient id="keyholeGlow" cx="50%" cy="45%" r="55%">
                  <stop
                    offset="0%"
                    stopColor={
                      isDarkGate ? '#FF4D4F' : '#40A9FF'
                    }
                  />
                  <stop
                    offset="100%"
                    stopColor={isDarkGate ? '#991B1B' : '#007FFF'}
                  />
                </radialGradient>
              </defs>

              {/* Shackle */}
              <g className={`lock-shackle ${isUnlocking ? 'lock-shackle-open' : ''}`}>
                <path
                  d="M35 60 V40 C35 23 46 14 60 14 C74 14 85 23 85 40 V60"
                  fill="none"
                  stroke="url(#shackleGrad)"
                  strokeWidth="12"
                  strokeLinecap="round"
                />
                <path
                  d="M35 58 V40 C35 24 46 16 60 16 C74 16 85 24 85 40 V58"
                  fill="none"
                  stroke={isDarkGate ? 'rgba(255,140,140,0.28)' : 'rgba(255,255,255,0.45)'}
                  strokeWidth="2.5"
                  strokeLinecap="round"
                />
              </g>

              {/* Padlock Body */}
              <rect
                x="18"
                y="54"
                width="84"
                height="66"
                rx="18"
                fill="url(#lockBodyGrad)"
                stroke={isDarkGate ? 'rgba(239,68,68,0.55)' : 'rgba(0,127,255,0.45)'}
                strokeWidth="2"
              />
              {/* Top specular highlight */}
              <path
                d="M34 62 H86"
                stroke="rgba(255,255,255,0.22)"
                strokeWidth="3"
                strokeLinecap="round"
              />

              {/* Keyhole Socket */}
              <circle
                cx="60"
                cy="84"
                r="16"
                fill={isDarkGate ? 'rgba(0,0,0,0.55)' : 'rgba(0,25,52,0.55)'}
                stroke={isDarkGate ? 'rgba(239,68,68,0.5)' : 'rgba(0,127,255,0.65)'}
                strokeWidth="1.5"
              />
              <circle cx="60" cy="82" r="6.5" fill="url(#keyholeGlow)" />
              <path d="M56.5 85 L54.5 96 H65.5 L63.5 85 Z" fill="url(#keyholeGlow)" />
            </svg>
          </div>
        </div>

        {/* Warning Banner (Attempt 1) */}
        {mode === 'warning' && (
          <div
            role="alert"
            className="animate-cascade-in mb-6 flex w-full max-w-lg flex-col items-center gap-3 rounded-2xl border border-red-500/45 bg-red-950/65 px-5 py-4 text-center shadow-lg backdrop-blur-sm"
          >
            <div className="flex items-center gap-2 text-[14px] font-semibold text-red-200 sm:text-[15px]">
              <AlertTriangle className="h-5 w-5 shrink-0 text-red-400" aria-hidden="true" />
              <span>Came here to hack? You don&apos;t have what it takes.</span>
            </div>
            {awaitingRetry && (
              <button
                type="button"
                onClick={handleTryAgain}
                className="inline-flex h-9 items-center rounded-full border border-red-400/50 bg-red-600 px-5 text-[12px] font-semibold text-white shadow-md transition-transform hover:scale-[1.02] hover:bg-red-500 active:scale-[0.98]"
              >
                Try Again
              </button>
            )}
          </div>
        )}

        {/* Haunted Lockout Banner + 60s Timer (Attempt 2) */}
        {isHaunted && (
          <div
            role="alert"
            className="animate-cascade-in mb-6 flex w-full max-w-lg flex-col items-center gap-3 rounded-2xl border border-red-600/60 bg-black/80 px-6 py-5 text-center shadow-[0_0_40px_rgba(220,38,38,0.28)]"
          >
            <div className="flex items-center justify-center gap-2 text-[14px] font-bold text-red-300 sm:text-[15px]">
              <Skull className="h-5 w-5 shrink-0 text-red-500" aria-hidden="true" />
              <span>Came here to hack? You don&apos;t have what it takes. Vault Locked.</span>
            </div>
            <div className="mt-1 flex flex-col items-center">
              <span className="text-[11px] font-medium uppercase tracking-widest text-red-400/80">
                Security Cooldown
              </span>
              <div
                aria-live="polite"
                className="mt-1 font-mono text-[40px] font-bold leading-none tracking-wider text-red-400 tabular-nums drop-shadow-[0_0_16px_rgba(239,68,68,0.55)]"
              >
                {formattedTimer}
              </div>
              <div className="mt-3 h-2 w-60 overflow-hidden rounded-full bg-red-950/90 border border-red-900/80">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-red-700 to-red-400 transition-all duration-1000 ease-linear"
                  style={{ width: `${(lockoutSeconds / 60) * 100}%` }}
                />
              </div>
            </div>
          </div>
        )}

        {/* 3 Clickable Tactile Keys */}
        <div
          className={`grid w-full grid-cols-1 gap-4 sm:grid-cols-3 ${
            isHaunted ? 'opacity-45 pointer-events-none select-none' : ''
          }`}
        >
          {VAULT_KEYS.map((keySpec) => {
            const isSelected = selectedKeyId === keySpec.id;
            return (
              <button
                key={keySpec.id}
                type="button"
                disabled={isHaunted || isUnlocking}
                onClick={() => handleSelectKey(keySpec)}
                className={`group relative flex flex-col items-center rounded-2xl p-4 text-center transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#007FFF] ${
                  isSelected ? '-translate-y-1.5 scale-[1.02]' : 'hover:-translate-y-1'
                }`}
                style={{
                  backgroundColor: isDarkGate
                    ? isSelected
                      ? '#13233D'
                      : '#0F182B'
                    : isSelected
                      ? '#F4F8FC'
                      : '#EAF0F6',
                  boxShadow: isDarkGate
                    ? isSelected
                      ? '0 0 0 2px #007FFF, 0 12px 24px rgba(0, 127, 255, 0.28)'
                      : '-4px -4px 12px rgba(255,255,255,0.04), 6px 6px 16px rgba(0,0,0,0.62)'
                    : isSelected
                      ? '-6px -6px 16px #FFFFFF, 6px 8px 20px rgba(0, 127, 255, 0.26), 0 0 0 2px #007FFF'
                      : '-6px -6px 14px #FFFFFF, 6px 6px 14px rgba(0, 50, 98, 0.14)',
                  border: isSelected
                    ? '1px solid #007FFF'
                    : isDarkGate
                      ? '1px solid rgba(255,255,255,0.09)'
                      : '1px solid rgba(214,228,240,0.7)',
                }}
              >
                <div
                  className={`flex h-12 w-12 items-center justify-center rounded-full transition-colors ${
                    isSelected
                      ? 'bg-[#007FFF] text-white shadow-[0_6px_16px_rgba(0,127,255,0.42)]'
                      : isDarkGate
                        ? 'bg-slate-800 text-slate-300 group-hover:bg-slate-700'
                        : 'bg-[#F4F8FC] text-[#003262] group-hover:text-[#007FFF]'
                  }`}
                  style={
                    isSelected || isDarkGate
                      ? undefined
                      : {
                          boxShadow:
                            'inset 2px 2px 5px rgba(0,50,98,0.12), inset -2px -2px 5px #FFFFFF',
                        }
                  }
                >
                  <KeyRound className="h-5 w-5" strokeWidth={2} />
                </div>
                <div
                  className={`mt-3 text-[14px] font-semibold ${
                    isDarkGate ? 'text-white' : 'text-[#003262]'
                  }`}
                >
                  {keySpec.title}
                </div>
                <div
                  className={`mt-0.5 text-[11px] ${
                    isDarkGate ? 'text-slate-400' : 'text-[#4A6582]'
                  }`}
                >
                  {keySpec.subtitle}
                </div>
              </button>
            );
          })}
        </div>

        {/* Attached Email & Password Input Tray for Active Key */}
        {selectedKey && !isHaunted && !awaitingRetry && (
          <form
            onSubmit={handleSubmit}
            className="animate-cascade-in mt-5 w-full max-w-lg rounded-2xl p-5 sm:p-6"
            style={{
              backgroundColor: isDarkGate ? '#0F182B' : '#F4F8FC',
              boxShadow: isDarkGate
                ? '0 18px 36px rgba(0,0,0,0.6), 0 0 0 1px rgba(239,68,68,0.35)'
                : '-8px -8px 18px #FFFFFF, 8px 10px 22px rgba(0,50,98,0.15)',
              border: isDarkGate
                ? '1px solid rgba(239,68,68,0.3)'
                : '1px solid rgba(214,228,240,0.8)',
            }}
          >
            <div className="mb-4 flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <span className="inline-flex h-7 w-7 items-center justify-center rounded-full bg-[#007FFF]/12 text-[#007FFF]">
                  <Lock className="h-3.5 w-3.5" />
                </span>
                <span
                  className={`text-[13px] font-semibold ${
                    isDarkGate ? 'text-white' : 'text-[#003262]'
                  }`}
                >
                  Insert Credentials — {selectedKey.title}
                </span>
              </div>

              <button
                type="button"
                onClick={() => setShowHelper((prev) => !prev)}
                className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-medium transition-colors ${
                  isDarkGate
                    ? 'text-slate-300 hover:bg-slate-800'
                    : 'text-[#4A6582] hover:bg-[#EAF0F6] hover:text-[#003262]'
                }`}
                title="Show test credentials"
              >
                <HelpCircle className="h-3.5 w-3.5" />
                <span>Test Hint</span>
              </button>
            </div>

            {showHelper && (
              <div
                className={`animate-cascade-in mb-4 flex flex-wrap items-center justify-between gap-2 rounded-full px-4 py-2 text-[11px] ${
                  isDarkGate
                    ? 'border border-slate-700 bg-slate-900/90 text-slate-300'
                    : 'border border-[#D6E4F0] bg-[#EAF0F6] text-[#003262]'
                }`}
              >
                <span className="font-mono">
                  {selectedKey.email} / {selectedKey.password}
                </span>
                <button
                  type="button"
                  onClick={() => {
                    setEmail(selectedKey.email);
                    setPassword(selectedKey.password);
                  }}
                  className="font-semibold text-[#007FFF] hover:underline"
                >
                  Autofill
                </button>
              </div>
            )}

            <div className="space-y-3">
              <div>
                <label
                  htmlFor="vault-gate-email"
                  className={`mb-1 block pl-3 text-[12px] font-medium ${
                    isDarkGate ? 'text-slate-300' : 'text-[#4A6582]'
                  }`}
                >
                  Email Address
                </label>
                <input
                  id="vault-gate-email"
                  type="email"
                  required
                  disabled={isUnlocking}
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder={selectedKey.email}
                  className={`h-11 w-full rounded-full px-4 text-[13px] transition-all focus:outline-none focus:ring-2 focus:ring-[#007FFF]/50 ${
                    isDarkGate
                      ? 'border border-slate-700 bg-slate-950 text-white placeholder:text-slate-500'
                      : 'text-[#003262] placeholder:text-[#7B93AC]'
                  }`}
                  style={
                    isDarkGate
                      ? undefined
                      : {
                          backgroundColor: '#EAF0F6',
                          boxShadow:
                            'inset 3px 3px 7px rgba(0,50,98,0.14), inset -3px -3px 7px #FFFFFF',
                          border: '1px solid rgba(214,228,240,0.55)',
                        }
                  }
                />
              </div>

              <div>
                <label
                  htmlFor="vault-gate-password"
                  className={`mb-1 block pl-3 text-[12px] font-medium ${
                    isDarkGate ? 'text-slate-300' : 'text-[#4A6582]'
                  }`}
                >
                  Vault Password
                </label>
                <div className="relative">
                  <input
                    id="vault-gate-password"
                    type={showPassword ? 'text' : 'password'}
                    required
                    disabled={isUnlocking}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Enter key password"
                    className={`h-11 w-full rounded-full pl-4 pr-11 text-[13px] transition-all focus:outline-none focus:ring-2 focus:ring-[#007FFF]/50 ${
                      isDarkGate
                        ? 'border border-slate-700 bg-slate-950 text-white placeholder:text-slate-500'
                        : 'text-[#003262] placeholder:text-[#7B93AC]'
                    }`}
                    style={
                      isDarkGate
                        ? undefined
                        : {
                            backgroundColor: '#EAF0F6',
                            boxShadow:
                              'inset 3px 3px 7px rgba(0,50,98,0.14), inset -3px -3px 7px #FFFFFF',
                            border: '1px solid rgba(214,228,240,0.55)',
                          }
                    }
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                    className={`absolute right-3 top-1/2 -translate-y-1/2 rounded-full p-1.5 transition-colors ${
                      isDarkGate
                        ? 'text-slate-400 hover:text-white'
                        : 'text-[#4A6582] hover:text-[#003262]'
                    }`}
                  >
                    {showPassword ? (
                      <EyeOff className="h-4 w-4" />
                    ) : (
                      <Eye className="h-4 w-4" />
                    )}
                  </button>
                </div>
              </div>
            </div>

            <button
              type="submit"
              disabled={isUnlocking}
              className="neu-btn-primary mt-5 flex h-11 w-full items-center justify-center gap-2 text-[14px] font-semibold"
            >
              {isUnlocking ? (
                <>
                  <Unlock className="h-4 w-4" />
                  Opening Vault...
                </>
              ) : (
                <>
                  <KeyRound className="h-4 w-4" />
                  Unlock Vault
                </>
              )}
            </button>
          </form>
        )}

        {/* Quick Credential Helper Footer Tip when no key selected */}
        {!selectedKey && !isHaunted && (
          <div
            className={`mt-6 inline-flex items-center gap-2 rounded-full px-4 py-1.5 text-[11px] ${
              isDarkGate
                ? 'bg-slate-900/70 text-slate-400 border border-slate-800'
                : 'bg-[#F4F8FC]/80 text-[#4A6582] border border-[#D6E4F0]'
            }`}
          >
            <HelpCircle className="h-3.5 w-3.5 shrink-0 text-[#007FFF]" aria-hidden="true" />
            <span>Demo credentials: admin@school.com / vault123 · staff@school.com / staff123</span>
          </div>
        )}
      </div>
    </div>
  );
}
