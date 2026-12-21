import React, { useMemo, useState } from 'react';
import { formatRp } from '../lib/format';

const toStorageUrl = (path) =>
    path ? `/storage/${String(path).replace(/^\/+/, '')}` : null;

const formatAngka = (val) => {
    const n = Number(val) || 0;
    const hasDec = Math.abs(n - Math.round(n)) > 1e-6;
    return n.toLocaleString('id-ID', {
        minimumFractionDigits: hasDec ? 1 : 0,
        maximumFractionDigits: hasDec ? 2 : 0,
    });
};

const formatHargaSatuan = (val) => `Rp ${formatAngka(val)}`;

const AVATAR_TONES = [
    'bg-[#f5ebe0] text-[#5c361d] border-[#e6d5c3]',
    'bg-[#efe8df] text-[#4a2511] border-[#dfd3c3]',
    'bg-[#eef2ea] text-[#3d5233] border-[#d7e0cf]',
    'bg-[#f7ece4] text-[#7c3f23] border-[#e9d5c5]',
    'bg-[#f4eee2] text-[#6b4e1f] border-[#e5d9c3]',
];

const getInitials = (nama) => {
    const parts = String(nama || '?').trim().split(/\s+/).filter(Boolean);
    if (parts.length === 0) return '?';
    if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
    return (parts[0][0] + parts[1][0]).toUpperCase();
};

const getToneClass = (id, nama) => {
    const seed = Number(id) || (String(nama || '').charCodeAt(0) || 0);
    return AVATAR_TONES[Math.abs(seed) % AVATAR_TONES.length];
};

export default function TabBahan({ bahans = [], onAdd, onEdit, onDelete }) {
    const [search, setSearch] = useState('');
    const [filterStatus, setFilterStatus] = useState('semua');
    const [failedUrls, setFailedUrls] = useState({});

    const safeBahans = Array.isArray(bahans) ? bahans : [];

    const stats = useMemo(() => {
        const total = safeBahans.length;
        const habis = safeBahans.filter((b) => (Number(b.stok) || 0) <= 0).length;
        const tersedia = total - habis;
        const nilaiStok = safeBahans.reduce((sum, b) => {
            const stok = Math.max(0, Number(b.stok) || 0);
            const harga = Number(b.harga_per_satuan) || 0;
            return sum + stok * harga;
        }, 0);
        return { total, tersedia, habis, nilaiStok };
    }, [safeBahans]);

    const filteredBahans = useMemo(() => {
        const q = search.trim().toLowerCase();
        return safeBahans.filter((b) => {
            const stok = Number(b.stok) || 0;
            if (filterStatus === 'tersedia' && stok <= 0) return false;
            if (filterStatus === 'habis' && stok > 0) return false;
            if (!q) return true;
            return (
                (b.nama || '').toLowerCase().includes(q) ||
                (b.satuan || '').toLowerCase().includes(q)
            );
        });
    }, [safeBahans, search, filterStatus]);

    const renderThumb = (bahan, sizeClass = 'h-12 w-12') => {
        const url = toStorageUrl(bahan.gambar);
        const showImg = url && !failedUrls[url];

        if (showImg) {
            return (
                <img
                    src={url}
                    alt={bahan.nama}
                    onError={() => setFailedUrls((prev) => ({ ...prev, [url]: true }))}
                    className={`${sizeClass} shrink-0 rounded-xl border border-[#e8e2dc] object-cover shadow-2xs`}
                />
            );
        }

        return (
            <div
                className={`${sizeClass} ${getToneClass(bahan.id, bahan.nama)} flex shrink-0 items-center justify-center rounded-xl border text-xs font-extrabold tracking-wide`}
            >
                {getInitials(bahan.nama)}
            </div>
        );
    };

    const renderStokBadge = (bahan) => {
        const stok = Number(bahan.stok) || 0;
        if (stok < 0) {
            return (
                <span className="inline-flex items-center gap-1.5 rounded-full border border-red-200 bg-red-50 px-2.5 py-1 text-xs font-bold text-[#991b1b] tabular-nums">
                    <span className="h-1.5 w-1.5 rounded-full bg-[#dc2626]" />
                    {formatAngka(stok)} {bahan.satuan} · Minus
                </span>
            );
        }
        if (stok === 0) {
            return (
                <span className="inline-flex items-center gap-1.5 rounded-full border border-red-200 bg-red-50 px-2.5 py-1 text-xs font-bold text-[#991b1b] tabular-nums">
                    <span className="h-1.5 w-1.5 rounded-full bg-[#dc2626]" />
                    0 {bahan.satuan} · Habis
                </span>
            );
        }
        return (
            <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50/80 px-2.5 py-1 text-xs font-bold text-[#166534] tabular-nums">
                <span className="h-1.5 w-1.5 rounded-full bg-[#16a34a]" />
                {formatAngka(stok)} {bahan.satuan}
            </span>
        );
    };

    return (
        <div className="space-y-4">
            {/* Ringkasan Mini */}
            <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
                <div className="rounded-2xl border border-[#e8e2dc] bg-white p-4 shadow-2xs">
                    <div className="text-[11px] font-semibold uppercase tracking-wider text-[#8c7b70]">
                        Total Bahan
                    </div>
                    <div className="mt-1 text-2xl font-extrabold text-[#4a2511] tabular-nums">
                        {stats.total}
                    </div>
                </div>
                <div className="rounded-2xl border border-[#e8e2dc] bg-white p-4 shadow-2xs">
                    <div className="text-[11px] font-semibold uppercase tracking-wider text-[#8c7b70]">
                        Stok Tersedia
                    </div>
                    <div className="mt-1 text-2xl font-extrabold text-[#166534] tabular-nums">
                        {stats.tersedia}
                    </div>
                </div>
                <div className="rounded-2xl border border-[#e8e2dc] bg-white p-4 shadow-2xs">
                    <div className="text-[11px] font-semibold uppercase tracking-wider text-[#8c7b70]">
                        Habis / Minus
                    </div>
                    <div
                        className={`mt-1 text-2xl font-extrabold tabular-nums ${
                            stats.habis > 0 ? 'text-[#991b1b]' : 'text-[#4a2511]'
                        }`}
                    >
                        {stats.habis}
                    </div>
                </div>
                <div className="rounded-2xl border border-[#e8e2dc] bg-white p-4 shadow-2xs">
                    <div className="text-[11px] font-semibold uppercase tracking-wider text-[#8c7b70]">
                        Nilai Stok
                    </div>
                    <div className="mt-1 text-lg font-extrabold text-[#4a2511] tabular-nums sm:text-xl">
                        {formatRp(Math.round(stats.nilaiStok))}
                    </div>
                </div>
            </div>

            {/* Card Utama */}
            <div className="overflow-hidden rounded-3xl border border-[#e8e2dc] bg-white shadow-xs">
                {/* Toolbar */}
                <div className="flex flex-col gap-3 border-b border-[#f0e8dc] p-4 lg:flex-row lg:items-center lg:justify-between lg:p-5">
                    <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center">
                        <div className="relative w-full sm:w-64">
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
                                placeholder="Cari nama bahan / satuan..."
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

                        {/* Filter Pills */}
                        <div className="flex items-center gap-1 rounded-xl border border-[#ece6df] bg-[#faf7f2] p-1">
                            {[
                                { id: 'semua', label: 'Semua' },
                                { id: 'tersedia', label: 'Tersedia' },
                                { id: 'habis', label: `Habis (${stats.habis})` },
                            ].map((f) => (
                                <button
                                    key={f.id}
                                    type="button"
                                    onClick={() => setFilterStatus(f.id)}
                                    className={`min-h-[34px] rounded-lg px-3 text-xs font-semibold transition ${
                                        filterStatus === f.id
                                            ? 'bg-white text-[#4a2511] shadow-2xs'
                                            : 'text-[#7a685b] hover:text-[#4a2511]'
                                    }`}
                                >
                                    {f.label}
                                </button>
                            ))}
                        </div>
                    </div>

                    <button
                        type="button"
                        onClick={onAdd}
                        className="btn-cafe flex min-h-[42px] shrink-0 items-center justify-center gap-2 rounded-xl px-5 text-sm font-bold"
                    >
                        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" className="h-4 w-4">
                            <path d="M5 12h14" />
                            <path d="M12 5v14" />
                        </svg>
                        <span>Tambah Bahan</span>
                    </button>
                </div>

                {/* Empty / Not Found */}
                {safeBahans.length === 0 ? (
                    <div className="px-6 py-14 text-center">
                        <div className="mx-auto mb-3 flex h-14 w-14 items-center justify-center rounded-2xl border border-[#e8e2dc] bg-[#faf7f2] text-[#8c6244]">
                            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" className="h-7 w-7">
                                <path d="M21 8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16Z" />
                                <path d="m3.3 7 8.7 5 8.7-5" />
                                <path d="M12 22V12" />
                            </svg>
                        </div>
                        <p className="text-sm font-bold text-[#4a2511]">Belum ada bahan baku</p>
                        <p className="mx-auto mt-1 max-w-sm text-xs text-[#8c7b70]">
                            Tambahkan biji kopi, susu, gula, atau kemasan. Foto bahan bersifat opsional.
                        </p>
                        <button
                            type="button"
                            onClick={onAdd}
                            className="btn-cafe mt-4 inline-flex min-h-[42px] items-center gap-2 rounded-xl px-5 text-sm font-bold"
                        >
                            + Tambah Bahan Pertama
                        </button>
                    </div>
                ) : filteredBahans.length === 0 ? (
                    <div className="px-6 py-12 text-center text-sm text-[#6b5c52]">
                        Tidak ada bahan yang cocok dengan filter / pencarian saat ini.
                    </div>
                ) : (
                    <>
                        {/* Desktop Table */}
                        <div className="hidden overflow-x-auto md:block">
                            <table className="w-full border-collapse text-sm">
                                <thead>
                                    <tr className="border-b border-[#ece6df] bg-[#faf7f2] text-left text-[11px] font-bold uppercase tracking-wider text-[#7a685b]">
                                        <th className="px-5 py-3.5">Bahan</th>
                                        <th className="px-5 py-3.5">Stok Saat Ini</th>
                                        <th className="px-5 py-3.5 text-right">Harga / Satuan</th>
                                        <th className="px-5 py-3.5 text-right">Nilai Stok</th>
                                        <th className="px-5 py-3.5 text-right">Aksi</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {filteredBahans.map((b) => {
                                        const stokPositif = Math.max(0, Number(b.stok) || 0);
                                        const nilai = stokPositif * (Number(b.harga_per_satuan) || 0);

                                        return (
                                            <tr
                                                key={b.id}
                                                className="border-b border-[#f3ede6] transition last:border-b-0 hover:bg-[#fcfaf7]"
                                            >
                                                <td className="px-5 py-3.5">
                                                    <div className="flex items-center gap-3.5">
                                                        {renderThumb(b, 'h-12 w-12')}
                                                        <div className="min-w-0">
                                                            <div className="font-bold text-[#2b1810]">
                                                                {b.nama}
                                                            </div>
                                                            <div className="mt-0.5 text-xs text-[#8c7b70]">
                                                                Satuan: {b.satuan || '-'}
                                                            </div>
                                                        </div>
                                                    </div>
                                                </td>

                                                <td className="px-5 py-3.5">{renderStokBadge(b)}</td>

                                                <td className="px-5 py-3.5 text-right font-semibold text-[#2b1810] tabular-nums">
                                                    {formatHargaSatuan(b.harga_per_satuan)}
                                                    <span className="ml-1 text-xs font-normal text-[#8c7b70]">
                                                        / {b.satuan}
                                                    </span>
                                                </td>

                                                <td className="px-5 py-3.5 text-right font-bold text-[#4a2511] tabular-nums">
                                                    {formatRp(Math.round(nilai))}
                                                </td>

                                                <td className="px-5 py-3.5">
                                                    <div className="flex items-center justify-end gap-2">
                                                        <button
                                                            type="button"
                                                            onClick={() => onEdit(b)}
                                                            className="inline-flex min-h-[36px] items-center gap-1.5 rounded-xl border border-[#e0d7cd] bg-white px-3 text-xs font-semibold text-[#4a2511] transition hover:border-[#4a2511] hover:bg-[#faf7f2] active:scale-95"
                                                        >
                                                            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="h-3.5 w-3.5">
                                                                <path d="M12 20h9" />
                                                                <path d="M16.5 3.5a2.12 2.12 0 0 1 3 3L7 19l-4 1 1-4Z" />
                                                            </svg>
                                                            <span>Edit</span>
                                                        </button>
                                                        <button
                                                            type="button"
                                                            onClick={() => onDelete(b)}
                                                            className="inline-flex min-h-[36px] items-center gap-1.5 rounded-xl border border-red-200 bg-red-50/70 px-3 text-xs font-semibold text-[#991b1b] transition hover:bg-red-100 active:scale-95"
                                                        >
                                                            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="h-3.5 w-3.5">
                                                                <path d="M3 6h18" />
                                                                <path d="M8 6V4a1 1 0 0 1 1-1h6a1 1 0 0 1 1 1v2" />
                                                                <path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6" />
                                                            </svg>
                                                            <span>Hapus</span>
                                                        </button>
                                                    </div>
                                                </td>
                                            </tr>
                                        );
                                    })}
                                </tbody>
                            </table>
                        </div>

                        {/* Mobile Card List */}
                        <div className="divide-y divide-[#f3ede6] md:hidden">
                            {filteredBahans.map((b) => {
                                const stokPositif = Math.max(0, Number(b.stok) || 0);
                                const nilai = stokPositif * (Number(b.harga_per_satuan) || 0);

                                return (
                                    <div key={b.id} className="space-y-3 p-4">
                                        <div className="flex items-start gap-3">
                                            {renderThumb(b, 'h-14 w-14')}
                                            <div className="min-w-0 flex-1">
                                                <div className="font-bold text-[#2b1810]">{b.nama}</div>
                                                <div className="mt-1.5">{renderStokBadge(b)}</div>
                                                <div className="mt-2 flex flex-wrap items-center justify-between gap-2 text-xs text-[#6b5c52] tabular-nums">
                                                    <span>
                                                        {formatHargaSatuan(b.harga_per_satuan)} / {b.satuan}
                                                    </span>
                                                    <span className="font-bold text-[#4a2511]">
                                                        Nilai: {formatRp(Math.round(nilai))}
                                                    </span>
                                                </div>
                                            </div>
                                        </div>

                                        <div className="grid grid-cols-2 gap-2">
                                            <button
                                                type="button"
                                                onClick={() => onEdit(b)}
                                                className="min-h-[40px] rounded-xl border border-[#e0d7cd] bg-white text-xs font-semibold text-[#4a2511] active:scale-[0.98]"
                                            >
                                                Edit
                                            </button>
                                            <button
                                                type="button"
                                                onClick={() => onDelete(b)}
                                                className="min-h-[40px] rounded-xl border border-red-200 bg-red-50 text-xs font-semibold text-[#991b1b] active:scale-[0.98]"
                                            >
                                                Hapus
                                            </button>
                                        </div>
                                    </div>
                                );
                            })}
                        </div>
                    </>
                )}
            </div>
        </div>
    );
}