import React, { useEffect, useState } from 'react';

const getCsrfHeaders = () => {
    const token = document.querySelector('meta[name="csrf-token"]')?.getAttribute('content');
    const headers = {
        Accept: 'application/json',
        'Content-Type': 'application/json',
    };
    if (token) headers['X-CSRF-TOKEN'] = token;
    return headers;
};

export default function LoginModal({ open, onClose, onSuccess }) {
    const [username, setUsername] = useState('');
    const [password, setPassword] = useState('');
    const [remember, setRemember] = useState(false);
    const [showPassword, setShowPassword] = useState(false);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState('');

    useEffect(() => {
        if (!open) return undefined;

        setError('');
        setPassword('');
        setShowPassword(false);

        const prevOverflow = document.body.style.overflow;
        document.body.style.overflow = 'hidden';

        const handleKey = (e) => {
            if (e.key === 'Escape' && !loading) onClose?.();
        };

        window.addEventListener('keydown', handleKey);
        return () => {
            document.body.style.overflow = prevOverflow;
            window.removeEventListener('keydown', handleKey);
        };
    }, [open, loading, onClose]);

    if (!open) return null;

    const handleSubmit = async (e) => {
        e.preventDefault();
        if (!username.trim() || !password || loading) return;

        setLoading(true);
        setError('');

        try {
            const res = await fetch('/api/login', {
                method: 'POST',
                headers: getCsrfHeaders(),
                body: JSON.stringify({
                    username: username.trim(),
                    password,
                    remember,
                }),
                credentials: 'same-origin',
            });
            const json = await res.json().catch(() => ({}));

            if (res.ok) {
                setUsername('');
                setPassword('');
                onSuccess?.(json);
            } else if (res.status === 429) {
                setError('Terlalu banyak percobaan login. Tunggu sebentar lalu coba lagi.');
            } else {
                const firstErr = json.errors ? Object.values(json.errors)[0]?.[0] : null;
                setError(firstErr || json.message || 'Username atau password salah.');
            }
        } catch {
            setError('Tidak dapat terhubung ke server. Periksa koneksi lalu coba lagi.');
        } finally {
            setLoading(false);
        }
    };

    return (
        <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="login-modal-title"
            onClick={() => !loading && onClose?.()}
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-4 backdrop-blur-[3px]"
        >
            <form
                onSubmit={handleSubmit}
                onClick={(e) => e.stopPropagation()}
                className="animate-fade-up w-full max-w-sm overflow-hidden rounded-3xl border border-[#e3dbd0] bg-white shadow-2xl"
            >
                {/* Header */}
                <div className="hero-bg-pattern relative border-b border-[#ece6df] px-6 pt-6 pb-5 text-center">
                    <button
                        type="button"
                        disabled={loading}
                        onClick={onClose}
                        aria-label="Tutup login"
                        className="absolute top-3.5 right-3.5 flex h-8 w-8 items-center justify-center rounded-xl border border-[#d9cfc5] bg-white/90 text-xs font-bold text-[#5c4b40] transition hover:bg-white hover:text-[#4a2511]"
                    >
                        ✕
                    </button>

                    <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-[#4a2511] text-white shadow-md">
                        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" className="h-6 w-6">
                            <circle cx="12" cy="8" r="4" />
                            <path d="M5 20a7 7 0 0 1 14 0" />
                        </svg>
                    </div>
                    <h3 id="login-modal-title" className="font-cafe text-xl font-bold text-[#4a2511]">
                        Login kasir
                    </h3>
                    <p className="mt-1 text-xs text-[#6b5c52]">
                        Masukkan username dan password untuk masuk ke Panel Admin.
                    </p>
                </div>

                {/* Body */}
                <div className="space-y-4 p-6">
                    {error && (
                        <div className="rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-semibold text-[#991b1b]">
                            {error}
                        </div>
                    )}

                    <div>
                        <label
                            htmlFor="modal-login-username"
                            className="mb-1 block text-xs font-semibold text-[#6b5c52]"
                        >
                            Username atau Email
                        </label>
                        <input
                            id="modal-login-username"
                            type="text"
                            autoComplete="username"
                            required
                            autoFocus
                            value={username}
                            onChange={(e) => setUsername(e.target.value)}
                            placeholder="Contoh: admin"
                            className="min-h-[46px] w-full rounded-xl border border-[#d4cbc2] px-3.5 text-sm text-[#2b1810] placeholder-[#9c8c80] transition focus:border-[#4a2511] focus:outline-none"
                        />
                    </div>

                    <div>
                        <label
                            htmlFor="modal-login-password"
                            className="mb-1 block text-xs font-semibold text-[#6b5c52]"
                        >
                            Password
                        </label>
                        <div className="relative">
                            <input
                                id="modal-login-password"
                                type={showPassword ? 'text' : 'password'}
                                autoComplete="current-password"
                                required
                                value={password}
                                onChange={(e) => setPassword(e.target.value)}
                                placeholder="Masukkan password"
                                className="min-h-[46px] w-full rounded-xl border border-[#d4cbc2] px-3.5 pr-11 text-sm text-[#2b1810] placeholder-[#9c8c80] transition focus:border-[#4a2511] focus:outline-none"
                            />
                            <button
                                type="button"
                                onClick={() => setShowPassword((prev) => !prev)}
                                aria-label={showPassword ? 'Sembunyikan password' : 'Lihat password'}
                                className="absolute top-1/2 right-2.5 -translate-y-1/2 rounded-lg p-1.5 text-[#8c7b70] transition hover:bg-[#faf7f2] hover:text-[#4a2511]"
                            >
                                {showPassword ? (
                                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="h-4 w-4">
                                        <path d="M9.88 9.88a3 3 0 1 0 4.24 4.24" />
                                        <path d="M10.73 5.08A10.43 10.43 0 0 1 12 5c7 0 10 7 10 7a13.16 13.16 0 0 1-1.67 2.68" />
                                        <path d="M6.61 6.61A13.526 13.526 0 0 0 2 12s3 7 10 7a9.74 9.74 0 0 0 5.39-1.61" />
                                        <line x1="2" x2="22" y1="2" y2="22" />
                                    </svg>
                                ) : (
                                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="h-4 w-4">
                                        <path d="M2 12s3-7 10-7 10 7 10 7-3 7-10 7-10-7-10-7Z" />
                                        <circle cx="12" cy="12" r="3" />
                                    </svg>
                                )}
                            </button>
                        </div>
                    </div>

                    <label className="flex cursor-pointer items-center gap-2 text-xs text-[#6b5c52]">
                        <input
                            type="checkbox"
                            checked={remember}
                            onChange={(e) => setRemember(e.target.checked)}
                            className="h-4 w-4 rounded accent-[#4a2511]"
                        />
                        <span>Ingat login di perangkat ini</span>
                    </label>

                    <button
                        type="submit"
                        disabled={loading || !username.trim() || !password}
                        className="btn-cafe flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl text-sm font-bold disabled:cursor-not-allowed disabled:opacity-60"
                    >
                        {loading ? (
                            <>
                                <span className="h-4 w-4 animate-spin rounded-full border-2 border-[#2b1810]/30 border-t-[#2b1810]" />
                                <span>Memverifikasi...</span>
                            </>
                        ) : (
                            'Masuk'
                        )}
                    </button>
                </div>
            </form>
        </div>
    );
}