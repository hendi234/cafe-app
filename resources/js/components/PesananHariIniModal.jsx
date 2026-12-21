import React, { useEffect, useMemo, useState } from 'react';
import { formatRp } from '../lib/format';

const formatAngka = (val) => (Number(val) || 0).toLocaleString('id-ID');

const toStorageUrl = (path) =>
    path ? `/storage/${String(path).replace(/^\/+/, '')}` : null;

const formatTanggalPanjang = (dateStr) => {
    if (!dateStr) return 'Hari ini';
    const dt = new Date(`${dateStr}T12:00:00`);
    if (Number.isNaN(dt.getTime())) return dateStr;
    return dt.toLocaleDateString('id-ID', {
        weekday: 'long',
        day: 'numeric',
        month: 'long',
        year: 'numeric',
    });
};

const formatTanggalJam = (isoStr, fallbackDateStr) => {
    if (!isoStr) {
        return fallbackDateStr || '-';
    }
    const dt = new Date(isoStr);
    if (Number.isNaN(dt.getTime())) return '-';
    const tgl = dt.toLocaleDateString('id-ID', {
        day: 'numeric',
        month: 'short',
    });
    const jam = dt.toLocaleTimeString('id-ID', {
        hour: '2-digit',
        minute: '2-digit',
    });
    return `${tgl} · ${jam}`;
};

export default function PesananHariIniModal({
    open,
    tanggal,
    data,
    menus = [],
    loading = false,
    error = '',
    onClose,
    onRefresh,
    onOpenLaporan,
}) {
    const [activeView, setActiveView] = useState('riwayat');
    const [failedUrls, setFailedUrls] = useState({});

    useEffect(() => {
        if (!open) return undefined;

        const prevOverflow = document.body.style.overflow;
        document.body.style.overflow = 'hidden';

        const handleKeyDown = (e) => {
            if (e.key === 'Escape') onClose?.();
        };

        window.addEventListener('keydown', handleKeyDown);
        return () => {
            document.body.style.overflow = prevOverflow;
            window.removeEventListener('keydown', handleKeyDown);
        };
    }, [open, onClose]);

    const summary = data?.summary || {};
    const perMenu = Array.isArray(summary.per_menu) ? summary.per_menu : [];
    const detailList = Array.isArray(data?.detail) ? data.detail : [];

    const totalMasuk = Number(summary.total_omzet) || 0;
    const totalQty = Number(summary.total_qty) || 0;

    const menuImageMap = useMemo(() => {
        const map = {};
        (Array.isArray(menus) ? menus : []).forEach((m) => {
            const key = String(m?.nama || '').trim().toLowerCase();
            if (key && m?.gambar) {
                map[key] = toStorageUrl(m.gambar);
            }
        });
        return map;
    }, [menus]);

    const sortedDetail = useMemo(() => {
        return [...detailList].sort((a, b) => {
            const timeA = a?.created_at ? new Date(a.created_at).getTime() : 0;
            const timeB = b?.created_at ? new Date(b.created_at).getTime() : 0;
            if (!Number.isNaN(timeA) && !Number.isNaN(timeB) && timeA !== timeB) {
                return timeB - timeA;
            }
            return (Number(b?.id) || 0) - (Number(a?.id) || 0);
        });
    }, [detailList]);

    if (!open) return null;

    const renderMenuThumb = (nama) => {
        const key = String(nama || '').trim().toLowerCase();
        const imgUrl = menuImageMap[key];
        const showImg = imgUrl && !failedUrls[imgUrl];

        if (showImg) {
            return (
                <img
                    src={imgUrl}
                    alt={nama}
                    onError={() => setFailedUrls((prev) => ({ ...prev, [imgUrl]: true }))}
                    className="h-11 w-11 shrink-0 rounded-xl border border-[#e8e2dc] object-cover"
                />
            );
        }

        return (
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-[#e8e2dc] bg-[#f5efe8] text-[#8c6244]">
                <svg
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.9"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    className="h-5 w-5"
                >
                    <path d="M17 8h1a4 4 0 1 1 0 8h-1" />
                    <path d="M3 8h14v9a4 4 0 0 1-4 4H7a4 4 0 0 1-4-4Z" />
                </svg>
            </div>
        );
    };

    return (
        <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="pesanan-hari-ini-title"
            onClick={onClose}
            className="fixed inset-0 z-50 flex items-end justify-center bg-black/55 backdrop-blur-[3px] sm:items-center sm:p-4"
        >
            <div
                onClick={(e) => e.stopPropagation()}
                className="animate-fade-up flex max-h-[88vh] w-full flex-col overflow-hidden rounded-t-3xl border border-[#e3dbd0] bg-white shadow-2xl sm:max-w-lg sm:rounded-3xl"
            >
                {/* Header */}
                <div className="hero-bg-pattern flex shrink-0 items-start justify-between gap-3 border-b border-[#ece6df] px-5 pt-5 pb-4">
                    <div>
                        <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-[#d97706]">
                            Catatan Kasir
                        </p>
                        <h3
                            id="pesanan-hari-ini-title"
                            className="font-cafe mt-0.5 text-xl font-bold text-[#4a2511]"
                        >
                            Pesanan Hari Ini
                        </h3>
                        <p className="mt-0.5 text-xs text-[#6b5c52]">
                            {formatTanggalPanjang(tanggal)}
                        </p>
                    </div>

                    <div className="flex items-center gap-2">
                        <button
                            type="button"
                            onClick={onRefresh}
                            disabled={loading}
                            title="Muat ulang"
                            aria-label="Muat ulang pesanan hari ini"
                            className="flex h-9 w-9 items-center justify-center rounded-xl border border-[#d9cfc5] bg-white/90 text-[#4a2511] transition hover:bg-white active:scale-95 disabled:opacity-60"
                        >
                            <svg
                                viewBox="0 0 24 24"
                                fill="none"
                                stroke="currentColor"
                                strokeWidth="2"
                                strokeLinecap="round"
                                strokeLinejoin="round"
                                className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`}
                            >
                                <path d="M3 12a9 9 0 0 1 9-9 9.75 9.75 0 0 1 6.74 2.74L21 8" />
                                <path d="M21 3v5h-5" />
                                <path d="M21 12a9 9 0 0 1-9 9 9.75 9.75 0 0 1-6.74-2.74L3 16" />
                                <path d="M8 16H3v5" />
                            </svg>
                        </button>
                        <button
                            type="button"
                            onClick={onClose}
                            aria-label="Tutup"
                            className="flex h-9 w-9 items-center justify-center rounded-xl border border-[#d9cfc5] bg-white/90 text-xs font-bold text-[#5c4b40] transition hover:bg-white hover:text-[#4a2511]"
                        >
                            ✕
                        </button>
                    </div>
                </div>

                {/* Switch Riwayat / Per Menu */}
                <div className="shrink-0 border-b border-[#f0e8dc] bg-[#fcfbf9] px-5 py-3">
                    <div className="grid grid-cols-2 gap-1 rounded-xl border border-[#ece6df] bg-[#faf7f2] p-1">
                        <button
                            type="button"
                            onClick={() => setActiveView('riwayat')}
                            className={`min-h-[36px] rounded-lg text-xs font-bold transition ${
                                activeView === 'riwayat'
                                    ? 'bg-white text-[#4a2511] shadow-2xs'
                                    : 'text-[#7a685b] hover:text-[#4a2511]'
                            }`}
                        >
                            Riwayat ({formatAngka(sortedDetail.length)})
                        </button>
                        <button
                            type="button"
                            onClick={() => setActiveView('per_menu')}
                            className={`min-h-[36px] rounded-lg text-xs font-bold transition ${
                                activeView === 'per_menu'
                                    ? 'bg-white text-[#4a2511] shadow-2xs'
                                    : 'text-[#7a685b] hover:text-[#4a2511]'
                            }`}
                        >
                            Per Menu ({formatAngka(perMenu.length)})
                        </button>
                    </div>
                </div>

                {/* Daftar Pesanan */}
                <div className="flex-1 overflow-y-auto px-5 py-4">
                    {error ? (
                        <div className="rounded-2xl border border-red-200 bg-red-50 px-4 py-3.5 text-center text-xs font-semibold text-[#991b1b]">
                            <p>{error}</p>
                            <button
                                type="button"
                                onClick={onRefresh}
                                className="mt-2.5 rounded-lg border border-red-200 bg-white px-3 py-1.5 text-xs font-bold text-[#991b1b] hover:bg-red-100"
                            >
                                Coba Lagi
                            </button>
                        </div>
                    ) : loading && !data ? (
                        <div className="flex flex-col items-center justify-center gap-2.5 py-12 text-center text-xs text-[#8c7b70]">
                            <span className="h-6 w-6 animate-spin rounded-full border-2 border-[#e3dbd0] border-t-[#4a2511]" />
                            <span>Memuat pesanan hari ini...</span>
                        </div>
                    ) : activeView === 'riwayat' ? (
                        sortedDetail.length === 0 ? (
                            <div className="py-12 text-center">
                                <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-2xl border border-[#e8e2dc] bg-[#faf7f2] text-[#8c6244]">
                                    <svg
                                        viewBox="0 0 24 24"
                                        fill="none"
                                        stroke="currentColor"
                                        strokeWidth="1.8"
                                        strokeLinecap="round"
                                        strokeLinejoin="round"
                                        className="h-6 w-6"
                                    >
                                        <path d="M9 5H7a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V7a2 2 0 0 0-2-2h-2" />
                                        <rect width="6" height="4" x="9" y="3" rx="1" />
                                    </svg>
                                </div>
                                <p className="text-sm font-bold text-[#4a2511]">
                                    Belum ada pesanan hari ini
                                </p>
                                <p className="mt-1 text-xs text-[#8c7b70]">
                                    Klik salah satu menu di halaman ini untuk mencatat pesanan pertama.
                                </p>
                            </div>
                        ) : (
                            <div className="space-y-2.5">
                                {sortedDetail.map((d, idx) => (
                                    <div
                                        key={d.id ?? idx}
                                        className="flex items-center gap-3 rounded-2xl border border-[#ece6df] bg-[#fcfbf9] p-3"
                                    >
                                        {renderMenuThumb(d.nama)}
                                        <div className="min-w-0 flex-1">
                                            <div className="truncate text-sm font-bold text-[#2b1810]">
                                                {d.nama}
                                            </div>
                                            <div className="mt-0.5 text-xs text-[#8c7b70] tabular-nums">
                                                {formatTanggalJam(d.created_at, tanggal)}
                                            </div>
                                        </div>
                                        <div className="shrink-0 text-right tabular-nums">
                                            <div className="text-sm font-extrabold text-[#4a2511]">
                                                {formatRp(d.total)}
                                            </div>
                                            <span className="mt-0.5 inline-block rounded-md bg-[#f0e8dc] px-2 py-0.5 text-[11px] font-bold text-[#5c4b40]">
                                                {formatAngka(d.qty)}×
                                            </span>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        )
                    ) : perMenu.length === 0 ? (
                        <div className="py-12 text-center text-sm font-semibold text-[#8c7b70]">
                            Belum ada menu terjual hari ini.
                        </div>
                    ) : (
                        <div className="space-y-2.5">
                            {perMenu.map((r, idx) => (
                                <div
                                    key={r.nama ?? idx}
                                    className="flex items-center gap-3 rounded-2xl border border-[#ece6df] bg-[#fcfbf9] p-3"
                                >
                                    {renderMenuThumb(r.nama)}
                                    <div className="min-w-0 flex-1">
                                        <div className="truncate text-sm font-bold text-[#2b1810]">
                                            {r.nama}
                                        </div>
                                        <div className="mt-0.5 text-xs text-[#8c7b70] tabular-nums">
                                            Terjual {formatAngka(r.qty)} item
                                        </div>
                                    </div>
                                    <div className="shrink-0 text-right text-sm font-extrabold text-[#4a2511] tabular-nums">
                                        {formatRp(r.omzet)}
                                    </div>
                                </div>
                            ))}
                        </div>
                    )}
                </div>

                {/* Ringkasan Uang Masuk & Link ke Laporan */}
                <div className="shrink-0 space-y-3 border-t border-[#e8e2dc] bg-[#faf7f2] px-5 py-4">
                    <div className="flex items-center justify-between gap-3">
                        <div>
                            <div className="text-[11px] font-semibold uppercase tracking-wider text-[#8c7b70]">
                                Total Masuk Hari Ini
                            </div>
                            <div className="mt-0.5 text-xs text-[#6b5c52] tabular-nums">
                                {formatAngka(sortedDetail.length)} transaksi · {formatAngka(totalQty)} item
                            </div>
                        </div>
                        <div className="text-xl font-extrabold text-[#4a2511] tabular-nums">
                            {formatRp(totalMasuk)}
                        </div>
                    </div>

                    <button
                        type="button"
                        onClick={onOpenLaporan}
                        className="btn-cafe flex min-h-[42px] w-full items-center justify-center rounded-xl text-xs font-bold tracking-wide sm:text-sm"
                    >
                        Lihat Potongan Bahan & Untung Bersih di Laporan →
                    </button>
                </div>
            </div>
        </div>
    );
}