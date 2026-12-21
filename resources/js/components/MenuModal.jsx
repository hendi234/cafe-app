import React, { useEffect, useMemo, useState } from 'react';
import { formatRp } from '../lib/format';

const formatRibuan = (val) => {
    if (val === '' || val === null || val === undefined) return '';
    const str = String(val);
    const normalized =
        typeof val === 'number'
            ? String(Math.round(val))
            : /^\d+\.\d{1,2}$/.test(str)
              ? String(Math.round(parseFloat(str)))
              : str;
    const digits = normalized.replace(/\D/g, '').replace(/^0+(?=\d)/, '');
    if (!digits) return '';
    return digits.replace(/\B(?=(\d{3})+(?!\d))/g, '.');
};

const toStorageUrl = (path) =>
    path ? `/storage/${String(path).replace(/^\/+/, '')}` : null;

const getInitials = (nama) => {
    const parts = String(nama || '?').trim().split(/\s+/).filter(Boolean);
    if (parts.length === 0) return '?';
    if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
    return (parts[0][0] + parts[1][0]).toUpperCase();
};

function MenuModalForm({ modal, setModal, bahans = [], onSubmit, saving }) {
    const [gambarPreview, setGambarPreview] = useState(null);
    const [bahanSearch, setBahanSearch] = useState('');
    const [failedUrls, setFailedUrls] = useState({});

    useEffect(() => {
        if (!modal?.gambarFile) {
            setGambarPreview(null);
            return undefined;
        }
        const url = URL.createObjectURL(modal.gambarFile);
        setGambarPreview(url);
        return () => URL.revokeObjectURL(url);
    }, [modal?.gambarFile]);

    useEffect(() => {
        const handleKey = (e) => {
            if (e.key === 'Escape' && !saving) setModal(null);
        };
        window.addEventListener('keydown', handleKey);
        return () => window.removeEventListener('keydown', handleKey);
    }, [saving, setModal]);

    const safeBahans = Array.isArray(bahans) ? bahans : [];
    const safeResep = Array.isArray(modal.resep) ? modal.resep : [];

    const visibleBahans = useMemo(() => {
        const q = bahanSearch.trim().toLowerCase();
        if (!q) return safeBahans;
        return safeBahans.filter((b) => (b.nama || '').toLowerCase().includes(q));
    }, [safeBahans, bahanSearch]);

    const existingUrl =
        !modal.hapusGambar && modal.gambar ? toStorageUrl(modal.gambar) : null;
    const previewUrl =
        gambarPreview || (existingUrl && !failedUrls[existingUrl] ? existingUrl : null);

    const hppSummary = useMemo(() => {
        if (safeResep.length === 0) return null;
        let totalHpp = 0;
        let hasAllPrices = true;

        for (const r of safeResep) {
            const b = safeBahans.find((item) => item.id === r.bahan_id);
            if (!b || b.harga_per_satuan === undefined || b.harga_per_satuan === null || b.harga_per_satuan === '') {
                hasAllPrices = false;
                break;
            }
            totalHpp += (Number(b.harga_per_satuan) || 0) * (parseFloat(r.qty) || 0);
        }

        if (!hasAllPrices) return null;
        const hargaJual = parseFloat(modal.harga) || 0;
        const untung = hargaJual - totalHpp;
        const marginPct = hargaJual > 0 ? (untung / hargaJual) * 100 : 0;
        return { totalHpp, hargaJual, untung, marginPct };
    }, [safeResep, safeBahans, modal.harga]);

    const handleHargaChange = (e) => {
        const rawDigits = e.target.value.replace(/\D/g, '');
        setModal((prev) => ({ ...prev, harga: rawDigits }));
    };

    const handlePickGambar = (e) => {
        const file = e.target.files?.[0];
        if (file) {
            setModal((prev) => ({ ...prev, gambarFile: file, hapusGambar: false }));
        }
        e.target.value = '';
    };

    const handleHapusGambar = () => {
        setModal((prev) => ({ ...prev, gambarFile: null, hapusGambar: true }));
    };

    const toggleResepBahan = (bahanId) => {
        setModal((prev) => {
            const currentResep = Array.isArray(prev.resep) ? prev.resep : [];
            const exists = currentResep.find((r) => r.bahan_id === bahanId);
            if (exists) {
                return { ...prev, resep: currentResep.filter((r) => r.bahan_id !== bahanId) };
            }
            return { ...prev, resep: [...currentResep, { bahan_id: bahanId, qty: 1 }] };
        });
    };

    const updateResepQty = (bahanId, qty) => {
        setModal((prev) => {
            const currentResep = Array.isArray(prev.resep) ? prev.resep : [];
            return {
                ...prev,
                resep: currentResep.map((r) => (r.bahan_id === bahanId ? { ...r, qty } : r)),
            };
        });
    };

    return (
        <div
            role="dialog"
            aria-modal="true"
            onClick={() => !saving && setModal(null)}
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-4 backdrop-blur-[3px]"
        >
            <form
                onSubmit={onSubmit}
                onClick={(e) => e.stopPropagation()}
                className="animate-fade-up max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-3xl border border-[#e8e2dc] bg-white shadow-2xl"
            >
                {/* Header */}
                <div className="flex items-center justify-between border-b border-[#f0e8dc] px-6 py-4">
                    <div>
                        <h3 className="font-cafe text-lg font-bold text-[#4a2511]">
                            {modal.id ? 'Edit Menu' : 'Tambah Menu Baru'}
                        </h3>
                        <p className="text-xs text-[#8c7b70]">
                            Lengkapi nama, harga jual, foto, dan resep bahan.
                        </p>
                    </div>
                    <button
                        type="button"
                        disabled={saving}
                        onClick={() => setModal(null)}
                        aria-label="Tutup"
                        className="flex h-9 w-9 items-center justify-center rounded-xl border border-[#e8e2dc] text-[#6b5c52] transition hover:bg-[#faf7f2] hover:text-[#4a2511]"
                    >
                        ✕
                    </button>
                </div>

                {/* Body */}
                <div className="space-y-4 p-6">
                    {/* Foto Menu */}
                    <div className="rounded-2xl border border-[#ece6df] bg-[#faf7f2] p-3.5">
                        <div className="flex items-center gap-3.5">
                            {previewUrl ? (
                                <img
                                    src={previewUrl}
                                    alt="Preview Menu"
                                    onError={() =>
                                        existingUrl && setFailedUrls((prev) => ({ ...prev, [existingUrl]: true }))
                                    }
                                    className="h-20 w-24 shrink-0 rounded-xl border border-[#d4cbc2] object-cover shadow-2xs"
                                />
                            ) : (
                                <div className="flex h-20 w-24 shrink-0 items-center justify-center rounded-xl border border-dashed border-[#d4cbc2] bg-white text-xs font-medium text-[#8c7b70]">
                                    Foto Default
                                </div>
                            )}
                            <div className="min-w-0 flex-1 space-y-1.5">
                                <div className="text-xs font-bold text-[#4a2511]">
                                    Foto Menu <span className="font-normal text-[#8c7b70]">(Opsional)</span>
                                </div>
                                <div className="flex flex-wrap items-center gap-2">
                                    <label className="cursor-pointer rounded-lg border border-[#d4cbc2] bg-white px-3 py-1.5 text-xs font-semibold text-[#4a2511] transition hover:bg-[#f0e8dc]">
                                        {previewUrl ? 'Ganti Foto' : 'Upload Foto'}
                                        <input
                                            type="file"
                                            accept="image/jpeg,image/png,image/webp"
                                            onChange={handlePickGambar}
                                            className="hidden"
                                        />
                                    </label>
                                    {previewUrl && (
                                        <button
                                            type="button"
                                            onClick={handleHapusGambar}
                                            className="rounded-lg px-2 py-1 text-xs font-semibold text-[#991b1b] hover:bg-red-50"
                                        >
                                            Hapus Foto
                                        </button>
                                    )}
                                </div>
                                <span className="block text-[11px] text-[#8c7b70]">
                                    JPG/PNG/WebP, maks. 3 MB.
                                </span>
                            </div>
                        </div>
                        {modal.hapusGambar && !gambarPreview && modal.gambar && (
                            <p className="mt-2 text-[11px] font-medium text-[#991b1b]">
                                Foto lama akan dihapus saat menu disimpan.
                            </p>
                        )}
                    </div>

                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                        <div>
                            <label className="mb-1 block text-xs font-semibold text-[#6b5c52]">
                                Nama Menu
                            </label>
                            <input
                                required
                                value={modal.nama || ''}
                                onChange={(e) => setModal((prev) => ({ ...prev, nama: e.target.value }))}
                                placeholder="Contoh: Kopi Susu"
                                className="min-h-[44px] w-full rounded-xl border border-[#d4cbc2] px-3.5 text-sm text-[#2b1810] placeholder-[#9c8c80] transition focus:border-[#4a2511] focus:outline-none"
                            />
                        </div>

                        <div>
                            <label className="mb-1 block text-xs font-semibold text-[#6b5c52]">
                                Harga Jual (Rp)
                            </label>
                            <div className="relative">
                                <span className="pointer-events-none absolute top-1/2 left-3.5 -translate-y-1/2 text-sm font-semibold text-[#8c7b70]">
                                    Rp
                                </span>
                                <input
                                    type="text"
                                    inputMode="numeric"
                                    required
                                    value={formatRibuan(modal.harga)}
                                    onChange={handleHargaChange}
                                    placeholder="Contoh: 25.000"
                                    className="min-h-[44px] w-full rounded-xl border border-[#d4cbc2] py-2 pr-3.5 pl-10 text-sm font-semibold text-[#2b1810] placeholder-[#9c8c80] tabular-nums transition focus:border-[#4a2511] focus:outline-none"
                                />
                            </div>
                        </div>
                    </div>

                    <div>
                        <label className="mb-1 block text-xs font-semibold text-[#6b5c52]">
                            Deskripsi Singkat <span className="font-normal text-[#9c8c80]">(opsional)</span>
                        </label>
                        <input
                            maxLength={255}
                            value={modal.deskripsi || ''}
                            onChange={(e) => setModal((prev) => ({ ...prev, deskripsi: e.target.value }))}
                            placeholder="Contoh: Espresso & susu segar gula aren"
                            className="min-h-[44px] w-full rounded-xl border border-[#d4cbc2] px-3.5 text-sm text-[#2b1810] placeholder-[#9c8c80] transition focus:border-[#4a2511] focus:outline-none"
                        />
                    </div>

                    {/* Resep Bahan */}
                    <div>
                        <div className="mb-2 flex items-center justify-between gap-2">
                            <label className="text-xs font-semibold text-[#6b5c52]">
                                Pilih Resep Bahan (per 1 porsi)
                            </label>
                            <span className="rounded-full bg-[#f0e8dc] px-2 py-0.5 text-[11px] font-bold text-[#4a2511] tabular-nums">
                                {safeResep.length} dipilih
                            </span>
                        </div>

                        {safeBahans.length > 5 && (
                            <input
                                type="text"
                                value={bahanSearch}
                                onChange={(e) => setBahanSearch(e.target.value)}
                                placeholder="Cari bahan..."
                                className="mb-2 min-h-[38px] w-full rounded-xl border border-[#e0d7cd] bg-[#fcfbf9] px-3 text-xs text-[#2b1810] placeholder-[#9c8c80] focus:border-[#4a2511] focus:outline-none"
                            />
                        )}

                        <div className="max-h-56 space-y-2 overflow-y-auto rounded-2xl border border-[#e0d7cd] bg-[#fcfbf9] p-2.5">
                            {safeBahans.length === 0 ? (
                                <p className="py-4 text-center text-xs text-[#8c7b70]">
                                    Belum ada bahan tersedia.
                                </p>
                            ) : visibleBahans.length === 0 ? (
                                <p className="py-3 text-center text-xs text-[#8c7b70]">
                                    Bahan "{bahanSearch}" tidak ditemukan.
                                </p>
                            ) : (
                                visibleBahans.map((b) => {
                                    const selected = safeResep.find((r) => r.bahan_id === b.id);
                                    const bUrl = toStorageUrl(b.gambar);
                                    const showBImg = bUrl && !failedUrls[bUrl];

                                    return (
                                        <div
                                            key={b.id}
                                            className={`flex items-center justify-between gap-2.5 rounded-xl border p-2 transition ${
                                                selected
                                                    ? 'border-[#4a2511]/40 bg-white shadow-2xs'
                                                    : 'border-transparent hover:bg-white/70'
                                            }`}
                                        >
                                            <label className="flex min-w-0 flex-1 cursor-pointer items-center gap-2.5">
                                                <input
                                                    type="checkbox"
                                                    checked={Boolean(selected)}
                                                    onChange={() => toggleResepBahan(b.id)}
                                                    className="h-4 w-4 shrink-0 accent-[#4a2511]"
                                                />
                                                {showBImg ? (
                                                    <img
                                                        src={bUrl}
                                                        alt={b.nama}
                                                        onError={() =>
                                                            setFailedUrls((prev) => ({
                                                                ...prev,
                                                                [bUrl]: true,
                                                            }))
                                                        }
                                                        className="h-8 w-8 shrink-0 rounded-lg border border-[#e8e2dc] object-cover"
                                                    />
                                                ) : (
                                                    <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-[#e8e2dc] bg-[#f5ebe0] text-[10px] font-bold text-[#5c361d]">
                                                        {getInitials(b.nama)}
                                                    </div>
                                                )}
                                                <div className="min-w-0">
                                                    <div className="truncate text-sm font-semibold text-[#2b1810]">
                                                        {b.nama}
                                                    </div>
                                                    <div className="text-[11px] text-[#8c7b70]">
                                                        {b.satuan}
                                                    </div>
                                                </div>
                                            </label>

                                            {selected && (
                                                <div className="flex shrink-0 items-center gap-1.5">
                                                    <input
                                                        type="number"
                                                        step="any"
                                                        min="0"
                                                        value={selected.qty}
                                                        onChange={(e) => updateResepQty(b.id, e.target.value)}
                                                        className="min-h-[36px] w-20 rounded-lg border border-[#d4cbc2] bg-white px-2 text-right text-sm font-semibold tabular-nums focus:border-[#4a2511] focus:outline-none"
                                                        placeholder="Qty"
                                                    />
                                                    <span className="w-9 truncate text-[11px] text-[#8c7b70]">
                                                        {b.satuan}
                                                    </span>
                                                </div>
                                            )}
                                        </div>
                                    );
                                })
                            )}
                        </div>
                    </div>

                    {/* Ringkasan HPP & Estimasi Untung */}
                    {hppSummary && (
                        <div
                            className={`rounded-2xl border px-4 py-3 text-xs ${
                                hppSummary.hargaJual > 0 && hppSummary.untung < 0
                                    ? 'border-red-200 bg-red-50/70'
                                    : 'border-[#e8dfd5] bg-[#faf7f2]'
                            }`}
                        >
                            <div className="flex items-center justify-between gap-2">
                                <span className="text-[#6b5c52]">Estimasi Modal (HPP) / porsi</span>
                                <span className="font-bold text-[#2b1810] tabular-nums">
                                    {formatRp(Math.round(hppSummary.totalHpp))}
                                </span>
                            </div>
                            {hppSummary.hargaJual > 0 && (
                                <div className="mt-1.5 flex items-center justify-between gap-2 border-t border-[#e8dfd5] pt-1.5">
                                    <span className="font-semibold text-[#6b5c52]">
                                        {hppSummary.untung < 0 ? 'Estimasi Rugi' : 'Estimasi Untung'}
                                    </span>
                                    <span
                                        className={`font-extrabold tabular-nums ${
                                            hppSummary.untung < 0
                                                ? 'text-[#991b1b]'
                                                : 'text-[#166534]'
                                        }`}
                                    >
                                        {formatRp(Math.round(hppSummary.untung))} (
                                        {hppSummary.marginPct.toLocaleString('id-ID', {
                                            maximumFractionDigits: 1,
                                        })}
                                        %)
                                    </span>
                                </div>
                            )}
                        </div>
                    )}
                </div>

                {/* Footer */}
                <div className="grid grid-cols-2 gap-2.5 border-t border-[#f0e8dc] bg-[#fcfbf9] px-6 py-4">
                    <button
                        type="button"
                        disabled={saving}
                        onClick={() => setModal(null)}
                        className="min-h-[44px] rounded-xl border border-[#d4cbc2] bg-white text-sm font-semibold text-[#4a2511] transition hover:bg-[#faf7f2] active:scale-[0.98] disabled:opacity-50"
                    >
                        Batal
                    </button>
                    <button
                        type="submit"
                        disabled={saving}
                        className="flex min-h-[44px] items-center justify-center gap-2 rounded-xl bg-[#4a2511] text-sm font-semibold text-white transition hover:bg-[#3a1d0d] active:scale-[0.98] disabled:opacity-60"
                    >
                        {saving ? (
                            <>
                                <span className="h-4 w-4 animate-spin rounded-full border-2 border-white/35 border-t-white" />
                                <span>Menyimpan...</span>
                            </>
                        ) : (
                            'Simpan Menu'
                        )}
                    </button>
                </div>
            </form>
        </div>
    );
}

export default function MenuModal({ modal, setModal, bahans = [], onSubmit, saving = false }) {
    if (!modal) return null;

    return (
        <MenuModalForm
            key={modal.id ?? 'new'}
            modal={modal}
            setModal={setModal}
            bahans={bahans}
            onSubmit={onSubmit}
            saving={saving}
        />
    );
}