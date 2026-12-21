<?php

namespace App\Http\Controllers;

use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Storage;

class TampilanController extends Controller
{
    private const DEFAULTS = [
        'brand_name'          => 'Coffee Shop',
        'brand_subtitle'      => 'Kasir POS',
        'brand_logo'          => null,
        'hero_title'          => "Great Coffee For\nSome Joy",
        'hero_desc'           => 'Pilih menu di bawah untuk langsung mencatat pesanan pelanggan dan menghitung HPP otomatis.',
        'speciality_label'    => 'Our Menu',
        'speciality_title'    => 'Our Speciality',
        'about_label'         => 'Coffee Shop POS',
        'about_title'         => 'Freshly Brewed, Recorded Instantly',
        'about_desc'          => 'Setiap pesanan langsung memotong stok bahan baku dan menghitung keuntungan harian secara otomatis.',
        'about_story'         => "Kami percaya secangkir kopi yang baik dimulai dari takaran bahan yang tepat dan proses seduh yang konsisten.\n\nSetiap menu diracik langsung saat dipesan dengan bahan pilihan yang terpantau stoknya secara real-time, agar kualitas rasa tetap terjaga di setiap gelas.",
        'footer_quote'        => 'Secangkir kopi terbaik bukan hanya tentang *rasa*, tetapi tentang *hangatnya* cerita di setiap pertemuan.',
        'footer_quote_author' => 'Coffee Shop · Freshly Brewed',
        'footer_tagline'      => 'Crafted with passion, served with joy.',
        'footer_desc'         => 'Racikan kopi segar setiap hari, pencatatan pesanan cepat, dan pemantauan stok otomatis dalam satu sistem.',
        'footer_note'         => '',
        'about_hours'         => 'Setiap hari, 08:00 – 22:00 WIB',
        'about_address'       => '',
        'about_maps_url'      => '',
        'about_phone'         => '',
        'about_email'         => '',
        'about_instagram'     => '',
        'about_tiktok'        => '',
        'about_youtube'       => '',
        'about_facebook'      => '',
    ];

    public function show(): JsonResponse
    {
        return response()->json($this->buildPayload());
    }

    public function update(Request $request): JsonResponse
    {
        $request->validate([
            'brand_name'          => 'nullable|string|max:80',
            'brand_subtitle'      => 'nullable|string|max:60',
            'hero_title'          => 'nullable|string|max:120',
            'hero_desc'           => 'nullable|string|max:350',
            'speciality_label'    => 'nullable|string|max:60',
            'speciality_title'    => 'nullable|string|max:80',
            'about_label'         => 'nullable|string|max:60',
            'about_title'         => 'nullable|string|max:120',
            'about_desc'          => 'nullable|string|max:400',
            'about_story'         => 'nullable|string|max:2000',
            'footer_quote'        => 'nullable|string|max:400',
            'footer_quote_author' => 'nullable|string|max:100',
            'footer_tagline'      => 'nullable|string|max:120',
            'footer_desc'         => 'nullable|string|max:350',
            'footer_note'         => 'nullable|string|max:350',
            'about_hours'         => 'nullable|string|max:120',
            'about_address'       => 'nullable|string|max:300',
            'about_maps_url'      => 'nullable|string|max:400',
            'about_phone'         => 'nullable|string|max:30',
            'about_email'         => 'nullable|email|max:120',
            'about_instagram'     => 'nullable|string|max:150',
            'about_tiktok'        => 'nullable|string|max:150',
            'about_youtube'       => 'nullable|string|max:200',
            'about_facebook'      => 'nullable|string|max:200',
            'brand_logo'          => 'nullable|image|mimes:jpg,jpeg,png,webp|max:2048',
            'hapus_logo'          => 'nullable',
            'slides'              => 'nullable|array',
            'slides.*'            => 'image|mimes:jpg,jpeg,png,webp|max:3072',
        ]);

        $textKeys = [
            'brand_name',
            'brand_subtitle',
            'hero_title',
            'hero_desc',
            'speciality_label',
            'speciality_title',
            'about_label',
            'about_title',
            'about_desc',
            'about_story',
            'footer_quote',
            'footer_quote_author',
            'footer_tagline',
            'footer_desc',
            'footer_note',
            'about_hours',
            'about_address',
            'about_maps_url',
            'about_phone',
            'about_email',
            'about_instagram',
            'about_tiktok',
            'about_youtube',
            'about_facebook',
        ];

        $requiredFallback = ['brand_name', 'hero_title', 'speciality_title', 'about_title'];

        foreach ($textKeys as $key) {
            if ($request->has($key)) {
                $val = trim((string) $request->input($key));
                if ($val === '' && in_array($key, $requiredFallback, true)) {
                    $val = self::DEFAULTS[$key];
                }
                $this->setValue($key, $val);
            }
        }

        // Logo Brand
        $oldLogo = $this->getValue('brand_logo');
        if ($request->hasFile('brand_logo')) {
            if ($oldLogo && Storage::disk('public')->exists($oldLogo)) {
                Storage::disk('public')->delete($oldLogo);
            }
            $newLogo = $request->file('brand_logo')->store('branding', 'public');
            $this->setValue('brand_logo', $newLogo);
        } elseif ($request->boolean('hapus_logo')) {
            if ($oldLogo && Storage::disk('public')->exists($oldLogo)) {
                Storage::disk('public')->delete($oldLogo);
            }
            $this->setValue('brand_logo', null);
        }

        // Tambah Foto Slider Baru
        if ($request->hasFile('slides')) {
            $currentSlides = $this->getSlidePaths();
            foreach ($request->file('slides') as $file) {
                $currentSlides[] = $file->store('banners', 'public');
            }
            $this->setValue('hero_slides', json_encode(array_values($currentSlides)));
        }

        return response()->json([
            'message' => 'Tampilan berhasil disimpan',
            'data'    => $this->buildPayload(),
        ]);
    }

    public function deleteSlide(Request $request): JsonResponse
    {
        $request->validate([
            'path' => 'required|string',
        ]);

        $target = $request->input('path');
        $slides = $this->getSlidePaths();

        if (!in_array($target, $slides, true)) {
            return response()->json(['message' => 'Foto slider tidak ditemukan'], 404);
        }

        if (Storage::disk('public')->exists($target)) {
            Storage::disk('public')->delete($target);
        }

        $updated = array_values(array_filter($slides, fn ($p) => $p !== $target));
        $this->setValue('hero_slides', json_encode($updated));

        return response()->json([
            'message' => 'Foto slider dihapus',
            'data'    => $this->buildPayload(),
        ]);
    }

    public function uploadMenuMedia(Request $request, $menuId): JsonResponse
    {
        $menu = DB::table('menus')->where('id', $menuId)->first();
        if (!$menu) {
            return response()->json(['message' => 'Menu tidak ditemukan'], 404);
        }

        $request->validate([
            'gambar'       => 'nullable|image|mimes:jpg,jpeg,png,webp|max:3072',
            'hapus_gambar' => 'nullable',
            'deskripsi'    => 'nullable|string|max:255',
        ]);

        $updates = ['updated_at' => now()];
        $gambarPath = $menu->gambar ?? null;

        if ($request->hasFile('gambar')) {
            if ($gambarPath && Storage::disk('public')->exists($gambarPath)) {
                Storage::disk('public')->delete($gambarPath);
            }
            $gambarPath = $request->file('gambar')->store('menus', 'public');
            $updates['gambar'] = $gambarPath;
        } elseif ($request->boolean('hapus_gambar')) {
            if ($gambarPath && Storage::disk('public')->exists($gambarPath)) {
                Storage::disk('public')->delete($gambarPath);
            }
            $gambarPath = null;
            $updates['gambar'] = null;
        }

        $deskripsi = $menu->deskripsi ?? null;
        if ($request->has('deskripsi')) {
            $val = trim((string) $request->input('deskripsi'));
            $deskripsi = $val !== '' ? $val : null;
            $updates['deskripsi'] = $deskripsi;
        }

        DB::table('menus')->where('id', $menuId)->update($updates);

        return response()->json([
            'message'    => 'Foto & deskripsi menu diperbarui',
            'gambar'     => $gambarPath,
            'gambar_url' => $gambarPath ? '/storage/' . ltrim($gambarPath, '/') : null,
            'deskripsi'  => $deskripsi,
        ]);
    }

    public function uploadBahanMedia(Request $request, $bahanId): JsonResponse
    {
        $bahan = DB::table('bahans')->where('id', $bahanId)->first();
        if (!$bahan) {
            return response()->json(['message' => 'Bahan tidak ditemukan'], 404);
        }

        $request->validate([
            'gambar'       => 'nullable|image|mimes:jpg,jpeg,png,webp|max:3072',
            'hapus_gambar' => 'nullable',
        ]);

        $gambarPath = $bahan->gambar ?? null;

        if ($request->hasFile('gambar')) {
            if ($gambarPath && Storage::disk('public')->exists($gambarPath)) {
                Storage::disk('public')->delete($gambarPath);
            }
            $gambarPath = $request->file('gambar')->store('bahans', 'public');
        } elseif ($request->boolean('hapus_gambar')) {
            if ($gambarPath && Storage::disk('public')->exists($gambarPath)) {
                Storage::disk('public')->delete($gambarPath);
            }
            $gambarPath = null;
        }

        DB::table('bahans')->where('id', $bahanId)->update([
            'gambar'     => $gambarPath,
            'updated_at' => now(),
        ]);

        return response()->json([
            'message'    => 'Foto bahan diperbarui',
            'gambar'     => $gambarPath,
            'gambar_url' => $gambarPath ? '/storage/' . ltrim($gambarPath, '/') : null,
        ]);
    }

    private function buildPayload(): array
    {
        $rows = DB::table('tampilans')->pluck('value', 'key')->all();
        $data = [];

        foreach (self::DEFAULTS as $key => $default) {
            $data[$key] = array_key_exists($key, $rows) ? $rows[$key] : $default;
        }

        $logoPath = $data['brand_logo'] ?: null;
        $data['brand_logo'] = $logoPath;
        $data['brand_logo_url'] = $logoPath ? '/storage/' . ltrim($logoPath, '/') : null;

        $slidePaths = $this->getSlidePaths($rows['hero_slides'] ?? null);
        $data['hero_slides'] = array_map(fn ($p) => [
            'path' => $p,
            'url'  => '/storage/' . ltrim($p, '/'),
        ], $slidePaths);

        return $data;
    }

    private function getValue(string $key): ?string
    {
        $val = DB::table('tampilans')->where('key', $key)->value('value');
        return $val !== null ? (string) $val : null;
    }

    private function setValue(string $key, ?string $value): void
    {
        DB::table('tampilans')->upsert(
            [[
                'key'        => $key,
                'value'      => $value,
                'created_at' => now(),
                'updated_at' => now(),
            ]],
            ['key'],
            ['value', 'updated_at']
        );
    }

    private function getSlidePaths(?string $rawJson = null): array
    {
        $raw = $rawJson ?? $this->getValue('hero_slides');
        if (!$raw) {
            return [];
        }
        $decoded = json_decode($raw, true);
        if (!is_array($decoded)) {
            return [];
        }
        return array_values(array_filter($decoded, fn ($p) => is_string($p) && trim($p) !== ''));
    }
}