import React, { useEffect, useState } from 'react';
import { formatRp } from '../lib/format';

const dbToDisplay = (val) => {
    if (val === '' || val === null || val === undefined) return '';
    const str = String(val).trim();
    const match = str.match(/^(-)?(\d+)(?:\.(\d+))?$/);
    if (!match) return '';
    const [, sign = '', intRaw, decRaw] = match;
    const intClean = intRaw.replace(/^0+(?=\d)/, '');
    const decClean = decRaw ? decRaw.replace(/0+$/, '') : '';
    const formattedInt = intClean.replace(/\B(?=(\d{3})+(?!\d))/g, '.');
    return `${sign}${decClean ? `${formattedInt},${decClean}` : formattedInt}`;
};

const sanitizeTyping = (raw, allowNegative = false) => {
    const isNeg = allowNegative && raw.trim().startsWith('-');
    const cleaned = raw.replace(/[^\d,]/g, '');
    const parts = cleaned.split(',');
    const intRaw = (parts[0] || '').replace(/^0+(?=\d)/, '');
    const hasComma = parts.length > 1;
    const decRaw = parts.slice(1).join('');

    const formattedInt = intRaw.replace(/\B(?=(\d{3})+(?!\d))/g, '.');
    const numDisplay = hasComma ? `${formattedInt || '0'},${decRaw}` : formattedInt;
    const numValue = hasComma ? `${intRaw || '0'}.${decRaw}` : intRaw;
    const sign = isNeg ? '-' : '';

    return { display: `${sign}${numDisplay}`, value: `${sign}${numValue}` };
};

const getInitials = (nama) => {
    const parts = String(nama || '').trim().split(/\s+/).filter(Boolean);
    if (parts.length === 0) return 'BH';
    if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
    return (parts[0][0] + parts[1][0]).toUpperCase();
};

function BahanModalForm({ modal, setModal, onSubmit, saving }) {
    const [stokDisplay, setStokDisplay] = useState(() => dbToDisplay(modal.stok));
    const [hargaDisplay, setHargaDisplay] = useState(() => dbToDisplay(modal.harga_per_satuan));
    const [gambarPreview, setGambarPreview] = useState(null);
    const [failedUrl, setFailedUrl] = useState(null);

    useEffect(() => {
        if (!modal.gambarFile) {
            setGambarPreview(null);
            return undefined;
        }
        const url = URL.createObjectURL(modal.gambarFile);
        setGambarPreview(url);
        return () => URL.revokeObjectURL(url);
    }, [modal.gambarFile]);

    useEffect(() => {
        const handleKey = (e) => {
            if (e.key === 'Escape' && !saving) setModal(null);
        };
        window.addEventListener('keydown', handleKey);
        return () => window.removeEventListener('keydown', handleKey);
    }, [saving, setModal]);

    const existingUrl =
        !modal.hapusGambar && modal.gambar
            ? `/storage/${String(modal.gambar).replace(/^\/+/, '')}`
            : null;
    const activePreview = gambarPreview || (existingUrl && failedUrl !== existingUrl ? existingUrl : null);

    const handleNumberChange = (field, setDisplay, allowNegative = false) => (e) => {
        const { display, value } = sanitizeTyping(e.target.value, allowNegative);
        setDisplay(display);
        setModal((prev) => ({ ...prev, [field]: value }));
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

    const stokNum = parseFloat(modal.stok) || 0;
    const hargaNum = parseFloat(modal.harga_per_satuan) || 0;
    const estimasiNilai = stokNum > 0 && hargaNum > 0 ? stokNum * hargaNum : null;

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
                className="animate-fade-up max-h-[90vh] w-full max-w-md overflow-y-auto rounded-3xl border border-[#e8e2dc] bg-white shadow-2xl"
            >
                {/* Header Modal */}
                <div className="flex items-center justify-between border-b border-[#f0e8dc] px-6 py-4">
                    <div>
                        <h3 className="font-cafe text-lg font-bold text-[#4a2511]">
                            {modal.id ? 'Edit Bahan Baku' : 'Tambah Bahan Baku'}
                        </h3>
                        <p className="text-xs text-[#8c7b70]">
                            Foto bahan bersifat opsional.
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
                    {/* Foto Bahan (Opsional) */}
                    <div className="rounded-2xl border border-[#ece6df] bg-[#faf7f2] p-3.5">
                        <div className="flex items-center gap-3.5">
                            {activePreview ? (
                                <img
                                    src={activePreview}
                                    alt="Preview Bahan"
                                    onError={() => existingUrl && setFailedUrl(existingUrl)}
                                    className="h-16 w-16 shrink-0 rounded-xl border border-[#d4cbc2] object-cover shadow-2xs"
                                />
                            ) : (
                                <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-xl border border-dashed border-[#d4cbc2] bg-white text-sm font-extrabold text-[#8c6244]">
                                    {getInitials(modal.nama)}
                                </div>
                            )}

                            <div className="min-w-0 flex-1 space-y-1.5">
                                <div className="text-xs font-bold text-[#4a2511]">
                                    Foto Bahan <span className="font-normal text-[#8c7b70]">(Opsional)</span>
                                </div>
                                <div className="flex flex-wrap items-center gap-2">
                                    <label className="cursor-pointer rounded-lg border border-[#d4cbc2] bg-white px-3 py-1.5 text-xs font-semibold text-[#4a2511] transition hover:bg-[#f0e8dc]">
                                        {activePreview ? 'Ganti Foto' : 'Upload Foto'}
                                        <input
                                            type="file"
                                            accept="image/jpeg,image/png,image/webp"
                                            onChange={handlePickGambar}
                                            className="hidden"
                                        />
                                    </label>
                                    {activePreview && (
                                        <button
                                            type="button"
                                            onClick={handleHapusGambar}
                                            className="rounded-lg px-2 py-1 text-xs font-semibold text-[#991b1b] hover:bg-red-50"
                                        >
                                            Hapus Foto
                                        </button>
                                    )}
                                </div>
                                <p className="text-[11px] text-[#8c7b70]">
                                    JPG/PNG/WebP, maks. 3 MB. Jika kosong, tampil inisial nama.
                                </p>
                            </div>
                        </div>
                        {modal.hapusGambar && !gambarPreview && modal.gambar && (
                            <p className="mt-2 text-[11px] font-medium text-[#991b1b]">
                                Foto lama akan dihapus saat disimpan.
                            </p>
                        )}
                    </div>

                    <div>
                        <label className="mb-1 block text-xs font-semibold text-[#6b5c52]">
                            Nama Bahan
                        </label>
                        <input
                            required
                            value={modal.nama || ''}
                            onChange={(e) => setModal((prev) => ({ ...prev, nama: e.target.value }))}
                            placeholder="Contoh: Biji Kopi / Susu UHT"
                            className="min-h-[44px] w-full rounded-xl border border-[#d4cbc2] px-3.5 text-sm text-[#2b1810] placeholder-[#9c8c80] transition focus:border-[#4a2511] focus:outline-none"
                        />
                    </div>

                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                        <div>
                            <label className="mb-1 block text-xs font-semibold text-[#6b5c52]">
                                Stok
                            </label>
                            <input
                                type="text"
                                inputMode="decimal"
                                required
                                value={stokDisplay}
                                onChange={handleNumberChange('stok', setStokDisplay, true)}
                                placeholder="Contoh: 1.000"
                                className="min-h-[44px] w-full rounded-xl border border-[#d4cbc2] px-3.5 text-sm font-semibold text-[#2b1810] placeholder-[#9c8c80] tabular-nums transition focus:border-[#4a2511] focus:outline-none"
                            />
                        </div>

                        <div>
                            <label className="mb-1 block text-xs font-semibold text-[#6b5c52]">
                                Satuan
                            </label>
                            <input
                                type="text"
                                list="satuan-options"
                                required
                                value={modal.satuan || ''}
                                onChange={(e) => setModal((prev) => ({ ...prev, satuan: e.target.value }))}
                                placeholder="gram / ml / pcs"
                                className="min-h-[44px] w-full rounded-xl border border-[#d4cbc2] px-3.5 text-sm text-[#2b1810] placeholder-[#9c8c80] transition focus:border-[#4a2511] focus:outline-none"
                            />
                            <datalist id="satuan-options">
                                <option value="gram" />
                                <option value="ml" />
                                <option value="pcs" />
                                <option value="kg" />
                                <option value="liter" />
                                <option value="sachet" />
                                <option value="botol" />
                                <option value="bungkus" />
                            </datalist>
                        </div>
                    </div>

                    <div>
                        <label className="mb-1 block text-xs font-semibold text-[#6b5c52]">
                            Harga per Satuan (Rp)
                        </label>
                        <div className="relative">
                            <span className="pointer-events-none absolute top-1/2 left-3.5 -translate-y-1/2 text-sm font-semibold text-[#8c7b70]">
                                Rp
                            </span>
                            <input
                                type="text"
                                inputMode="decimal"
                                required
                                value={hargaDisplay}
                                onChange={handleNumberChange('harga_per_satuan', setHargaDisplay, false)}
                                placeholder="Contoh: 200 atau 1.500,5"
                                className="min-h-[44px] w-full rounded-xl border border-[#d4cbc2] py-2 pr-3.5 pl-10 text-sm font-semibold text-[#2b1810] placeholder-[#9c8c80] tabular-nums transition focus:border-[#4a2511] focus:outline-none"
                            />
                        </div>
                        <p className="mt-1 text-[11px] text-[#8c7b70]">
                            Gunakan koma (<b>,</b>) untuk desimal, misalnya <b>125,5</b> per gram.
                        </p>
                    </div>

                    {estimasiNilai !== null && (
                        <div className="flex items-center justify-between rounded-xl border border-[#ece4da] bg-[#faf7f2] px-3.5 py-2.5 text-xs">
                            <span className="font-medium text-[#6b5c52]">Estimasi Nilai Stok</span>
                            <span className="font-extrabold text-[#4a2511] tabular-nums">
                                {formatRp(Math.round(estimasiNilai))}
                            </span>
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
                            'Simpan Bahan'
                        )}
                    </button>
                </div>
            </form>
        </div>
    );
}

export default function BahanModal({ modal, setModal, onSubmit, saving = false }) {
    if (!modal) return null;

    return (
        <BahanModalForm
            key={modal.id ?? 'new'}
            modal={modal}
            setModal={setModal}
            onSubmit={onSubmit}
            saving={saving}
        />
    );
}