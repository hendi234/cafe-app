import React, { useState } from 'react';
import TabMenu from '../components/TabMenu';
import TabBahan from '../components/TabBahan';
import TabLaporan from '../components/TabLaporan';
import TabTampilan from '../components/TabTampilan';
import TabSetting from '../components/TabSetting';

const TAB_META = {
    menu: {
        label: 'Menu',
        title: 'Manajemen Menu',
        desc: 'Atur foto, harga jual, deskripsi, dan komposisi resep setiap sajian.',
    },
    bahan: {
        label: 'Bahan',
        title: 'Stok Bahan Baku',
        desc: 'Pantau ketersediaan stok, foto opsional bahan, dan harga modal per satuan.',
    },
    laporan: {
        label: 'Laporan',
        title: 'Laporan Penjualan',
        desc: 'Ringkasan omzet, HPP, untung/rugi harian, dan export file Excel (.xlsx).',
    },
    tampilan: {
        label: 'Tampilan',
        title: 'Tampilan Halaman Depan',
        desc: 'Ubah nama cafe, logo, banner slider, serta teks halaman kasir tanpa edit kode.',
    },
    profil: {
        label: 'Profil',
        title: 'Profil Admin',
        desc: 'Ubah nama, username, password akun, dan keluar dari Panel Admin.',
    },
};

const getCsrfHeaders = () => {
    const token = document.querySelector('meta[name="csrf-token"]')?.getAttribute('content');
    const headers = {
        Accept: 'application/json',
        'Content-Type': 'application/json',
    };
    if (token) headers['X-CSRF-TOKEN'] = token;
    return headers;
};

function TabIcon({ id, className = 'h-4 w-4' }) {
    switch (id) {
        case 'menu':
            return (
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className}>
                    <path d="M17 8h1a4 4 0 1 1 0 8h-1" />
                    <path d="M3 8h14v9a4 4 0 0 1-4 4H7a4 4 0 0 1-4-4Z" />
                    <path d="M6 2v3" />
                    <path d="M10 2v3" />
                    <path d="M14 2v3" />
                </svg>
            );
        case 'bahan':
            return (
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className}>
                    <path d="m7.5 4.27 9 5.15" />
                    <path d="M21 8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16Z" />
                    <path d="m3.3 7 8.7 5 8.7-5" />
                    <path d="M12 22V12" />
                </svg>
            );
        case 'laporan':
            return (
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className}>
                    <path d="M3 3v18h18" />
                    <path d="m19 9-5 5-4-4-3 3" />
                </svg>
            );
        case 'tampilan':
            return (
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className}>
                    <circle cx="13.5" cy="6.5" r=".5" fill="currentColor" />
                    <circle cx="17.5" cy="10.5" r=".5" fill="currentColor" />
                    <circle cx="8.5" cy="7.5" r=".5" fill="currentColor" />
                    <circle cx="6.5" cy="12.5" r=".5" fill="currentColor" />
                    <path d="M12 2C6.5 2 2 6.5 2 12s4.5 10 10 10c.926 0 1.648-.746 1.648-1.688 0-.437-.18-.835-.437-1.125-.29-.289-.438-.652-.438-1.125a1.64 1.64 0 0 1 1.668-1.668h1.996c3.051 0 5.555-2.503 5.555-5.554C21.965 6.012 17.461 2 12 2Z" />
                </svg>
            );
        default:
            return (
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className}>
                    <circle cx="12" cy="8" r="4" />
                    <path d="M5 20a7 7 0 0 1 14 0" />
                </svg>
            );
    }
}

export default function AdminPage({
    isAdmin,
    adminUser = null,
    authChecked = true,
    onLoginSuccess,
    onProfileUpdated,
    onUnauthorized,
    onLogout,
    tab,
    setTab,
    menus = [],
    bahans = [],
    reportDate,
    laporan,
    tampilan,
    onTampilanSaved,
    onLoadLaporan,
    onAddMenu,
    onEditMenu,
    onDeleteMenu,
    onAddBahan,
    onEditBahan,
    onDeleteBahan,
    showToast,
}) {
    const [username, setUsername] = useState('');
    const [password, setPassword] = useState('');
    const [remember, setRemember] = useState(false);
    const [showPassword, setShowPassword] = useState(false);
    const [loggingIn, setLoggingIn] = useState(false);
    const [loginError, setLoginError] = useState('');

    const safeMenus = Array.isArray(menus) ? menus : [];
    const safeBahans = Array.isArray(bahans) ? bahans : [];
    const bahanHabisCount = safeBahans.filter((b) => (Number(b.stok) || 0) <= 0).length;
    const activeMeta = TAB_META[tab] || TAB_META.menu;

    const handleSelectTab = (id) => {
        setTab(id);
        if (window.innerWidth < 768) {
            window.scrollTo({ top: 0, behavior: 'smooth' });
        }
    };

    const handleLogin = async (e) => {
        e.preventDefault();
        if (!username.trim() || !password || loggingIn) return;
        setLoggingIn(true);
        setLoginError('');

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
                onLoginSuccess?.(json);
            } else if (res.status === 429) {
                const msg = 'Terlalu banyak percobaan login. Tunggu sebentar lalu coba lagi.';
                setLoginError(msg);
                showToast?.(msg, 'error');
            } else {
                const firstErr = json.errors ? Object.values(json.errors)[0]?.[0] : null;
                const msg = firstErr || json.message || 'Username atau password salah.';
                setLoginError(msg);
                showToast?.(msg, 'error');
            }
        } catch {
            const msg = 'Gagal terhubung ke server.';
            setLoginError(msg);
            showToast?.(msg, 'error');
        } finally {
            setLoggingIn(false);
        }
    };

    if (!authChecked) {
        return (
            <div className="mx-auto mt-14 flex max-w-sm flex-col items-center gap-3 rounded-3xl border border-[#e8e2dc] bg-white p-10 text-center shadow-sm">
                <span className="h-7 w-7 animate-spin rounded-full border-2 border-[#e3dbd0] border-t-[#4a2511]" />
                <p className="text-sm font-medium text-[#6b5c52]">Memeriksa sesi login...</p>
            </div>
        );
    }

    if (!isAdmin) {
        return (
            <div className="mx-auto mt-10 max-w-md">
                <form
                    onSubmit={handleLogin}
                    className="hero-bg-pattern animate-fade-up overflow-hidden rounded-3xl border border-[#e3dbd0] p-7 shadow-xl sm:p-9"
                >
                    <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-[#4a2511] text-white shadow-md">
                        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" className="h-7 w-7">
                            <circle cx="12" cy="8" r="4" />
                            <path d="M5 20a7 7 0 0 1 14 0" />
                        </svg>
                    </div>

                    <h2 className="font-cafe text-center text-2xl font-bold text-[#4a2511]">
                        Admin Login
                    </h2>
                    <p className="mt-1.5 text-center text-sm text-[#6b5c52]">
                        Masukkan username dan password untuk mengelola menu, stok bahan, dan laporan.
                    </p>

                    {loginError && (
                        <div className="mt-5 rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-semibold text-[#991b1b]">
                            {loginError}
                        </div>
                    )}

                    <div className="mt-6 space-y-4">
                        <div>
                            <label
                                htmlFor="admin-login-username"
                                className="mb-1 block text-xs font-semibold text-[#6b5c52]"
                            >
                                Username atau Email
                            </label>
                            <input
                                id="admin-login-username"
                                type="text"
                                autoComplete="username"
                                required
                                autoFocus
                                value={username}
                                onChange={(e) => setUsername(e.target.value)}
                                placeholder="Contoh: admin"
                                className="min-h-[48px] w-full rounded-xl border border-[#d4cbc2] bg-white px-4 text-sm text-[#2b1810] placeholder-[#9c8c80] shadow-xs transition focus:border-[#4a2511] focus:outline-none"
                            />
                        </div>

                        <div>
                            <label
                                htmlFor="admin-login-password"
                                className="mb-1 block text-xs font-semibold text-[#6b5c52]"
                            >
                                Password
                            </label>
                            <div className="relative">
                                <input
                                    id="admin-login-password"
                                    type={showPassword ? 'text' : 'password'}
                                    autoComplete="current-password"
                                    required
                                    value={password}
                                    onChange={(e) => setPassword(e.target.value)}
                                    placeholder="Masukkan password"
                                    className="min-h-[48px] w-full rounded-xl border border-[#d4cbc2] bg-white px-4 pr-12 text-sm text-[#2b1810] placeholder-[#9c8c80] shadow-xs transition focus:border-[#4a2511] focus:outline-none"
                                />
                                <button
                                    type="button"
                                    onClick={() => setShowPassword((prev) => !prev)}
                                    aria-label={showPassword ? 'Sembunyikan password' : 'Lihat password'}
                                    className="absolute top-1/2 right-3 -translate-y-1/2 rounded-lg p-1.5 text-[#8c7b70] transition hover:bg-[#faf7f2] hover:text-[#4a2511]"
                                >
                                    {showPassword ? (
                                        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="h-5 w-5">
                                            <path d="M9.88 9.88a3 3 0 1 0 4.24 4.24" />
                                            <path d="M10.73 5.08A10.43 10.43 0 0 1 12 5c7 0 10 7 10 7a13.16 13.16 0 0 1-1.67 2.68" />
                                            <path d="M6.61 6.61A13.526 13.526 0 0 0 2 12s3 7 10 7a9.74 9.74 0 0 0 5.39-1.61" />
                                            <line x1="2" x2="22" y1="2" y2="22" />
                                        </svg>
                                    ) : (
                                        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="h-5 w-5">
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
                    </div>

                    <button
                        type="submit"
                        disabled={loggingIn || !username.trim() || !password}
                        className="btn-cafe mt-5 flex min-h-[50px] w-full items-center justify-center gap-2 rounded-xl text-sm font-bold disabled:cursor-not-allowed disabled:opacity-60"
                    >
                        {loggingIn ? (
                            <>
                                <span className="h-4 w-4 animate-spin rounded-full border-2 border-[#2b1810]/30 border-t-[#2b1810]" />
                                <span>Memverifikasi...</span>
                            </>
                        ) : (
                            'Masuk Panel Admin'
                        )}
                    </button>
                </form>
            </div>
        );
    }

    const tabOrder = ['menu', 'bahan', 'laporan', 'tampilan', 'profil'];

    return (
        <>
            <div className="space-y-5">
                {/* Banner Header Admin + Navigasi Tab Desktop */}
                <div className="overflow-hidden rounded-3xl border border-[#e8e2dc] bg-white shadow-xs">
                    <div className="hero-bg-pattern flex flex-col justify-between gap-4 px-5 py-5 sm:flex-row sm:items-center sm:px-7 md:border-b md:border-[#ece6df]">
                        <div className="flex items-start gap-3">
                            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-[#4a2511] text-white shadow-sm">
                                <TabIcon id={tab} className="h-5 w-5" />
                            </div>
                            <div className="min-w-0">
                                <h1 className="font-cafe text-xl font-bold leading-snug text-[#4a2511] sm:text-2xl">
                                    {activeMeta.title}
                                </h1>
                                <p className="mt-0.5 text-xs leading-relaxed text-[#6b5c52] sm:text-sm">
                                    {activeMeta.desc}
                                </p>
                            </div>
                        </div>

                        <div className="flex flex-wrap items-center gap-2">
                            {adminUser && (
                                <button
                                    type="button"
                                    onClick={() => handleSelectTab('profil')}
                                    className="select-none touch-manipulation rounded-xl border border-[#d4cbc2] bg-white/90 px-3 py-1.5 text-xs font-semibold text-[#4a2511] shadow-2xs transition hover:border-[#4a2511]/50 hover:bg-white"
                                >
                                    <span className="text-[#8c7b70]">Akun:</span>{' '}
                                    <span className="font-bold">{adminUser.username || adminUser.name}</span>
                                </button>
                            )}
                            <div className="rounded-xl border border-[#e3dbd0] bg-white/90 px-3 py-1.5 text-xs font-semibold text-[#5c4b40] shadow-2xs">
                                <span className="text-[#8c7b70]">Menu:</span>{' '}
                                <span className="font-bold text-[#4a2511] tabular-nums">{safeMenus.length}</span>
                            </div>
                            <div className="rounded-xl border border-[#e3dbd0] bg-white/90 px-3 py-1.5 text-xs font-semibold text-[#5c4b40] shadow-2xs">
                                <span className="text-[#8c7b70]">Bahan:</span>{' '}
                                <span className="font-bold text-[#4a2511] tabular-nums">{safeBahans.length}</span>
                            </div>
                            {bahanHabisCount > 0 && (
                                <button
                                    type="button"
                                    onClick={() => handleSelectTab('bahan')}
                                    className="flex select-none touch-manipulation items-center gap-1.5 rounded-xl border border-red-200 bg-red-50 px-3 py-1.5 text-xs font-bold text-[#991b1b] transition hover:bg-red-100"
                                >
                                    <span className="h-2 w-2 rounded-full bg-[#dc2626]" />
                                    <span className="tabular-nums">{bahanHabisCount} habis</span>
                                </button>
                            )}
                        </div>
                    </div>

                    {/* Pill Navigation Tabs — Tablet & Desktop */}
                    <div className="no-scrollbar hidden overflow-x-auto bg-[#fcfbf9] px-5 py-2.5 md:block">
                        <div className="flex w-max items-center gap-1.5">
                            {tabOrder.map((id) => {
                                const isActive = tab === id;
                                const badgeCount =
                                    id === 'menu'
                                        ? safeMenus.length
                                        : id === 'bahan'
                                          ? safeBahans.length
                                          : null;
                                const showAlert = id === 'bahan' && bahanHabisCount > 0;

                                return (
                                    <button
                                        key={id}
                                        type="button"
                                        onClick={() => handleSelectTab(id)}
                                        className={`flex min-h-[42px] shrink-0 select-none items-center gap-2 rounded-xl px-4 text-sm font-semibold transition active:scale-[0.98] ${
                                            isActive
                                                ? 'bg-[#4a2511] text-white shadow-sm'
                                                : 'border border-transparent text-[#5c4b40] hover:border-[#e8e2dc] hover:bg-white hover:text-[#4a2511]'
                                        }`}
                                    >
                                        <TabIcon id={id} className="h-4 w-4 shrink-0" />
                                        <span>{TAB_META[id].label}</span>
                                        {badgeCount !== null && (
                                            <span
                                                className={`inline-flex min-w-[22px] items-center justify-center rounded-full px-1.5 py-0.5 text-[11px] font-bold tabular-nums ${
                                                    isActive
                                                        ? 'bg-white/20 text-white'
                                                        : showAlert
                                                          ? 'bg-red-100 text-[#991b1b]'
                                                          : 'bg-[#f0e8dc] text-[#6b5c52]'
                                                }`}
                                            >
                                                {badgeCount}
                                            </span>
                                        )}
                                    </button>
                                );
                            })}
                        </div>
                    </div>
                </div>

                {/* Konten Tab Aktif */}
                <div key={tab} className="animate-fade-up">
                    {tab === 'menu' && (
                        <TabMenu
                            menus={safeMenus}
                            onAdd={onAddMenu}
                            onEdit={onEditMenu}
                            onDelete={onDeleteMenu}
                        />
                    )}
                    {tab === 'bahan' && (
                        <TabBahan
                            bahans={safeBahans}
                            onAdd={onAddBahan}
                            onEdit={onEditBahan}
                            onDelete={onDeleteBahan}
                        />
                    )}
                    {tab === 'laporan' && (
                        <TabLaporan
                            reportDate={reportDate}
                            laporan={laporan}
                            onLoadTanggal={onLoadLaporan}
                            showToast={showToast}
                        />
                    )}
                    {tab === 'tampilan' && (
                        <TabTampilan
                            tampilan={tampilan}
                            onSaved={onTampilanSaved}
                            onUnauthorized={onUnauthorized}
                            showToast={showToast}
                        />
                    )}
                    {tab === 'profil' && (
                        <TabSetting
                            adminUser={adminUser}
                            onProfileUpdated={onProfileUpdated}
                            onUnauthorized={onUnauthorized}
                            onLogout={onLogout}
                            showToast={showToast}
                        />
                    )}
                </div>
            </div>

            {/* Bottom Navigation Bar — khusus Mobile (< md) */}
            <nav
                aria-label="Navigasi Panel Admin"
                className="fixed inset-x-0 bottom-0 z-20 border-t border-[#e8e2dc] bg-white/95 pt-1.5 pb-[max(0.5rem,env(safe-area-inset-bottom))] shadow-[0_-4px_20px_rgba(43,24,16,0.08)] backdrop-blur-md md:hidden"
            >
                <div className="grid grid-cols-5 px-1">
                    {tabOrder.map((id) => {
                        const isActive = tab === id;
                        const badgeCount =
                            id === 'menu'
                                ? safeMenus.length
                                : id === 'bahan'
                                  ? safeBahans.length
                                  : null;
                        const showAlert = id === 'bahan' && bahanHabisCount > 0;

                        return (
                            <button
                                key={id}
                                type="button"
                                onClick={() => handleSelectTab(id)}
                                className="relative flex min-h-[52px] select-none touch-manipulation flex-col items-center justify-center gap-0.5 rounded-xl px-1 transition active:scale-95"
                            >
                                <span
                                    className={`absolute top-0 h-[2.5px] w-7 rounded-full transition-all ${
                                        isActive ? 'bg-[#f5a623] opacity-100' : 'opacity-0'
                                    }`}
                                />

                                <div
                                    className={`relative flex h-7 w-10 items-center justify-center rounded-xl transition ${
                                        isActive ? 'bg-[#f5efe8] text-[#4a2511]' : 'text-[#8c7b70]'
                                    }`}
                                >
                                    <TabIcon id={id} className="h-[18px] w-[18px]" />
                                    {showAlert ? (
                                        <span className="absolute top-0.5 right-1.5 h-2 w-2 rounded-full border border-white bg-[#dc2626]" />
                                    ) : (
                                        badgeCount !== null &&
                                        badgeCount > 0 && (
                                            <span
                                                className={`absolute -top-0.5 right-0.5 inline-flex min-w-[16px] items-center justify-center rounded-full px-1 text-[9px] font-bold leading-tight tabular-nums ${
                                                    isActive
                                                        ? 'bg-[#4a2511] text-white'
                                                        : 'bg-[#e8dfd5] text-[#5c4b40]'
                                                }`}
                                            >
                                                {badgeCount > 99 ? '99+' : badgeCount}
                                            </span>
                                        )
                                    )}
                                </div>

                                <span
                                    className={`truncate text-[10px] leading-tight transition ${
                                        isActive ? 'font-bold text-[#4a2511]' : 'font-semibold text-[#8c7b70]'
                                    }`}
                                >
                                    {TAB_META[id].label}
                                </span>
                            </button>
                        );
                    })}
                </div>
            </nav>
        </>
    );
}