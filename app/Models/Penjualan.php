<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class Penjualan extends Model
{
    protected $fillable = [
        'menu_id',
        'nama',
        'qty',
        'harga',
        'total',
        'modal',
        'untung',
        'tanggal',
    ];
}