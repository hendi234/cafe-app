import React, { useMemo, useState } from 'react';
import { formatRp } from '../lib/format';

const toStorageUrl = (path) =>
    path ? `/storage/${String(path).replace(/^\/+/, '')}` : null;

const hitungHppMenu = (menu) => {
    const list = Array.isArray(menu?.bahans) ? menu.bahans : [];
    if (list.length === 0) return null;
    const lengkap = list.every(
        (b) =>
            b?.harga_per_satuan !== undefined &&
            b?.harga_per_satuan !== null &&
            b?.harga_per_satuan !== ''
    );
    if (!lengkap) return null;
    return list.reduce(
        (sum, b) => sum + (Number(b.harga_per_satuan) || 0) * (Number(b?.pivot?.qty) || 0),
        0
    );
};

export default function TabMenu({ menus = [], onAdd, onEdit, onDelete }) {
    const [search, setSearch] = useState('');
    const [failedUrls, setFailedUrls] = useState({});

    const safeMenus = Array.isArray(menus) ? menus : [];

    const filteredMenus = useMemo(() => {
        const q = search.trim().toLowerCase();
        if (!q) return safeMenus;
        return safeMenus.filter(
            (m) =>
                (m.nama || '').toLowerCase().includes(q) ||
                (m.deskripsi || '').toLowerCase().includes(q)
        );
    }, [safeMenus, search]);

    const stats = useMemo(() => {
        const total = safeMenus.length;
        const denganFoto = safeMenus.filter((m) => Boolean(m.gambar)).length;
        const avgHarga =
            total > 0
                ? safeMenus.reduce((sum, m) => sum + (Number(m.harga) || 0), 0) / total
                : 0;
        return { total, denganFoto, avgHarga };
    }, [safeMenus]);

    const renderThumb = (menu, sizeClass = 'h-12 w-12') => {
        const url = toStorageUrl(menu.gambar);
        const showImg = url && !failedUrls[url];

        if (showImg) {
            return (
                <img
                    src={url}
                    alt={menu.nama}
                    onError={() => setFailedUrls((prev) => ({ ...prev, [url]: true }))}
                    className={`${sizeClass} shrink-0 rounded-xl border border-[#e8e2dc] object-cover shadow-2xs`}
                />
            );
        }

        return (
            <div
                className={`${sizeClass} flex shrink-0 items-center justify-center rounded-xl border border-[#e8e2dc] bg-[#f5efe8] text-[#8c6244]`}
            >
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" className="h-5 w-5">
                    <path d="M17 8h1a4 4 0 1 1 0 8h-1" />
                    <path d="M3 8h14v9a4 4 0 0 1-4 4H7a4 4 0 0 1-4-4Z" />
                </svg>
            </div>
        );
    };

    const renderResepChips = (menu) => {
        const list = Array.isArray(menu.bahans) ? menu.bahans : [];
        if (list.length === 0) {
            return <span className="text-xs italic text-[#a89a8e]">Belum ada resep</span>;
        }
        const preview = list.slice(0, 2);
        const sisa = list.length - preview.length;

        return (
            <div className="flex flex-wrap items-center gap-1.5">
                {preview.map((b) => (
                    <span
                        key={b.id}
                        className="inline-flex items-center rounded-lg border border-[#ece4da] bg-[#faf7f2] px-2 py-0.5 text-[11px] font-medium text-[#5c4b40]"
                    >
                        {b.nama}
                    </span>
                ))}
                {sisa > 0 && (
                    <span className="inline-flex items-center rounded-lg bg-[#f0e8dc] px-2 py-0.5 text-[11px] font-semibold text-[#6b5c52]">
                        +{sisa} lagi
                    </span>
                )}
            </div>
        );
    };

    return (
        <div className="space-y-4">
            {/* Ringkasan Mini */}
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
                <div className="rounded-2xl border border-[#e8e2dc] bg-white p-4 shadow-2xs">
                    <div className="text-[11px] font-semibold uppercase tracking-wider text-[#8c7b70]">
                        Total Menu
                    </div>
                    <div className="mt-1 text-2xl font-extrabold text-[#4a2511] tabular-nums">
                        {stats.total}
                    </div>
                </div>
                <div className="rounded-2xl border border-[#e8e2dc] bg-white p-4 shadow-2xs">
                    <div className="text-[11px] font-semibold uppercase tracking-wider text-[#8c7b70]">
                        Pakai Foto Kustom
                    </div>
                    <div className="mt-1 text-2xl font-extrabold text-[#4a2511] tabular-nums">
                        {stats.denganFoto}
                        <span className="ml-1 text-sm font-medium text-[#8c7b70]">
                            / {stats.total}
                        </span>
                    </div>
                </div>
                <div className="col-span-2 rounded-2xl border border-[#e8e2dc] bg-white p-4 shadow-2xs sm:col-span-1">
                    <div className="text-[11px] font-semibold uppercase tracking-wider text-[#8c7b70]">
                        Rata-rata Harga
                    </div>
                    <div className="mt-1 text-xl font-extrabold text-[#4a2511] tabular-nums sm:text-2xl">
                        {formatRp(Math.round(stats.avgHarga))}
                    </div>
                </div>
            </div>

            {/* Card Utama */}
            <div className="overflow-hidden rounded-3xl border border-[#e8e2dc] bg-white shadow-xs">
                {/* Toolbar */}
                <div className="flex flex-col gap-3 border-b border-[#f0e8dc] p-4 sm:flex-row sm:items-center sm:justify-between sm:p-5">
                    <div className="relative w-full sm:max-w-xs">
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
                            placeholder="Cari nama menu atau deskripsi..."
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

                    <button
                        type="button"
                        onClick={onAdd}
                        className="btn-cafe flex min-h-[42px] shrink-0 items-center justify-center gap-2 rounded-xl px-5 text-sm font-bold"
                    >
                        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" className="h-4 w-4">
                            <path d="M5 12h14" />
                            <path d="M12 5v14" />
                        </svg>
                        <span>Tambah Menu</span>
                    </button>
                </div>

                {/* Empty / Not Found */}
                {safeMenus.length === 0 ? (
                    <div className="px-6 py-14 text-center">
                        <div className="mx-auto mb-3 flex h-14 w-14 items-center justify-center rounded-2xl border border-[#e8e2dc] bg-[#faf7f2] text-[#8c6244]">
                            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" className="h-7 w-7">
                                <path d="M17 8h1a4 4 0 1 1 0 8h-1" />
                                <path d="M3 8h14v9a4 4 0 0 1-4 4H7a4 4 0 0 1-4-4Z" />
                            </svg>
                        </div>
                        <p className="text-sm font-bold text-[#4a2511]">Belum ada menu terdaftar</p>
                        <p className="mx-auto mt-1 max-w-sm text-xs text-[#8c7b70]">
                            Tambahkan menu pertama lengkap dengan foto, harga jual, dan resep bahannya.
                        </p>
                        <button
                            type="button"
                            onClick={onAdd}
                            className="btn-cafe mt-4 inline-flex min-h-[42px] items-center gap-2 rounded-xl px-5 text-sm font-bold"
                        >
                            + Tambah Menu Pertama
                        </button>
                    </div>
                ) : filteredMenus.length === 0 ? (
                    <div className="px-6 py-12 text-center text-sm text-[#6b5c52]">
                        Menu <b className="text-[#4a2511]">"{search}"</b> tidak ditemukan.
                    </div>
                ) : (
                    <>
                        {/* Desktop Table */}
                        <div className="hidden overflow-x-auto md:block">
                            <table className="w-full border-collapse text-sm">
                                <thead>
                                    <tr className="border-b border-[#ece6df] bg-[#faf7f2] text-left text-[11px] font-bold uppercase tracking-wider text-[#7a685b]">
                                        <th className="px-5 py-3.5">Menu</th>
                                        <th className="px-5 py-3.5">Resep</th>
                                        <th className="px-5 py-3.5 text-right">Harga Jual</th>
                                        <th className="px-5 py-3.5 text-right">Aksi</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {filteredMenus.map((m) => {
                                        const hpp = hitungHppMenu(m);
                                        const harga = Number(m.harga) || 0;
                                        const untung = hpp !== null ? harga - hpp : null;
                                        const isRugi = untung !== null && untung < 0;

                                        return (
                                            <tr
                                                key={m.id}
                                                className="border-b border-[#f3ede6] transition last:border-b-0 hover:bg-[#fcfaf7]"
                                            >
                                                <td className="px-5 py-3.5">
                                                    <div className="flex items-center gap-3.5">
                                                        {renderThumb(m, 'h-12 w-12')}
                                                        <div className="min-w-0">
                                                            <div className="font-bold text-[#2b1810]">
                                                                {m.nama}
                                                            </div>
                                                            <div className="mt-0.5 max-w-xs truncate text-xs text-[#8c7b70]">
                                                                {m.deskripsi || 'Tanpa deskripsi singkat'}
                                                            </div>
                                                        </div>
                                                    </div>
                                                </td>

                                                <td className="px-5 py-3.5">
                                                    <div className="space-y-1">
                                                        {renderResepChips(m)}
                                                        <div className="text-[11px] text-[#9c8c80]">
                                                            {m.bahans?.length || 0} bahan terhubung
                                                        </div>
                                                    </div>
                                                </td>

                                                <td className="px-5 py-3.5 text-right align-middle">
                                                    <div className="font-extrabold text-[#4a2511] tabular-nums">
                                                        {formatRp(harga)}
                                                    </div>
                                                    {hpp !== null && (
                                                        <div className="mt-0.5 flex items-center justify-end gap-1.5 text-[11px] tabular-nums">
                                                            <span className="text-[#8c7b70]">
                                                                HPP {formatRp(Math.round(hpp))}
                                                            </span>
                                                            <span
                                                                className={`rounded-md px-1.5 py-0.5 font-semibold ${
                                                                    isRugi
                                                                        ? 'bg-red-50 text-[#991b1b]'
                                                                        : 'bg-emerald-50 text-[#166534]'
                                                                }`}
                                                            >
                                                                {isRugi ? 'Rugi' : '+' + formatRp(Math.round(untung))}
                                                            </span>
                                                        </div>
                                                    )}
                                                </td>

                                                <td className="px-5 py-3.5">
                                                    <div className="flex items-center justify-end gap-2">
                                                        <button
                                                            type="button"
                                                            onClick={() => onEdit(m)}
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
                                                            onClick={() => onDelete(m)}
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
                            {filteredMenus.map((m) => {
                                const hpp = hitungHppMenu(m);
                                const harga = Number(m.harga) || 0;
                                const untung = hpp !== null ? harga - hpp : null;
                                const isRugi = untung !== null && untung < 0;

                                return (
                                    <div key={m.id} className="space-y-3 p-4">
                                        <div className="flex items-start gap-3">
                                            {renderThumb(m, 'h-14 w-14')}
                                            <div className="min-w-0 flex-1">
                                                <div className="flex items-start justify-between gap-2">
                                                    <h4 className="truncate font-bold text-[#2b1810]">
                                                        {m.nama}
                                                    </h4>
                                                    <span className="shrink-0 text-sm font-extrabold text-[#4a2511] tabular-nums">
                                                        {formatRp(harga)}
                                                    </span>
                                                </div>
                                                <p className="mt-0.5 line-clamp-2 text-xs text-[#8c7b70]">
                                                    {m.deskripsi || 'Tanpa deskripsi singkat'}
                                                </p>
                                                <div className="mt-2">{renderResepChips(m)}</div>
                                                {hpp !== null && (
                                                    <div className="mt-1.5 flex items-center gap-2 text-[11px] tabular-nums">
                                                        <span className="text-[#8c7b70]">
                                                            HPP: {formatRp(Math.round(hpp))}
                                                        </span>
                                                        <span
                                                            className={`rounded-md px-1.5 py-0.5 font-semibold ${
                                                                isRugi
                                                                    ? 'bg-red-50 text-[#991b1b]'
                                                                    : 'bg-emerald-50 text-[#166534]'
                                                            }`}
                                                        >
                                                            {isRugi ? 'Rugi' : '+' + formatRp(Math.round(untung))}
                                                        </span>
                                                    </div>
                                                )}
                                            </div>
                                        </div>

                                        <div className="grid grid-cols-2 gap-2">
                                            <button
                                                type="button"
                                                onClick={() => onEdit(m)}
                                                className="min-h-[40px] rounded-xl border border-[#e0d7cd] bg-white text-xs font-semibold text-[#4a2511] active:scale-[0.98]"
                                            >
                                                Edit
                                            </button>
                                            <button
                                                type="button"
                                                onClick={() => onDelete(m)}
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