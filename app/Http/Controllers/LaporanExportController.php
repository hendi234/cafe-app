<?php

namespace App\Http\Controllers;

use App\Models\Penjualan;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use PhpOffice\PhpSpreadsheet\Cell\DataType;
use PhpOffice\PhpSpreadsheet\Spreadsheet;
use PhpOffice\PhpSpreadsheet\Style\Alignment;
use PhpOffice\PhpSpreadsheet\Style\Border;
use PhpOffice\PhpSpreadsheet\Style\Fill;
use PhpOffice\PhpSpreadsheet\Worksheet\PageSetup;
use PhpOffice\PhpSpreadsheet\Writer\Xlsx;
use Symfony\Component\HttpFoundation\StreamedResponse;

class LaporanExportController extends Controller
{
    public function export(Request $request): StreamedResponse
    {
        $tanggalInput = (string) $request->query('tanggal', '');
        $tanggal = preg_match('/^\d{4}-\d{2}-\d{2}$/', $tanggalInput)
            ? $tanggalInput
            : now('Asia/Jakarta')->toDateString();

        $brandRaw = DB::table('tampilans')->where('key', 'brand_name')->value('value');
        $brandName = is_string($brandRaw) && trim($brandRaw) !== '' ? trim($brandRaw) : 'Coffee Shop';

        $penjualans = Penjualan::whereDate('tanggal', $tanggal)
            ->orderBy('created_at')
            ->get();

        $omzet     = (float) $penjualans->sum('total');
        $modal     = (float) $penjualans->sum('modal');
        $untung    = (float) $penjualans->sum('untung');
        $totalItem = (int) $penjualans->sum('qty');

        $groupedMenu = [];
        foreach ($penjualans as $p) {
            $key = (string) $p->nama;
            if (!isset($groupedMenu[$key])) {
                $groupedMenu[$key] = [
                    'nama_menu' => $key,
                    'qty'       => 0,
                    'omzet'     => 0.0,
                    'modal'     => 0.0,
                    'untung'    => 0.0,
                ];
            }
            $groupedMenu[$key]['qty']    += (int) $p->qty;
            $groupedMenu[$key]['omzet']  += (float) $p->total;
            $groupedMenu[$key]['modal']  += (float) $p->modal;
            $groupedMenu[$key]['untung'] += (float) $p->untung;
        }

        $detailItems = array_values($groupedMenu);
        usort($detailItems, fn ($a, $b) => $b['omzet'] <=> $a['omzet']);

        $isRugi         = $untung < 0;
        $labelUntung    = $isRugi ? 'Rugi Bersih' : 'Untung Bersih';
        $warnaHasilFill = $isRugi ? 'FEE2E2' : 'DCFCE7';
        $warnaHasilText = $isRugi ? '991B1B' : '166534';

        $spreadsheet = new Spreadsheet();
        $spreadsheet->getProperties()
            ->setCreator($brandName . ' POS')
            ->setTitle("Laporan Penjualan {$tanggal}")
            ->setSubject("Laporan Penjualan Harian {$brandName}");

        $sheet = $spreadsheet->getActiveSheet();
        $sheet->setTitle('Laporan Penjualan');
        $sheet->setShowGridlines(false); // Hilangkan garis Excel polos agar tampak bersih

        // Font default
        $spreadsheet->getDefaultStyle()->getFont()
            ->setName('Calibri')
            ->setSize(11)
            ->getColor()->setRGB('2B1810');

        // Lebar kolom (Kolom A dijadikan margin kiri)
        $colWidths = [
            'A' => 3,
            'B' => 7,
            'C' => 28,
            'D' => 12,
            'E' => 20,
            'F' => 20,
            'G' => 20,
        ];
        foreach ($colWidths as $col => $width) {
            $sheet->getColumnDimension($col)->setWidth($width);
        }

        // Format angka Excel (koma otomatis tampil sebagai titik di pengaturan regional Indonesia)
        $rpFormat  = '"Rp "#,##0;-"Rp "#,##0;"Rp "0';
        $pctFormat = '0.0%;-0.0%;0.0%';

        // Margin atas
        $sheet->getRowDimension(1)->setRowHeight(12);

        // --- BANNER JUDUL (B2:G2) ---
        $sheet->mergeCells('B2:G2');
        $sheet->setCellValue('B2', mb_strtoupper($brandName) . '  •  LAPORAN PENJUALAN HARIAN');
        $sheet->getRowDimension(2)->setRowHeight(42);
        $sheet->getStyle('B2:G2')->applyFromArray([
            'font' => [
                'bold'  => true,
                'size'  => 15,
                'color' => ['rgb' => 'FFFFFF'],
            ],
            'fill' => [
                'fillType'   => Fill::FILL_SOLID,
                'startColor' => ['rgb' => '4A2511'],
            ],
            'alignment' => [
                'horizontal' => Alignment::HORIZONTAL_CENTER,
                'vertical'   => Alignment::VERTICAL_CENTER,
            ],
        ]);

        // --- SUBJUDUL TANGGAL & WAKTU CETAK (B3:G3) ---
        $dicetakPada = now('Asia/Jakarta')->format('d/m/Y H:i') . ' WIB';
        $sheet->mergeCells('B3:G3');
        $sheet->setCellValue('B3', "Tanggal Laporan: {$tanggal}   |   Dicetak: {$dicetakPada}");
        $sheet->getRowDimension(3)->setRowHeight(24);
        $sheet->getStyle('B3:G3')->applyFromArray([
            'font' => [
                'italic' => true,
                'size'   => 10,
                'color'  => ['rgb' => '5C4B40'],
            ],
            'fill' => [
                'fillType'   => Fill::FILL_SOLID,
                'startColor' => ['rgb' => 'F5EFE8'],
            ],
            'alignment' => [
                'horizontal' => Alignment::HORIZONTAL_CENTER,
                'vertical'   => Alignment::VERTICAL_CENTER,
            ],
            'borders' => [
                'bottom' => [
                    'borderStyle' => Border::BORDER_THICK,
                    'color'       => ['rgb' => 'F59E0B'],
                ],
                'left' => [
                    'borderStyle' => Border::BORDER_THIN,
                    'color'       => ['rgb' => 'D6CFC7'],
                ],
                'right' => [
                    'borderStyle' => Border::BORDER_THIN,
                    'color'       => ['rgb' => 'D6CFC7'],
                ],
            ],
        ]);

        $sheet->getRowDimension(4)->setRowHeight(14);

        // --- SECTION HEADER: RINGKASAN PENJUALAN (B5:G5) ---
        $sheet->mergeCells('B5:G5');
        $sheet->setCellValue('B5', 'RINGKASAN PENJUALAN');
        $sheet->getRowDimension(5)->setRowHeight(26);
        $sheet->getStyle('B5:G5')->applyFromArray([
            'font' => [
                'bold'  => true,
                'size'  => 11,
                'color' => ['rgb' => 'FFFFFF'],
            ],
            'fill' => [
                'fillType'   => Fill::FILL_SOLID,
                'startColor' => ['rgb' => '6B3A1E'],
            ],
            'alignment' => [
                'horizontal' => Alignment::HORIZONTAL_LEFT,
                'vertical'   => Alignment::VERTICAL_CENTER,
                'indent'     => 1,
            ],
        ]);

        // --- HEADER KOLOM RINGKASAN (B6:G6) ---
        $sheet->mergeCells('B6:E6');
        $sheet->mergeCells('F6:G6');
        $sheet->setCellValue('B6', 'Keterangan');
        $sheet->setCellValue('F6', 'Nilai');
        $sheet->getRowDimension(6)->setRowHeight(25);
        $sheet->getStyle('B6:G6')->applyFromArray([
            'font' => [
                'bold'  => true,
                'size'  => 11,
                'color' => ['rgb' => '2B1810'],
            ],
            'fill' => [
                'fillType'   => Fill::FILL_SOLID,
                'startColor' => ['rgb' => 'FDE68A'],
            ],
            'alignment' => [
                'vertical' => Alignment::VERTICAL_CENTER,
            ],
            'borders' => [
                'allBorders' => [
                    'borderStyle' => Border::BORDER_THIN,
                    'color'       => ['rgb' => 'C9B8A5'],
                ],
            ],
        ]);
        $sheet->getStyle('B6:E6')->getAlignment()->setHorizontal(Alignment::HORIZONTAL_LEFT)->setIndent(1);
        $sheet->getStyle('F6:G6')->getAlignment()->setHorizontal(Alignment::HORIZONTAL_RIGHT)->setIndent(1);

        // --- BARIS DATA RINGKASAN (Rows 7–11) ---
        $summaryRows = [
            7  => ['label' => 'Total Omzet',        'value' => $omzet,              'format' => $rpFormat,      'fill' => 'FFFFFF',        'color' => '2B1810',        'bold' => false, 'height' => 24],
            8  => ['label' => 'Total Modal (HPP)',  'value' => $modal,              'format' => $rpFormat,      'fill' => 'FAF7F2',        'color' => '2B1810',        'bold' => false, 'height' => 24],
            9  => ['label' => $labelUntung,         'value' => $untung,             'format' => $rpFormat,      'fill' => $warnaHasilFill, 'color' => $warnaHasilText, 'bold' => true,  'height' => 28],
            10 => ['label' => 'Total Item Terjual', 'value' => $totalItem,          'format' => '#,##0" item"', 'fill' => 'FFFFFF',        'color' => '2B1810',        'bold' => false, 'height' => 24],
            11 => ['label' => 'Margin Keuntungan',  'value' => '=IF(F7>0,F9/F7,0)', 'format' => $pctFormat,     'fill' => 'FAF7F2',        'color' => $warnaHasilText, 'bold' => true,  'height' => 24],
        ];

        foreach ($summaryRows as $r => $cfg) {
            $sheet->mergeCells("B{$r}:E{$r}");
            $sheet->mergeCells("F{$r}:G{$r}");
            $sheet->setCellValue("B{$r}", $cfg['label']);
            $sheet->setCellValue("F{$r}", $cfg['value']);
            $sheet->getRowDimension($r)->setRowHeight($cfg['height']);

            $sheet->getStyle("B{$r}:G{$r}")->applyFromArray([
                'font' => [
                    'bold'  => $cfg['bold'],
                    'size'  => $r === 9 ? 12 : 11,
                    'color' => ['rgb' => $cfg['color']],
                ],
                'fill' => [
                    'fillType'   => Fill::FILL_SOLID,
                    'startColor' => ['rgb' => $cfg['fill']],
                ],
                'alignment' => [
                    'vertical' => Alignment::VERTICAL_CENTER,
                ],
                'borders' => [
                    'allBorders' => [
                        'borderStyle' => Border::BORDER_THIN,
                        'color'       => ['rgb' => 'D6CFC7'],
                    ],
                ],
            ]);
            $sheet->getStyle("B{$r}:E{$r}")->getAlignment()->setHorizontal(Alignment::HORIZONTAL_LEFT)->setIndent(1);
            $sheet->getStyle("F{$r}:G{$r}")->getAlignment()->setHorizontal(Alignment::HORIZONTAL_RIGHT)->setIndent(1);
            $sheet->getStyle("F{$r}:G{$r}")->getNumberFormat()->setFormatCode($cfg['format']);
        }

        // Border luar kotak ringkasan
        $sheet->getStyle('B5:G11')->applyFromArray([
            'borders' => [
                'outline' => [
                    'borderStyle' => Border::BORDER_MEDIUM,
                    'color'       => ['rgb' => '4A2511'],
                ],
            ],
        ]);

        // --- TABEL OPSIONAL: RINCIAN MENU TERJUAL ---
        $currentRow = 13;
        if (!empty($detailItems)) {
            $sheet->getRowDimension(12)->setRowHeight(16);

            $sheet->mergeCells("B{$currentRow}:G{$currentRow}");
            $sheet->setCellValue("B{$currentRow}", 'RINCIAN MENU TERJUAL');
            $sheet->getRowDimension($currentRow)->setRowHeight(26);
            $sheet->getStyle("B{$currentRow}:G{$currentRow}")->applyFromArray([
                'font'      => ['bold' => true, 'size' => 11, 'color' => ['rgb' => 'FFFFFF']],
                'fill'      => ['fillType' => Fill::FILL_SOLID, 'startColor' => ['rgb' => '6B3A1E']],
                'alignment' => ['horizontal' => Alignment::HORIZONTAL_LEFT, 'vertical' => Alignment::VERTICAL_CENTER, 'indent' => 1],
            ]);

            $headerRow = $currentRow + 1;
            $headers = [
                'B' => ['label' => 'No',          'align' => Alignment::HORIZONTAL_CENTER],
                'C' => ['label' => 'Nama Menu',   'align' => Alignment::HORIZONTAL_LEFT],
                'D' => ['label' => 'Qty',         'align' => Alignment::HORIZONTAL_CENTER],
                'E' => ['label' => 'Omzet',       'align' => Alignment::HORIZONTAL_RIGHT],
                'F' => ['label' => 'Modal (HPP)', 'align' => Alignment::HORIZONTAL_RIGHT],
                'G' => ['label' => 'Untung',      'align' => Alignment::HORIZONTAL_RIGHT],
            ];
            $sheet->getRowDimension($headerRow)->setRowHeight(25);
            foreach ($headers as $col => $h) {
                $sheet->setCellValue("{$col}{$headerRow}", $h['label']);
                $sheet->getStyle("{$col}{$headerRow}")->getAlignment()->setHorizontal($h['align']);
            }
            $sheet->getStyle("B{$headerRow}:G{$headerRow}")->applyFromArray([
                'font'      => ['bold' => true, 'color' => ['rgb' => '2B1810']],
                'fill'      => ['fillType' => Fill::FILL_SOLID, 'startColor' => ['rgb' => 'FDE68A']],
                'alignment' => ['vertical' => Alignment::VERTICAL_CENTER],
                'borders'   => [
                    'allBorders' => ['borderStyle' => Border::BORDER_THIN, 'color' => ['rgb' => 'C9B8A5']],
                ],
            ]);

            $startDataRow = $headerRow + 1;
            $r = $startDataRow;
            foreach ($detailItems as $idx => $item) {
                $zebra      = ($idx % 2 === 1) ? 'FAF7F2' : 'FFFFFF';
                $itemOmzet  = (float) ($item['omzet'] ?? 0);
                $itemModal  = (float) ($item['modal'] ?? 0);
                $itemUntung = isset($item['untung']) ? (float) $item['untung'] : ($itemOmzet - $itemModal);

                $sheet->setCellValue("B{$r}", $idx + 1);
                $sheet->setCellValueExplicit("C{$r}", (string) ($item['nama_menu'] ?? '-'), DataType::TYPE_STRING);
                $sheet->setCellValue("D{$r}", (int) ($item['qty'] ?? 0));
                $sheet->setCellValue("E{$r}", $itemOmzet);
                $sheet->setCellValue("F{$r}", $itemModal);
                $sheet->setCellValue("G{$r}", $itemUntung);
                $sheet->getRowDimension($r)->setRowHeight(22);

                $sheet->getStyle("B{$r}:G{$r}")->applyFromArray([
                    'fill'      => ['fillType' => Fill::FILL_SOLID, 'startColor' => ['rgb' => $zebra]],
                    'alignment' => ['vertical' => Alignment::VERTICAL_CENTER],
                    'borders'   => [
                        'allBorders' => ['borderStyle' => Border::BORDER_THIN, 'color' => ['rgb' => 'E5DDD3']],
                    ],
                ]);
                $sheet->getStyle("B{$r}")->getAlignment()->setHorizontal(Alignment::HORIZONTAL_CENTER);
                $sheet->getStyle("C{$r}")->getAlignment()->setHorizontal(Alignment::HORIZONTAL_LEFT);
                $sheet->getStyle("D{$r}")->getAlignment()->setHorizontal(Alignment::HORIZONTAL_CENTER);
                $sheet->getStyle("D{$r}")->getNumberFormat()->setFormatCode('#,##0');
                $sheet->getStyle("E{$r}:G{$r}")->getAlignment()->setHorizontal(Alignment::HORIZONTAL_RIGHT);
                $sheet->getStyle("E{$r}:G{$r}")->getNumberFormat()->setFormatCode($rpFormat);

                if ($itemUntung < 0) {
                    $sheet->getStyle("G{$r}")->getFont()->getColor()->setRGB('991B1B');
                }
                $r++;
            }

            $endDataRow = $r - 1;
            $sheet->mergeCells("B{$r}:C{$r}");
            $sheet->setCellValue("B{$r}", 'TOTAL');
            $sheet->setCellValue("D{$r}", "=SUM(D{$startDataRow}:D{$endDataRow})");
            $sheet->setCellValue("E{$r}", "=SUM(E{$startDataRow}:E{$endDataRow})");
            $sheet->setCellValue("F{$r}", "=SUM(F{$startDataRow}:F{$endDataRow})");
            $sheet->setCellValue("G{$r}", "=SUM(G{$startDataRow}:G{$endDataRow})");
            $sheet->getRowDimension($r)->setRowHeight(26);

            $sheet->getStyle("B{$r}:G{$r}")->applyFromArray([
                'font'      => ['bold' => true, 'color' => ['rgb' => '2B1810']],
                'fill'      => ['fillType' => Fill::FILL_SOLID, 'startColor' => ['rgb' => 'EDE4D8']],
                'alignment' => ['vertical' => Alignment::VERTICAL_CENTER],
                'borders'   => [
                    'allBorders' => ['borderStyle' => Border::BORDER_THIN,   'color' => ['rgb' => 'C9B8A5']],
                    'top'        => ['borderStyle' => Border::BORDER_MEDIUM, 'color' => ['rgb' => '4A2511']],
                    'bottom'     => ['borderStyle' => Border::BORDER_DOUBLE, 'color' => ['rgb' => '4A2511']],
                ],
            ]);
            $sheet->getStyle("B{$r}:C{$r}")->getAlignment()->setHorizontal(Alignment::HORIZONTAL_RIGHT)->setIndent(1);
            $sheet->getStyle("D{$r}")->getAlignment()->setHorizontal(Alignment::HORIZONTAL_CENTER);
            $sheet->getStyle("D{$r}")->getNumberFormat()->setFormatCode('#,##0');
            $sheet->getStyle("E{$r}:G{$r}")->getAlignment()->setHorizontal(Alignment::HORIZONTAL_RIGHT);
            $sheet->getStyle("E{$r}:G{$r}")->getNumberFormat()->setFormatCode($rpFormat);

            $sheet->getStyle("B{$currentRow}:G{$r}")->applyFromArray([
                'borders' => [
                    'outline' => ['borderStyle' => Border::BORDER_MEDIUM, 'color' => ['rgb' => '4A2511']],
                ],
            ]);

            $footerRow = $r + 2;
        } else {
            $footerRow = 13;
        }

        // --- FOOTER ---
        $sheet->mergeCells("B{$footerRow}:G{$footerRow}");
        $sheet->setCellValue("B{$footerRow}", "Laporan ini dibuat otomatis oleh Sistem POS {$brandName}.");
        $sheet->getStyle("B{$footerRow}")->applyFromArray([
            'font'      => ['italic' => true, 'size' => 9, 'color' => ['rgb' => '8C7B70']],
            'alignment' => ['horizontal' => Alignment::HORIZONTAL_CENTER],
        ]);

        // Pengaturan cetak A4 agar rapi saat Print / Save as PDF
        $pageSetup = $sheet->getPageSetup();
        $pageSetup->setOrientation(PageSetup::ORIENTATION_PORTRAIT);
        $pageSetup->setPaperSize(PageSetup::PAPERSIZE_A4);
        $pageSetup->setFitToPage(true);
        $pageSetup->setFitToWidth(1);
        $pageSetup->setFitToHeight(0);
        $pageSetup->setHorizontalCentered(true);
        $sheet->getPageMargins()->setTop(0.5)->setBottom(0.5)->setLeft(0.4)->setRight(0.4);
        $sheet->setSelectedCell('A1');

        // --- SHEET 2: DETAIL TRANSAKSI ---
        if ($penjualans->isNotEmpty()) {
            $detailSheet = $spreadsheet->createSheet();
            $detailSheet->setTitle('Detail Transaksi');
            $detailSheet->setShowGridlines(false);

            $detailWidths = [
                'A' => 3,
                'B' => 7,
                'C' => 11,
                'D' => 28,
                'E' => 10,
                'F' => 18,
                'G' => 18,
                'H' => 18,
                'I' => 18,
            ];
            foreach ($detailWidths as $col => $w) {
                $detailSheet->getColumnDimension($col)->setWidth($w);
            }

            $detailSheet->getRowDimension(1)->setRowHeight(12);
            $detailSheet->mergeCells('B2:I2');
            $detailSheet->setCellValue('B2', mb_strtoupper($brandName) . '  •  RIWAYAT DETAIL TRANSAKSI');
            $detailSheet->getRowDimension(2)->setRowHeight(36);
            $detailSheet->getStyle('B2:I2')->applyFromArray([
                'font'      => ['bold' => true, 'size' => 13, 'color' => ['rgb' => 'FFFFFF']],
                'fill'      => ['fillType' => Fill::FILL_SOLID, 'startColor' => ['rgb' => '4A2511']],
                'alignment' => ['horizontal' => Alignment::HORIZONTAL_CENTER, 'vertical' => Alignment::VERTICAL_CENTER],
            ]);

            $detailSheet->mergeCells('B3:I3');
            $detailSheet->setCellValue('B3', "Tanggal: {$tanggal}   |   Total Transaksi: {$penjualans->count()}");
            $detailSheet->getRowDimension(3)->setRowHeight(22);
            $detailSheet->getStyle('B3:I3')->applyFromArray([
                'font'      => ['italic' => true, 'size' => 10, 'color' => ['rgb' => '5C4B40']],
                'fill'      => ['fillType' => Fill::FILL_SOLID, 'startColor' => ['rgb' => 'F5EFE8']],
                'alignment' => ['horizontal' => Alignment::HORIZONTAL_CENTER, 'vertical' => Alignment::VERTICAL_CENTER],
            ]);

            $detailHeaders = [
                'B' => ['label' => 'No',           'align' => Alignment::HORIZONTAL_CENTER],
                'C' => ['label' => 'Jam (WIB)',    'align' => Alignment::HORIZONTAL_CENTER],
                'D' => ['label' => 'Nama Menu',    'align' => Alignment::HORIZONTAL_LEFT],
                'E' => ['label' => 'Qty',          'align' => Alignment::HORIZONTAL_CENTER],
                'F' => ['label' => 'Harga Satuan', 'align' => Alignment::HORIZONTAL_RIGHT],
                'G' => ['label' => 'Total',        'align' => Alignment::HORIZONTAL_RIGHT],
                'H' => ['label' => 'Modal (HPP)',  'align' => Alignment::HORIZONTAL_RIGHT],
                'I' => ['label' => 'Untung',       'align' => Alignment::HORIZONTAL_RIGHT],
            ];
            $detailSheet->getRowDimension(5)->setRowHeight(25);
            foreach ($detailHeaders as $col => $h) {
                $detailSheet->setCellValue("{$col}5", $h['label']);
                $detailSheet->getStyle("{$col}5")->getAlignment()->setHorizontal($h['align']);
            }
            $detailSheet->getStyle('B5:I5')->applyFromArray([
                'font'      => ['bold' => true, 'color' => ['rgb' => '2B1810']],
                'fill'      => ['fillType' => Fill::FILL_SOLID, 'startColor' => ['rgb' => 'FDE68A']],
                'alignment' => ['vertical' => Alignment::VERTICAL_CENTER],
                'borders'   => [
                    'allBorders' => ['borderStyle' => Border::BORDER_THIN, 'color' => ['rgb' => 'C9B8A5']],
                ],
            ]);

            $dr = 6;
            foreach ($penjualans as $idx => $trx) {
                $zebra = ($idx % 2 === 1) ? 'FAF7F2' : 'FFFFFF';
                $jamWib = $trx->created_at
                    ? $trx->created_at->copy()->timezone('Asia/Jakarta')->format('H:i')
                    : '-';
                $trxUntung = (float) $trx->untung;

                $detailSheet->setCellValue("B{$dr}", $idx + 1);
                $detailSheet->setCellValueExplicit("C{$dr}", $jamWib, DataType::TYPE_STRING);
                $detailSheet->setCellValueExplicit("D{$dr}", (string) $trx->nama, DataType::TYPE_STRING);
                $detailSheet->setCellValue("E{$dr}", (int) $trx->qty);
                $detailSheet->setCellValue("F{$dr}", (float) $trx->harga);
                $detailSheet->setCellValue("G{$dr}", (float) $trx->total);
                $detailSheet->setCellValue("H{$dr}", (float) $trx->modal);
                $detailSheet->setCellValue("I{$dr}", $trxUntung);
                $detailSheet->getRowDimension($dr)->setRowHeight(22);

                $detailSheet->getStyle("B{$dr}:I{$dr}")->applyFromArray([
                    'fill'      => ['fillType' => Fill::FILL_SOLID, 'startColor' => ['rgb' => $zebra]],
                    'alignment' => ['vertical' => Alignment::VERTICAL_CENTER],
                    'borders'   => [
                        'allBorders' => ['borderStyle' => Border::BORDER_THIN, 'color' => ['rgb' => 'E5DDD3']],
                    ],
                ]);
                $detailSheet->getStyle("B{$dr}:C{$dr}")->getAlignment()->setHorizontal(Alignment::HORIZONTAL_CENTER);
                $detailSheet->getStyle("D{$dr}")->getAlignment()->setHorizontal(Alignment::HORIZONTAL_LEFT);
                $detailSheet->getStyle("E{$dr}")->getAlignment()->setHorizontal(Alignment::HORIZONTAL_CENTER);
                $detailSheet->getStyle("E{$dr}")->getNumberFormat()->setFormatCode('#,##0');
                $detailSheet->getStyle("F{$dr}:I{$dr}")->getAlignment()->setHorizontal(Alignment::HORIZONTAL_RIGHT);
                $detailSheet->getStyle("F{$dr}:I{$dr}")->getNumberFormat()->setFormatCode($rpFormat);

                if ($trxUntung < 0) {
                    $detailSheet->getStyle("I{$dr}")->getFont()->getColor()->setRGB('991B1B');
                }
                $dr++;
            }

            $endDr = $dr - 1;
            $detailSheet->mergeCells("B{$dr}:D{$dr}");
            $detailSheet->setCellValue("B{$dr}", 'TOTAL');
            $detailSheet->setCellValue("E{$dr}", "=SUM(E6:E{$endDr})");
            $detailSheet->setCellValue("G{$dr}", "=SUM(G6:G{$endDr})");
            $detailSheet->setCellValue("H{$dr}", "=SUM(H6:H{$endDr})");
            $detailSheet->setCellValue("I{$dr}", "=SUM(I6:I{$endDr})");
            $detailSheet->getRowDimension($dr)->setRowHeight(26);

            $detailSheet->getStyle("B{$dr}:I{$dr}")->applyFromArray([
                'font'      => ['bold' => true, 'color' => ['rgb' => '2B1810']],
                'fill'      => ['fillType' => Fill::FILL_SOLID, 'startColor' => ['rgb' => 'EDE4D8']],
                'alignment' => ['vertical' => Alignment::VERTICAL_CENTER],
                'borders'   => [
                    'allBorders' => ['borderStyle' => Border::BORDER_THIN,   'color' => ['rgb' => 'C9B8A5']],
                    'top'        => ['borderStyle' => Border::BORDER_MEDIUM, 'color' => ['rgb' => '4A2511']],
                    'bottom'     => ['borderStyle' => Border::BORDER_DOUBLE, 'color' => ['rgb' => '4A2511']],
                ],
            ]);
            $detailSheet->getStyle("B{$dr}:D{$dr}")->getAlignment()->setHorizontal(Alignment::HORIZONTAL_RIGHT)->setIndent(1);
            $detailSheet->getStyle("E{$dr}")->getAlignment()->setHorizontal(Alignment::HORIZONTAL_CENTER);
            $detailSheet->getStyle("E{$dr}")->getNumberFormat()->setFormatCode('#,##0');
            $detailSheet->getStyle("G{$dr}:I{$dr}")->getAlignment()->setHorizontal(Alignment::HORIZONTAL_RIGHT);
            $detailSheet->getStyle("G{$dr}:I{$dr}")->getNumberFormat()->setFormatCode($rpFormat);

            $detailPage = $detailSheet->getPageSetup();
            $detailPage->setOrientation(PageSetup::ORIENTATION_LANDSCAPE);
            $detailPage->setPaperSize(PageSetup::PAPERSIZE_A4);
            $detailPage->setFitToPage(true);
            $detailPage->setFitToWidth(1);
            $detailPage->setFitToHeight(0);
            $detailSheet->setSelectedCell('A1');

            $spreadsheet->setActiveSheetIndex(0);
        }

        $filename = "laporan-penjualan-{$tanggal}.xlsx";

        return new StreamedResponse(function () use ($spreadsheet) {
            if (ob_get_length()) {
                ob_end_clean();
            }
            $writer = new Xlsx($spreadsheet);
            $writer->save('php://output');
        }, 200, [
            'Content-Type'        => 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
            'Content-Disposition' => "attachment; filename=\"{$filename}\"",
            'Cache-Control'       => 'max-age=0',
        ]);
    }
}