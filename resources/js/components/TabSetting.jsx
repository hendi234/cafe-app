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

const getInitials = (name, username) => {
    const base = String(name || username || 'AD').trim();
    const parts = base.split(/\s+/).filter(Boolean);
    if (parts.length === 0) return 'AD';
    if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
    return (parts[0][0] + parts[1][0]).toUpperCase();
};

function EyeIcon({ open }) {
    if (open) {
        return (
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="h-4 w-4">
                <path d="M9.88 9.88a3 3 0 1 0 4.24 4.24" />
                <path d="M10.73 5.08A10.43 10.43 0 0 1 12 5c7 0 10 7 10 7a13.16 13.16 0 0 1-1.67 2.68" />
                <path d="M6.61 6.61A13.526 13.526 0 0 0 2 12s3 7 10 7a9.74 9.74 0 0 0 5.39-1.61" />
                <line x1="2" x2="22" y1="2" y2="22" />
            </svg>
        );
    }

    return (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="h-4 w-4">
            <path d="M2 12s3-7 10-7 10 7 10 7-3 7-10 7-10-7-10-7Z" />
            <circle cx="12" cy="12" r="3" />
        </svg>
    );
}

export default function TabSetting({
    adminUser = null,
    onProfileUpdated,
    onUnauthorized,
    onLogout,
    showToast,
}) {
    const [name, setName] = useState(adminUser?.name || '');
    const [username, setUsername] = useState(adminUser?.username || '');
    const [email, setEmail] = useState(adminUser?.email || '');
    const [savingProfile, setSavingProfile] = useState(false);
    const [profileError, setProfileError] = useState('');

    const [currentPassword, setCurrentPassword] = useState('');
    const [newPassword, setNewPassword] = useState('');
    const [confirmPassword, setConfirmPassword] = useState('');
    const [showCurrent, setShowCurrent] = useState(false);
    const [showNew, setShowNew] = useState(false);
    const [showConfirm, setShowConfirm] = useState(false);
    const [savingPassword, setSavingPassword] = useState(false);
    const [passwordError, setPasswordError] = useState('');

    const [confirmLogout, setConfirmLogout] = useState(false);

    useEffect(() => {
        setName(adminUser?.name || '');
        setUsername(adminUser?.username || '');
        setEmail(adminUser?.email || '');
    }, [adminUser]);

    const handleSaveProfile = async (e) => {
        e.preventDefault();
        if (savingProfile) return;

        const cleanName = name.trim();
        const cleanUsername = username.trim();
        const cleanEmail = email.trim();

        if (!cleanName) {
            setProfileError('Nama lengkap wajib diisi.');
            return;
        }
        if (cleanUsername.length < 3 || !/^[a-zA-Z0-9._-]+$/.test(cleanUsername)) {
            setProfileError(
                'Username minimal 3 karakter dan hanya boleh berisi huruf, angka, titik (.), strip (-), atau underscore (_).'
            );
            return;
        }

        setSavingProfile(true);
        setProfileError('');

        try {
            const payload = {
                name: cleanName,
                username: cleanUsername,
            };
            if (cleanEmail) {
                payload.email = cleanEmail;
            }

            const res = await fetch('/api/auth/profile', {
                method: 'PUT',
                headers: getCsrfHeaders(),
                body: JSON.stringify(payload),
                credentials: 'same-origin',
            });
            const json = await res.json().catch(() => ({}));

            if (res.status === 401) {
                onUnauthorized?.();
                return;
            }

            if (res.ok) {
                onProfileUpdated?.(json);
                showToast?.(json.message || 'Profil berhasil diperbarui');
            } else {
                const firstErr = json.errors ? Object.values(json.errors)[0]?.[0] : null;
                const msg = firstErr || json.message || 'Gagal memperbarui profil.';
                setProfileError(msg);
                showToast?.(msg, 'error');
            }
        } catch {
            const msg = 'Terjadi kesalahan jaringan saat menyimpan profil.';
            setProfileError(msg);
            showToast?.(msg, 'error');
        } finally {
            setSavingProfile(false);
        }
    };

    const handleSavePassword = async (e) => {
        e.preventDefault();
        if (savingPassword) return;

        if (!currentPassword) {
            setPasswordError('Password lama wajib diisi.');
            return;
        }
        if (newPassword.length < 6) {
            setPasswordError('Password baru minimal 6 karakter.');
            return;
        }
        if (newPassword !== confirmPassword) {
            setPasswordError('Konfirmasi password baru tidak cocok.');
            return;
        }

        setSavingPassword(true);
        setPasswordError('');

        try {
            const res = await fetch('/api/auth/password', {
                method: 'PUT',
                headers: getCsrfHeaders(),
                body: JSON.stringify({
                    current_password: currentPassword,
                    password: newPassword,
                    password_confirmation: confirmPassword,
                }),
                credentials: 'same-origin',
            });
            const json = await res.json().catch(() => ({}));

            if (res.status === 401) {
                onUnauthorized?.();
                return;
            }

            if (res.ok) {
                if (json.csrf_token) {
                    onProfileUpdated?.({ csrf_token: json.csrf_token });
                }
                setCurrentPassword('');
                setNewPassword('');
                setConfirmPassword('');
                setShowCurrent(false);
                setShowNew(false);
                setShowConfirm(false);
                showToast?.(json.message || 'Password berhasil diperbarui');
            } else {
                const firstErr = json.errors ? Object.values(json.errors)[0]?.[0] : null;
                const msg = firstErr || json.message || 'Gagal memperbarui password.';
                setPasswordError(msg);
                showToast?.(msg, 'error');
            }
        } catch {
            const msg = 'Terjadi kesalahan jaringan saat mengubah password.';
            setPasswordError(msg);
            showToast?.(msg, 'error');
        } finally {
            setSavingPassword(false);
        }
    };

    const profileChanged =
        name.trim() !== String(adminUser?.name || '').trim() ||
        username.trim() !== String(adminUser?.username || '').trim() ||
        email.trim() !== String(adminUser?.email || '').trim();

    return (
        <div className="w-full space-y-4 sm:space-y-5">
            {/* 1. Ringkasan Akun (full width sejajar header) */}
            <section className="overflow-hidden rounded-2xl border border-[#e8e2dc] bg-white shadow-xs sm:rounded-3xl">
                <div className="hero-bg-pattern flex flex-col gap-3.5 px-4 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-6 sm:py-5 lg:px-7">
                    <div className="flex min-w-0 items-center gap-3.5">
                        <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-[#4a2511] text-base font-extrabold text-[#f5a623] shadow-sm sm:h-14 sm:w-14 sm:text-lg">
                            {getInitials(adminUser?.name, adminUser?.username)}
                        </div>
                        <div className="min-w-0">
                            <h2 className="font-cafe truncate text-lg font-bold text-[#4a2511] sm:text-xl lg:text-2xl">
                                {adminUser?.name || 'Admin Cafe'}
                            </h2>
                            <div className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-[#6b5c52] sm:text-sm">
                                <span className="font-bold text-[#4a2511]">
                                    @{adminUser?.username || 'admin'}
                                </span>
                                {adminUser?.email && (
                                    <span className="break-all text-[#8c7b70]">
                                        · {adminUser.email}
                                    </span>
                                )}
                            </div>
                        </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                        <div className="rounded-xl border border-[#e3dbd0] bg-white/90 px-3 py-1.5 text-[11px] font-semibold text-[#5c4b40] shadow-2xs sm:text-xs">
                            <span className="text-[#8c7b70]">Akses:</span>{' '}
                            <span className="font-bold text-[#4a2511]">Administrator</span>
                        </div>
                        <span className="inline-flex shrink-0 items-center gap-1.5 rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-1.5 text-[11px] font-bold text-[#166534] sm:text-xs">
                            <span className="h-2 w-2 rounded-full bg-[#16a34a]" />
                            Sesi Aktif
                        </span>
                    </div>
                </div>
            </section>

            {/* 2. Form Profil & Password (1 kolom di HP/Tablet, 2 kolom seimbang di Desktop) */}
            <div className="grid w-full grid-cols-1 gap-4 sm:gap-5 lg:grid-cols-2 lg:items-stretch">
                {/* Kiri: Edit Nama, Username & Email */}
                <form
                    onSubmit={handleSaveProfile}
                    className="flex flex-col overflow-hidden rounded-2xl border border-[#e8e2dc] bg-white shadow-xs sm:rounded-3xl"
                >
                    <div className="border-b border-[#f0e8dc] bg-[#faf7f2] px-4 py-3.5 sm:px-6">
                        <h3 className="font-cafe text-base font-bold text-[#4a2511]">
                            Informasi Akun & Username
                        </h3>
                        <p className="text-xs text-[#8c7b70]">
                            Username ini digunakan saat login ke Panel Admin.
                        </p>
                    </div>

                    <div className="flex flex-1 flex-col gap-4 p-4 sm:p-6">
                        {profileError && (
                            <div className="rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-semibold text-[#991b1b]">
                                {profileError}
                            </div>
                        )}

                        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-1 xl:grid-cols-2">
                            <div>
                                <label
                                    htmlFor="profil-name"
                                    className="mb-1 block text-xs font-semibold text-[#6b5c52]"
                                >
                                    Nama Lengkap
                                </label>
                                <input
                                    id="profil-name"
                                    type="text"
                                    required
                                    value={name}
                                    onChange={(e) => {
                                        setName(e.target.value);
                                        if (profileError) setProfileError('');
                                    }}
                                    placeholder="Contoh: Admin Cafe"
                                    className="min-h-[46px] w-full rounded-xl border border-[#d4cbc2] px-3.5 text-sm text-[#2b1810] placeholder-[#9c8c80] transition focus:border-[#4a2511] focus:outline-none"
                                />
                            </div>

                            <div>
                                <label
                                    htmlFor="profil-username"
                                    className="mb-1 block text-xs font-semibold text-[#6b5c52]"
                                >
                                    Username Login
                                </label>
                                <input
                                    id="profil-username"
                                    type="text"
                                    required
                                    autoComplete="username"
                                    value={username}
                                    onChange={(e) => {
                                        setUsername(e.target.value);
                                        if (profileError) setProfileError('');
                                    }}
                                    placeholder="Contoh: admin"
                                    className="min-h-[46px] w-full rounded-xl border border-[#d4cbc2] px-3.5 text-sm text-[#2b1810] placeholder-[#9c8c80] transition focus:border-[#4a2511] focus:outline-none"
                                />
                            </div>

                            <div className="sm:col-span-2 lg:col-span-1 xl:col-span-2">
                                <label
                                    htmlFor="profil-email"
                                    className="mb-1 block text-xs font-semibold text-[#6b5c52]"
                                >
                                    Email <span className="font-normal text-[#9c8c80]">(opsional)</span>
                                </label>
                                <input
                                    id="profil-email"
                                    type="email"
                                    autoComplete="email"
                                    value={email}
                                    onChange={(e) => {
                                        setEmail(e.target.value);
                                        if (profileError) setProfileError('');
                                    }}
                                    placeholder="admin@cafe.local"
                                    className="min-h-[46px] w-full rounded-xl border border-[#d4cbc2] px-3.5 text-sm text-[#2b1810] placeholder-[#9c8c80] transition focus:border-[#4a2511] focus:outline-none"
                                />
                                <p className="mt-1 text-[11px] text-[#8c7b70]">
                                    Kosongkan jika tidak ingin mengubah email saat ini.
                                </p>
                            </div>
                        </div>
                    </div>

                    <div className="mt-auto flex flex-col gap-2 border-t border-[#f0e8dc] bg-[#fcfbf9] px-4 py-3.5 sm:flex-row sm:items-center sm:justify-between sm:px-6">
                        <span className="text-[11px] text-[#8c7b70]">
                            {profileChanged ? 'Ada perubahan belum disimpan.' : 'Data profil sudah tersimpan.'}
                        </span>
                        <button
                            type="submit"
                            disabled={savingProfile || !profileChanged}
                            className="flex min-h-[44px] w-full shrink-0 select-none touch-manipulation items-center justify-center gap-2 rounded-xl bg-[#4a2511] px-6 text-sm font-bold text-white shadow-sm transition hover:bg-[#3a1d0d] active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-55 sm:w-auto"
                        >
                            {savingProfile ? (
                                <>
                                    <span className="h-4 w-4 animate-spin rounded-full border-2 border-white/35 border-t-white" />
                                    <span>Menyimpan...</span>
                                </>
                            ) : (
                                'Simpan Profil'
                            )}
                        </button>
                    </div>
                </form>

                {/* Kanan: Ganti Password */}
                <form
                    onSubmit={handleSavePassword}
                    className="flex flex-col overflow-hidden rounded-2xl border border-[#e8e2dc] bg-white shadow-xs sm:rounded-3xl"
                >
                    <div className="border-b border-[#f0e8dc] bg-[#faf7f2] px-4 py-3.5 sm:px-6">
                        <h3 className="font-cafe text-base font-bold text-[#4a2511]">
                            Ganti Password
                        </h3>
                        <p className="text-xs text-[#8c7b70]">
                            Gunakan minimal 6 karakter agar akun Panel Admin tetap aman.
                        </p>
                    </div>

                    <div className="flex flex-1 flex-col gap-4 p-4 sm:p-6">
                        {passwordError && (
                            <div className="rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-semibold text-[#991b1b]">
                                {passwordError}
                            </div>
                        )}

                        <div>
                            <label
                                htmlFor="profil-current-password"
                                className="mb-1 block text-xs font-semibold text-[#6b5c52]"
                            >
                                Password Lama
                            </label>
                            <div className="relative">
                                <input
                                    id="profil-current-password"
                                    type={showCurrent ? 'text' : 'password'}
                                    autoComplete="current-password"
                                    required
                                    value={currentPassword}
                                    onChange={(e) => {
                                        setCurrentPassword(e.target.value);
                                        if (passwordError) setPasswordError('');
                                    }}
                                    placeholder="Masukkan password lama"
                                    className="min-h-[46px] w-full rounded-xl border border-[#d4cbc2] px-3.5 pr-11 text-sm text-[#2b1810] placeholder-[#9c8c80] transition focus:border-[#4a2511] focus:outline-none"
                                />
                                <button
                                    type="button"
                                    onClick={() => setShowCurrent((prev) => !prev)}
                                    aria-label={showCurrent ? 'Sembunyikan password lama' : 'Lihat password lama'}
                                    className="absolute top-1/2 right-2.5 -translate-y-1/2 rounded-lg p-1.5 text-[#8c7b70] transition hover:bg-[#faf7f2] hover:text-[#4a2511]"
                                >
                                    <EyeIcon open={showCurrent} />
                                </button>
                            </div>
                        </div>

                        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-1 xl:grid-cols-2">
                            <div>
                                <label
                                    htmlFor="profil-new-password"
                                    className="mb-1 block text-xs font-semibold text-[#6b5c52]"
                                >
                                    Password Baru
                                </label>
                                <div className="relative">
                                    <input
                                        id="profil-new-password"
                                        type={showNew ? 'text' : 'password'}
                                        autoComplete="new-password"
                                        required
                                        value={newPassword}
                                        onChange={(e) => {
                                            setNewPassword(e.target.value);
                                            if (passwordError) setPasswordError('');
                                        }}
                                        placeholder="Minimal 6 karakter"
                                        className="min-h-[46px] w-full rounded-xl border border-[#d4cbc2] px-3.5 pr-11 text-sm text-[#2b1810] placeholder-[#9c8c80] transition focus:border-[#4a2511] focus:outline-none"
                                    />
                                    <button
                                        type="button"
                                        onClick={() => setShowNew((prev) => !prev)}
                                        aria-label={showNew ? 'Sembunyikan password baru' : 'Lihat password baru'}
                                        className="absolute top-1/2 right-2.5 -translate-y-1/2 rounded-lg p-1.5 text-[#8c7b70] transition hover:bg-[#faf7f2] hover:text-[#4a2511]"
                                    >
                                        <EyeIcon open={showNew} />
                                    </button>
                                </div>
                            </div>

                            <div>
                                <label
                                    htmlFor="profil-confirm-password"
                                    className="mb-1 block text-xs font-semibold text-[#6b5c52]"
                                >
                                    Konfirmasi Password Baru
                                </label>
                                <div className="relative">
                                    <input
                                        id="profil-confirm-password"
                                        type={showConfirm ? 'text' : 'password'}
                                        autoComplete="new-password"
                                        required
                                        value={confirmPassword}
                                        onChange={(e) => {
                                            setConfirmPassword(e.target.value);
                                            if (passwordError) setPasswordError('');
                                        }}
                                        placeholder="Ulangi password baru"
                                        className="min-h-[46px] w-full rounded-xl border border-[#d4cbc2] px-3.5 pr-11 text-sm text-[#2b1810] placeholder-[#9c8c80] transition focus:border-[#4a2511] focus:outline-none"
                                    />
                                    <button
                                        type="button"
                                        onClick={() => setShowConfirm((prev) => !prev)}
                                        aria-label={showConfirm ? 'Sembunyikan konfirmasi password' : 'Lihat konfirmasi password'}
                                        className="absolute top-1/2 right-2.5 -translate-y-1/2 rounded-lg p-1.5 text-[#8c7b70] transition hover:bg-[#faf7f2] hover:text-[#4a2511]"
                                    >
                                        <EyeIcon open={showConfirm} />
                                    </button>
                                </div>
                            </div>
                        </div>
                    </div>

                    <div className="mt-auto flex flex-col gap-2 border-t border-[#f0e8dc] bg-[#fcfbf9] px-4 py-3.5 sm:flex-row sm:items-center sm:justify-between sm:px-6">
                        <span className="text-[11px] text-[#8c7b70]">
                            Pastikan password baru mudah Anda ingat.
                        </span>
                        <button
                            type="submit"
                            disabled={savingPassword || !currentPassword || !newPassword || !confirmPassword}
                            className="btn-cafe flex min-h-[44px] w-full shrink-0 select-none touch-manipulation items-center justify-center gap-2 rounded-xl px-6 text-sm font-bold disabled:cursor-not-allowed disabled:opacity-55 sm:w-auto"
                        >
                            {savingPassword ? (
                                <>
                                    <span className="h-4 w-4 animate-spin rounded-full border-2 border-[#2b1810]/30 border-t-[#2b1810]" />
                                    <span>Menyimpan...</span>
                                </>
                            ) : (
                                'Simpan Password Baru'
                            )}
                        </button>
                    </div>
                </form>
            </div>

            {/* 3. Logout / Keluar Akun (full width sejajar header) */}
            <section className="overflow-hidden rounded-2xl border border-red-200/80 bg-white shadow-xs sm:rounded-3xl">
                <div className="flex flex-col gap-3.5 p-4 sm:flex-row sm:items-center sm:justify-between sm:px-6 sm:py-5 lg:px-7">
                    <div className="flex items-start gap-3">
                        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-red-200 bg-red-50 text-[#991b1b]">
                            <svg
                                viewBox="0 0 24 24"
                                fill="none"
                                stroke="currentColor"
                                strokeWidth="2.1"
                                strokeLinecap="round"
                                strokeLinejoin="round"
                                aria-hidden="true"
                                className="h-5 w-5"
                            >
                                <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
                                <polyline points="16 17 21 12 16 7" />
                                <line x1="21" x2="9" y1="12" y2="12" />
                            </svg>
                        </div>
                        <div>
                            <h3 className="text-sm font-bold text-[#991b1b] sm:text-base">
                                Keluar dari Akun
                            </h3>
                            <p className="mt-0.5 text-xs text-[#6b5c52]">
                                Sesi Panel Admin pada perangkat ini akan diakhiri. Anda perlu login lagi untuk mengelola data.
                            </p>
                        </div>
                    </div>

                    {confirmLogout ? (
                        <div className="grid shrink-0 grid-cols-2 gap-2 sm:flex sm:items-center">
                            <button
                                type="button"
                                onClick={() => setConfirmLogout(false)}
                                className="min-h-[42px] select-none touch-manipulation rounded-xl border border-[#d4cbc2] bg-white px-4 text-xs font-bold text-[#4a2511] transition hover:bg-[#faf7f2] active:scale-95"
                            >
                                Batal
                            </button>
                            <button
                                type="button"
                                onClick={() => {
                                    setConfirmLogout(false);
                                    onLogout?.();
                                }}
                                className="min-h-[42px] select-none touch-manipulation rounded-xl bg-[#991b1b] px-4 text-xs font-bold text-white shadow-sm transition hover:bg-[#7f1d1d] active:scale-95"
                            >
                                Ya, Keluar
                            </button>
                        </div>
                    ) : (
                        <button
                            type="button"
                            onClick={() => setConfirmLogout(true)}
                            className="flex min-h-[44px] w-full shrink-0 select-none touch-manipulation items-center justify-center gap-2 rounded-xl border border-red-200 bg-red-50 px-5 text-sm font-bold text-[#991b1b] transition hover:bg-red-100 active:scale-[0.98] sm:w-auto"
                        >
                            <span>Logout / Keluar</span>
                        </button>
                    )}
                </div>
            </section>
        </div>
    );
}