import React, { useEffect, useState } from 'react';

export default function Header({
    mode,
    setMode,
    isAdmin,
    adminUser = null,
    cartCount = 0,
    onOpenCart,
    onOpenLogin,
    tampilan,
}) {
    const [scrolled, setScrolled] = useState(false);
    const [homeSection, setHomeSection] = useState('home');
    const [mobileNavOpen, setMobileNavOpen] = useState(false);

    useEffect(() => {
        setMobileNavOpen(false);
    }, [mode]);

    useEffect(() => {
        const onScroll = () => {
            setScrolled(window.scrollY > 36);

            if (mode === 'kasir') {
                const el = document.querySelector('#speciality');
                if (el) {
                    const rect = el.getBoundingClientRect();
                    setHomeSection(rect.top <= 180 ? 'speciality' : 'home');
                }
            }
        };

        onScroll();
        window.addEventListener('scroll', onScroll, { passive: true });
        return () => window.removeEventListener('scroll', onScroll);
    }, [mode]);

    const isOverlay = mode === 'kasir' && !scrolled;

    const brandName = tampilan?.brand_name || 'Coffee Shop';
    const brandSubtitle = tampilan?.brand_subtitle || 'Kasir POS';
    const brandLogoUrl = tampilan?.brand_logo_url || null;

    const navItems = [
        { id: 'home', label: 'Home', active: mode === 'kasir' && homeSection === 'home' },
        { id: 'speciality', label: 'Speciality', active: mode === 'kasir' && homeSection === 'speciality' },
        { id: 'menu', label: 'Menu', active: mode === 'menu' },
        { id: 'tentang', label: 'Tentang', active: mode === 'tentang' },
    ];

    const handleNavSelect = (id) => {
        setMobileNavOpen(false);
        if (id === 'home') {
            setMode('kasir');
        } else if (id === 'speciality') {
            setMode('kasir', { scrollTo: '#speciality' });
        } else if (id === 'menu') {
            setMode('menu');
        } else if (id === 'tentang') {
            setMode('tentang');
        }
    };

    const handleProfileClick = () => {
        if (isAdmin) {
            setMode('admin', { tab: 'menu' });
        } else {
            onOpenLogin?.();
        }
    };

    return (
        <header
            className={`z-40 w-full transition-all duration-300 ${
                mode === 'kasir' ? 'fixed inset-x-0 top-0' : 'sticky top-0'
            } ${
                isOverlay
                    ? 'bg-transparent py-4 md:py-5'
                    : 'border-b border-[#e8e2dc] bg-white/95 py-2.5 shadow-sm backdrop-blur-md md:py-3'
            }`}
        >
            <div className="mx-auto flex w-full max-w-[1600px] items-center justify-between gap-4 px-4 sm:px-6 lg:px-10">
                {/* Brand */}
                <button
                    type="button"
                    onClick={() => handleNavSelect('home')}
                    className="flex min-w-0 shrink-0 select-none touch-manipulation items-center gap-2.5 text-left transition active:scale-95"
                >
                    {brandLogoUrl ? (
                        <img
                            src={brandLogoUrl}
                            alt={brandName}
                            className={`h-10 w-10 shrink-0 rounded-xl object-cover shadow-sm transition ${
                                isOverlay ? 'border border-white/40' : 'border border-[#e8e2dc]'
                            }`}
                        />
                    ) : isOverlay ? (
                        <svg
                            viewBox="0 0 48 40"
                            fill="currentColor"
                            aria-hidden="true"
                            className="h-9 w-11 shrink-0 text-white drop-shadow-[0_2px_6px_rgba(0,0,0,0.45)]"
                        >
                            <path d="M8 7h24a2 2 0 0 1 2 2v2h3.5A6.5 6.5 0 0 1 44 17.5 6.5 6.5 0 0 1 37.5 24H33a11 11 0 0 1-11 9h-4A11 11 0 0 1 7 22V9a2 2 0 0 1 1-2zm26 8v5h3.5a2.5 2.5 0 0 0 0-5H34z" />
                            <rect x="4" y="34" width="32" height="3.2" rx="1.6" />
                        </svg>
                    ) : (
                        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#4a2511] text-white shadow-sm">
                            <svg
                                viewBox="0 0 48 40"
                                fill="currentColor"
                                aria-hidden="true"
                                className="h-5 w-6"
                            >
                                <path d="M8 7h24a2 2 0 0 1 2 2v2h3.5A6.5 6.5 0 0 1 44 17.5 6.5 6.5 0 0 1 37.5 24H33a11 11 0 0 1-11 9h-4A11 11 0 0 1 7 22V9a2 2 0 0 1 1-2zm26 8v5h3.5a2.5 2.5 0 0 0 0-5H34z" />
                                <rect x="4" y="34" width="32" height="3.2" rx="1.6" />
                            </svg>
                        </div>
                    )}

                    <div className="min-w-0 leading-tight">
                        <div
                            className={`font-cafe truncate text-lg font-bold tracking-tight transition sm:text-xl lg:text-2xl ${
                                isOverlay
                                    ? 'text-white drop-shadow-[0_2px_6px_rgba(0,0,0,0.45)]'
                                    : 'text-[#4a2511]'
                            }`}
                        >
                            {brandName}
                        </div>
                        {(!isOverlay || brandSubtitle) && (
                            <div
                                className={`truncate text-[10px] font-semibold uppercase tracking-[0.16em] transition ${
                                    isOverlay ? 'text-white/80 drop-shadow-sm' : 'text-[#9c8270]'
                                }`}
                            >
                                {mode === 'admin' ? 'Admin Panel' : brandSubtitle}
                            </div>
                        )}
                    </div>
                </button>

                {/* Navigasi Desktop */}
                <div className="flex min-w-0 items-center gap-5 lg:gap-7">
                    <nav className="hidden items-center gap-5 md:flex lg:gap-7">
                        {navItems.map((item) => (
                            <button
                                key={item.id}
                                type="button"
                                onClick={() => handleNavSelect(item.id)}
                                className={`relative shrink-0 select-none text-sm transition after:absolute after:-bottom-1 after:left-0 after:h-[2px] after:bg-[#f5a623] after:transition-all ${
                                    item.active
                                        ? 'font-bold text-[#4a2511] after:w-full'
                                        : 'font-semibold text-[#5c4b40] hover:text-[#4a2511] after:w-0 hover:after:w-full'
                                }`}
                            >
                                {item.label}
                            </button>
                        ))}
                    </nav>

                    <div className="flex shrink-0 items-center gap-2">
                        {mode === 'admin' ? (
                            <>
                                {isAdmin && adminUser && (
                                    <button
                                        type="button"
                                        onClick={() => setMode('admin', { tab: 'profil' })}
                                        className="inline-flex min-h-[38px] select-none items-center gap-1.5 rounded-xl border border-[#e3dbd0] bg-[#faf7f2] px-3 text-xs font-semibold text-[#4a2511] transition hover:border-[#4a2511]/40"
                                    >
                                        <span className="h-2 w-2 rounded-full bg-[#16a34a]" />
                                        <span>{adminUser.username || adminUser.name}</span>
                                    </button>
                                )}
                                <button
                                    type="button"
                                    onClick={() => handleNavSelect('home')}
                                    className="inline-flex min-h-[38px] select-none items-center rounded-xl border border-[#d8cbbd] bg-white px-4 text-xs font-bold text-[#4a2511] transition hover:bg-[#faf7f2] active:scale-95"
                                >
                                    ← Beranda
                                </button>
                            </>
                        ) : (
                            <>
                                <button
                                    type="button"
                                    onClick={onOpenCart}
                                    title="Keranjang Pesanan"
                                    aria-label={`Keranjang Pesanan (${cartCount} item)`}
                                    className={`relative flex h-10 w-10 select-none touch-manipulation items-center justify-center rounded-full border transition active:scale-95 ${
                                        cartCount > 0
                                            ? 'border-[#4a2511] bg-[#4a2511] text-white shadow-sm hover:bg-[#34180a]'
                                            : isOverlay
                                              ? 'border-[#4a2511]/25 bg-white/80 text-[#4a2511] backdrop-blur-sm hover:border-[#4a2511] hover:bg-[#4a2511] hover:text-white'
                                              : 'border-[#dfd5c9] bg-[#faf7f2] text-[#4a2511] hover:border-[#4a2511] hover:bg-[#4a2511] hover:text-white'
                                    }`}
                                >
                                    <svg
                                        viewBox="0 0 24 24"
                                        fill="none"
                                        stroke="currentColor"
                                        strokeWidth="2"
                                        strokeLinecap="round"
                                        strokeLinejoin="round"
                                        aria-hidden="true"
                                        className="h-[18px] w-[18px]"
                                    >
                                        <path d="M6 2 3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4Z" />
                                        <path d="M3 6h18" />
                                        <path d="M16 10a4 4 0 0 1-8 0" />
                                    </svg>
                                    {cartCount > 0 && (
                                        <span className="absolute -top-1 -right-1 inline-flex min-w-[20px] items-center justify-center rounded-full border-2 border-white bg-[#f5a623] px-1 text-[10px] font-extrabold leading-tight text-[#2b1810] tabular-nums">
                                            {cartCount > 99 ? '99+' : cartCount}
                                        </span>
                                    )}
                                </button>

                                <button
                                    type="button"
                                    onClick={handleProfileClick}
                                    title={isAdmin ? 'Buka Panel Admin' : 'Login'}
                                    aria-label={isAdmin ? 'Buka Panel Admin' : 'Login'}
                                    className={`relative flex h-10 w-10 select-none touch-manipulation items-center justify-center rounded-full border transition active:scale-95 ${
                                        isAdmin
                                            ? 'border-[#4a2511] bg-[#4a2511] text-white shadow-sm hover:bg-[#34180a]'
                                            : isOverlay
                                              ? 'border-[#4a2511]/25 bg-white/80 text-[#4a2511] backdrop-blur-sm hover:border-[#4a2511] hover:bg-[#4a2511] hover:text-white'
                                              : 'border-[#dfd5c9] bg-[#faf7f2] text-[#4a2511] hover:border-[#4a2511] hover:bg-[#4a2511] hover:text-white'
                                    }`}
                                >
                                    <svg
                                        viewBox="0 0 24 24"
                                        fill="none"
                                        stroke="currentColor"
                                        strokeWidth="2"
                                        strokeLinecap="round"
                                        strokeLinejoin="round"
                                        className="h-[18px] w-[18px]"
                                    >
                                        <circle cx="12" cy="8" r="4" />
                                        <path d="M5 20a7 7 0 0 1 14 0" />
                                    </svg>
                                    {isAdmin && (
                                        <span className="absolute -top-0.5 -right-0.5 h-2.5 w-2.5 rounded-full border-2 border-white bg-[#f5a623]" />
                                    )}
                                </button>

                                <button
                                    type="button"
                                    onClick={() => setMobileNavOpen((prev) => !prev)}
                                    aria-expanded={mobileNavOpen}
                                    aria-label={mobileNavOpen ? 'Tutup menu navigasi' : 'Buka menu navigasi'}
                                    className={`flex h-10 w-10 select-none touch-manipulation items-center justify-center rounded-full border transition active:scale-95 md:hidden ${
                                        mobileNavOpen
                                            ? 'border-[#4a2511] bg-[#4a2511] text-white shadow-sm'
                                            : isOverlay
                                              ? 'border-[#4a2511]/25 bg-white/80 text-[#4a2511] backdrop-blur-sm hover:border-[#4a2511] hover:bg-[#4a2511] hover:text-white'
                                              : 'border-[#dfd5c9] bg-[#faf7f2] text-[#4a2511] hover:border-[#4a2511] hover:bg-[#4a2511] hover:text-white'
                                    }`}
                                >
                                    {mobileNavOpen ? (
                                        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" className="h-[18px] w-[18px]">
                                            <path d="M18 6 6 18" />
                                            <path d="m6 6 12 12" />
                                        </svg>
                                    ) : (
                                        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" className="h-[18px] w-[18px]">
                                            <path d="M4 7h16" />
                                            <path d="M4 12h16" />
                                            <path d="M4 17h16" />
                                        </svg>
                                    )}
                                </button>
                            </>
                        )}
                    </div>
                </div>
            </div>

            {mode !== 'admin' && mobileNavOpen && (
                <nav
                    aria-label="Navigasi Mobile"
                    className="mx-4 mt-2.5 overflow-hidden rounded-2xl border border-[#e3dbd0] bg-white/98 p-2 shadow-xl backdrop-blur-md sm:mx-6 md:hidden"
                >
                    <div className="grid grid-cols-2 gap-1.5">
                        {navItems.map((item) => (
                            <button
                                key={item.id}
                                type="button"
                                onClick={() => handleNavSelect(item.id)}
                                className={`flex min-h-[42px] select-none touch-manipulation items-center justify-center rounded-xl px-3 text-xs font-bold transition active:scale-[0.98] ${
                                    item.active
                                        ? 'bg-[#4a2511] text-white shadow-2xs'
                                        : 'bg-[#faf7f2] text-[#5c4b40] hover:bg-[#f0e8dc] hover:text-[#4a2511]'
                                }`}
                            >
                                {item.label}
                            </button>
                        ))}
                    </div>
                </nav>
            )}
        </header>
    );
}