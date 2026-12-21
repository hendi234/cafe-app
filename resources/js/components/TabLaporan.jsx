import React from 'react';
import { formatRp, todayStr } from '../lib/format';

const formatAngka = (val) => (Number(val) || 0).toLocaleString('id-ID');

const formatJam = (isoStr) => {
    if (!isoStr) return '-';
    const dt = new Date(isoStr);
    if (Number.isNaN(dt.getTime())) return '-';
    return dt.toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' });
};

export default function TabLaporan({ reportDate, laporan, onLoadTanggal, showToast }) {
    const summary = laporan?.summary || {};
    const perMenu = Array.isArray(summary.per_menu) ? summary.per_menu : [];
    const detailList = Array.isArray(laporan?.detail) ? laporan.detail : [];

    const totalOmzet = Number(summary.total_omzet) || 0;
    const totalModal = Number(summary.total_modal) || 0;
    const totalUntung = Number(summary.total_untung) || 0;
    const totalQty = Number(summary.total_qty) || 0;
    const isRugi = totalUntung < 0;
    const marginPct = totalOmzet > 0 ? (totalUntung / totalOmzet) * 100 : 0;
    const isToday = (reportDate || todayStr()) === todayStr();

    const geserTanggal = (delta) => {
        const base = reportDate || todayStr();
        const d = new Date(`${base}T12:00:00`);
        d.setDate(d.getDate() + delta);
        const yyyy = d.getFullYear();
        const mm = String(d.getMonth() + 1).padStart(2, '0');
        const dd = String(d.getDate()).padStart(2, '0');
        onLoadTanggal(`${yyyy}-${mm}-${dd}`);
    };

    const handleExport = () => {
        if (!laporan || detailList.length === 0) {
            showToast?.('Tidak ada data penjualan di tanggal ini', 'error');
            return;
        }
        window.location.href = `/api/laporan/export?tanggal=${encodeURIComponent(reportDate)}`;
        showToast?.('Mengunduh laporan Excel...');
    };

    return (
        <div className="space-y-3.5 sm:space-y-4">
            {/* Toolbar Tanggal & Export */}
            <div className="flex flex-col gap-2.5 rounded-2xl border border-[#e8e2dc] bg-white p-3 shadow-xs sm:flex-row sm:flex-wrap sm:items-center sm:gap-2 sm:rounded-3xl sm:p-4">
                {/* Baris Tanggal: ← | Tanggal | → */}
                <div className="flex items-center gap-1.5 sm:gap-2">
                    <button
                        type="button"
                        onClick={() => geserTanggal(-1)}
                        aria-label="Tanggal sebelumnya"
                        className="flex h-11 w-11 shrink-0 select-none touch-manipulation items-center justify-center rounded-xl border border-[#d9cfc5] bg-[#fcfbf9] text-[#4a2511] transition hover:bg-[#f0e8dc] active:scale-95 sm:h-[42px] sm:w-auto sm:px-3"
                    >
                        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" className="h-4 w-4">
                            <path d="m15 18-6-6 6-6" />
                        </svg>
                        <span className="hidden sm:ml-1 sm:inline sm:text-sm sm:font-semibold">
                            Sblm
                        </span>
                    </button>

                    <input
                        type="date"
                        value={reportDate || ''}
                        onChange={(e) => e.target.value && onLoadTanggal(e.target.value)}
                        className="min-h-[44px] min-w-0 flex-1 rounded-xl border border-[#d9cfc5] bg-white px-3 text-center text-sm font-semibold text-[#2b1810] transition focus:border-[#4a2511] focus:outline-none sm:min-h-[42px] sm:flex-none sm:text-left"
                    />

                    <button
                        type="button"
                        onClick={() => geserTanggal(1)}
                        aria-label="Tanggal berikutnya"
                        className="flex h-11 w-11 shrink-0 select-none touch-manipulation items-center justify-center rounded-xl border border-[#d9cfc5] bg-[#fcfbf9] text-[#4a2511] transition hover:bg-[#f0e8dc] active:scale-95 sm:h-[42px] sm:w-auto sm:px-3"
                    >
                        <span className="hidden sm:mr-1 sm:inline sm:text-sm sm:font-semibold">
                            Ssdh
                        </span>
                        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" className="h-4 w-4">
                            <path d="m9 18 6-6-6-6" />
                        </svg>
                    </button>
                </div>

                {/* Baris Aksi (HP): Hari Ini | Export Excel berdampingan */}
                <div className="grid grid-cols-[1fr_1.45fr] gap-2 sm:flex sm:flex-1 sm:items-center sm:justify-between">
                    <button
                        type="button"
                        onClick={() => onLoadTanggal(todayStr())}
                        className={`min-h-[42px] select-none touch-manipulation rounded-xl border px-3.5 text-xs font-bold transition active:scale-95 sm:text-sm ${
                            isToday
                                ? 'border-[#4a2511]/35 bg-[#f5efe8] text-[#4a2511]'
                                : 'border-[#d9cfc5] bg-[#fcfbf9] text-[#5c4b40] hover:bg-[#f0e8dc]'
                        }`}
                    >
                        Hari Ini
                    </button>

                    <button
                        type="button"
                        onClick={handleExport}
                        className="flex min-h-[42px] select-none touch-manipulation items-center justify-center gap-1.5 rounded-xl bg-[#166534] px-3.5 text-xs font-bold text-white shadow-sm transition hover:bg-[#14532d] active:scale-95 sm:ml-auto sm:px-4 sm:text-sm"
                    >
                        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="h-4 w-4 shrink-0">
                            <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
                            <polyline points="7 10 12 15 17 10" />
                            <line x1="12" x2="12" y1="15" y2="3" />
                        </svg>
                        <span className="sm:hidden">Export Excel</span>
                        <span className="hidden sm:inline">Export Excel (.xlsx)</span>
                    </button>
                </div>
            </div>

            {!laporan ? (
                <div className="rounded-2xl border border-[#e8e2dc] bg-white px-6 py-12 text-center text-sm text-[#8c7b70] shadow-xs sm:rounded-3xl">
                    Memuat laporan penjualan...
                </div>
            ) : (
                <>
                    {/* Kartu Ringkasan */}
                    <div className="grid grid-cols-2 gap-2.5 sm:gap-3 md:grid-cols-4">
                        <div className="rounded-2xl border border-[#e8e2dc] bg-white p-3.5 shadow-2xs sm:p-4">
                            <div className="text-[10px] font-semibold uppercase tracking-wider text-[#8c7b70] sm:text-[11px]">
                                Total Omzet
                            </div>
                            <div className="mt-1 break-words text-base font-extrabold leading-tight text-[#2b1810] tabular-nums sm:text-xl">
                                {formatRp(totalOmzet)}
                            </div>
                        </div>

                        <div className="rounded-2xl border border-[#e8e2dc] bg-white p-3.5 shadow-2xs sm:p-4">
                            <div className="text-[10px] font-semibold uppercase tracking-wider text-[#8c7b70] sm:text-[11px]">
                                Total Modal (HPP)
                            </div>
                            <div className="mt-1 break-words text-base font-extrabold leading-tight text-[#2b1810] tabular-nums sm:text-xl">
                                {formatRp(totalModal)}
                            </div>
                        </div>

                        <div
                            className={`rounded-2xl p-3.5 text-white shadow-sm sm:p-4 ${
                                isRugi ? 'bg-[#991b1b]' : 'bg-[#166534]'
                            }`}
                        >
                            <div className="flex items-center justify-between gap-1.5">
                                <span className="text-[10px] font-semibold uppercase tracking-wider text-white/80 sm:text-[11px]">
                                    {isRugi ? 'Rugi Bersih' : 'Untung Bersih'}
                                </span>
                                {totalOmzet > 0 && (
                                    <span className="rounded-full bg-white/20 px-1.5 py-0.5 text-[10px] font-bold tabular-nums">
                                        {marginPct.toLocaleString('id-ID', {
                                            maximumFractionDigits: 1,
                                        })}
                                        %
                                    </span>
                                )}
                            </div>
                            <div className="mt-1 break-words text-base font-extrabold leading-tight tabular-nums sm:text-xl">
                                {formatRp(totalUntung)}
                            </div>
                        </div>

                        <div className="rounded-2xl border border-[#e8e2dc] bg-white p-3.5 shadow-2xs sm:p-4">
                            <div className="text-[10px] font-semibold uppercase tracking-wider text-[#8c7b70] sm:text-[11px]">
                                Item Terjual
                            </div>
                            <div className="mt-1 break-words text-base font-extrabold leading-tight text-[#4a2511] tabular-nums sm:text-xl">
                                {formatAngka(totalQty)} item
                            </div>
                        </div>
                    </div>

                    {/* Penjualan per Menu */}
                    <div className="overflow-hidden rounded-2xl border border-[#e8e2dc] bg-white shadow-xs sm:rounded-3xl">
                        <div className="flex items-center justify-between border-b border-[#f0e8dc] px-4 py-3.5 sm:px-5 sm:py-4">
                            <h3 className="font-cafe text-base font-bold text-[#4a2511]">
                                Penjualan per Menu
                            </h3>
                            <span className="rounded-full bg-[#f0e8dc] px-2.5 py-0.5 text-[11px] font-bold text-[#6b5c52] tabular-nums">
                                {perMenu.length} menu
                            </span>
                        </div>

                        {perMenu.length === 0 ? (
                            <div className="px-6 py-9 text-center text-sm text-[#8c7b70]">
                                Belum ada transaksi di tanggal ini.
                            </div>
                        ) : (
                            <>
                                <div className="hidden overflow-x-auto md:block">
                                    <table className="w-full border-collapse text-sm">
                                        <thead>
                                            <tr className="border-b border-[#ece6df] bg-[#faf7f2] text-left text-[11px] font-bold uppercase tracking-wider text-[#7a685b]">
                                                <th className="px-5 py-3">Menu</th>
                                                <th className="px-5 py-3 text-right">Qty</th>
                                                <th className="px-5 py-3 text-right">Omzet</th>
                                                <th className="px-5 py-3 text-right">Modal</th>
                                                <th className="px-5 py-3 text-right">Untung / Rugi</th>
                                            </tr>
                                        </thead>
                                        <tbody>
                                            {perMenu.map((r, idx) => {
                                                const u = Number(r.untung) || 0;
                                                return (
                                                    <tr
                                                        key={r.nama ?? idx}
                                                        className="border-b border-[#f3ede6] transition last:border-b-0 hover:bg-[#fcfaf7]"
                                                    >
                                                        <td className="px-5 py-3 font-semibold text-[#2b1810]">
                                                            {r.nama}
                                                        </td>
                                                        <td className="px-5 py-3 text-right tabular-nums">
                                                            {formatAngka(r.qty)}
                                                        </td>
                                                        <td className="px-5 py-3 text-right tabular-nums">
                                                            {formatRp(r.omzet)}
                                                        </td>
                                                        <td className="px-5 py-3 text-right text-[#6b5c52] tabular-nums">
                                                            {formatRp(r.modal)}
                                                        </td>
                                                        <td
                                                            className={`px-5 py-3 text-right font-bold tabular-nums ${
                                                                u < 0 ? 'text-[#991b1b]' : 'text-[#166534]'
                                                            }`}
                                                        >
                                                            {formatRp(u)}
                                                        </td>
                                                    </tr>
                                                );
                                            })}
                                        </tbody>
                                    </table>
                                </div>

                                <div className="divide-y divide-[#f3ede6] md:hidden">
                                    {perMenu.map((r, idx) => {
                                        const u = Number(r.untung) || 0;
                                        return (
                                            <div key={r.nama ?? idx} className="space-y-1.5 p-3.5 text-xs">
                                                <div className="flex items-center justify-between gap-2">
                                                    <span className="truncate text-sm font-bold text-[#2b1810]">
                                                        {r.nama}
                                                    </span>
                                                    <span className="shrink-0 rounded-lg bg-[#f5efe8] px-2 py-0.5 font-bold text-[#4a2511] tabular-nums">
                                                        {formatAngka(r.qty)}×
                                                    </span>
                                                </div>
                                                <div className="flex items-center justify-between text-[#6b5c52] tabular-nums">
                                                    <span>Omzet: {formatRp(r.omzet)}</span>
                                                    <span>Modal: {formatRp(r.modal)}</span>
                                                </div>
                                                <div className="flex items-center justify-between border-t border-[#f3ede6] pt-1.5 font-bold tabular-nums">
                                                    <span className="text-[#8c7b70]">
                                                        {u < 0 ? 'Rugi' : 'Untung'}
                                                    </span>
                                                    <span className={u < 0 ? 'text-[#991b1b]' : 'text-[#166534]'}>
                                                        {formatRp(u)}
                                                    </span>
                                                </div>
                                            </div>
                                        );
                                    })}
                                </div>
                            </>
                        )}
                    </div>

                    {/* Detail Transaksi */}
                    <div className="overflow-hidden rounded-2xl border border-[#e8e2dc] bg-white shadow-xs sm:rounded-3xl">
                        <div className="flex items-center justify-between border-b border-[#f0e8dc] px-4 py-3.5 sm:px-5 sm:py-4">
                            <h3 className="font-cafe text-base font-bold text-[#4a2511]">
                                Detail Transaksi
                            </h3>
                            <span className="rounded-full bg-[#f0e8dc] px-2.5 py-0.5 text-[11px] font-bold text-[#6b5c52] tabular-nums">
                                {detailList.length} transaksi
                            </span>
                        </div>

                        {detailList.length === 0 ? (
                            <div className="px-6 py-9 text-center text-sm text-[#8c7b70]">
                                Belum ada detail transaksi.
                            </div>
                        ) : (
                            <>
                                <div className="hidden overflow-x-auto md:block">
                                    <table className="w-full border-collapse text-sm">
                                        <thead>
                                            <tr className="border-b border-[#ece6df] bg-[#faf7f2] text-left text-[11px] font-bold uppercase tracking-wider text-[#7a685b]">
                                                <th className="px-5 py-3">Jam</th>
                                                <th className="px-5 py-3">Menu</th>
                                                <th className="px-5 py-3 text-right">Qty</th>
                                                <th className="px-5 py-3 text-right">Total</th>
                                                <th className="px-5 py-3 text-right">Untung / Rugi</th>
                                            </tr>
                                        </thead>
                                        <tbody>
                                            {detailList.map((d, idx) => {
                                                const u = Number(d.untung) || 0;
                                                return (
                                                    <tr
                                                        key={d.id ?? idx}
                                                        className="border-b border-[#f3ede6] transition last:border-b-0 hover:bg-[#fcfaf7]"
                                                    >
                                                        <td className="px-5 py-3 text-[#8c7b70] tabular-nums">
                                                            {formatJam(d.created_at)}
                                                        </td>
                                                        <td className="px-5 py-3 font-semibold text-[#2b1810]">
                                                            {d.nama}
                                                        </td>
                                                        <td className="px-5 py-3 text-right tabular-nums">
                                                            {formatAngka(d.qty)}
                                                        </td>
                                                        <td className="px-5 py-3 text-right tabular-nums">
                                                            {formatRp(d.total)}
                                                        </td>
                                                        <td
                                                            className={`px-5 py-3 text-right font-bold tabular-nums ${
                                                                u < 0 ? 'text-[#991b1b]' : 'text-[#166534]'
                                                            }`}
                                                        >
                                                            {formatRp(u)}
                                                        </td>
                                                    </tr>
                                                );
                                            })}
                                        </tbody>
                                    </table>
                                </div>

                                <div className="divide-y divide-[#f3ede6] md:hidden">
                                    {detailList.map((d, idx) => {
                                        const u = Number(d.untung) || 0;
                                        return (
                                            <div key={d.id ?? idx} className="flex items-center justify-between gap-3 p-3.5">
                                                <div className="min-w-0">
                                                    <div className="truncate text-sm font-bold text-[#2b1810]">
                                                        {d.nama}
                                                    </div>
                                                    <div className="mt-0.5 text-xs text-[#8c7b70] tabular-nums">
                                                        {formatJam(d.created_at)} · {formatAngka(d.qty)}× · Total {formatRp(d.total)}
                                                    </div>
                                                </div>
                                                <span
                                                    className={`shrink-0 text-xs font-extrabold tabular-nums ${
                                                        u < 0 ? 'text-[#991b1b]' : 'text-[#166534]'
                                                    }`}
                                                >
                                                    {formatRp(u)}
                                                </span>
                                            </div>
                                        );
                                    })}
                                </div>
                            </>
                        )}
                    </div>
                </>
            )}
        </div>
    );
}