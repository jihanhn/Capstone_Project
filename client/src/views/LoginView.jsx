import React, { useState } from 'react';
import { supabase } from '../utils/supabaseClient';
import {
  Mail,
  Lock,
  Eye,
  EyeOff,
  ShieldCheck,
  ArrowRight,
  AlertCircle,
  Clock
} from 'lucide-react';
import BrandIcon, { getStoredProfil } from '../components/BrandIcon';

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function mapAuthError(error) {
  const msg = (error?.message || '').toLowerCase();
  if (msg.includes('invalid login credentials') || msg.includes('invalid_credentials')) {
    return 'Email atau kata sandi yang Anda masukkan tidak sesuai.';
  }
  if (msg.includes('email not confirmed')) {
    return 'Email belum terverifikasi. Silakan periksa kotak masuk email Anda.';
  }
  if (msg.includes('too many') || error?.status === 429) {
    return 'Terlalu banyak percobaan masuk. Silakan tunggu beberapa saat dan coba lagi.';
  }
  return 'Email atau kata sandi yang Anda masukkan tidak sesuai.';
}

  export default function LoginView({ onLoginSuccess, sessionNotice, brandProfil }) {
    const activeProfil = brandProfil || getStoredProfil();
    const namaUsaha = activeProfil?.nama || 'Kontrakan Buti';
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [showPassword, setShowPassword] = useState(false);
    const [fieldErrors, setFieldErrors] = useState({ email: '', password: '' });
    const [authError, setAuthError] = useState('');
    const [loading, setLoading] = useState(false);

    const validateForm = () => {
      const errors = { email: '', password: '' };
      const trimmedEmail = email.trim();

      if (!trimmedEmail) {
        errors.email = 'Alamat email wajib diisi.';
      } else if (!EMAIL_REGEX.test(trimmedEmail)) {
        errors.email = 'Format alamat email tidak valid.';
      }

      if (!password) {
        errors.password = 'Kata sandi wajib diisi.';
      }

      setFieldErrors(errors);
      return !errors.email && !errors.password;
    };

    const handleEmailChange = (e) => {
      setEmail(e.target.value);
      if (fieldErrors.email) {
        setFieldErrors((prev) => ({ ...prev, email: '' }));
      }
      if (authError) {
        setAuthError('');
      }
    };

    const handlePasswordChange = (e) => {
      setPassword(e.target.value);
      if (fieldErrors.password) {
        setFieldErrors((prev) => ({ ...prev, password: '' }));
      }
      if (authError) {
        setAuthError('');
      }
    };

    const handleLogin = async (e) => {
      if (e) e.preventDefault();
      setAuthError('');

      if (!validateForm()) {
        return;
      }

      setLoading(true);
      try {
        const { data, error } = await supabase.auth.signInWithPassword({
          email: email.trim(),
          password,
        });

        if (error || !data?.session) {
          setAuthError(mapAuthError(error));
          return;
        }

        if (onLoginSuccess) {
          onLoginSuccess(data.session, {
            email: data.session.user.email,
            nama: data.session.user.user_metadata?.nama || 'Admin Kontrakan Buti',
            role: 'Super Admin',
          });
        }
      } catch (err) {
        console.error('Supabase login error:', err);
        setAuthError('Gagal terhubung ke layanan autentikasi. Periksa koneksi internet Anda dan coba lagi.');
      } finally {
        setLoading(false);
      }
    };

    return (
      <div className="min-h-screen flex flex-col lg:flex-row bg-white font-sans antialiased">
        {/* MOBILE COMPACT BRAND HEADER (Hidden on Desktop) */}
        <header className="lg:hidden bg-gradient-to-r from-[#064E3B] via-emerald-900 to-emerald-950 text-white px-5 py-4 flex items-center justify-between shadow-sm">
          <div className="flex items-center space-x-3">
            <div className="w-9 h-9 p-1.5 bg-white rounded-xl shadow-md flex items-center justify-center flex-shrink-0 overflow-hidden">
              <BrandIcon
                profil={activeProfil}
                iconClassName="w-5 h-5 text-emerald-800"
                imgClassName="w-full h-full object-contain rounded-lg"
              />
            </div>
            <div>
              <p className="text-[10px] font-bold tracking-widest uppercase text-emerald-200">
                Sistem Business Intelligence
              </p>
              <h1 className="text-base font-extrabold tracking-tight text-white leading-tight">
                {namaUsaha}
              </h1>
            </div>
          </div>
        </header>

        {/* LEFT PANEL: BRAND & SYSTEM INFO (Desktop Split-Screen) */}
        <aside className="hidden lg:flex lg:w-1/2 xl:w-[48%] relative overflow-hidden bg-gradient-to-br from-[#064E3B] via-emerald-900 to-emerald-950 text-white flex-col justify-between p-10 xl:p-14">
          {/* Subtle Decorative Background Accents */}
          <div className="pointer-events-none absolute -top-24 -left-24 w-96 h-96 rounded-full bg-emerald-500/15 blur-3xl" />
          <div className="pointer-events-none absolute -bottom-32 -right-20 w-[28rem] h-[28rem] rounded-full bg-teal-400/10 blur-3xl" />
          <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_top_right,rgba(16,185,129,0.12),transparent_55%)]" />

          {/* Top Brand Identity */}
          <div className="relative z-10">
            <div className="inline-flex items-center space-x-2 px-3.5 py-1.5 rounded-full bg-white/10 border border-white/15 backdrop-blur-sm mb-8">
              <span className="w-2 h-2 rounded-full bg-emerald-400" />
              <span className="text-[11px] font-bold tracking-widest uppercase text-emerald-100">
                SISTEM BUSINESS INTELLIGENCE
              </span>
            </div>

            <div className="flex items-center space-x-4">
              <div className="w-12 h-12 p-2 bg-white rounded-2xl shadow-lg shadow-black/20 flex items-center justify-center flex-shrink-0 overflow-hidden">
                <BrandIcon
                  profil={activeProfil}
                  iconClassName="w-6 h-6 text-emerald-800"
                  imgClassName="w-full h-full object-contain rounded-xl"
                />
              </div>
              <div>
                <h1 className="text-2xl font-extrabold tracking-tight text-white leading-tight">
                  {namaUsaha}
                </h1>
                <p className="text-xs font-medium text-emerald-200/90 mt-0.5">
                  Executive Financial &amp; Risk Control
                </p>
              </div>
            </div>
          </div>

          {/* Center Value Proposition */}
          <div className="relative z-10 my-12 max-w-lg">
            <h2 className="text-3xl xl:text-4xl font-extrabold tracking-tight text-white leading-[1.2] mb-5">
              Kendalikan Risiko Finansial Lebih Proaktif.
            </h2>
            <p className="text-sm xl:text-base text-emerald-100/85 leading-relaxed">
              Pantau arus kas, deteksi financial gap secara real-time, terima sinyal Dual Early Warning System, dan eksekusi mitigasi cepat dalam satu dashboard terintegrasi.
            </p>
          </div>

          {/* Bottom Copyright Footer */}
          <div className="relative z-10 pt-6 border-t border-white/10">
            <p className="text-xs text-emerald-200/75 font-medium">
              © 2026 Kontrakan Buti. Sistem Manajemen Internal.
            </p>
          </div>
        </aside>

        {/* RIGHT PANEL: CLEAN WHITE AUTHENTICATION FORM */}
        <main className="flex-1 flex flex-col justify-center items-center bg-white px-5 py-8 sm:px-10 lg:px-14 xl:px-20">
          <div className="w-full max-w-md">
            {/* Status Badge */}
            <div className="inline-flex items-center space-x-2 px-3 py-1 rounded-full bg-emerald-50 border border-emerald-200/80 mb-4">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-600" />
              <span className="text-[11px] font-bold tracking-wider uppercase text-emerald-800">
                PANEL AUTENTIKASI PENGELOLA
              </span>
            </div>

            {/* Heading & Subtitle */}
            <div className="mb-7">
              <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
                Masuk Akun
              </h2>
              <p className="text-sm text-slate-500 mt-2 leading-relaxed">
                Silakan masukkan email dan kata sandi pengelola untuk mengakses Executive Dashboard.
              </p>
            </div>

            {/* Session Expired / Inactivity Notice */}
            {sessionNotice && !authError && (
              <div
                role="status"
                className="mb-5 bg-amber-50 border border-amber-200 text-amber-800 rounded-xl p-3.5 text-sm font-medium flex items-start space-x-2.5"
              >
                <Clock className="w-5 h-5 text-amber-600 flex-shrink-0 mt-0.5" />
                <span>{sessionNotice}</span>
              </div>
            )}

            {/* Supabase Auth Error Alert */}
            {authError && (
              <div
                role="alert"
                className="mb-5 bg-rose-50 border border-rose-200 text-rose-700 rounded-xl p-3.5 text-sm font-medium flex items-start space-x-2.5"
              >
                <AlertCircle className="w-5 h-5 text-rose-600 flex-shrink-0 mt-0.5" />
                <span>{authError}</span>
              </div>
            )}

            {/* Login Form (noValidate disables native browser tooltips) */}
            <form onSubmit={handleLogin} noValidate className="space-y-5">
              {/* Email Field */}
              <div>
                <label
                  htmlFor="login-email"
                  className="block text-xs font-bold text-slate-700 uppercase tracking-wide mb-2"
                >
                  Alamat Email
                </label>
                <div className="relative">
                  <span className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3.5 text-slate-400">
                    <Mail className="w-4 h-4" />
                  </span>
                  <input
                    id="login-email"
                    name="email"
                    type="email"
                    autoComplete="email"
                    value={email}
                    onChange={handleEmailChange}
                    disabled={loading}
                    placeholder="pengelola@kontrakanbuti.com"
                    aria-invalid={Boolean(fieldErrors.email)}
                    aria-describedby={fieldErrors.email ? 'login-email-error' : undefined}
                    className={`w-full rounded-xl border bg-slate-50/70 pl-10 pr-4 py-3 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:bg-white focus:ring-2 transition ${fieldErrors.email
                        ? 'border-rose-400 focus:border-rose-500 focus:ring-rose-500/20'
                        : 'border-slate-200 focus:border-emerald-600 focus:ring-emerald-500/20'
                      }`}
                  />
                </div>
                {fieldErrors.email && (
                  <p
                    id="login-email-error"
                    className="mt-1.5 text-xs font-medium text-rose-600 flex items-center space-x-1.5"
                  >
                    <AlertCircle className="w-3.5 h-3.5 flex-shrink-0" />
                    <span>{fieldErrors.email}</span>
                  </p>
                )}
              </div>

              {/* Password Field */}
              <div>
                <label
                  htmlFor="login-password"
                  className="block text-xs font-bold text-slate-700 uppercase tracking-wide mb-2"
                >
                  Kata Sandi
                </label>
                <div className="relative">
                  <span className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3.5 text-slate-400">
                    <Lock className="w-4 h-4" />
                  </span>
                  <input
                    id="login-password"
                    name="password"
                    type={showPassword ? 'text' : 'password'}
                    autoComplete="current-password"
                    value={password}
                    onChange={handlePasswordChange}
                    disabled={loading}
                    placeholder="Masukkan kata sandi"
                    aria-invalid={Boolean(fieldErrors.password)}
                    aria-describedby={fieldErrors.password ? 'login-password-error' : undefined}
                    className={`w-full rounded-xl border bg-slate-50/70 pl-10 pr-11 py-3 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:bg-white focus:ring-2 transition ${fieldErrors.password
                        ? 'border-rose-400 focus:border-rose-500 focus:ring-rose-500/20'
                        : 'border-slate-200 focus:border-emerald-600 focus:ring-emerald-500/20'
                      }`}
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    disabled={loading}
                    aria-label={showPassword ? 'Sembunyikan kata sandi' : 'Tampilkan kata sandi'}
                    className="absolute inset-y-0 right-0 flex items-center pr-3.5 text-slate-400 hover:text-slate-700 transition focus:outline-none"
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
                {fieldErrors.password && (
                  <p
                    id="login-password-error"
                    className="mt-1.5 text-xs font-medium text-rose-600 flex items-center space-x-1.5"
                  >
                    <AlertCircle className="w-3.5 h-3.5 flex-shrink-0" />
                    <span>{fieldErrors.password}</span>
                  </p>
                )}
              </div>

              {/* Submit Button */}
              <button
                type="submit"
                disabled={loading}
                className="w-full bg-emerald-700 hover:bg-emerald-800 active:bg-emerald-900 text-white py-3.5 px-4 rounded-xl text-sm font-bold shadow-sm hover:shadow-md transition disabled:opacity-60 disabled:cursor-not-allowed flex items-center justify-center space-x-2"
              >
                {loading ? (
                  <>
                    <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                    <span>Memverifikasi...</span>
                  </>
                ) : (
                  <>
                    <span>Masuk Sekarang</span>
                    <ArrowRight className="w-4 h-4" />
                  </>
                )}
              </button>
            </form>

            {/* Subtle Security Note */}
            <div className="mt-7 rounded-xl bg-slate-50 border border-slate-200/80 p-3.5 flex items-start space-x-3">
              <ShieldCheck className="w-5 h-5 text-emerald-700 flex-shrink-0 mt-0.5" />
              <p className="text-xs text-slate-600 leading-relaxed">
                Akses terbatas khusus pemilik dan pengelola Kontrakan Buti. Sesi koneksi terenkripsi secara aman.
              </p>
            </div>

            {/* Mobile Footer Copyright */}
            <p className="lg:hidden text-center text-[11px] text-slate-400 mt-8">
              © 2026 Kontrakan Buti. Sistem Manajemen Internal.
            </p>
          </div>
        </main>
      </div>
    );
  }
