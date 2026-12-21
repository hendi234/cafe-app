<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('menus', function (Blueprint $table) {
            if (!Schema::hasColumn('menus', 'gambar')) {
                $table->string('gambar')->nullable();
            }
            if (!Schema::hasColumn('menus', 'deskripsi')) {
                $table->string('deskripsi', 255)->nullable();
            }
        });
    }

    public function down(): void
    {
        Schema::table('menus', function (Blueprint $table) {$drops = [];
            if (Schema::hasColumn('menus', 'gambar')) {
                $drops[] = 'gambar';
            }
            if (Schema::hasColumn('menus', 'deskripsi')) {
                $drops[] = 'deskripsi';
            }
            if (!empty($drops)) {
                $table->dropColumn($drops);
            }
        });
    }
};