import React, { useMemo, useState } from 'react';
import { formatRp } from '../lib/format';

const COFFEE_IMAGES = [
    'https://images.unsplash.com/photo-1510591509098-f4fdc6d0ff04?auto=format&fit=crop&w=600&q=80',
    'https://images.unsplash.com/photo-1514432324607-a09d9b4aefdd?auto=format&fit=crop&w=600&q=80',
    'https://images.unsplash.com/photo-1572442388796-11668a67e53d?auto=format&fit=crop&w=600&q=80',
    'https://images.unsplash.com/photo-1461023058943-07fcbe16d735?auto=format&fit=crop&w=600&q=80',
    'https://images.unsplash.com/photo-1509042239860-f550ce710b93?auto=format&fit=crop&w=600&q=80',
    'https://images.unsplash.com/photo-1495474472287-4d71bcdd2085?auto=format&fit=crop&w=600&q=80',
];

const toStorageUrl = (path) =>
    path ? `/storage/${String(path).replace(/^\/+/, '')}` : null;

const getMenuStockInfo = (menu) => {
    const list = Array.isArray(menu?.bahans) ? menu.bahans : [];
    if (list.length === 0) return { known: false, available: true, maxPorsi: null };

    const allHaveStok = list.every(
        (b) => b?.stok !== undefined && b?.stok !== null && Number(b?.pivot?.qty) > 0
    );
    if (!allHaveStok) return { known: false, available: true, maxPorsi: null };

    const rawMin = Math.min(
        ...list.map((b) => Math.floor((Number(b.stok) || 0) / (Number(b.pivot.qty) || 1)))
    );
    const maxPorsi = Math.max(0, rawMin);
    return { known: true, available: maxPorsi > 0, maxPorsi };
};

export default function MenuPage({
    menus = [],
    onSelectMenu,
    onAddToCart,
    cartMap = {},
    tampilan,
    onNavigate,
    isAdmin = false,
}) {
    const [search, setSearch] = useState('');
    const [filterMode, setFilterMode] = useState('semua');
    const [sortBy, setSortBy] = useState('default');
    const [viewMode, setViewMode] = useState('grid');

    const safeMenus = Array.isArray(menus) ? menus : [];
    const specialityLabel = tampilan?.speciality_label || 'Our Menu';
    const specialityTitle = tampilan?.speciality_title || 'Our Speciality';

    const fotoCount = useMemo(
        () => safeMenus.filter((m) => Boolean(m.gambar)).length,
        [safeMenus]
    );
    const resepCount = useMemo(
        () => safeMenus.filter((m) => Array.isArray(m.bahans) && m.bahans.length > 0).length,
        [safeMenus]
    );

    const processedMenus = useMemo(() => {
        const q = search.trim().toLowerCase();
        const filtered = safeMenus.filter((m) => {
            if (filterMode === 'foto' && !m.gambar) return false;
            if (filterMode === 'resep' && (!Array.isArray(m.bahans) || m.bahans.length === 0)) {
                return false;
            }
            if (!q) return true;
            const inNama = (m.nama || '').toLowerCase().includes(q);
            const inDesc = (m.deskripsi || '').toLowerCase().includes(q);
            const inBahan = (Array.isArray(m.bahans) ? m.bahans : []).some((b) =>
                (b.nama || '').toLowerCase().includes(q)
            );
            return inNama || inDesc || inBahan;
        });

        const sorted = [...filtered];
        if (sortBy === 'harga_asc') {
            sorted.sort((a, b) => (Number(a.harga) || 0) - (Number(b.harga) || 0));
        } else if (sortBy === 'harga_desc') {
            sorted.sort((a, b) => (Number(b.harga) || 0) - (Number(a.harga) || 0));
        } else if (sortBy === 'nama_asc') {
            sorted.sort((a, b) => String(a.nama || '').localeCompare(String(b.nama || ''), 'id'));
        }
        return sorted;
    }, [safeMenus, search, filterMode, sortBy]);

    const resetFilters = () => {
        setSearch('');
        setFilterMode('semua');
        setSortBy('default');
    };

    const renderStockBadge = (stockInfo) => {
        if (!stockInfo.known) return null;
        if (!stockInfo.available) {
            return (
                <span className="inline-flex items-center gap-1 rounded-full border border-red-200 bg-red-50 px-1.5 py-0.5 text-[9px] font-bold text-[#991b1b] sm:px-2 sm:text-[10px]">
                    <span className="h-1.5 w-1.5 rounded-full bg-[#dc2626]" />
                    Habis
                </span>
            );
        }
        if (stockInfo.maxPorsi <= 5) {
            return (
                <span className="inline-flex items-center gap-1 rounded-full border border-amber-200 bg-amber-50 px-1.5 py-0.5 text-[9px] font-bold text-amber-800 tabular-nums sm:px-2 sm:text-[10px]">
                    <span className="h-1.5 w-1.5 rounded-full bg-[#f59e0b]" />
                    ~{stockInfo.maxPorsi}
                </span>
            );
        }
        return (
            <span className="inline-flex items-center gap-1 rounded-full border border-emerald-200 bg-emerald-50/90 px-1.5 py-0.5 text-[9px] font-bold text-[#166534] tabular-nums sm:px-2 sm:text-[10px]">
                <span className="h-1.5 w-1.5 rounded-full bg-[#16a34a]" />
                ~{stockInfo.maxPorsi}
            </span>
        );
    };

    const renderCartBadge = (qty) => {
        if (!qty || qty <= 0) return null;
        return (
            <span className="inline-flex items-center gap-1 rounded-full border border-[#f5a623]/70 bg-[#2b1810]/90 px-2 py-0.5 text-[9px] font-bold text-white shadow-md backdrop-blur-xs tabular-nums sm:px-2.5 sm:text-[10px]">
                <svg
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2.2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    aria-hidden="true"
                    className="h-2.5 w-2.5 text-[#f5a623] sm:h-3 sm:w-3"
                >
                    <path d="M6 2 3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4Z" />
                    <path d="M3 6h18" />
                    <path d="M16 10a4 4 0 0 1-8 0" />
                </svg>
                {qty.toLocaleString('id-ID')}×
            </span>
        );
    };

    const renderBahanTags = (menu) => {
        const list = Array.isArray(menu?.bahans) ? menu.bahans : [];
        if (list.length === 0) return null;
        const preview = list.slice(0, 2);
        const sisa = list.length - preview.length;

        return (
            <div className="mt-2 flex flex-wrap gap-1 sm:mt-2.5 sm:gap-1.5">
                {preview.map((b) => (
                    <span
                        key={b.id}
                        className="rounded-md border border-[#eee6dc] bg-[#faf7f2] px-1.5 py-0.5 text-[9px] font-semibold text-[#6b5c52] sm:px-2 sm:text-[10px]"
                    >
                        {b.nama}
                    </span>
                ))}
                {sisa > 0 && (
                    <span className="rounded-md bg-[#f0e8dc] px-1.5 py-0.5 text-[9px] font-semibold text-[#6b5c52] sm:px-2 sm:text-[10px]">
                        +{sisa}
                    </span>
                )}
            </div>
        );
    };

    return (
        <div className="w-full">
            {/* Hero Header Halaman Menu */}
            <section className="hero-bg-pattern border-b border-[#e3dbd0]">
                <div className="mx-auto w-full max-w-[1440px] px-4 py-8 sm:px-6 sm:py-12 lg:px-10">
                    <nav className="mb-3 flex items-center gap-2 text-xs font-semibold text-[#7a685b] sm:mb-4">
                        <button
                            type="button"
                            onClick={() => onNavigate?.('kasir')}
                            className="transition hover:text-[#4a2511]"
                        >
                            Home
                        </button>
                        <span>/</span>
                        <span className="text-[#4a2511]">Menu</span>
                    </nav>

                    <div className="flex flex-col justify-between gap-5 md:flex-row md:items-end">
                        <div className="animate-fade-up max-w-2xl">
                            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#d97706]">
                                {specialityLabel}
                            </p>
                            <h1 className="font-cafe mt-1 text-2xl font-bold text-[#4a2511] sm:mt-1.5 sm:text-4xl lg:text-5xl">
                                Daftar Menu Lengkap
                            </h1>
                            <p className="mt-2 text-xs leading-relaxed text-[#5c4b40] sm:mt-2.5 sm:text-base">
                                Klik <b>+ Pesan</b> untuk memasukkan ke keranjang, lalu selesaikan semua pesanan sekaligus.
                            </p>
                        </div>

                        <div className="flex flex-wrap items-center gap-2.5">
                            <div className="rounded-2xl border border-[#dfd5c9] bg-white/90 px-4 py-2 shadow-2xs sm:py-2.5">
                                <div className="text-[10px] font-bold uppercase tracking-wider text-[#8c7b70]">
                                    Total Sajian
                                </div>
                                <div className="text-lg font-extrabold text-[#4a2511] tabular-nums sm:text-xl">
                                    {safeMenus.length} menu
                                </div>
                            </div>
                            {isAdmin && (
                                <button
                                    type="button"
                                    onClick={() => onNavigate?.('admin', { tab: 'menu' })}
                                    className="btn-cafe min-h-[44px] rounded-xl px-4 text-xs font-bold sm:min-h-[46px] sm:text-sm"
                                >
                                    Kelola di Admin
                                </button>
                            )}
                        </div>
                    </div>
                </div>
            </section>

            {/* Konten Utama */}
            <div className="mx-auto w-full max-w-[1440px] px-3.5 py-6 sm:px-6 sm:py-8 lg:px-10 lg:py-10">
                {/* Toolbar Filter, Pencarian, Sort, & View Switch */}
                <div className="mb-6 space-y-3 rounded-2xl border border-[#e8e2dc] bg-white p-3.5 shadow-xs sm:mb-7 sm:rounded-3xl sm:p-4 lg:flex lg:items-center lg:justify-between lg:gap-4 lg:space-y-0">
                    <div className="relative w-full lg:max-w-sm">
                        <svg
                            viewBox="0 0 24 24"
                            fill="none"
                            stroke="currentColor"
                            strokeWidth="2"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[#9c8c80]"
                        >
                            <circle cx="11" cy="11" r="8" />
                            <path d="m21 21-4.3-4.3" />
                        </svg>
                        <input
                            type="text"
                            value={search}
                            onChange={(e) => setSearch(e.target.value)}
                            placeholder="Cari nama menu, deskripsi, atau bahan..."
                            className="min-h-[42px] w-full rounded-xl border border-[#d9cfc5] bg-[#fcfbf9] pr-9 pl-10 text-sm text-[#2b1810] placeholder-[#9c8c80] transition focus:border-[#4a2511] focus:bg-white focus:outline-none"
                        />
                        {search && (
                            <button
                                type="button"
                                onClick={() => setSearch('')}
                                aria-label="Bersihkan pencarian"
                                className="absolute top-1/2 right-2.5 -translate-y-1/2 rounded-md px-1.5 py-0.5 text-xs text-[#8c7b70] hover:bg-[#f0e8dc]"
                            >
                                ✕
                            </button>
                        )}
                    </div>

                    <div className="flex flex-wrap items-center gap-2 sm:gap-2.5">
                        <div className="flex items-center gap-1 rounded-xl border border-[#ece6df] bg-[#faf7f2] p-1">
                            {[
                                { id: 'semua', label: `Semua (${safeMenus.length})` },
                                { id: 'foto', label: `Foto (${fotoCount})` },
                                { id: 'resep', label: `Resep (${resepCount})` },
                            ].map((pill) => (
                                <button
                                    key={pill.id}
                                    type="button"
                                    onClick={() => setFilterMode(pill.id)}
                                    className={`min-h-[34px] rounded-lg px-2.5 text-xs font-semibold transition sm:px-3 ${
                                        filterMode === pill.id
                                            ? 'bg-white text-[#4a2511] shadow-2xs'
                                            : 'text-[#7a685b] hover:text-[#4a2511]'
                                    }`}
                                >
                                    {pill.label}
                                </button>
                            ))}
                        </div>

                        <select
                            value={sortBy}
                            onChange={(e) => setSortBy(e.target.value)}
                            aria-label="Urutkan menu"
                            className="min-h-[40px] rounded-xl border border-[#d9cfc5] bg-white px-3 text-xs font-semibold text-[#4a2511] focus:border-[#4a2511] focus:outline-none sm:min-h-[42px] sm:text-sm"
                        >
                            <option value="default">Urutkan: Default</option>
                            <option value="harga_asc">Harga Terendah</option>
                            <option value="harga_desc">Harga Tertinggi</option>
                            <option value="nama_asc">Nama A–Z</option>
                        </select>

                        <div className="flex items-center rounded-xl border border-[#ece6df] bg-[#faf7f2] p-1">
                            <button
                                type="button"
                                onClick={() => setViewMode('grid')}
                                aria-label="Tampilan Grid"
                                className={`flex h-8 w-8 items-center justify-center rounded-lg transition ${
                                    viewMode === 'grid'
                                        ? 'bg-white text-[#4a2511] shadow-2xs'
                                        : 'text-[#8c7b70] hover:text-[#4a2511]'
                                }`}
                            >
                                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="h-4 w-4">
                                    <rect width="7" height="7" x="3" y="3" rx="1" />
                                    <rect width="7" height="7" x="14" y="3" rx="1" />
                                    <rect width="7" height="7" x="14" y="14" rx="1" />
                                    <rect width="7" height="7" x="3" y="14" rx="1" />
                                </svg>
                            </button>
                            <button
                                type="button"
                                onClick={() => setViewMode('list')}
                                aria-label="Tampilan Daftar"
                                className={`flex h-8 w-8 items-center justify-center rounded-lg transition ${
                                    viewMode === 'list'
                                        ? 'bg-white text-[#4a2511] shadow-2xs'
                                        : 'text-[#8c7b70] hover:text-[#4a2511]'
                                }`}
                            >
                                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="h-4 w-4">
                                    <line x1="8" x2="21" y1="6" y2="6" />
                                    <line x1="8" x2="21" y1="12" y2="12" />
                                    <line x1="8" x2="21" y1="18" y2="18" />
                                    <line x1="3" x2="3.01" y1="6" y2="6" />
                                    <line x1="3" x2="3.01" y1="12" y2="12" />
                                    <line x1="3" x2="3.01" y1="18" y2="18" />
                                </svg>
                            </button>
                        </div>
                    </div>
                </div>

                {/* Info Jumlah Hasil */}
                <div className="mb-4 flex flex-wrap items-center justify-between gap-2 text-xs text-[#7a685b]">
                    <span>
                        Menampilkan <b className="text-[#4a2511]">{processedMenus.length}</b> dari{' '}
                        <b className="text-[#4a2511]">{safeMenus.length}</b> menu
                        {specialityTitle ? ` · ${specialityTitle}` : ''}
                    </span>
                    {(search || filterMode !== 'semua' || sortBy !== 'default') && (
                        <button
                            type="button"
                            onClick={resetFilters}
                            className="font-bold text-[#4a2511] underline-offset-2 hover:underline"
                        >
                            Reset Filter
                        </button>
                    )}
                </div>

                {/* Empty / Not Found */}
                {safeMenus.length === 0 ? (
                    <div className="animate-fade-up rounded-3xl border border-[#e8e2dc] bg-white px-6 py-16 text-center shadow-xs">
                        <div className="mx-auto mb-3 flex h-16 w-16 items-center justify-center rounded-2xl border border-[#e8e2dc] bg-[#faf7f2] text-[#8c6244]">
                            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" className="h-8 w-8">
                                <path d="M17 8h1a4 4 0 1 1 0 8h-1" />
                                <path d="M3 8h14v9a4 4 0 0 1-4 4H7a4 4 0 0 1-4-4Z" />
                            </svg>
                        </div>
                        <h2 className="font-cafe text-xl font-bold text-[#4a2511]">
                            Belum Ada Menu Tersedia
                        </h2>
                        <p className="mx-auto mt-1.5 max-w-md text-sm text-[#7a685b]">
                            {isAdmin
                                ? 'Tambahkan bahan baku dan menu pertama Anda lewat Panel Admin agar tampil di halaman ini.'
                                : 'Menu sedang disiapkan. Silakan kembali sebentar lagi.'}
                        </p>
                        {isAdmin && (
                            <button
                                type="button"
                                onClick={() => onNavigate?.('admin', { tab: 'menu' })}
                                className="btn-cafe mt-5 inline-flex min-h-[44px] items-center rounded-xl px-6 text-sm font-bold"
                            >
                                Buka Panel Admin
                            </button>
                        )}
                    </div>
                ) : processedMenus.length === 0 ? (
                    <div className="animate-fade-up rounded-3xl border border-[#e8e2dc] bg-white px-6 py-14 text-center shadow-xs">
                        <p className="text-sm font-bold text-[#4a2511]">
                            Tidak ada menu yang cocok dengan filter saat ini.
                        </p>
                        <button
                            type="button"
                            onClick={resetFilters}
                            className="mt-4 rounded-xl border border-[#d4cbc2] bg-[#faf7f2] px-5 py-2 text-xs font-bold text-[#4a2511] transition hover:bg-[#f0e8dc]"
                        >
                            Tampilkan Semua Menu
                        </button>
                    </div>
                ) : viewMode === 'grid' ? (
                    /* TAMPILAN GRID: 2 kolom di HP, 3 di LG, 4 di XL */
                    <div className="grid grid-cols-2 gap-3 sm:grid-cols-2 sm:gap-6 lg:grid-cols-3 xl:grid-cols-4">
                        {processedMenus.map((m, idx) => {
                            const fallbackImg = COFFEE_IMAGES[idx % COFFEE_IMAGES.length];
                            const menuImg = toStorageUrl(m.gambar) || fallbackImg;
                            const stockInfo = getMenuStockInfo(m);
                            const inCartQty = Number(cartMap[m.id]) || 0;

                            return (
                                <div
                                    key={m.id}
                                    onClick={() => onSelectMenu(m)}
                                    style={{ animationDelay: `${Math.min(idx, 8) * 55}ms` }}
                                    className={`animate-fade-up group flex cursor-pointer flex-col overflow-hidden rounded-xl border bg-white shadow-sm transition duration-300 hover:-translate-y-1.5 hover:shadow-xl active:scale-[0.98] sm:rounded-2xl ${
                                        inCartQty > 0
                                            ? 'border-[#f5a623] ring-1 ring-[#f5a623]/40'
                                            : 'border-[#ece6df]'
                                    }`}
                                >
                                    <div className="relative h-32 w-full overflow-hidden bg-white sm:h-52">
                                        <img
                                            src={menuImg}
                                            alt={m.nama}
                                            onError={(e) => {
                                                e.currentTarget.onerror = null;
                                                e.currentTarget.src = fallbackImg;
                                            }}
                                            className="h-full w-full object-cover transition duration-500 group-hover:scale-110"
                                        />
                                        {stockInfo.known && (
                                            <div className="absolute top-2 left-2 z-20 sm:top-3 sm:left-3">
                                                {renderStockBadge(stockInfo)}
                                            </div>
                                        )}
                                        {inCartQty > 0 && (
                                            <div className="absolute top-2 right-2 z-20 sm:top-3 sm:right-3">
                                                {renderCartBadge(inCartQty)}
                                            </div>
                                        )}
                                    </div>

                                    <div className="relative z-10 -mt-7 flex flex-1 flex-col justify-between bg-transparent sm:-mt-11">
                                        <svg
                                            viewBox="0 0 500 70"
                                            preserveAspectRatio="none"
                                            aria-hidden="true"
                                            className="pointer-events-none block h-7 w-full sm:h-11"
                                        >
                                            <path
                                                d="M0,45 C150,82 320,0 500,38 L500,72 L0,72 Z"
                                                fill="#ffffff"
                                            />
                                        </svg>

                                        <div className="-mt-[2px] flex flex-1 flex-col justify-between bg-white px-3 pt-1 pb-3.5 sm:px-5 sm:pb-5">
                                            <div>
                                                <h2 className="font-cafe line-clamp-1 text-sm font-bold text-[#4a2511] transition group-hover:text-[#d97706] sm:text-lg">
                                                    {m.nama}
                                                </h2>
                                                <p className="mt-1 line-clamp-2 text-[11px] leading-snug text-[#8c7b70] sm:mt-1.5 sm:text-xs sm:leading-relaxed">
                                                    {m.deskripsi ||
                                                        `Racikan segar dengan ${m.bahans?.length || 0} bahan pilihan.`}
                                                </p>
                                                {renderBahanTags(m)}
                                            </div>

                                            <div className="mt-3 flex flex-col gap-2 border-t border-[#f5eee6] pt-2.5 sm:mt-5 sm:flex-row sm:items-center sm:justify-between sm:pt-3.5">
                                                <span className="text-sm font-extrabold text-[#4a2511] tabular-nums sm:text-lg">
                                                    {formatRp(m.harga)}
                                                </span>
                                                <button
                                                    type="button"
                                                    onClick={(e) => {
                                                        e.stopPropagation();
                                                        if (onAddToCart) {
                                                            onAddToCart(m, 1);
                                                        } else {
                                                            onSelectMenu(m);
                                                        }
                                                    }}
                                                    className="btn-cafe w-full select-none touch-manipulation rounded-[2px] px-2.5 py-1.5 text-[11px] font-bold sm:w-auto sm:px-4 sm:text-xs"
                                                >
                                                    {inCartQty > 0 ? '+ Tambah' : '+ Pesan'}
                                                </button>
                                            </div>
                                        </div>
                                    </div>
                                </div>
                            );
                        })}
                    </div>
                ) : (
                    /* TAMPILAN LIST KOMPAK */
                    <div className="space-y-3">
                        {processedMenus.map((m, idx) => {
                            const fallbackImg = COFFEE_IMAGES[idx % COFFEE_IMAGES.length];
                            const menuImg = toStorageUrl(m.gambar) || fallbackImg;
                            const stockInfo = getMenuStockInfo(m);
                            const inCartQty = Number(cartMap[m.id]) || 0;

                            return (
                                <div
                                    key={m.id}
                                    onClick={() => onSelectMenu(m)}
                                    style={{ animationDelay: `${Math.min(idx, 10) * 40}ms` }}
                                    className={`animate-fade-up group flex cursor-pointer flex-col gap-3 rounded-2xl border bg-white p-3.5 shadow-2xs transition hover:border-[#4a2511]/40 hover:shadow-md active:scale-[0.99] sm:flex-row sm:items-center sm:justify-between sm:p-4 ${
                                        inCartQty > 0
                                            ? 'border-[#f5a623] ring-1 ring-[#f5a623]/30'
                                            : 'border-[#ece6df]'
                                    }`}
                                >
                                    <div className="flex min-w-0 items-center gap-3.5">
                                        <img
                                            src={menuImg}
                                            alt={m.nama}
                                            onError={(e) => {
                                                e.currentTarget.onerror = null;
                                                e.currentTarget.src = fallbackImg;
                                            }}
                                            className="h-16 w-16 shrink-0 rounded-xl border border-[#ece6df] object-cover sm:h-20 sm:w-20"
                                        />
                                        <div className="min-w-0 flex-1">
                                            <div className="flex flex-wrap items-center gap-2">
                                                <h2 className="font-cafe truncate text-base font-bold text-[#4a2511] transition group-hover:text-[#d97706] sm:text-lg">
                                                    {m.nama}
                                                </h2>
                                                {renderStockBadge(stockInfo)}
                                                {inCartQty > 0 && renderCartBadge(inCartQty)}
                                            </div>
                                            <p className="mt-0.5 line-clamp-1 text-xs text-[#8c7b70]">
                                                {m.deskripsi ||
                                                    `Racikan segar dengan ${m.bahans?.length || 0} bahan pilihan.`}
                                            </p>
                                            {renderBahanTags(m)}
                                        </div>
                                    </div>

                                    <div className="flex shrink-0 items-center justify-between gap-4 border-t border-[#f3ede6] pt-3 sm:border-t-0 sm:pt-0">
                                        <span className="text-lg font-extrabold text-[#4a2511] tabular-nums">
                                            {formatRp(m.harga)}
                                        </span>
                                        <button
                                            type="button"
                                            onClick={(e) => {
                                                e.stopPropagation();
                                                if (onAddToCart) {
                                                    onAddToCart(m, 1);
                                                } else {
                                                    onSelectMenu(m);
                                                }
                                            }}
                                            className="btn-cafe select-none touch-manipulation rounded-[2px] px-4 py-2 text-xs font-bold"
                                        >
                                            {inCartQty > 0 ? '+ Tambah' : '+ Pesan'}
                                        </button>
                                    </div>
                                </div>
                            );
                        })}
                    </div>
                )}

                {/* Banner Bawah ke Halaman Tentang */}
                <section className="hero-bg-pattern mt-14 flex flex-col items-start justify-between gap-4 rounded-3xl border border-[#e3dbd0] p-6 sm:flex-row sm:items-center sm:p-8">
                    <div>
                        <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-[#d97706]">
                            Cerita Kami
                        </p>
                        <h3 className="font-cafe mt-1 text-xl font-bold text-[#4a2511]">
                            Ingin tahu lebih dekat tentang kami?
                        </h3>
                    </div>
                    <button
                        type="button"
                        onClick={() => onNavigate?.('tentang')}
                        className="rounded-xl border border-[#4a2511] bg-white px-5 py-2.5 text-xs font-bold text-[#4a2511] transition hover:bg-[#4a2511] hover:text-white active:scale-95 sm:text-sm"
                    >
                        Buka Halaman Tentang →
                    </button>
                </section>
            </div>
        </div>
    );
}