<?php

namespace Tests\Feature;

use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Hash;
use PhpOffice\PhpSpreadsheet\IOFactory;
use Tests\TestCase;

class ExampleTest extends TestCase
{
    use RefreshDatabase;

    public function test_spa_routes_return_successful_response(): void
    {
        $this->get('/')->assertStatus(200);
        $this->get('/menu')->assertStatus(200);
        $this->get('/tentang')->assertStatus(200);
        $this->get('/admin')->assertStatus(200);
    }

    public function test_full_cafe_pos_and_admin_workflow(): void
    {
        $admin = User::create([
            'name' => 'Admin Cafe',
            'username' => 'admin',
            'email' => 'admin@cafe.local',
            'password' => Hash::make('admin123'),
        ]);

        // 1. Login dengan username
        $loginRes = $this->postJson('/api/login', [
            'username' => 'admin',
            'password' => 'admin123',
        ]);
        $loginRes->assertStatus(200)
            ->assertJsonPath('user.username', 'admin');

        $this->actingAs($admin);

        // 2. Tambah bahan dengan satuan kustom (kg & sachet) yang sebelumnya gagal
        $kopiRes = $this->postJson('/api/bahans', [
            'nama' => 'Biji Kopi Arabika',
            'stok' => 100,
            'satuan' => 'gram',
            'harga_per_satuan' => 250,
        ])->assertStatus(201);

        $gulaRes = $this->postJson('/api/bahans', [
            'nama' => 'Gula Aren Cair',
            'stok' => 5,
            'satuan' => 'sachet',
            'harga_per_satuan' => 1000,
        ])->assertStatus(201);

        $kopiId = $kopiRes->json('id');
        $gulaId = $gulaRes->json('id');

        // 3. Tambah menu beserta resep
        $menuRes = $this->postJson('/api/menus', [
            'nama' => 'Es Kopi Susu Aren',
            'harga' => 22000,
            'resep' => [
                ['bahan_id' => $kopiId, 'qty' => 18],
                ['bahan_id' => $gulaId, 'qty' => 2],
            ],
        ])->assertStatus(201);
        $menuId = $menuRes->json('id');

        // 4. Transaksi jual normal (2 porsi -> HPP per porsi = 18*250 + 2*1000 = 6500, total 2 porsi = 44000, modal = 13000, untung = 31000)
        $jualRes = $this->postJson('/api/jual', [
            'menu_id' => $menuId,
            'qty' => 2,
        ])->assertStatus(201);

        $this->assertEquals(44000.0, (float) $jualRes->json('total'));
        $this->assertEquals(13000.0, (float) $jualRes->json('modal'));
        $this->assertEquals(31000.0, (float) $jualRes->json('untung'));

        // 5. Cek stok kurang -> 409 need_confirm (sisa gula = 5 - 4 = 1 sachet, pesan 1 porsi butuh 2 sachet)
        $this->postJson('/api/jual', [
            'menu_id' => $menuId,
            'qty' => 1,
        ])->assertStatus(409)
            ->assertJsonPath('need_confirm', true);

        // 6. Force jual saat stok kurang
        $this->postJson('/api/jual', [
            'menu_id' => $menuId,
            'qty' => 1,
            'force' => true,
        ])->assertStatus(201);

        // 7. Cek laporan harian (total 3 porsi: omzet 66000, modal 19500, untung 46500)
        $today = now()->toDateString();
        $laporanRes = $this->getJson("/api/laporan?tanggal={$today}")
            ->assertStatus(200);

        $this->assertEquals(66000.0, (float) $laporanRes->json('summary.total_omzet'));
        $this->assertEquals(19500.0, (float) $laporanRes->json('summary.total_modal'));
        $this->assertEquals(46500.0, (float) $laporanRes->json('summary.total_untung'));
        $this->assertEquals(3, (int) $laporanRes->json('summary.total_qty'));

        // 8. Cek export Excel memakai data penjualan asli (bukan dummy 999999)
        $exportRes = $this->get("/api/laporan/export?tanggal={$today}");
        $exportRes->assertStatus(200);
        $this->assertStringContainsString(
            'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
            (string) $exportRes->headers->get('Content-Type')
        );

        $tmpFile = tempnam(sys_get_temp_dir(), 'cafe_xlsx_');
        file_put_contents($tmpFile, $exportRes->streamedContent());
        $spreadsheet = IOFactory::load($tmpFile);
        @unlink($tmpFile);

        $summarySheet = $spreadsheet->getSheetByName('Laporan Penjualan');
        $this->assertNotNull($summarySheet);
        $this->assertEquals(66000.0, (float) $summarySheet->getCell('F7')->getValue());
        $this->assertEquals(19500.0, (float) $summarySheet->getCell('F8')->getValue());
        $this->assertEquals(46500.0, (float) $summarySheet->getCell('F9')->getValue());
        $this->assertEquals(3, (int) $summarySheet->getCell('F10')->getValue());
        $this->assertNotNull($spreadsheet->getSheetByName('Detail Transaksi'));
    }
}
