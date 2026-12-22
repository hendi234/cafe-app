<?php

namespace App\Http\Controllers;

use App\Models\Bahan;
use App\Models\Menu;
use App\Models\Penjualan;
use App\Models\Setting;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Process;
use Illuminate\Support\Facades\Storage;

class CafeController extends Controller
{
    private function runRust(string $mode, array $payload): array
    {
        $exe = base_path('rust/target/release/rust.exe');
        if (!file_exists($exe)) {
            $exe = base_path('rust/target/release/rust');
        }

        if (file_exists($exe)) {
            try {
                $result = Process::input(json_encode($payload))
                    ->run([$exe, $mode]);

                if ($result->successful()) {
                    $decoded = json_decode($result->output(), true);
                    if (is_array($decoded)) {
                        return $decoded;
                    }
                }
            } catch (\Throwable) {
                // Gunakan fallback PHP di bawah bila proses binary gagal dijalankan
            }
        }

        return $this->fallbackRustPhp($mode, $payload);
    }

    private function fallbackRustPhp(string $mode, array $payload): array
    {
        if ($mode === 'hitung-transaksi') {
            $hargaMenu = (float) ($payload['harga_menu'] ?? 0);
            $qtyJual = (float) ($payload['qty_jual'] ?? 0);
            $modalPerPorsi = 0.0;

            foreach ($payload['resep'] ?? [] as $r) {
                $modalPerPorsi += ((float) ($r['harga_per_satuan'] ?? 0)) * ((float) ($r['qty'] ?? 0));
            }

            $modalTotal = $modalPerPorsi * $qtyJual;
            $total = $hargaMenu * $qtyJual;

            return [
                'modal_per_porsi' => $modalPerPorsi,
                'modal_total' => $modalTotal,
                'total' => $total,
                'untung' => $total - $modalTotal,
            ];
        }

        if ($mode === 'rekap-laporan') {
            $totalOmzet = 0.0;
            $totalModal = 0.0;
            $totalUntung = 0.0;
            $totalQty = 0;
            $mapMenu = [];

            foreach ($payload as $item) {
                $nama = (string) ($item['nama'] ?? 'Menu');
                $qty = (int) ($item['qty'] ?? 0);
                $omzet = (float) ($item['total'] ?? 0);
                $modal = (float) ($item['modal'] ?? 0);
                $untung = (float) ($item['untung'] ?? 0);

                $totalOmzet += $omzet;
                $totalModal += $modal;
                $totalUntung += $untung;
                $totalQty += $qty;

                if (!isset($mapMenu[$nama])) {
                    $mapMenu[$nama] = [
                        'nama' => $nama,
                        'qty' => 0,
                        'omzet' => 0.0,
                        'modal' => 0.0,
                        'untung' => 0.0,
                    ];
                }

                $mapMenu[$nama]['qty'] += $qty;
                $mapMenu[$nama]['omzet'] += $omzet;
                $mapMenu[$nama]['modal'] += $modal;
                $mapMenu[$nama]['untung'] += $untung;
            }

            $perMenu = array_values($mapMenu);
            usort($perMenu, fn ($a, $b) => $b['omzet'] <=> $a['omzet']);

            return [
                'total_omzet' => $totalOmzet,
                'total_modal' => $totalModal,
                'total_untung' => $totalUntung,
                'total_qty' => $totalQty,
                'per_menu' => $perMenu,
            ];
        }

        abort(500, "Mode perhitungan tidak dikenal: {$mode}");
    }

    // --- BAHAN ---
    public function getBahans()
    {
        return response()->json(Bahan::orderBy('nama')->get());
    }

    public function storeBahan(Request $request)
    {
        $data = $request->validate([
            'nama' => 'required|string|max:120',
            'stok' => 'required|numeric',
            'satuan' => 'required|string|max:30',
            'harga_per_satuan' => 'required|numeric|min:0',
        ], [
            'nama.required' => 'Nama bahan wajib diisi.',
            'stok.required' => 'Stok bahan wajib diisi.',
            'stok.numeric' => 'Stok bahan harus berupa angka.',
            'satuan.required' => 'Satuan bahan wajib diisi.',
            'satuan.max' => 'Satuan bahan maksimal 30 karakter.',
            'harga_per_satuan.required' => 'Harga per satuan wajib diisi.',
            'harga_per_satuan.min' => 'Harga per satuan tidak boleh negatif.',
        ]);

        $data['nama'] = trim($data['nama']);
        $data['satuan'] = trim($data['satuan']);

        return response()->json(Bahan::create($data), 201);
    }

    public function updateBahan(Request $request, Bahan $bahan)
    {
        $data = $request->validate([
            'nama' => 'required|string|max:120',
            'stok' => 'required|numeric',
            'satuan' => 'required|string|max:30',
            'harga_per_satuan' => 'required|numeric|min:0',
        ], [
            'nama.required' => 'Nama bahan wajib diisi.',
            'stok.required' => 'Stok bahan wajib diisi.',
            'stok.numeric' => 'Stok bahan harus berupa angka.',
            'satuan.required' => 'Satuan bahan wajib diisi.',
            'satuan.max' => 'Satuan bahan maksimal 30 karakter.',
            'harga_per_satuan.required' => 'Harga per satuan wajib diisi.',
            'harga_per_satuan.min' => 'Harga per satuan tidak boleh negatif.',
        ]);

        $data['nama'] = trim($data['nama']);
        $data['satuan'] = trim($data['satuan']);

        $bahan->update($data);
        return response()->json($bahan);
    }

    public function deleteBahan(Bahan $bahan)
    {
        if ($bahan->gambar && Storage::disk('public')->exists($bahan->gambar)) {
            Storage::disk('public')->delete($bahan->gambar);
        }
        $bahan->delete();
        return response()->json(['status' => 'deleted']);
    }

    // --- MENU & RESEP ---
    public function getMenus()
    {
        return response()->json(Menu::with('bahans')->orderBy('nama')->get());
    }

    public function storeMenu(Request $request)
    {
        $data = $request->validate([
            'nama' => 'required|string|max:120',
            'harga' => 'required|numeric|min:0',
            'resep' => 'array',
            'resep.*.bahan_id' => 'required|exists:bahans,id',
            'resep.*.qty' => 'required|numeric|min:0',
        ], [
            'nama.required' => 'Nama menu wajib diisi.',
            'harga.required' => 'Harga jual wajib diisi.',
            'harga.min' => 'Harga jual tidak boleh negatif.',
        ]);

        $menu = DB::transaction(function () use ($data) {
            $menu = Menu::create([
                'nama' => trim($data['nama']),
                'harga' => $data['harga'],
            ]);

            if (!empty($data['resep'])) {
                $sync = [];
                foreach ($data['resep'] as $item) {
                    $sync[$item['bahan_id']] = ['qty' => $item['qty']];
                }
                $menu->bahans()->sync($sync);
            }

            return $menu->load('bahans');
        });

        return response()->json($menu, 201);
    }

    public function updateMenu(Request $request, Menu $menu)
    {
        $data = $request->validate([
            'nama' => 'required|string|max:120',
            'harga' => 'required|numeric|min:0',
            'resep' => 'array',
            'resep.*.bahan_id' => 'required|exists:bahans,id',
            'resep.*.qty' => 'required|numeric|min:0',
        ], [
            'nama.required' => 'Nama menu wajib diisi.',
            'harga.required' => 'Harga jual wajib diisi.',
            'harga.min' => 'Harga jual tidak boleh negatif.',
        ]);

        $menu = DB::transaction(function () use ($menu, $data) {
            $menu->update([
                'nama' => trim($data['nama']),
                'harga' => $data['harga'],
            ]);

            $sync = [];
            foreach ($data['resep'] ?? [] as $item) {
                $sync[$item['bahan_id']] = ['qty' => $item['qty']];
            }
            $menu->bahans()->sync($sync);

            return $menu->load('bahans');
        });

        return response()->json($menu);
    }

    public function deleteMenu(Menu $menu)
    {
        if ($menu->gambar && Storage::disk('public')->exists($menu->gambar)) {
            Storage::disk('public')->delete($menu->gambar);
        }
        $menu->delete();
        return response()->json(['status' => 'deleted']);
    }

    // --- KASIR (JUAL) -> HITUNG PAKAI RUST ---
    public function jual(Request $request)
    {
        $data = $request->validate([
            'menu_id' => 'required|exists:menus,id',
            'qty' => 'required|integer|min:1',
            'force' => 'boolean',
        ]);

        $menu = Menu::with('bahans')->findOrFail($data['menu_id']);
        $qty = $data['qty'];

        // Cek stok terlebih dahulu
        if (empty($data['force'])) {
            foreach ($menu->bahans as $bahan) {
                $perlu = $bahan->pivot->qty * $qty;
                if ($bahan->stok < $perlu) {
                    return response()->json([
                        'need_confirm' => true,
                        'message' => "Stok {$bahan->nama} kurang ({$bahan->stok} < {$perlu}). Tetap jual?",
                    ], 409);
                }
            }
        }

        // Kirim resep ke Rust untuk hitung modal, total, untung
        $resepRust = $menu->bahans->map(fn ($b) => [
            'harga_per_satuan' => (float) $b->harga_per_satuan,
            'qty' => (float) $b->pivot->qty,
        ])->values()->all();

        $hasil = $this->runRust('hitung-transaksi', [
            'harga_menu' => (float) $menu->harga,
            'qty_jual' => (float) $qty,
            'resep' => $resepRust,
        ]);

        $penjualan = DB::transaction(function () use ($menu, $qty, $hasil) {
            foreach ($menu->bahans as $bahan) {
                $perlu = $bahan->pivot->qty * $qty;
                $bahan->decrement('stok', $perlu);
            }

            return Penjualan::create([
                'menu_id' => $menu->id,
                'nama' => $menu->nama,
                'qty' => $qty,
                'harga' => $menu->harga,
                'total' => $hasil['total'],
                'modal' => $hasil['modal_total'],
                'untung' => $hasil['untung'],
                'tanggal' => now()->toDateString(),
            ]);
        });

        // --- BUAT TAUTAN WHATSAPP ---
        $rawPhone = DB::table('tampilans')->where('key', 'about_phone')->value('value')
            ?? config('services.whatsapp.number');
        $waNumber = preg_replace('/\D+/', '', (string) $rawPhone);
        if (str_starts_with($waNumber, '0')) {
            $waNumber = '62' . substr($waNumber, 1);
        }

        $brandName = DB::table('tampilans')->where('key', 'brand_name')->value('value') ?: 'Kedai We\'es';

        $lines = [
            "Halo {$brandName}, ada pesanan baru:",
            "Menu: {$penjualan->nama} x{$penjualan->qty}",
            "Harga: Rp " . number_format((float) $penjualan->harga, 0, ',', '.'),
            "Total: Rp " . number_format((float) $penjualan->total, 0, ',', '.'),
            "Tanggal: {$penjualan->tanggal}",
        ];

        $waUrl = $waNumber !== ''
            ? "https://wa.me/{$waNumber}?text=" . rawurlencode(implode("\n", $lines))
            : null;

        return response()->json([
            'penjualan' => $penjualan,
            'wa_url' => $waUrl,
        ], 201);
    }

    // --- LAPORAN -> REKAP PAKAI RUST ---
    public function laporan(Request $request)
    {
        $tanggalInput = (string) $request->query('tanggal', '');
        $tanggal = preg_match('/^\d{4}-\d{2}-\d{2}$/', $tanggalInput)
            ? $tanggalInput
            : now()->toDateString();
        $items = Penjualan::whereDate('tanggal', $tanggal)
            ->orderByDesc('created_at')
            ->get();

        $payloadRust = $items->map(fn ($p) => [
            'nama' => $p->nama,
            'qty' => (int) $p->qty,
            'total' => (float) $p->total,
            'modal' => (float) $p->modal,
            'untung' => (float) $p->untung,
        ])->values()->all();

        $summary = $this->runRust('rekap-laporan', $payloadRust);

        return response()->json([
            'tanggal' => $tanggal,
            'summary' => $summary,
            'detail' => $items,
        ]);
    }

    // --- PIN ADMIN ---
    private function getAdminHash(): string
    {
        $setting = Setting::find('adminPin');
        if (!$setting) {
            $hash = hash('sha256', '1234');
            $setting = Setting::create(['key' => 'adminPin', 'value' => $hash]);
        }
        return $setting->value;
    }

    public function loginPin(Request $request)
    {
        $pin = (string) $request->input('pin', '');
        if (hash('sha256', $pin) === $this->getAdminHash()) {
            return response()->json(['ok' => true]);
        }
        return response()->json(['ok' => false, 'message' => 'PIN salah'], 401);
    }

    public function changePin(Request $request)
    {
        $oldPin = (string) $request->input('old_pin', '');
        $newPin = (string) $request->input('new_pin', '');

        if (hash('sha256', $oldPin) !== $this->getAdminHash()) {
            return response()->json(['ok' => false, 'message' => 'PIN lama salah'], 400);
        }
        if (strlen($newPin) < 4) {
            return response()->json(['ok' => false, 'message' => 'PIN minimal 4 digit'], 400);
        }

        Setting::updateOrCreate(
            ['key' => 'adminPin'],
            ['value' => hash('sha256', $newPin)]
        );

        return response()->json(['ok' => true]);
    }
}