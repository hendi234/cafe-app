import React, { useEffect, useRef } from 'react';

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

const renderHighlightedQuote = (text) => {
    const parts = String(text || '').split(/(\*[^*]+\*)/g);
    return parts.map((part, idx) => {
        if (part.startsWith('*') && part.endsWith('*') && part.length > 2) {
            return (
                <span key={idx} className="text-[#dfa64f]">
                    {part.slice(1, -1)}
                </span>
            );
        }
        return <React.Fragment key={idx}>{part}</React.Fragment>;
    });
};

export default function Footer({
    tampilan,
    onNavigate,
    isAdmin = false,
    bottomPaddingClass = '',
}) {
    const brandName = tampilan?.brand_name || 'Coffee Shop';
    const brandSubtitle = tampilan?.brand_subtitle || 'Kasir POS';
    const brandLogoUrl = tampilan?.brand_logo_url || null;

    const hasKey = (k) => Boolean(tampilan && Object.prototype.hasOwnProperty.call(tampilan, k));

    const footerQuote = hasKey('footer_quote')
        ? String(tampilan.footer_quote || '').trim()
        : 'Secangkir kopi terbaik bukan hanya tentang *rasa*, tetapi tentang *hangatnya* cerita di setiap pertemuan.';
    const footerQuoteAuthor = hasKey('footer_quote_author')
        ? String(tampilan.footer_quote_author || '').trim()
        : 'Coffee Shop · Freshly Brewed';
    const footerTagline = hasKey('footer_tagline')
        ? String(tampilan.footer_tagline || '').trim()
        : 'Crafted with passion, served with joy.';
    const footerDesc = hasKey('footer_desc')
        ? String(tampilan.footer_desc || '').trim()
        : 'Racikan kopi segar setiap hari, pencatatan pesanan cepat, dan pemantauan stok otomatis dalam satu sistem.';
    const footerNote = String(tampilan?.footer_note || '').trim();

    const aboutHours = hasKey('about_hours')
        ? String(tampilan.about_hours || '').trim()
        : 'Setiap hari, 08:00 – 22:00 WIB';
    const aboutAddress = String(tampilan?.about_address || '').trim();
    const aboutMapsCustom = toSafeHttpUrl(tampilan?.about_maps_url);
    const mapsUrl =
        aboutMapsCustom ||
        (aboutAddress
            ? `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(aboutAddress)}`
            : null);

    const aboutPhone = String(tampilan?.about_phone || '').trim();
    const waUrl = buildWaUrl(aboutPhone);
    const aboutEmail = String(tampilan?.about_email || '').trim();

    const igHandle = normalizeIgHandle(tampilan?.about_instagram);
    const igUrl = igHandle ? `https://www.instagram.com/${encodeURIComponent(igHandle)}` : null;

    const tiktokHandle = normalizeTiktokHandle(tampilan?.about_tiktok);
    const tiktokUrl = tiktokHandle ? `https://www.tiktok.com/@${encodeURIComponent(tiktokHandle)}` : null;

    const youtubeUrl = buildYoutubeUrl(tampilan?.about_youtube);
    const facebookUrl = buildFacebookUrl(tampilan?.about_facebook);

    const socialLinks = [
        tiktokUrl && {
            id: 'tiktok',
            label: 'TikTok',
            href: tiktokUrl,
            bgClass: 'bg-black ring-1 ring-white/25 text-white hover:ring-[#dfa64f]',
            icon: (
                <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" className="h-4 w-4">
                    <path d="M19.59 6.69a4.83 4.83 0 0 1-3.77-4.25V2h-3.45v13.67a2.89 2.89 0 0 1-2.88 2.5 2.89 2.89 0 0 1-2.89-2.89 2.89 2.89 0 0 1 2.89-2.89c.28 0 .54.04.79.1v-3.5a6.37 6.37 0 0 0-.79-.05A6.34 6.34 0 0 0 3.15 15.2a6.34 6.34 0 0 0 6.34 6.34 6.34 6.34 0 0 0 6.34-6.34V8.81a8.24 8.24 0 0 0 4.76 1.52V6.89a4.84 4.84 0 0 1-1-.2Z" />
                </svg>
            ),
        },
        igUrl && {
            id: 'instagram',
            label: 'Instagram',
            href: igUrl,
            bgClass: 'bg-gradient-to-tr from-[#f58529] via-[#dd2a7b] to-[#8134af] text-white',
            icon: (
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className="h-4 w-4">
                    <rect width="20" height="20" x="2" y="2" rx="5" ry="5" />
                    <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37Z" />
                    <line x1="17.5" x2="17.51" y1="6.5" y2="6.5" />
                </svg>
            ),
        },
        youtubeUrl && {
            id: 'youtube',
            label: 'YouTube',
            href: youtubeUrl,
            bgClass: 'bg-[#ff0000] text-white',
            icon: (
                <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" className="h-4 w-4">
                    <path d="M23.5 6.2a3.02 3.02 0 0 0-2.12-2.14C19.52 3.55 12 3.55 12 3.55s-7.52 0-9.38.51A3.02 3.02 0 0 0 .5 6.2 31.6 31.6 0 0 0 0 12a31.6 31.6 0 0 0 .5 5.8 3.02 3.02 0 0 0 2.12 2.14c1.86.51 9.38.51 9.38.51s7.52 0 9.38-.51a3.02 3.02 0 0 0 2.12-2.14A31.6 31.6 0 0 0 24 12a31.6 31.6 0 0 0-.5-5.8ZM9.55 15.57V8.43L15.82 12l-6.27 3.57Z" />
                </svg>
            ),
        },
        facebookUrl && {
            id: 'facebook',
            label: 'Facebook',
            href: facebookUrl,
            bgClass: 'bg-[#1877f2] text-white',
            icon: (
                <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" className="h-4 w-4">
                    <path d="M13.5 22v-8.2h2.75l.41-3.2H13.5V8.55c0-.93.26-1.56 1.59-1.56h1.7V4.12A22.7 22.7 0 0 0 14.32 4c-2.45 0-4.13 1.5-4.13 4.24v2.36H7.4v3.2h2.79V22h3.31Z" />
                </svg>
            ),
        },
        waUrl && {
            id: 'whatsapp',
            label: 'WhatsApp',
            href: waUrl,
            bgClass: 'bg-[#25d366] text-white',
            icon: (
                <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" className="h-4 w-4">
                    <path d="M12.04 2a9.93 9.93 0 0 0-8.44 15.16L2.25 22l4.97-1.3A9.93 9.93 0 1 0 12.04 2Zm5.78 14.08c-.24.68-1.4 1.3-1.93 1.38-.5.08-1.13.11-1.82-.11a16.6 16.6 0 0 1-1.66-.62 12.92 12.92 0 0 1-5-4.42c-.36-.49-1.19-1.58-1.19-3.02 0-1.43.75-2.14 1.02-2.43.27-.29.59-.36.79-.36h.57c.18 0 .43-.07.67.51.24.59.84 2.04.91 2.19.07.15.12.32.02.52-.1.2-.15.32-.29.49-.15.17-.31.38-.44.51-.15.15-.3.3-.13.6.17.29.76 1.25 1.63 2.03 1.12 1 2.07 1.31 2.36 1.46.3.14.47.12.64-.08.17-.19.74-.86.94-1.16.19-.29.39-.24.66-.14.27.1 1.7.8 1.99.95.29.15.49.22.56.34.07.12.07.7-.17 1.38Z" />
                </svg>
            ),
        },
    ].filter(Boolean);

    const hasContactInfo = Boolean(aboutAddress || mapsUrl || aboutPhone || aboutEmail);
    const year = new Date().getFullYear();

    const tapRef = useRef({ count: 0, timer: null });

    useEffect(() => {
        return () => {
            if (tapRef.current.timer) clearTimeout(tapRef.current.timer);
        };
    }, []);

    const handleSecretTap = () => {
        if (tapRef.current.timer) clearTimeout(tapRef.current.timer);
        tapRef.current.count += 1;
        if (tapRef.current.count >= 5) {
            tapRef.current.count = 0;
            onNavigate?.('admin', { tab: 'menu' });
            return;
        }
        tapRef.current.timer = setTimeout(() => {
            tapRef.current.count = 0;
        }, 1500);
    };

    const resolvedBottomPad =
        bottomPaddingClass || 'pb-[max(1.75rem,env(safe-area-inset-bottom))]';

    return (
        <footer className="w-full bg-[#24140d] text-[#f5efe8]">
            {/* 1. Quote Banner */}
            {footerQuote && (
                <div className="border-b border-white/10 px-4 py-11 text-center sm:px-6 sm:py-16 lg:px-10">
                    <div className="mx-auto max-w-4xl">
                        <blockquote className="font-quote text-xl font-medium italic leading-snug text-white sm:text-3xl lg:text-[34px]">
                            “{renderHighlightedQuote(footerQuote)}”
                        </blockquote>
                        {footerQuoteAuthor && (
                            <p className="mt-4 text-[10px] font-semibold uppercase tracking-[0.22em] text-[#b8a596] sm:mt-5 sm:text-[11px]">
                                {footerQuoteAuthor}
                            </p>
                        )}
                    </div>
                </div>
            )}

            {/* 2. Kolom Utama */}
            <div className="mx-auto grid w-full max-w-[1440px] grid-cols-1 gap-8 px-4 py-10 sm:px-6 sm:py-12 md:grid-cols-12 lg:gap-9 lg:px-10 lg:py-14">
                {/* Kolom Brand */}
                <div className="space-y-3.5 md:col-span-5 lg:col-span-4">
                    <button
                        type="button"
                        onClick={() => onNavigate?.('kasir')}
                        className="flex select-none touch-manipulation items-center gap-3 text-left transition active:scale-95"
                    >
                        {brandLogoUrl ? (
                            <img
                                src={brandLogoUrl}
                                alt={brandName}
                                className="h-10 w-10 rounded-xl border border-white/20 object-cover"
                            />
                        ) : (
                            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#f5a623] text-[#24140d]">
                                <svg viewBox="0 0 48 40" fill="currentColor" aria-hidden="true" className="h-5 w-6">
                                    <path d="M8 7h24a2 2 0 0 1 2 2v2h3.5A6.5 6.5 0 0 1 44 17.5 6.5 6.5 0 0 1 37.5 24H33a11 11 0 0 1-11 9h-4A11 11 0 0 1 7 22V9a2 2 0 0 1 1-2zm26 8v5h3.5a2.5 2.5 0 0 0 0-5H34z" />
                                    <rect x="4" y="34" width="32" height="3.2" rx="1.6" />
                                </svg>
                            </div>
                        )}
                        <div>
                            <div className="font-cafe text-lg font-bold text-white">
                                {brandName}
                            </div>
                            <div className="text-[10px] font-semibold uppercase tracking-[0.18em] text-[#dfa64f]">
                                {brandSubtitle}
                            </div>
                        </div>
                    </button>

                    {footerTagline && (
                        <p className="font-quote text-sm font-semibold italic text-[#dfa64f]">
                            {footerTagline}
                        </p>
                    )}

                    {footerDesc && (
                        <p className="max-w-sm text-xs leading-relaxed text-[#c9bbae]">
                            {footerDesc}
                        </p>
                    )}
                </div>

                {/* Kolom Navigasi */}
                <div className="md:col-span-2 lg:col-span-2">
                    <h4 className="mb-3 text-[11px] font-bold uppercase tracking-[0.2em] text-[#dfa64f]">
                        Navigasi
                    </h4>
                    <div className="flex flex-col items-start gap-2.5 text-sm text-[#e7ddd3]">
                        <button
                            type="button"
                            onClick={() => onNavigate?.('kasir')}
                            className="select-none touch-manipulation transition hover:text-[#dfa64f]"
                        >
                            Home
                        </button>
                        <button
                            type="button"
                            onClick={() => onNavigate?.('kasir', { scrollTo: '#speciality' })}
                            className="select-none touch-manipulation transition hover:text-[#dfa64f]"
                        >
                            Speciality
                        </button>
                        <button
                            type="button"
                            onClick={() => onNavigate?.('menu')}
                            className="select-none touch-manipulation transition hover:text-[#dfa64f]"
                        >
                            Menu
                        </button>
                        <button
                            type="button"
                            onClick={() => onNavigate?.('tentang')}
                            className="select-none touch-manipulation transition hover:text-[#dfa64f]"
                        >
                            Tentang Kami
                        </button>
                        {isAdmin && (
                            <button
                                type="button"
                                onClick={() => onNavigate?.('admin', { tab: 'menu' })}
                                className="select-none touch-manipulation transition hover:text-[#dfa64f]"
                            >
                                Panel Admin
                            </button>
                        )}
                    </div>
                </div>

                {/* Kolom Jam Operasional */}
                <div className="md:col-span-2 lg:col-span-3">
                    <h4 className="mb-3 text-[11px] font-bold uppercase tracking-[0.2em] text-[#dfa64f]">
                        Operasional
                    </h4>
                    <div className="space-y-2.5 text-xs leading-relaxed text-[#d4c7bc]">
                        {aboutHours ? (
                            <div className="flex items-start gap-2">
                                <svg
                                    viewBox="0 0 24 24"
                                    fill="none"
                                    stroke="currentColor"
                                    strokeWidth="1.9"
                                    strokeLinecap="round"
                                    strokeLinejoin="round"
                                    className="mt-0.5 h-4 w-4 shrink-0 text-[#dfa64f]"
                                >
                                    <circle cx="12" cy="12" r="10" />
                                    <polyline points="12 6 12 12 16 14" />
                                </svg>
                                <div>
                                    <div className="font-semibold text-white">Jam Buka</div>
                                    <div className="mt-0.5">{aboutHours}</div>
                                </div>
                            </div>
                        ) : (
                            <p className="text-[#a8988b]">Jam buka belum diatur.</p>
                        )}
                    </div>
                </div>

                {/* Kolom Lokasi & Kontak */}
                <div className="md:col-span-3 lg:col-span-3">
                    <h4 className="mb-3 text-[11px] font-bold uppercase tracking-[0.2em] text-[#dfa64f]">
                        Lokasi & Kontak
                    </h4>
                    <div className="space-y-3 text-xs leading-relaxed text-[#d4c7bc]">
                        {(aboutAddress || mapsUrl) && (
                            <div className="flex items-start gap-2">
                                <svg
                                    viewBox="0 0 24 24"
                                    fill="none"
                                    stroke="currentColor"
                                    strokeWidth="1.9"
                                    strokeLinecap="round"
                                    strokeLinejoin="round"
                                    className="mt-0.5 h-4 w-4 shrink-0 text-[#dfa64f]"
                                >
                                    <path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0Z" />
                                    <circle cx="12" cy="10" r="3" />
                                </svg>
                                <div className="space-y-2">
                                    {aboutAddress && (
                                        <p className="text-[#e7ddd3]">{aboutAddress}</p>
                                    )}
                                    {mapsUrl && (
                                        <a
                                            href={mapsUrl}
                                            target="_blank"
                                            rel="noopener noreferrer"
                                            className="inline-flex min-h-[36px] select-none touch-manipulation items-center gap-1.5 rounded-lg border border-[#dfa64f]/40 bg-[#dfa64f]/10 px-3 text-[11px] font-semibold text-[#dfa64f] transition hover:bg-[#dfa64f] hover:text-[#24140d]"
                                        >
                                            <span>Buka Google Maps</span>
                                            <svg
                                                viewBox="0 0 24 24"
                                                fill="none"
                                                stroke="currentColor"
                                                strokeWidth="2.1"
                                                strokeLinecap="round"
                                                strokeLinejoin="round"
                                                aria-hidden="true"
                                                className="h-3.5 w-3.5"
                                            >
                                                <path d="M7 17 17 7" />
                                                <path d="M7 7h10v10" />
                                            </svg>
                                        </a>
                                    )}
                                </div>
                            </div>
                        )}

                        {aboutPhone && (
                            <div className="flex items-center gap-2">
                                <svg
                                    viewBox="0 0 24 24"
                                    fill="none"
                                    stroke="currentColor"
                                    strokeWidth="1.9"
                                    strokeLinecap="round"
                                    strokeLinejoin="round"
                                    className="h-4 w-4 shrink-0 text-[#dfa64f]"
                                >
                                    <path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72c.12.96.36 1.9.7 2.81a2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45c.91.34 1.85.58 2.81.7A2 2 0 0 1 22 16.92Z" />
                                </svg>
                                {waUrl ? (
                                    <a
                                        href={waUrl}
                                        target="_blank"
                                        rel="noopener noreferrer"
                                        className="tabular-nums text-[#e7ddd3] transition hover:text-[#dfa64f]"
                                    >
                                        {aboutPhone}
                                    </a>
                                ) : (
                                    <span className="tabular-nums">{aboutPhone}</span>
                                )}
                            </div>
                        )}

                        {aboutEmail && (
                            <div className="flex items-center gap-2">
                                <svg
                                    viewBox="0 0 24 24"
                                    fill="none"
                                    stroke="currentColor"
                                    strokeWidth="1.9"
                                    strokeLinecap="round"
                                    strokeLinejoin="round"
                                    className="h-4 w-4 shrink-0 text-[#dfa64f]"
                                >
                                    <rect width="20" height="16" x="2" y="4" rx="2" />
                                    <path d="m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7" />
                                </svg>
                                <a
                                    href={`mailto:${aboutEmail}`}
                                    className="break-all text-[#e7ddd3] transition hover:text-[#dfa64f]"
                                >
                                    {aboutEmail}
                                </a>
                            </div>
                        )}

                        {!hasContactInfo && (
                            <p className="text-[#a8988b]">
                                {isAdmin
                                    ? 'Isi alamat, link Maps, WhatsApp, dan sosial media di Panel Admin → Tampilan.'
                                    : 'Informasi lokasi & kontak akan segera diperbarui.'}
                            </p>
                        )}
                    </div>
                </div>
            </div>

            {/* 3. Baris Bawah: ruang tombol melayang masuk di dalam area gelap footer */}
            <div className="border-t border-white/10">
                <div
                    className={`mx-auto flex w-full max-w-[1440px] flex-col gap-5 px-4 pt-7 sm:px-6 lg:px-10 ${resolvedBottomPad}`}
                >
                    <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
                        <div className="max-w-2xl space-y-1.5 text-[11px] leading-relaxed text-[#b8a596]">
                            {aboutAddress && (
                                <p>
                                    {brandName}. {aboutAddress}
                                </p>
                            )}
                            {footerNote && <p>{footerNote}</p>}
                            <p className="text-[#d4c7bc]">
                                <span onClick={handleSecretTap} className="select-none">
                                    © {year} {brandName}. All rights reserved.
                                </span>
                            </p>
                        </div>

                        <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-[11px] font-semibold text-[#c9bbae]">
                            <button
                                type="button"
                                onClick={() => onNavigate?.('menu')}
                                className="select-none touch-manipulation transition hover:text-[#dfa64f]"
                            >
                                Daftar Menu
                            </button>
                            <button
                                type="button"
                                onClick={() => onNavigate?.('tentang')}
                                className="select-none touch-manipulation transition hover:text-[#dfa64f]"
                            >
                                Tentang Kami
                            </button>
                            {mapsUrl && (
                                <a
                                    href={mapsUrl}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="transition hover:text-[#dfa64f]"
                                >
                                    Lokasi Outlet
                                </a>
                            )}
                        </div>
                    </div>

                    {/* Deretan Ikon Sosial Media */}
                    {socialLinks.length > 0 && (
                        <div className="flex flex-wrap items-center gap-2.5 pt-1">
                            {socialLinks.map((soc) => (
                                <a
                                    key={soc.id}
                                    href={soc.href}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    title={soc.label}
                                    aria-label={soc.label}
                                    className={`flex h-10 w-10 select-none touch-manipulation items-center justify-center rounded-full shadow-md transition hover:-translate-y-0.5 hover:scale-105 active:scale-95 ${soc.bgClass}`}
                                >
                                    {soc.icon}
                                </a>
                            ))}
                        </div>
                    )}
                </div>
            </div>
        </footer>
    );
}