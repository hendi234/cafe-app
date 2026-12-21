<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class Menu extends Model
{
    protected $fillable = ['nama', 'harga', 'gambar', 'deskripsi'];

    public function bahans()
    {
        return $this->belongsToMany(Bahan::class, 'menu_bahan')
            ->withPivot('qty')
            ->withTimestamps();
    }
}