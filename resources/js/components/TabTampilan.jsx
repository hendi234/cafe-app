import React, { useEffect, useState } from 'react';
import ConfirmModal from './ConfirmModal';

const INITIAL_FORM = {
    brand_name: 'Coffee Shop',
    brand_subtitle: 'Kasir POS',
    hero_title: 'Great Coffee For\nSome Joy',
    hero_desc:
        'Pilih menu di bawah untuk langsung mencatat pesanan pelanggan dan menghitung HPP otomatis.',
    speciality_label: 'Our Menu',
    speciality_title: 'Our Speciality',
    about_label: 'Coffee Shop POS',
    about_title: 'Freshly Brewed, Recorded Instantly',
    about_desc:
        'Setiap pesanan langsung memotong stok bahan baku dan menghitung keuntungan harian secara otomatis.',
    about_story:
        'Kami percaya secangkir kopi yang baik dimulai dari takaran bahan yang tepat dan proses seduh yang konsisten.\n\nSetiap menu diracik langsung saat dipesan dengan bahan pilihan yang terpantau stoknya secara real-time, agar kualitas rasa tetap terjaga di setiap gelas.',
    footer_quote:
        'Secangkir kopi terbaik bukan hanya tentang *rasa*, tetapi tentang *hangatnya* cerita di setiap pertemuan.',
    footer_quote_author: 'Coffee Shop · Freshly Brewed',
    footer_tagline: 'Crafted with passion, served with joy.',
    footer_desc:
        'Racikan kopi segar setiap hari, pencatatan pesanan cepat, dan pemantauan stok otomatis dalam satu sistem.',
    footer_note: '',
    about_hours: 'Setiap hari, 08:00 – 22:00 WIB',
    about_address: '',
    about_maps_url: '',
    about_phone: '',
    about_email: '',
    about_instagram: '',
    about_tiktok: '',
    about_youtube: '',
    about_facebook: '',
};

const pickVal = (obj, key, fallback = '') =>
    Object.prototype.hasOwnProperty.call(obj, key) ? (obj[key] ?? '') : fallback;

const getCsrfHeaders = () => {
    const token = document.querySelector('meta[name="csrf-token"]')?.getAttribute('content');
    const headers = { Accept: 'application/json' };
    if (token) headers['X-CSRF-TOKEN'] = token;
    return headers;
};

const renderQuotePreview = (text) => {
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

export default function TabTampilan({ tampilan, onSaved, onUnauthorized, showToast }) {
    const [form, setForm] = useState(INITIAL_FORM);
    const [logoFile, setLogoFile] = useState(null);
    const [logoPreview, setLogoPreview] = useState(null);
    const [hapusLogo, setHapusLogo] = useState(false);

    const [slideFiles, setSlideFiles] = useState([]);
    const [slidePreviews, setSlidePreviews] = useState([]);

    const [saving, setSaving] = useState(false);
    const [slideToDelete, setSlideToDelete] = useState(null);
    const [deletingSlide, setDeletingSlide] = useState(false);
    const [deleteSlideError, setDeleteSlideError] = useState(null);

    useEffect(() => {
        if (!tampilan) return;
        const next = {};
        Object.keys(INITIAL_FORM).forEach((key) => {
            next[key] = pickVal(tampilan, key, INITIAL_FORM[key]);
        });
        setForm(next);
    }, [tampilan]);

    useEffect(() => {
        if (!logoFile) {
            setLogoPreview(null);
            return undefined;
        }
        const url = URL.createObjectURL(logoFile);
        setLogoPreview(url);
        return () => URL.revokeObjectURL(url);
    }, [logoFile]);

    useEffect(() => {
        if (slideFiles.length === 0) {
            setSlidePreviews([]);
            return undefined;
        }
        const created = slideFiles.map((file) => ({
            name: file.name,
            url: URL.createObjectURL(file),
        }));
        setSlidePreviews(created);
        return () => created.forEach((item) => URL.revokeObjectURL(item.url));
    }, [slideFiles]);

    const uploadedSlides = Array.isArray(tampilan?.hero_slides) ? tampilan.hero_slides : [];
    const activeLogoUrl = logoPreview || (!hapusLogo ? tampilan?.brand_logo_url : null);
    const hasPendingMedia = Boolean(logoFile || hapusLogo || slideFiles.length > 0);

    const handleChange = (key) => (e) => {
        setForm((prev) => ({ ...prev, [key]: e.target.value }));
    };

    const handlePickLogo = (e) => {
        const file = e.target.files?.[0];
        if (file) {
            setLogoFile(file);
            setHapusLogo(false);
        }
        e.target.value = '';
    };

    const handlePickSlides = (e) => {
        const files = Array.from(e.target.files || []);
        if (files.length > 0) {
            setSlideFiles((prev) => [...prev, ...files]);
        }
        e.target.value = '';
    };

    const removePendingSlide = (idx) => {
        setSlideFiles((prev) => prev.filter((_, i) => i !== idx));
    };

    const requestDeleteSlide = (slide) => {
        setSlideToDelete(slide);
        setDeleteSlideError(null);
    };

    const confirmDeleteSlide = async () => {
        if (!slideToDelete || deletingSlide) return;
        setDeletingSlide(true);
        setDeleteSlideError(null);

        try {
            const res = await fetch('/api/tampilan/slides', {
                method: 'DELETE',
                headers: {
                    ...getCsrfHeaders(),
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({ path: slideToDelete.path }),
                credentials: 'same-origin',
            });
            const json = await res.json().catch(() => ({}));

            if (res.status === 401) {
                setSlideToDelete(null);
                onUnauthorized?.();
                return;
            }

            if (res.ok) {
                onSaved?.(json.data);
                setSlideToDelete(null);
                showToast?.('Foto slider dihapus');
            } else {
                const msg = json.message || 'Gagal menghapus foto slider';
                setDeleteSlideError(msg);
                showToast?.(msg, 'error');
            }
        } catch {
            const msg = 'Terjadi kesalahan jaringan saat menghapus foto';
            setDeleteSlideError(msg);
            showToast?.(msg, 'error');
        } finally {
            setDeletingSlide(false);
        }
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        setSaving(true);
        try {
            const fd = new FormData();
            Object.entries(form).forEach(([k, v]) => fd.append(k, v ?? ''));

            if (logoFile) {
                fd.append('brand_logo', logoFile);
            } else if (hapusLogo) {
                fd.append('hapus_logo', '1');
            }

            slideFiles.forEach((file) => fd.append('slides[]', file));

            const res = await fetch('/api/tampilan', {
                method: 'POST',
                headers: getCsrfHeaders(),
                body: fd,
                credentials: 'same-origin',
            });
            const json = await res.json().catch(() => ({}));

            if (res.status === 401) {
                onUnauthorized?.();
                return;
            }

            if (res.ok) {
                setLogoFile(null);
                setHapusLogo(false);
                setSlideFiles([]);
                onSaved?.(json.data);
                showToast?.('Tampilan, footer & sosial media diperbarui');
            } else {
                const firstErr = json.errors ? Object.values(json.errors)[0]?.[0] : null;
                showToast?.(firstErr || json.message || 'Gagal menyimpan tampilan', 'error');
            }
        } catch {
            showToast?.('Terjadi kesalahan jaringan', 'error');
        } finally {
            setSaving(false);
        }
    };

    return (
        <>
            <form onSubmit={handleSubmit} className="space-y-5">
                {/* 1. IDENTITAS & LOGO BRAND */}
                <section className="overflow-hidden rounded-2xl border border-[#e8e2dc] bg-white shadow-xs sm:rounded-3xl">
                    <div className="border-b border-[#f0e8dc] bg-[#faf7f2] px-5 py-3.5 sm:px-6">
                        <h3 className="font-cafe text-base font-bold text-[#4a2511]">
                            1. Identitas & Logo Brand
                        </h3>
                        <p className="text-xs text-[#8c7b70]">
                            Tampil di sudut kiri atas Header dan Footer semua halaman.
                        </p>
                    </div>

                    <div className="grid grid-cols-1 gap-5 p-5 sm:p-6 md:grid-cols-3">
                        <div className="rounded-2xl border border-[#ece6df] bg-[#fcfbf9] p-3.5">
                            <div className="flex items-center gap-3">
                                {activeLogoUrl ? (
                                    <img
                                        src={activeLogoUrl}
                                        alt="Preview Logo"
                                        className="h-16 w-16 shrink-0 rounded-xl border border-[#d4cbc2] object-cover"
                                    />
                                ) : (
                                    <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-xl bg-[#4a2511] text-2xl text-white">
                                        ☕
                                    </div>
                                )}
                                <div className="min-w-0 space-y-1.5">
                                    <label className="inline-block cursor-pointer rounded-lg border border-[#d4cbc2] bg-white px-3 py-1.5 text-xs font-semibold text-[#4a2511] transition hover:bg-[#f0e8dc]">
                                        {activeLogoUrl ? 'Ganti Logo' : 'Pilih Logo'}
                                        <input
                                            type="file"
                                            accept="image/jpeg,image/png,image/webp"
                                            onChange={handlePickLogo}
                                            className="hidden"
                                        />
                                    </label>
                                    {activeLogoUrl && (
                                        <button
                                            type="button"
                                            onClick={() => {
                                                setLogoFile(null);
                                                setHapusLogo(true);
                                            }}
                                            className="block text-xs font-semibold text-[#991b1b] hover:underline"
                                        >
                                            Hapus Logo
                                        </button>
                                    )}
                                    <p className="text-[11px] text-[#8c7b70]">JPG/PNG/WebP · maks. 2 MB</p>
                                </div>
                            </div>
                        </div>

                        <div>
                            <label className="mb-1 block text-xs font-semibold text-[#6b5c52]">
                                Nama Cafe
                            </label>
                            <input
                                required
                                value={form.brand_name}
                                onChange={handleChange('brand_name')}
                                placeholder="Coffee Shop"
                                className="min-h-[44px] w-full rounded-xl border border-[#d4cbc2] px-3.5 text-sm text-[#2b1810] transition focus:border-[#4a2511] focus:outline-none"
                            />
                        </div>

                        <div>
                            <label className="mb-1 block text-xs font-semibold text-[#6b5c52]">
                                Subtitle Bawah Nama
                            </label>
                            <input
                                value={form.brand_subtitle}
                                onChange={handleChange('brand_subtitle')}
                                placeholder="Kasir POS"
                                className="min-h-[44px] w-full rounded-xl border border-[#d4cbc2] px-3.5 text-sm text-[#2b1810] transition focus:border-[#4a2511] focus:outline-none"
                            />
                        </div>
                    </div>
                </section>

                {/* 2. HERO BANNER & FOTO SLIDER */}
                <section className="overflow-hidden rounded-2xl border border-[#e8e2dc] bg-white shadow-xs sm:rounded-3xl">
                    <div className="border-b border-[#f0e8dc] bg-[#faf7f2] px-5 py-3.5 sm:px-6">
                        <h3 className="font-cafe text-base font-bold text-[#4a2511]">
                            2. Banner Utama (Hero) & Foto Slider
                        </h3>
                        <p className="text-xs text-[#8c7b70]">
                            Foto slider pertama juga otomatis dipakai pada foto cerita di halaman Tentang.
                        </p>
                    </div>

                    <div className="space-y-5 p-5 sm:p-6">
                        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                            <div>
                                <label className="mb-1 block text-xs font-semibold text-[#6b5c52]">
                                    Judul Besar Hero (tekan Enter untuk baris baru)
                                </label>
                                <textarea
                                    rows={2}
                                    required
                                    value={form.hero_title}
                                    onChange={handleChange('hero_title')}
                                    className="w-full rounded-xl border border-[#d4cbc2] px-3.5 py-2.5 text-sm text-[#2b1810] transition focus:border-[#4a2511] focus:outline-none"
                                />
                            </div>

                            <div>
                                <label className="mb-1 block text-xs font-semibold text-[#6b5c52]">
                                    Deskripsi Hero
                                </label>
                                <textarea
                                    rows={2}
                                    value={form.hero_desc}
                                    onChange={handleChange('hero_desc')}
                                    className="w-full rounded-xl border border-[#d4cbc2] px-3.5 py-2.5 text-sm text-[#2b1810] transition focus:border-[#4a2511] focus:outline-none"
                                />
                            </div>
                        </div>

                        <div>
                            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                                <span className="text-xs font-bold text-[#4a2511]">
                                    Foto Slider Kiri ({uploadedSlides.length} tersimpan)
                                </span>
                                <label className="btn-cafe cursor-pointer rounded-xl px-4 py-2 text-xs font-bold">
                                    + Tambah Foto Slider
                                    <input
                                        type="file"
                                        multiple
                                        accept="image/jpeg,image/png,image/webp"
                                        onChange={handlePickSlides}
                                        className="hidden"
                                    />
                                </label>
                            </div>

                            {uploadedSlides.length === 0 ? (
                                <label className="flex cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed border-[#dfd5c9] bg-[#fcfbf9] px-6 py-8 text-center transition hover:border-[#4a2511]/40 hover:bg-[#faf7f2]">
                                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" className="mb-2 h-8 w-8 text-[#9c8270]">
                                        <rect width="18" height="18" x="3" y="3" rx="2" ry="2" />
                                        <circle cx="9" cy="9" r="2" />
                                        <path d="m21 15-3.086-3.086a2 2 0 0 0-2.828 0L6 21" />
                                    </svg>
                                    <span className="text-xs font-bold text-[#4a2511]">
                                        Klik untuk memilih foto slider (bisa lebih dari satu)
                                    </span>
                                    <span className="mt-0.5 text-[11px] text-[#8c7b70]">
                                        JPG/PNG/WebP · maks. 3 MB per foto
                                    </span>
                                    <input
                                        type="file"
                                        multiple
                                        accept="image/jpeg,image/png,image/webp"
                                        onChange={handlePickSlides}
                                        className="hidden"
                                    />
                                </label>
                            ) : (
                                <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4">
                                    {uploadedSlides.map((slide, idx) => (
                                        <div
                                            key={slide.path}
                                            className="group relative overflow-hidden rounded-2xl border border-[#d4cbc2] bg-[#faf7f2] shadow-2xs"
                                        >
                                            <img
                                                src={slide.url}
                                                alt={`Slide ${idx + 1}`}
                                                className="h-32 w-full object-cover transition duration-300 group-hover:scale-105"
                                            />
                                            <div className="pointer-events-none absolute inset-x-0 top-0 h-12 bg-gradient-to-b from-black/45 to-transparent" />
                                            <span className="absolute bottom-2 left-2 rounded-md bg-black/60 px-2 py-0.5 text-[10px] font-bold text-white">
                                                Slide {idx + 1}
                                            </span>
                                            <button
                                                type="button"
                                                onClick={() => requestDeleteSlide(slide)}
                                                aria-label={`Hapus foto slider ${idx + 1}`}
                                                className="absolute top-2 right-2 flex h-8 w-8 items-center justify-center rounded-lg bg-white/95 text-[#991b1b] shadow-md transition hover:bg-[#991b1b] hover:text-white active:scale-95"
                                            >
                                                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="h-4 w-4">
                                                    <path d="M3 6h18" />
                                                    <path d="M8 6V4a1 1 0 0 1 1-1h6a1 1 0 0 1 1 1v2" />
                                                    <path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6" />
                                                </svg>
                                            </button>
                                        </div>
                                    ))}
                                </div>
                            )}

                            {slidePreviews.length > 0 && (
                                <div className="mt-4 rounded-2xl border border-dashed border-[#f59e0b] bg-[#fffbeb] p-3.5">
                                    <p className="mb-2.5 text-xs font-semibold text-[#92400e]">
                                        Foto baru menunggu disimpan ({slidePreviews.length}):
                                    </p>
                                    <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                                        {slidePreviews.map((item, idx) => (
                                            <div key={item.url} className="relative overflow-hidden rounded-xl border border-amber-200">
                                                <img src={item.url} alt={item.name} className="h-24 w-full object-cover" />
                                                <button
                                                    type="button"
                                                    onClick={() => removePendingSlide(idx)}
                                                    aria-label="Batalkan foto baru"
                                                    className="absolute top-1.5 right-1.5 flex h-6 w-6 items-center justify-center rounded-full bg-black/75 text-xs font-bold text-white transition hover:bg-[#991b1b]"
                                                >
                                                    ✕
                                                </button>
                                            </div>
                                        ))}
                                    </div>
                                </div>
                            )}
                        </div>
                    </div>
                </section>

                {/* 3. JUDUL MENU & ISI HALAMAN TENTANG */}
                <section className="overflow-hidden rounded-2xl border border-[#e8e2dc] bg-white shadow-xs sm:rounded-3xl">
                    <div className="border-b border-[#f0e8dc] bg-[#faf7f2] px-5 py-3.5 sm:px-6">
                        <h3 className="font-cafe text-base font-bold text-[#4a2511]">
                            3. Tulisan Bagian Menu & Halaman Tentang
                        </h3>
                        <p className="text-xs text-[#8c7b70]">
                            Tampil di halaman Home, Menu, dan halaman Tentang penuh.
                        </p>
                    </div>

                    <div className="grid grid-cols-1 gap-4 p-5 sm:p-6 md:grid-cols-2">
                        <div>
                            <label className="mb-1 block text-xs font-semibold text-[#6b5c52]">
                                Label Kecil Atas Menu
                            </label>
                            <input
                                value={form.speciality_label}
                                onChange={handleChange('speciality_label')}
                                placeholder="Our Menu"
                                className="min-h-[44px] w-full rounded-xl border border-[#d4cbc2] px-3.5 text-sm text-[#2b1810] transition focus:border-[#4a2511] focus:outline-none"
                            />
                        </div>

                        <div>
                            <label className="mb-1 block text-xs font-semibold text-[#6b5c52]">
                                Judul Bagian Menu
                            </label>
                            <input
                                required
                                value={form.speciality_title}
                                onChange={handleChange('speciality_title')}
                                placeholder="Our Speciality"
                                className="min-h-[44px] w-full rounded-xl border border-[#d4cbc2] px-3.5 text-sm text-[#2b1810] transition focus:border-[#4a2511] focus:outline-none"
                            />
                        </div>

                        <div>
                            <label className="mb-1 block text-xs font-semibold text-[#6b5c52]">
                                Label Kecil Halaman Tentang
                            </label>
                            <input
                                value={form.about_label}
                                onChange={handleChange('about_label')}
                                placeholder="Coffee Shop POS"
                                className="min-h-[44px] w-full rounded-xl border border-[#d4cbc2] px-3.5 text-sm text-[#2b1810] transition focus:border-[#4a2511] focus:outline-none"
                            />
                        </div>

                        <div>
                            <label className="mb-1 block text-xs font-semibold text-[#6b5c52]">
                                Judul Halaman Tentang
                            </label>
                            <input
                                required
                                value={form.about_title}
                                onChange={handleChange('about_title')}
                                placeholder="Freshly Brewed, Recorded Instantly"
                                className="min-h-[44px] w-full rounded-xl border border-[#d4cbc2] px-3.5 text-sm text-[#2b1810] transition focus:border-[#4a2511] focus:outline-none"
                            />
                        </div>

                        <div className="md:col-span-2">
                            <label className="mb-1 block text-xs font-semibold text-[#6b5c52]">
                                Deskripsi Singkat Tentang
                            </label>
                            <textarea
                                rows={2}
                                value={form.about_desc}
                                onChange={handleChange('about_desc')}
                                className="w-full rounded-xl border border-[#d4cbc2] px-3.5 py-2.5 text-sm text-[#2b1810] transition focus:border-[#4a2511] focus:outline-none"
                            />
                        </div>

                        <div className="md:col-span-2">
                            <label className="mb-1 block text-xs font-semibold text-[#6b5c52]">
                                Cerita Lengkap (Halaman Tentang)
                            </label>
                            <textarea
                                rows={4}
                                value={form.about_story}
                                onChange={handleChange('about_story')}
                                placeholder="Ceritakan konsep, biji kopi pilihan, atau sejarah singkat cafe Anda..."
                                className="w-full rounded-xl border border-[#d4cbc2] px-3.5 py-2.5 text-sm text-[#2b1810] transition focus:border-[#4a2511] focus:outline-none"
                            />
                        </div>
                    </div>
                </section>

                {/* 4. KUTIPAN (QUOTE) & TEKS FOOTER */}
                <section className="overflow-hidden rounded-2xl border border-[#e8e2dc] bg-white shadow-xs sm:rounded-3xl">
                    <div className="border-b border-[#f0e8dc] bg-[#faf7f2] px-5 py-3.5 sm:px-6">
                        <h3 className="font-cafe text-base font-bold text-[#4a2511]">
                            4. Kutipan (Quote) & Teks Footer
                        </h3>
                        <p className="text-xs text-[#8c7b70]">
                            Atur kalimat kutipan bagian atas footer, tagline brand, dan deskripsi di bagian bawah.
                        </p>
                    </div>

                    <div className="space-y-4 p-5 sm:p-6">
                        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                            <div className="md:col-span-2">
                                <label className="mb-1 block text-xs font-semibold text-[#6b5c52]">
                                    Kalimat Kutipan Footer <span className="font-normal text-[#9c8c80]">(kosongkan jika tidak ingin tampil)</span>
                                </label>
                                <textarea
                                    rows={2}
                                    value={form.footer_quote}
                                    onChange={handleChange('footer_quote')}
                                    placeholder="Contoh: Secangkir kopi terbaik bukan hanya tentang *rasa*, tetapi tentang *hangatnya* cerita."
                                    className="w-full rounded-xl border border-[#d4cbc2] px-3.5 py-2.5 text-sm text-[#2b1810] transition focus:border-[#4a2511] focus:outline-none"
                                />
                                <p className="mt-1 text-[11px] text-[#8c7b70]">
                                    Tip: apit kata dengan tanda bintang (contoh: <b>*rasa*</b>) untuk memberi warna emas.
                                </p>
                            </div>

                            {String(form.footer_quote || '').trim() && (
                                <div className="rounded-2xl bg-[#24140d] px-5 py-5 text-center md:col-span-2">
                                    <p className="mb-2 text-[10px] font-bold uppercase tracking-[0.2em] text-[#b8a596]">
                                        Preview Kutipan Footer
                                    </p>
                                    <p className="font-quote text-lg italic leading-snug text-white sm:text-xl">
                                        “{renderQuotePreview(form.footer_quote)}”
                                    </p>
                                    {String(form.footer_quote_author || '').trim() && (
                                        <p className="mt-2.5 text-[10px] font-semibold uppercase tracking-[0.2em] text-[#b8a596]">
                                            {form.footer_quote_author}
                                        </p>
                                    )}
                                </div>
                            )}

                            <div>
                                <label className="mb-1 block text-xs font-semibold text-[#6b5c52]">
                                    Nama Penulis / Sumber Kutipan
                                </label>
                                <input
                                    value={form.footer_quote_author}
                                    onChange={handleChange('footer_quote_author')}
                                    placeholder="Contoh: Coffee Shop · Freshly Brewed"
                                    className="min-h-[44px] w-full rounded-xl border border-[#d4cbc2] px-3.5 text-sm text-[#2b1810] transition focus:border-[#4a2511] focus:outline-none"
                                />
                            </div>

                            <div>
                                <label className="mb-1 block text-xs font-semibold text-[#6b5c52]">
                                    Tagline Miring di Bawah Logo Footer
                                </label>
                                <input
                                    value={form.footer_tagline}
                                    onChange={handleChange('footer_tagline')}
                                    placeholder="Contoh: Crafted with passion, served with joy."
                                    className="min-h-[44px] w-full rounded-xl border border-[#d4cbc2] px-3.5 text-sm text-[#2b1810] transition focus:border-[#4a2511] focus:outline-none"
                                />
                            </div>

                            <div className="md:col-span-2">
                                <label className="mb-1 block text-xs font-semibold text-[#6b5c52]">
                                    Deskripsi Singkat Brand di Footer
                                </label>
                                <textarea
                                    rows={2}
                                    value={form.footer_desc}
                                    onChange={handleChange('footer_desc')}
                                    placeholder="Racikan kopi segar setiap hari, pencatatan pesanan cepat..."
                                    className="w-full rounded-xl border border-[#d4cbc2] px-3.5 py-2.5 text-sm text-[#2b1810] transition focus:border-[#4a2511] focus:outline-none"
                                />
                            </div>

                            <div className="md:col-span-2">
                                <label className="mb-1 block text-xs font-semibold text-[#6b5c52]">
                                    Catatan Tambahan Baris Bawah Footer <span className="font-normal text-[#9c8c80]">(opsional)</span>
                                </label>
                                <input
                                    value={form.footer_note}
                                    onChange={handleChange('footer_note')}
                                    placeholder="Contoh: Layanan pesan antar / info tambahan lainnya"
                                    className="min-h-[44px] w-full rounded-xl border border-[#d4cbc2] px-3.5 text-sm text-[#2b1810] transition focus:border-[#4a2511] focus:outline-none"
                                />
                            </div>
                        </div>
                    </div>
                </section>

                {/* 5. LOKASI TEMPAT, KONTAK & SOSIAL MEDIA */}
                <section className="overflow-hidden rounded-2xl border border-[#e8e2dc] bg-white shadow-xs sm:rounded-3xl">
                    <div className="border-b border-[#f0e8dc] bg-[#faf7f2] px-5 py-3.5 sm:px-6">
                        <h3 className="font-cafe text-base font-bold text-[#4a2511]">
                            5. Lokasi Tempat, Kontak & Sosial Media
                        </h3>
                        <p className="text-xs text-[#8c7b70]">
                            Tampil di Footer dan halaman Tentang. Kolom yang dikosongkan otomatis disembunyikan.
                        </p>
                    </div>

                    <div className="grid grid-cols-1 gap-4 p-5 sm:p-6 md:grid-cols-2">
                        <div>
                            <label className="mb-1 block text-xs font-semibold text-[#6b5c52]">
                                Jam Operasional
                            </label>
                            <input
                                value={form.about_hours}
                                onChange={handleChange('about_hours')}
                                placeholder="Setiap hari, 08:00 – 22:00 WIB"
                                className="min-h-[44px] w-full rounded-xl border border-[#d4cbc2] px-3.5 text-sm text-[#2b1810] transition focus:border-[#4a2511] focus:outline-none"
                            />
                        </div>

                        <div>
                            <label className="mb-1 block text-xs font-semibold text-[#6b5c52]">
                                WhatsApp / Telepon <span className="font-normal text-[#9c8c80]">(opsional)</span>
                            </label>
                            <input
                                value={form.about_phone}
                                onChange={handleChange('about_phone')}
                                placeholder="Contoh: 081234567890"
                                className="min-h-[44px] w-full rounded-xl border border-[#d4cbc2] px-3.5 text-sm text-[#2b1810] transition focus:border-[#4a2511] focus:outline-none"
                            />
                        </div>

                        <div className="md:col-span-2">
                            <label className="mb-1 block text-xs font-semibold text-[#6b5c52]">
                                Alamat Lengkap Lokasi Cafe <span className="font-normal text-[#9c8c80]">(opsional)</span>
                            </label>
                            <textarea
                                rows={2}
                                value={form.about_address}
                                onChange={handleChange('about_address')}
                                placeholder="Contoh: Jl. Melati No. 12, Jakarta Barat"
                                className="w-full rounded-xl border border-[#d4cbc2] px-3.5 py-2.5 text-sm text-[#2b1810] transition focus:border-[#4a2511] focus:outline-none"
                            />
                        </div>

                        <div>
                            <label className="mb-1 block text-xs font-semibold text-[#6b5c52]">
                                Link Share Google Maps <span className="font-normal text-[#9c8c80]">(opsional)</span>
                            </label>
                            <input
                                value={form.about_maps_url}
                                onChange={handleChange('about_maps_url')}
                                placeholder="https://maps.app.goo.gl/..."
                                className="min-h-[44px] w-full rounded-xl border border-[#d4cbc2] px-3.5 text-sm text-[#2b1810] transition focus:border-[#4a2511] focus:outline-none"
                            />
                            <p className="mt-1 text-[11px] text-[#8c7b70]">
                                Jika kosong, tombol Maps otomatis mencari berdasarkan alamat di atas.
                            </p>
                        </div>

                        <div>
                            <label className="mb-1 block text-xs font-semibold text-[#6b5c52]">
                                Email <span className="font-normal text-[#9c8c80]">(opsional)</span>
                            </label>
                            <input
                                type="email"
                                value={form.about_email}
                                onChange={handleChange('about_email')}
                                placeholder="halo@namacafe.com"
                                className="min-h-[44px] w-full rounded-xl border border-[#d4cbc2] px-3.5 text-sm text-[#2b1810] transition focus:border-[#4a2511] focus:outline-none"
                            />
                        </div>

                        {/* Sub-label Sosial Media */}
                        <div className="border-t border-[#f0e8dc] pt-4 md:col-span-2">
                            <p className="text-xs font-bold text-[#4a2511]">
                                Ikon & Tautan Sosial Media
                            </p>
                            <p className="mt-0.5 text-[11px] text-[#8c7b70]">
                                Bisa isi username (contoh: <b>@namacafe</b>) atau paste link profil lengkapnya.
                            </p>
                        </div>

                        <div>
                            <label className="mb-1 block text-xs font-semibold text-[#6b5c52]">
                                Instagram
                            </label>
                            <input
                                value={form.about_instagram}
                                onChange={handleChange('about_instagram')}
                                placeholder="@namacafe"
                                className="min-h-[44px] w-full rounded-xl border border-[#d4cbc2] px-3.5 text-sm text-[#2b1810] transition focus:border-[#4a2511] focus:outline-none"
                            />
                        </div>

                        <div>
                            <label className="mb-1 block text-xs font-semibold text-[#6b5c52]">
                                TikTok
                            </label>
                            <input
                                value={form.about_tiktok}
                                onChange={handleChange('about_tiktok')}
                                placeholder="@namacafe"
                                className="min-h-[44px] w-full rounded-xl border border-[#d4cbc2] px-3.5 text-sm text-[#2b1810] transition focus:border-[#4a2511] focus:outline-none"
                            />
                        </div>

                        <div>
                            <label className="mb-1 block text-xs font-semibold text-[#6b5c52]">
                                YouTube
                            </label>
                            <input
                                value={form.about_youtube}
                                onChange={handleChange('about_youtube')}
                                placeholder="@namacafe atau link channel"
                                className="min-h-[44px] w-full rounded-xl border border-[#d4cbc2] px-3.5 text-sm text-[#2b1810] transition focus:border-[#4a2511] focus:outline-none"
                            />
                        </div>

                        <div>
                            <label className="mb-1 block text-xs font-semibold text-[#6b5c52]">
                                Facebook
                            </label>
                            <input
                                value={form.about_facebook}
                                onChange={handleChange('about_facebook')}
                                placeholder="namacafe atau link halaman"
                                className="min-h-[44px] w-full rounded-xl border border-[#d4cbc2] px-3.5 text-sm text-[#2b1810] transition focus:border-[#4a2511] focus:outline-none"
                            />
                        </div>
                    </div>
                </section>

                {/* Bar Simpan */}
                <div className="flex flex-col items-stretch justify-between gap-3 rounded-2xl border border-[#e8e2dc] bg-white px-5 py-3.5 shadow-xs sm:flex-row sm:items-center">
                    <div className="text-xs text-[#6b5c52]">
                        {hasPendingMedia ? (
                            <span className="inline-flex items-center gap-1.5 font-semibold text-amber-800">
                                <span className="h-2 w-2 rounded-full bg-[#f59e0b]" />
                                Ada perubahan foto yang belum disimpan.
                            </span>
                        ) : (
                            <span>Perubahan langsung tampil di Home, Menu, Tentang, dan Footer setelah disimpan.</span>
                        )}
                    </div>
                    <button
                        type="submit"
                        disabled={saving}
                        className="flex min-h-[44px] items-center justify-center gap-2 rounded-xl bg-[#4a2511] px-6 text-sm font-bold text-white shadow-sm transition hover:bg-[#3a1d0d] active:scale-[0.98] disabled:opacity-60"
                    >
                        {saving ? (
                            <>
                                <span className="h-4 w-4 animate-spin rounded-full border-2 border-white/35 border-t-white" />
                                <span>Menyimpan...</span>
                            </>
                        ) : (
                            'Simpan Semua Perubahan'
                        )}
                    </button>
                </div>
            </form>

            <ConfirmModal
                open={Boolean(slideToDelete)}
                title="Hapus Foto Slider?"
                message="Foto ini akan dihapus permanen dari banner utama halaman depan."
                detail="Jika semua foto kustom dihapus, halaman depan otomatis kembali memakai 4 foto bawaan."
                itemName="Foto Slider"
                imageUrl={slideToDelete?.url || null}
                previewMode="banner"
                confirmLabel="Ya, Hapus"
                loading={deletingSlide}
                error={deleteSlideError}
                onCancel={() => {
                    if (deletingSlide) return;
                    setSlideToDelete(null);
                    setDeleteSlideError(null);
                }}
                onConfirm={confirmDeleteSlide}
            />
        </>
    );
}