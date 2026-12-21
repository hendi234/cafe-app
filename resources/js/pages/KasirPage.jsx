import React, { useEffect, useState } from 'react';
import { formatRp } from '../lib/format';

const DEFAULT_HERO_SLIDES = [
    {
        src: 'https://images.unsplash.com/photo-1495474472287-4d71bcdd2085?auto=format&fit=crop&w=1200&q=80',
        alt: 'Coffee Pour Over',
    },
    {
        src: 'https://images.unsplash.com/photo-1509042239860-f550ce710b93?auto=format&fit=crop&w=1200&q=80',
        alt: 'Latte Art',
    },
    {
        src: 'https://images.unsplash.com/photo-1461023058943-07fcbe16d735?auto=format&fit=crop&w=1200&q=80',
        alt: 'Iced Coffee',
    },
    {
        src: 'https://images.unsplash.com/photo-1514432324607-a09d9b4aefdd?auto=format&fit=crop&w=1200&q=80',
        alt: 'Hot Americano',
    },
];

const COFFEE_IMAGES = [
    'https://images.unsplash.com/photo-1510591509098-f4fdc6d0ff04?auto=format&fit=crop&w=600&q=80',
    'https://images.unsplash.com/photo-1514432324607-a09d9b4aefdd?auto=format&fit=crop&w=600&q=80',
    'https://images.unsplash.com/photo-1572442388796-11668a67e53d?auto=format&fit=crop&w=600&q=80',
    'https://images.unsplash.com/photo-1461023058943-07fcbe16d735?auto=format&fit=crop&w=600&q=80',
    'https://images.unsplash.com/photo-1509042239860-f550ce710b93?auto=format&fit=crop&w=600&q=80',
    'https://images.unsplash.com/photo-1495474472287-4d71bcdd2085?auto=format&fit=crop&w=600&q=80',
];

export default function KasirPage({
    menus = [],
    onSelectMenu,
    onAddToCart,
    cartMap = {},
    tampilan,
    onNavigate,
    isAdmin = false,
}) {
    const [search, setSearch] = useState('');
    const [currentSlide, setCurrentSlide] = useState(0);
    const [isPaused, setIsPaused] = useState(false);

    const customSlides =
        Array.isArray(tampilan?.hero_slides) && tampilan.hero_slides.length > 0
            ? tampilan.hero_slides.map((s, i) => ({
                  src: s.url || `/storage/${String(s.path || '').replace(/^\/+/, '')}`,
                  alt: `Banner ${i + 1}`,
              }))
            : [];

    const heroSlides = customSlides.length > 0 ? customSlides : DEFAULT_HERO_SLIDES;
    const activeSlide = currentSlide % heroSlides.length;

    const heroTitle = tampilan?.hero_title || 'Great Coffee For\nSome Joy';
    const heroDesc =
        tampilan?.hero_desc ||
        'Pilih menu di bawah untuk langsung mencatat pesanan pelanggan dan menghitung HPP otomatis.';
    const specialityLabel = tampilan?.speciality_label || 'Our Menu';
    const specialityTitle = tampilan?.speciality_title || 'Our Speciality';
    const aboutLabel = tampilan?.about_label || 'Coffee Shop POS';
    const aboutTitle = tampilan?.about_title || 'Freshly Brewed, Recorded Instantly';
    const aboutDesc =
        tampilan?.about_desc ||
        'Setiap pesanan langsung memotong stok bahan baku dan menghitung keuntungan harian secara otomatis.';

    useEffect(() => {
        setCurrentSlide(0);
    }, [heroSlides.length]);

    useEffect(() => {
        if (isPaused || heroSlides.length <= 1) return undefined;
        const timer = setInterval(() => {
            setCurrentSlide((prev) => (prev + 1) % heroSlides.length);
        }, 4000);
        return () => clearInterval(timer);
    }, [isPaused, activeSlide, heroSlides.length]);

    const handlePrev = () => {
        setCurrentSlide((prev) => (prev - 1 + heroSlides.length) % heroSlides.length);
    };

    const handleNext = () => {
        setCurrentSlide((prev) => (prev + 1) % heroSlides.length);
    };

    const safeMenus = Array.isArray(menus) ? menus : [];
    const filteredMenus = safeMenus.filter((m) =>
        (m.nama || '').toLowerCase().includes(search.toLowerCase())
    );

    return (
        <div className="w-full">
            {/* FULL-BLEED HERO */}
            <section
                id="home"
                className="hero-bg-pattern relative w-full overflow-hidden md:min-h-[470px] lg:min-h-[560px] xl:min-h-[620px]"
            >
                <div
                    className="relative h-[300px] w-full sm:h-[390px] md:absolute md:inset-y-0 md:left-0 md:h-auto md:w-[57%]"
                    onMouseEnter={() => setIsPaused(true)}
                    onMouseLeave={() => setIsPaused(false)}
                >
                    <div className="hero-photo-mask absolute inset-0 overflow-hidden bg-[#2b1810]">
                        <div
                            className="flex h-full w-full transition-transform duration-700 ease-in-out"
                            style={{ transform: `translateX(-${activeSlide * 100}%)` }}
                        >
                            {heroSlides.map((slide, idx) => (
                                <img
                                    key={`${slide.src}-${idx}`}
                                    src={slide.src}
                                    alt={slide.alt}
                                    className="h-full w-full shrink-0 object-cover"
                                />
                            ))}
                        </div>
                        <div className="pointer-events-none absolute inset-x-0 top-0 h-32 bg-gradient-to-b from-black/70 via-black/30 to-transparent" />
                        <div className="pointer-events-none absolute inset-x-0 bottom-0 h-28 bg-gradient-to-t from-black/55 to-transparent" />
                    </div>

                    <svg
                        viewBox="0 0 100 100"
                        preserveAspectRatio="none"
                        aria-hidden="true"
                        className="pointer-events-none absolute inset-0 z-10 hidden h-full w-full md:block"
                    >
                        <path
                            d="M86,0 C68,26 106,68 89,100"
                            fill="none"
                            stroke="#4a2511"
                            strokeWidth="14"
                            vectorEffect="non-scaling-stroke"
                        />
                    </svg>

                    <svg
                        viewBox="0 0 100 100"
                        preserveAspectRatio="none"
                        aria-hidden="true"
                        className="pointer-events-none absolute inset-0 z-10 block h-full w-full md:hidden"
                    >
                        <path
                            d="M0,93 C35,84 70,100 100,90"
                            fill="none"
                            stroke="#4a2511"
                            strokeWidth="10"
                            vectorEffect="non-scaling-stroke"
                        />
                    </svg>

                    {heroSlides.length > 1 && (
                        <>
                            <div className="absolute bottom-14 left-4 z-20 flex items-center gap-1.5 md:bottom-7 md:left-6">
                                {heroSlides.map((_, idx) => (
                                    <button
                                        key={idx}
                                        type="button"
                                        onClick={() => setCurrentSlide(idx)}
                                        aria-label={`Slide ${idx + 1}`}
                                        className={`h-2 rounded-full transition-all duration-300 ${
                                            activeSlide === idx
                                                ? 'w-6 bg-[#f5a623]'
                                                : 'w-2 bg-white/65 hover:bg-white'
                                        }`}
                                    />
                                ))}
                            </div>

                            <div className="absolute bottom-14 right-4 z-20 flex items-center gap-1.5 md:bottom-6 md:right-[15%] lg:right-[14%]">
                                <button
                                    type="button"
                                    onClick={handlePrev}
                                    aria-label="Gambar sebelumnya"
                                    className="flex h-9 w-9 items-center justify-center rounded-[2px] bg-[#f5a623] text-lg font-bold text-[#2b1810] shadow-md transition hover:bg-[#e89614] active:scale-95"
                                >
                                    ‹
                                </button>
                                <button
                                    type="button"
                                    onClick={handleNext}
                                    aria-label="Gambar berikutnya"
                                    className="flex h-9 w-9 items-center justify-center rounded-[2px] bg-[#f5a623] text-lg font-bold text-[#2b1810] shadow-md transition hover:bg-[#e89614] active:scale-95"
                                >
                                    ›
                                </button>
                            </div>
                        </>
                    )}
                </div>

                {/* Sisi Kanan: Teks & Pencarian */}
                <div className="relative z-20 flex w-full flex-col justify-center px-4 pt-4 pb-8 sm:px-8 sm:pb-12 md:min-h-[470px] md:pl-[56%] md:pr-6 md:pt-20 lg:min-h-[560px] lg:pl-[58%] lg:pr-12 lg:pt-24 xl:min-h-[620px] xl:pr-20">
                    <div className="animate-fade-up">
                        <div className="mb-3 flex items-center gap-2">
                            <span className="h-[1px] w-10 bg-[#4a2511]" />
                            <span className="h-2.5 w-2.5 rotate-45 bg-[#4a2511]" />
                            <span className="h-[1px] w-10 bg-[#4a2511]" />
                        </div>

                        <h1 className="font-cafe whitespace-pre-line text-2xl font-bold leading-snug text-[#4a2511] sm:text-4xl md:text-[32px] lg:text-4xl xl:text-5xl">
                            {heroTitle}
                        </h1>
                        <p className="mt-2.5 max-w-md text-xs leading-relaxed text-[#5c4b40] sm:mt-3 sm:text-sm lg:text-base">
                            {heroDesc}
                        </p>

                        <div className="mt-5 flex w-full max-w-md flex-col gap-2.5 sm:mt-6 sm:gap-3 lg:flex-row lg:items-center">
                            <input
                                type="text"
                                value={search}
                                onChange={(e) => setSearch(e.target.value)}
                                placeholder="Cari menu kopi / non-kopi..."
                                className="min-h-[42px] flex-1 rounded-md border border-[#d4cbc2] bg-white px-3.5 text-sm text-[#2b1810] placeholder-[#9c8c80] shadow-xs transition focus:border-[#4a2511] focus:outline-none sm:min-h-[44px] sm:px-4"
                            />
                            <a
                                href="#menu-list"
                                className="btn-cafe flex min-h-[42px] shrink-0 items-center justify-center rounded-[2px] px-5 text-xs font-bold tracking-wide sm:min-h-[44px]"
                            >
                                Lihat Menu ↓
                            </a>
                        </div>
                    </div>
                </div>
            </section>

            {/* CONTAINER MENU UNGGULAN */}
            <div
                id="speciality"
                className="mx-auto w-full max-w-[1440px] scroll-mt-20 px-3.5 py-9 sm:px-6 sm:py-12 lg:px-10 lg:py-16"
            >
                <div className="animate-fade-up mb-6 text-center sm:mb-10">
                    <div className="mb-2 flex items-center justify-center gap-2">
                        <span className="h-[1px] w-10 bg-[#4a2511]/40 sm:w-12" />
                        <span className="h-2.5 w-2.5 rotate-45 bg-[#4a2511]" />
                        <span className="h-[1px] w-10 bg-[#4a2511]/40 sm:w-12" />
                    </div>
                    <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-[#d97706] sm:text-xs">
                        {specialityLabel}
                    </p>
                    <h2 className="font-cafe mt-1 text-2xl font-bold text-[#4a2511] sm:text-3xl lg:text-4xl">
                        {specialityTitle}
                    </h2>
                </div>

                {/* GRID MENU */}
                <div id="menu-list" className="scroll-mt-24">
                    {safeMenus.length === 0 ? (
                        <div className="animate-fade-up mx-auto max-w-2xl rounded-2xl border border-[#e8e2dc] bg-white p-8 text-center text-sm text-[#6b5c52] shadow-sm sm:p-12">
                            {isAdmin ? (
                                <>
                                    Belum ada menu. Buka <b className="text-[#4a2511]">Panel Admin</b> di kanan atas untuk menambah bahan & menu pertama Anda.
                                </>
                            ) : (
                                'Belum ada menu yang ditampilkan saat ini.'
                            )}
                        </div>
                    ) : filteredMenus.length === 0 ? (
                        <div className="animate-fade-up mx-auto max-w-2xl rounded-2xl border border-[#e8e2dc] bg-white p-8 text-center text-sm text-[#6b5c52] shadow-sm sm:p-12">
                            Menu "<b>{search}</b>" tidak ditemukan.
                        </div>
                    ) : (
                        <>
                            <div className="grid grid-cols-2 gap-3 sm:grid-cols-2 sm:gap-6 lg:grid-cols-3 xl:grid-cols-4">
                                {filteredMenus.map((m, idx) => {
                                    const fallbackImg = COFFEE_IMAGES[idx % COFFEE_IMAGES.length];
                                    const menuImg = m.gambar
                                        ? `/storage/${String(m.gambar).replace(/^\/+/, '')}`
                                        : fallbackImg;
                                    const inCartQty = Number(cartMap[m.id]) || 0;

                                    return (
                                        <div
                                            key={m.id}
                                            onClick={() => onSelectMenu(m)}
                                            style={{ animationDelay: `${idx * 70}ms` }}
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
                                                {inCartQty > 0 && (
                                                    <span className="absolute top-2 right-2 z-20 inline-flex items-center gap-1 rounded-full border border-[#f5a623]/70 bg-[#2b1810]/90 px-2 py-0.5 text-[10px] font-bold text-white shadow-md backdrop-blur-xs tabular-nums sm:top-3 sm:right-3 sm:gap-1.5 sm:px-2.5 sm:py-1 sm:text-[11px]">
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
                                                        {inCartQty.toLocaleString('id-ID')}×
                                                    </span>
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
                                                        <h3 className="font-cafe line-clamp-1 text-sm font-bold text-[#4a2511] transition group-hover:text-[#d97706] sm:text-lg">
                                                            {m.nama}
                                                        </h3>
                                                        <p className="mt-1 line-clamp-2 text-[11px] leading-snug text-[#8c7b70] sm:mt-1.5 sm:text-xs sm:leading-relaxed">
                                                            {m.deskripsi ||
                                                                `Racikan segar dengan ${m.bahans?.length || 0} bahan pilihan.`}
                                                        </p>
                                                    </div>

                                                    <div className="mt-3 flex flex-col gap-2 sm:mt-5 sm:flex-row sm:items-center sm:justify-between">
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

                            <div className="mt-8 text-center">
                                <button
                                    type="button"
                                    onClick={() => onNavigate?.('menu')}
                                    className="btn-cafe inline-flex min-h-[44px] items-center rounded-[2px] px-6 text-xs font-bold tracking-wide sm:text-sm"
                                >
                                    Buka Halaman Menu Lengkap →
                                </button>
                            </div>
                        </>
                    )}
                </div>

                {/* RINGKASAN TENTANG */}
                <section
                    id="tentang"
                    className="hero-bg-pattern animate-fade-up mt-12 scroll-mt-24 rounded-3xl border border-[#e3dbd0] p-6 text-center sm:mt-16 sm:p-11"
                >
                    <div className="mb-2 flex items-center justify-center gap-2">
                        <span className="h-[1px] w-10 bg-[#4a2511]/40" />
                        <span className="h-2 w-2 rotate-45 bg-[#4a2511]" />
                        <span className="h-[1px] w-10 bg-[#4a2511]/40" />
                    </div>
                    <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[#d97706]">
                        {aboutLabel}
                    </p>
                    <h3 className="font-cafe mt-1 text-2xl font-bold text-[#4a2511] sm:text-3xl">
                        {aboutTitle}
                    </h3>
                    <p className="mx-auto mt-3 max-w-xl text-sm leading-relaxed text-[#5c4b40]">
                        {aboutDesc}
                    </p>
                    <button
                        type="button"
                        onClick={() => onNavigate?.('tentang')}
                        className="mt-6 inline-flex min-h-[42px] items-center rounded-xl border border-[#4a2511] bg-white px-5 text-xs font-bold text-[#4a2511] transition hover:bg-[#4a2511] hover:text-white active:scale-95 sm:text-sm"
                    >
                        Selengkapnya Tentang Kami →
                    </button>
                </section>
            </div>
        </div>
    );
}