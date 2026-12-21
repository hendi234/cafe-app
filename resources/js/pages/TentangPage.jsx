import React, { useEffect, useRef, useState } from 'react';

const FALLBACK_STORY_IMAGE =
    'https://images.unsplash.com/photo-1495474472287-4d71bcdd2085?auto=format&fit=crop&w=1200&q=80';

const toSafeHttpUrl = (raw) => {
    const val = String(raw || '').trim();
    if (!val) return null;
    if (/^(javascript|data|vbscript):/i.test(val)) return null;
    const withScheme = /^https?:\/\//i.test(val) ? val : `https://${val}`;
    try {
        const parsed = new URL(withScheme);
        return parsed.protocol === 'https:' || parsed.protocol === 'http:' ? parsed.href : null;
    } catch {
        return null;
    }
};

const buildWaUrl = (phone) => {
    let digits = String(phone || '').replace(/\D/g, '');
    if (!digits) return null;
    if (digits.startsWith('0')) {
        digits = `62${digits.slice(1)}`;
    }
    return `https://wa.me/${digits}`;
};

const normalizeIgHandle = (val) =>
    String(val || '')
        .trim()
        .replace(/^https?:\/\/(www\.)?instagram\.com\//i, '')
        .replace(/^@+/, '')
        .replace(/[/?#].*$/, '');

const normalizeTiktokHandle = (val) =>
    String(val || '')
        .trim()
        .replace(/^https?:\/\/(www\.)?tiktok\.com\/@?/i, '')
        .replace(/^@+/, '')
        .replace(/[/?#].*$/, '');

const buildYoutubeUrl = (val) => {
    const raw = String(val || '').trim();
    if (!raw) return null;
    if (/^https?:\/\//i.test(raw) || /(youtube\.com|youtu\.be)/i.test(raw)) {
        return toSafeHttpUrl(raw);
    }
    const clean = raw.replace(/^@+/, '').replace(/^\/+/, '');
    return clean ? `https://www.youtube.com/@${encodeURIComponent(clean)}` : null;
};

const buildFacebookUrl = (val) => {
    const raw = String(val || '').trim();
    if (!raw) return null;
    if (/^https?:\/\//i.test(raw) || /(facebook\.com|fb\.com)/i.test(raw)) {
        return toSafeHttpUrl(raw);
    }
    const clean = raw.replace(/^@+/, '').replace(/^\/+/, '');
    return clean ? `https://www.facebook.com/${encodeURIComponent(clean)}` : null;
};

const copyToClipboard = async (text) => {
    if (!text) return false;
    try {
        if (navigator.clipboard && window.isSecureContext) {
            await navigator.clipboard.writeText(text);
            return true;
        }
    } catch {
        // Lanjut ke metode fallback di bawah
    }
    try {
        const textarea = document.createElement('textarea');
        textarea.value = text;
        textarea.setAttribute('readonly', '');
        textarea.style.position = 'fixed';
        textarea.style.opacity = '0';
        textarea.style.left = '-9999px';
        document.body.appendChild(textarea);
        textarea.select();
        const ok = document.execCommand('copy');
        document.body.removeChild(textarea);
        return ok;
    } catch {
        return false;
    }
};

function ArrowUpRightIcon({ className = 'h-4 w-4' }) {
    return (
        <svg
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2.1"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
            className={className}
        >
            <path d="M7 17 17 7" />
            <path d="M7 7h10v10" />
        </svg>
    );
}

function ArrowRightIcon({ className = 'h-4 w-4' }) {
    return (
        <svg
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2.2"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
            className={className}
        >
            <path d="M5 12h14" />
            <path d="m12 5 7 7-7 7" />
        </svg>
    );
}

function SocialBrandIcon({ id, className = 'h-4 w-4' }) {
    switch (id) {
        case 'tiktok':
            return (
                <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" className={className}>
                    <path d="M19.59 6.69a4.83 4.83 0 0 1-3.77-4.25V2h-3.45v13.67a2.89 2.89 0 0 1-2.88 2.5 2.89 2.89 0 0 1-2.89-2.89 2.89 2.89 0 0 1 2.89-2.89c.28 0 .54.04.79.1v-3.5a6.37 6.37 0 0 0-.79-.05A6.34 6.34 0 0 0 3.15 15.2a6.34 6.34 0 0 0 6.34 6.34 6.34 6.34 0 0 0 6.34-6.34V8.81a8.24 8.24 0 0 0 4.76 1.52V6.89a4.84 4.84 0 0 1-1-.2Z" />
                </svg>
            );
        case 'instagram':
            return (
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className={className}>
                    <rect width="20" height="20" x="2" y="2" rx="5" ry="5" />
                    <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37Z" />
                    <line x1="17.5" x2="17.51" y1="6.5" y2="6.5" />
                </svg>
            );
        case 'youtube':
            return (
                <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" className={className}>
                    <path d="M23.5 6.2a3.02 3.02 0 0 0-2.12-2.14C19.52 3.55 12 3.55 12 3.55s-7.52 0-9.38.51A3.02 3.02 0 0 0 .5 6.2 31.6 31.6 0 0 0 0 12a31.6 31.6 0 0 0 .5 5.8 3.02 3.02 0 0 0 2.12 2.14c1.86.51 9.38.51 9.38.51s7.52 0 9.38-.51a3.02 3.02 0 0 0 2.12-2.14A31.6 31.6 0 0 0 24 12a31.6 31.6 0 0 0-.5-5.8ZM9.55 15.57V8.43L15.82 12l-6.27 3.57Z" />
                </svg>
            );
        default:
            return (
                <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" className={className}>
                    <path d="M13.5 22v-8.2h2.75l.41-3.2H13.5V8.55c0-.93.26-1.56 1.59-1.56h1.7V4.12A22.7 22.7 0 0 0 14.32 4c-2.45 0-4.13 1.5-4.13 4.24v2.36H7.4v3.2h2.79V22h3.31Z" />
                </svg>
            );
    }
}

export default function TentangPage({
    menus = [],
    bahans = [],
    tampilan,
    onNavigate,
    isAdmin = false,
}) {
    const [imgFailed, setImgFailed] = useState(false);
    const [copiedKey, setCopiedKey] = useState('');
    const copyTimerRef = useRef(null);

    useEffect(() => {
        return () => {
            if (copyTimerRef.current) clearTimeout(copyTimerRef.current);
        };
    }, []);

    const handleCopy = async (key, text) => {
        const ok = await copyToClipboard(text);
        if (!ok) return;
        setCopiedKey(key);
        if (copyTimerRef.current) clearTimeout(copyTimerRef.current);
        copyTimerRef.current = setTimeout(() => {
            setCopiedKey('');
        }, 2200);
    };

    const safeMenus = Array.isArray(menus) ? menus : [];
    const safeBahans = Array.isArray(bahans) ? bahans : [];
    const bahanCount =
        safeBahans.length > 0
            ? safeBahans.length
            : new Set(
                  safeMenus
                      .flatMap((m) => (Array.isArray(m?.bahans) ? m.bahans : []))
                      .map((b) => b?.id)
                      .filter(Boolean)
              ).size;

    const brandName = tampilan?.brand_name || 'Coffee Shop';
    const aboutLabel = tampilan?.about_label || 'Coffee Shop POS';
    const aboutTitle = tampilan?.about_title || 'Freshly Brewed, Recorded Instantly';
    const aboutDesc =
        tampilan?.about_desc ||
        'Setiap pesanan langsung memotong stok bahan baku dan menghitung keuntungan harian secara otomatis.';
    const aboutStory =
        tampilan?.about_story ||
        'Kami percaya secangkir kopi yang baik dimulai dari takaran bahan yang tepat dan proses seduh yang konsisten.\n\nSetiap menu diracik langsung saat dipesan dengan bahan pilihan yang terpantau stoknya secara real-time, agar kualitas rasa tetap terjaga di setiap gelas.';
    const aboutHours = tampilan?.about_hours?.trim() || 'Setiap hari, 08:00 – 22:00 WIB';
    const aboutAddress = tampilan?.about_address?.trim() || '';
    const aboutMapsCustom = toSafeHttpUrl(tampilan?.about_maps_url);
    const aboutPhone = tampilan?.about_phone?.trim() || '';
    const aboutEmail = tampilan?.about_email?.trim() || '';

    const aboutIg = normalizeIgHandle(tampilan?.about_instagram);
    const aboutTiktok = normalizeTiktokHandle(tampilan?.about_tiktok);
    const youtubeUrl = buildYoutubeUrl(tampilan?.about_youtube);
    const facebookUrl = buildFacebookUrl(tampilan?.about_facebook);

    const waUrl = buildWaUrl(aboutPhone);
    const mapsUrl =
        aboutMapsCustom ||
        (aboutAddress
            ? `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(aboutAddress)}`
            : null);
    const igUrl = aboutIg ? `https://www.instagram.com/${encodeURIComponent(aboutIg)}` : null;
    const tiktokUrl = aboutTiktok ? `https://www.tiktok.com/@${encodeURIComponent(aboutTiktok)}` : null;

    const customSlideUrl =
        Array.isArray(tampilan?.hero_slides) && tampilan.hero_slides.length > 0
            ? tampilan.hero_slides[0].url
            : null;
    const storyImg = !imgFailed && customSlideUrl ? customSlideUrl : FALLBACK_STORY_IMAGE;

    const socialItems = [
        igUrl && {
            id: 'instagram',
            name: 'Instagram',
            handle: `@${aboutIg}`,
            href: igUrl,
            iconWrap: 'bg-gradient-to-tr from-[#f58529] via-[#dd2a7b] to-[#8134af] text-white',
            hoverBorder: 'hover:border-[#dd2a7b]/40',
        },
        tiktokUrl && {
            id: 'tiktok',
            name: 'TikTok',
            handle: `@${aboutTiktok}`,
            href: tiktokUrl,
            iconWrap: 'bg-[#171717] text-white',
            hoverBorder: 'hover:border-[#171717]/35',
        },
        youtubeUrl && {
            id: 'youtube',
            name: 'YouTube',
            handle: 'Kunjungi Channel',
            href: youtubeUrl,
            iconWrap: 'bg-[#ff0000] text-white',
            hoverBorder: 'hover:border-[#ff0000]/35',
        },
        facebookUrl && {
            id: 'facebook',
            name: 'Facebook',
            handle: 'Kunjungi Halaman',
            href: facebookUrl,
            iconWrap: 'bg-[#1877f2] text-white',
            hoverBorder: 'hover:border-[#1877f2]/35',
        },
    ].filter(Boolean);

    const highlights = [
        {
            title: 'Bahan Segar Terukur',
            desc: 'Setiap resep terhubung langsung dengan daftar stok bahan agar kualitas tetap konsisten.',
            icon: (
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" className="h-5 w-5 sm:h-6 sm:w-6">
                    <path d="M11 20A7 7 0 0 1 9.8 6.1C15.5 5 17 4.48 19 2c1 2 2 4.18 2 8 0 5.5-4.78 10-10 10Z" />
                    <path d="M2 21c0-3 1.85-5.36 5.08-6C9.5 14.52 12 13 13 12" />
                </svg>
            ),
        },
        {
            title: 'Racikan Sesuai Pesanan',
            desc: 'Disiapkan langsung saat dipesan supaya aroma kopi dan keseimbangan rasa selalu optimal.',
            icon: (
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" className="h-5 w-5 sm:h-6 sm:w-6">
                    <path d="M17 8h1a4 4 0 1 1 0 8h-1" />
                    <path d="M3 8h14v9a4 4 0 0 1-4 4H7a4 4 0 0 1-4-4Z" />
                    <path d="M6 2v3" />
                    <path d="M10 2v3" />
                    <path d="M14 2v3" />
                </svg>
            ),
        },
        {
            title: 'Tercatat & Transparan',
            desc: 'Penjualan, pemotongan stok, hingga laporan untung/rugi harian tersaji rapi secara otomatis.',
            icon: (
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" className="h-5 w-5 sm:h-6 sm:w-6">
                    <path d="M3 3v18h18" />
                    <path d="m19 9-5 5-4-4-3 3" />
                </svg>
            ),
        },
    ];

    const contactCount =
        1 +
        (aboutAddress || mapsUrl ? 1 : 0) +
        (aboutPhone ? 1 : 0) +
        (aboutEmail ? 1 : 0);

    const contactGridClass =
        contactCount === 1
            ? 'grid-cols-1'
            : contactCount === 2
              ? 'grid-cols-1 md:grid-cols-2'
              : contactCount === 3
                ? 'grid-cols-1 md:grid-cols-3'
                : 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-4';

    const socialGridClass =
        socialItems.length === 1
            ? 'grid-cols-1 sm:max-w-sm'
            : socialItems.length === 2
              ? 'grid-cols-1 sm:grid-cols-2'
              : socialItems.length === 3
                ? 'grid-cols-1 sm:grid-cols-3'
                : 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-4';

    const hasAnyExtraContact = Boolean(
        aboutAddress || mapsUrl || aboutPhone || aboutEmail || socialItems.length > 0
    );

    return (
        <div className="w-full">
            {/* Hero Halaman Tentang */}
            <section className="hero-bg-pattern border-b border-[#e3dbd0]">
                <div className="mx-auto w-full max-w-[1440px] px-4 py-10 text-center sm:px-6 sm:py-16 lg:px-10">
                    <nav className="mb-4 flex items-center justify-center gap-2 text-xs font-semibold text-[#7a685b] sm:mb-5">
                        <button
                            type="button"
                            onClick={() => onNavigate?.('kasir')}
                            className="select-none touch-manipulation transition hover:text-[#4a2511]"
                        >
                            Home
                        </button>
                        <span>/</span>
                        <span className="text-[#4a2511]">Tentang</span>
                    </nav>

                    <div className="animate-fade-up mx-auto max-w-3xl">
                        <div className="mb-3 flex items-center justify-center gap-2">
                            <span className="h-[1px] w-10 bg-[#4a2511]/40" />
                            <span className="h-2.5 w-2.5 rotate-45 bg-[#4a2511]" />
                            <span className="h-[1px] w-10 bg-[#4a2511]/40" />
                        </div>

                        <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-[#d97706] sm:text-xs">
                            {aboutLabel}
                        </p>
                        <h1 className="font-cafe mt-2 text-2xl font-bold leading-snug text-[#4a2511] sm:text-4xl lg:text-5xl">
                            {aboutTitle}
                        </h1>
                        <p className="mx-auto mt-3 max-w-2xl text-sm leading-relaxed text-[#5c4b40] sm:mt-4 sm:text-base">
                            {aboutDesc}
                        </p>

                        <div className="mx-auto mt-6 flex max-w-xs flex-col items-stretch justify-center gap-2.5 sm:mt-7 sm:max-w-none sm:flex-row sm:items-center sm:gap-3">
                            <button
                                type="button"
                                onClick={() => onNavigate?.('menu')}
                                className="btn-cafe flex min-h-[46px] select-none touch-manipulation items-center justify-center gap-2 rounded-[2px] px-6 text-xs font-bold tracking-wide sm:text-sm"
                            >
                                <span>Lihat Daftar Menu</span>
                                <ArrowRightIcon className="h-4 w-4" />
                            </button>
                            <button
                                type="button"
                                onClick={() => onNavigate?.('kasir')}
                                className="min-h-[46px] select-none touch-manipulation rounded-md border border-[#4a2511]/30 bg-white px-6 text-xs font-bold text-[#4a2511] transition hover:border-[#4a2511] hover:bg-[#faf7f2] active:scale-95 sm:text-sm"
                            >
                                Kembali ke Home
                            </button>
                        </div>
                    </div>
                </div>
            </section>

            <div className="mx-auto w-full max-w-[1440px] space-y-10 px-4 py-9 sm:space-y-14 sm:px-6 sm:py-12 lg:space-y-16 lg:px-10 lg:py-16">
                {/* Split Section: Cerita Kami */}
                <section className="grid grid-cols-1 items-center gap-6 sm:gap-8 lg:grid-cols-12 lg:gap-12">
                    <div className="animate-fade-left relative lg:col-span-6">
                        <div className="absolute -right-2 -bottom-2 hidden h-full w-full rounded-3xl border-2 border-[#4a2511]/20 bg-[#f5efe8] sm:block lg:-right-3 lg:-bottom-3" />
                        <div className="relative overflow-hidden rounded-2xl border border-[#e8e2dc] bg-[#2b1810] shadow-lg sm:rounded-3xl">
                            <img
                                src={storyImg}
                                alt={brandName}
                                onError={() => setImgFailed(true)}
                                className="h-60 w-full object-cover sm:h-96"
                            />
                            <div className="pointer-events-none absolute inset-x-0 bottom-0 h-28 bg-gradient-to-t from-black/65 to-transparent" />
                            <div className="absolute right-4 bottom-4 left-4 text-white sm:right-5 sm:bottom-5 sm:left-5">
                                <div className="text-[10px] font-semibold uppercase tracking-[0.2em] text-[#f5a623] sm:text-[11px]">
                                    Tentang {brandName}
                                </div>
                                <div className="font-cafe mt-0.5 text-lg font-bold sm:text-xl">
                                    Diseduh dengan Sepenuh Hati
                                </div>
                            </div>
                        </div>
                    </div>

                    <div className="animate-fade-right space-y-4 sm:space-y-5 lg:col-span-6">
                        <div>
                            <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-[#d97706] sm:text-xs">
                                Cerita Kami
                            </p>
                            <h2 className="font-cafe mt-1 text-2xl font-bold text-[#4a2511] sm:text-3xl">
                                Meracik Rasa, Menjaga Konsistensi
                            </h2>
                        </div>

                        <div className="whitespace-pre-line text-sm leading-relaxed text-[#5c4b40] sm:text-base">
                            {aboutStory}
                        </div>

                        {/* Statistik Singkat */}
                        <div className="grid grid-cols-2 gap-2.5 pt-1 sm:grid-cols-3 sm:gap-3 sm:pt-2">
                            <div className="rounded-2xl border border-[#e8e2dc] bg-white p-3.5 shadow-2xs sm:p-4">
                                <div className="text-2xl font-extrabold text-[#4a2511] tabular-nums">
                                    {safeMenus.length}
                                </div>
                                <div className="mt-0.5 text-xs font-medium text-[#8c7b70]">
                                    Varian Menu
                                </div>
                            </div>
                            <div className="rounded-2xl border border-[#e8e2dc] bg-white p-3.5 shadow-2xs sm:p-4">
                                <div className="text-2xl font-extrabold text-[#4a2511] tabular-nums">
                                    {bahanCount}
                                </div>
                                <div className="mt-0.5 text-xs font-medium text-[#8c7b70]">
                                    Bahan Pilihan
                                </div>
                            </div>
                            <div className="col-span-2 flex items-center gap-3 rounded-2xl border border-[#4a2511] bg-[#4a2511] p-3.5 text-white shadow-sm sm:col-span-1 sm:block sm:p-4">
                                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-white/10 text-[#f5a623] sm:hidden">
                                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="h-4 w-4">
                                        <circle cx="12" cy="12" r="10" />
                                        <polyline points="12 6 12 12 16 14" />
                                    </svg>
                                </div>
                                <div className="min-w-0">
                                    <div className="text-[10px] font-bold uppercase tracking-wider text-[#f5a623]">
                                        Jam Buka
                                    </div>
                                    <div className="mt-0.5 text-xs font-semibold leading-snug sm:mt-1">
                                        {aboutHours}
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>
                </section>

                {/* Nilai & Keunggulan */}
                <section>
                    <div className="mb-6 text-center sm:mb-8">
                        <div className="mb-2 flex items-center justify-center gap-2">
                            <span className="h-[1px] w-10 bg-[#4a2511]/40" />
                            <span className="h-2.5 w-2.5 rotate-45 bg-[#4a2511]" />
                            <span className="h-[1px] w-10 bg-[#4a2511]/40" />
                        </div>
                        <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-[#d97706] sm:text-xs">
                            Kenapa Kami
                        </p>
                        <h2 className="font-cafe mt-1 text-2xl font-bold text-[#4a2511] sm:text-3xl">
                            Standar di Setiap Gelas
                        </h2>
                    </div>

                    <div className="grid grid-cols-1 gap-3 sm:gap-5 md:grid-cols-3">
                        {highlights.map((item) => (
                            <div
                                key={item.title}
                                className="flex items-start gap-3.5 rounded-2xl border border-[#e8e2dc] bg-white p-4 shadow-2xs transition hover:-translate-y-0.5 hover:shadow-md sm:block sm:rounded-3xl sm:p-6"
                            >
                                <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-[#f5efe8] text-[#4a2511] sm:mb-4 sm:h-12 sm:w-12">
                                    {item.icon}
                                </div>
                                <div className="min-w-0">
                                    <h3 className="font-cafe text-base font-bold text-[#4a2511] sm:text-lg">
                                        {item.title}
                                    </h3>
                                    <p className="mt-1 text-xs leading-relaxed text-[#6b5c52] sm:mt-2 sm:text-sm">
                                        {item.desc}
                                    </p>
                                </div>
                            </div>
                        ))}
                    </div>
                </section>

                {/* Kunjungi & Hubungi Kami */}
                <section className="overflow-hidden rounded-3xl border border-[#e3dbd0] bg-white shadow-sm">
                    {/* Header Card */}
                    <div className="hero-bg-pattern flex items-center justify-between gap-3 border-b border-[#e8e0d6] px-4 py-4 sm:px-8 sm:py-6">
                        <div className="flex min-w-0 items-center gap-3 sm:gap-3.5">
                            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-[#4a2511] text-[#f5a623] shadow-sm sm:h-11 sm:w-11">
                                <svg
                                    viewBox="0 0 24 24"
                                    fill="none"
                                    stroke="currentColor"
                                    strokeWidth="2"
                                    strokeLinecap="round"
                                    strokeLinejoin="round"
                                    className="h-5 w-5"
                                >
                                    <path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0Z" />
                                    <circle cx="12" cy="10" r="3" />
                                </svg>
                            </div>
                            <div className="min-w-0">
                                <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-[#d97706] sm:text-[11px]">
                                    Informasi Outlet
                                </p>
                                <h2 className="font-cafe truncate text-lg font-bold leading-snug text-[#4a2511] sm:text-2xl">
                                    Kunjungi & Hubungi Kami
                                </h2>
                            </div>
                        </div>

                        {isAdmin && (
                            <button
                                type="button"
                                onClick={() => onNavigate?.('admin', { tab: 'tampilan' })}
                                className="shrink-0 select-none touch-manipulation rounded-xl border border-[#4a2511]/25 bg-white px-3 py-2 text-[11px] font-bold text-[#4a2511] shadow-2xs transition hover:border-[#4a2511] hover:bg-[#faf7f2] active:scale-95 sm:px-4 sm:text-xs"
                            >
                                <span className="sm:hidden">Edit</span>
                                <span className="hidden sm:inline">Edit di Admin → Tampilan</span>
                            </button>
                        )}
                    </div>

                    {/* Isi Kartu Informasi */}
                    <div className="space-y-5 p-4 sm:space-y-6 sm:p-8">
                        <div className={`grid gap-3 sm:gap-4 ${contactGridClass}`}>
                            {/* Jam Operasional */}
                            <div className="flex flex-col justify-between rounded-2xl border border-[#ece3d8] bg-[#faf7f2]/80 p-4 sm:p-5">
                                <div className="flex items-start gap-3">
                                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-[#e6dbce] bg-white text-[#4a2511] shadow-2xs">
                                        <svg
                                            viewBox="0 0 24 24"
                                            fill="none"
                                            stroke="currentColor"
                                            strokeWidth="2"
                                            strokeLinecap="round"
                                            strokeLinejoin="round"
                                            className="h-5 w-5"
                                        >
                                            <circle cx="12" cy="12" r="10" />
                                            <polyline points="12 6 12 12 16 14" />
                                        </svg>
                                    </div>
                                    <div className="min-w-0 flex-1">
                                        <div className="text-[10px] font-bold uppercase tracking-[0.16em] text-[#8c7b70]">
                                            Jam Operasional
                                        </div>
                                        <div className="mt-1 text-sm font-bold leading-snug text-[#2b1810]">
                                            {aboutHours}
                                        </div>
                                    </div>
                                </div>
                                <div className="mt-3.5 inline-flex w-fit items-center gap-1.5 rounded-full border border-[#e6dbce] bg-white px-2.5 py-1 text-[11px] font-semibold text-[#5c4b40]">
                                    <span className="h-1.5 w-1.5 rounded-full bg-[#16a34a]" />
                                    <span>Siap melayani pesanan</span>
                                </div>
                            </div>

                            {/* Lokasi Tempat */}
                            {(aboutAddress || mapsUrl) && (
                                <div className="flex flex-col justify-between rounded-2xl border border-[#ece3d8] bg-[#faf7f2]/80 p-4 sm:p-5">
                                    <div className="flex items-start gap-3">
                                        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-[#e6dbce] bg-white text-[#d97706] shadow-2xs">
                                            <svg
                                                viewBox="0 0 24 24"
                                                fill="none"
                                                stroke="currentColor"
                                                strokeWidth="2"
                                                strokeLinecap="round"
                                                strokeLinejoin="round"
                                                className="h-5 w-5"
                                            >
                                                <path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0Z" />
                                                <circle cx="12" cy="10" r="3" />
                                            </svg>
                                        </div>
                                        <div className="min-w-0 flex-1">
                                            <div className="text-[10px] font-bold uppercase tracking-[0.16em] text-[#8c7b70]">
                                                Lokasi Tempat
                                            </div>
                                            {aboutAddress && (
                                                <p className="mt-1 text-sm font-semibold leading-relaxed text-[#2b1810]">
                                                    {aboutAddress}
                                                </p>
                                            )}
                                        </div>
                                    </div>

                                    <div className={`mt-4 grid gap-2 ${mapsUrl && aboutAddress ? 'grid-cols-[1.45fr_1fr]' : 'grid-cols-1'}`}>
                                        {mapsUrl && (
                                            <a
                                                href={mapsUrl}
                                                target="_blank"
                                                rel="noopener noreferrer"
                                                className="flex min-h-[42px] select-none touch-manipulation items-center justify-center gap-1.5 rounded-xl bg-[#4a2511] px-3 text-xs font-bold text-white shadow-2xs transition hover:bg-[#34180a] active:scale-[0.98]"
                                            >
                                                <span>Google Maps</span>
                                                <ArrowUpRightIcon className="h-3.5 w-3.5 shrink-0 text-[#f5a623]" />
                                            </a>
                                        )}
                                        {aboutAddress && (
                                            <button
                                                type="button"
                                                onClick={() => handleCopy('alamat', aboutAddress)}
                                                className={`flex min-h-[42px] select-none touch-manipulation items-center justify-center gap-1.5 rounded-xl border px-3 text-xs font-bold transition active:scale-[0.98] ${
                                                    copiedKey === 'alamat'
                                                        ? 'border-emerald-200 bg-emerald-50 text-[#166534]'
                                                        : 'border-[#dfd5c9] bg-white text-[#4a2511] hover:border-[#4a2511]/40 hover:bg-[#f5efe8]'
                                                }`}
                                            >
                                                {copiedKey === 'alamat' ? (
                                                    <>
                                                        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" className="h-3.5 w-3.5">
                                                            <path d="M20 6 9 17l-5-5" />
                                                        </svg>
                                                        <span>Tersalin</span>
                                                    </>
                                                ) : (
                                                    <>
                                                        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="h-3.5 w-3.5">
                                                            <rect width="14" height="14" x="8" y="8" rx="2" ry="2" />
                                                            <path d="M4 16c-1.1 0-2-.9-2-2V4c0-1.1.9-2 2-2h10c1.1 0 2 .9 2 2" />
                                                        </svg>
                                                        <span>Salin</span>
                                                    </>
                                                )}
                                            </button>
                                        )}
                                    </div>
                                </div>
                            )}

                            {/* WhatsApp / Telepon */}
                            {aboutPhone && (
                                <div className="flex flex-col justify-between rounded-2xl border border-[#ece3d8] bg-[#faf7f2]/80 p-4 sm:p-5">
                                    <div className="flex items-start gap-3">
                                        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-emerald-200/80 bg-emerald-50 text-[#166534] shadow-2xs">
                                            <svg
                                                viewBox="0 0 24 24"
                                                fill="none"
                                                stroke="currentColor"
                                                strokeWidth="2"
                                                strokeLinecap="round"
                                                strokeLinejoin="round"
                                                className="h-5 w-5"
                                            >
                                                <path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72c.12.96.36 1.9.7 2.81a2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45c.91.34 1.85.58 2.81.7A2 2 0 0 1 22 16.92Z" />
                                            </svg>
                                        </div>
                                        <div className="min-w-0 flex-1">
                                            <div className="text-[10px] font-bold uppercase tracking-[0.16em] text-[#8c7b70]">
                                                WhatsApp / Telepon
                                            </div>
                                            <div className="mt-1 text-sm font-bold text-[#2b1810] tabular-nums">
                                                {aboutPhone}
                                            </div>
                                        </div>
                                    </div>

                                    {waUrl && (
                                        <a
                                            href={waUrl}
                                            target="_blank"
                                            rel="noopener noreferrer"
                                            className="mt-4 flex min-h-[42px] select-none touch-manipulation items-center justify-center gap-1.5 rounded-xl bg-[#166534] px-3 text-xs font-bold text-white shadow-2xs transition hover:bg-[#14532d] active:scale-[0.98]"
                                        >
                                            <span>Chat WhatsApp</span>
                                            <ArrowUpRightIcon className="h-3.5 w-3.5 shrink-0" />
                                        </a>
                                    )}
                                </div>
                            )}

                            {/* Email */}
                            {aboutEmail && (
                                <div className="flex flex-col justify-between rounded-2xl border border-[#ece3d8] bg-[#faf7f2]/80 p-4 sm:p-5">
                                    <div className="flex items-start gap-3">
                                        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-[#e6dbce] bg-white text-[#4a2511] shadow-2xs">
                                            <svg
                                                viewBox="0 0 24 24"
                                                fill="none"
                                                stroke="currentColor"
                                                strokeWidth="2"
                                                strokeLinecap="round"
                                                strokeLinejoin="round"
                                                className="h-5 w-5"
                                            >
                                                <rect width="20" height="16" x="2" y="4" rx="2" />
                                                <path d="m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7" />
                                            </svg>
                                        </div>
                                        <div className="min-w-0 flex-1">
                                            <div className="text-[10px] font-bold uppercase tracking-[0.16em] text-[#8c7b70]">
                                                Email
                                            </div>
                                            <div className="mt-1 break-all text-sm font-bold text-[#2b1810]">
                                                {aboutEmail}
                                            </div>
                                        </div>
                                    </div>

                                    <a
                                        href={`mailto:${aboutEmail}`}
                                        className="mt-4 flex min-h-[42px] select-none touch-manipulation items-center justify-center gap-1.5 rounded-xl border border-[#dfd5c9] bg-white px-3 text-xs font-bold text-[#4a2511] transition hover:border-[#4a2511]/40 hover:bg-[#f5efe8] active:scale-[0.98]"
                                    >
                                        <span>Kirim Email</span>
                                        <ArrowUpRightIcon className="h-3.5 w-3.5 shrink-0" />
                                    </a>
                                </div>
                            )}
                        </div>

                        {/* Sosial Media */}
                        {socialItems.length > 0 && (
                            <div className="border-t border-[#f0e8dc] pt-5">
                                <div className="mb-3 text-[10px] font-bold uppercase tracking-[0.18em] text-[#8c7b70] sm:text-[11px]">
                                    Ikuti Sosial Media Kami
                                </div>
                                <div className={`grid gap-2.5 sm:gap-3 ${socialGridClass}`}>
                                    {socialItems.map((soc) => (
                                        <a
                                            key={soc.id}
                                            href={soc.href}
                                            target="_blank"
                                            rel="noopener noreferrer"
                                            className={`group flex min-h-[58px] select-none touch-manipulation items-center justify-between gap-3 rounded-2xl border border-[#ece3d8] bg-[#fcfbf9] px-3.5 py-2.5 transition hover:-translate-y-0.5 hover:bg-white hover:shadow-sm active:scale-[0.99] ${soc.hoverBorder}`}
                                        >
                                            <div className="flex min-w-0 items-center gap-3">
                                                <div
                                                    className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl shadow-xs ${soc.iconWrap}`}
                                                >
                                                    <SocialBrandIcon id={soc.id} className="h-[18px] w-[18px]" />
                                                </div>
                                                <div className="min-w-0 leading-tight">
                                                    <div className="text-[11px] font-semibold text-[#8c7b70]">
                                                        {soc.name}
                                                    </div>
                                                    <div className="mt-0.5 truncate text-sm font-bold text-[#2b1810]">
                                                        {soc.handle}
                                                    </div>
                                                </div>
                                            </div>
                                            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#f3ede6] text-[#6b5c52] transition group-hover:bg-[#4a2511] group-hover:text-white">
                                                <ArrowUpRightIcon className="h-4 w-4" />
                                            </span>
                                        </a>
                                    ))}
                                </div>
                            </div>
                        )}

                        {!hasAnyExtraContact && isAdmin && (
                            <div className="rounded-2xl border border-dashed border-[#dfd5c9] bg-[#faf7f2] px-4 py-3.5 text-xs leading-relaxed text-[#6b5c52]">
                                Alamat, link Google Maps, WhatsApp, Email, dan sosial media belum diisi. Buka{' '}
                                <button
                                    type="button"
                                    onClick={() => onNavigate?.('admin', { tab: 'tampilan' })}
                                    className="font-bold text-[#4a2511] underline underline-offset-2"
                                >
                                    Panel Admin → Tampilan
                                </button>{' '}
                                (bagian 5) untuk melengkapi informasi outlet ini.
                            </div>
                        )}
                    </div>
                </section>
            </div>
        </div>
    );
}