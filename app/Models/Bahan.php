<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class Bahan extends Model
{
    protected $fillable = ['nama', 'stok', 'satuan', 'harga_per_satuan', 'gambar'];

    public function menus()
    {
        return $this->belongsToMany(Menu::class, 'menu_bahan')
            ->withPivot('qty')
            ->withTimestamps();
    }
}