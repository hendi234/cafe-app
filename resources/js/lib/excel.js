import * as XLSX from 'xlsx';

export function exportLaporanExcel(laporan) {
    const s = laporan.summary;
    const wb = XLSX.utils.book_new();

    const ws1 = XLSX.utils.aoa_to_sheet([
        ['LAPORAN PENJUALAN CAFE'],
        ['Tanggal', laporan.tanggal],
        [],
        ['Keterangan', 'Nilai'],
        ['Total Omzet', s.total_omzet],
        ['Total Modal', s.total_modal],
        ['Untung Bersih', s.total_untung],
        ['Total Item Terjual', s.total_qty],
    ]);
    XLSX.utils.book_append_sheet(wb, ws1, 'Ringkasan');

    const ws2 = XLSX.utils.aoa_to_sheet([
        ['Menu', 'Qty', 'Omzet', 'Modal', 'Untung'],
        ...s.per_menu.map((r) => [r.nama, r.qty, r.omzet, r.modal, r.untung]),
        [],
        ['TOTAL', s.total_qty, s.total_omzet, s.total_modal, s.total_untung],
    ]);
    XLSX.utils.book_append_sheet(wb, ws2, 'Per Menu');

    const ws3 = XLSX.utils.aoa_to_sheet([
        ['Jam', 'Menu', 'Qty', 'Harga', 'Total', 'Modal', 'Untung'],
        ...laporan.detail.map((d) => [
            new Date(d.created_at).toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' }),
            d.nama,
            d.qty,
            d.harga,
            d.total,
            d.modal,
            d.untung,
        ]),
    ]);
    XLSX.utils.book_append_sheet(wb, ws3, 'Detail');

    XLSX.writeFile(wb, `penjualan-${laporan.tanggal}.xlsx`);
}