<?php

namespace Database\Seeders;

use App\Models\User;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\Hash;

class AdminUserSeeder extends Seeder
{
    public function run(): void
    {
        $user = User::query()
            ->where('username', 'admin')
            ->orWhere('email', 'admin@cafe.local')
            ->first() ?? new User();

        $user->name = 'Admin Cafe';
        $user->username = 'admin';
        $user->email = 'admin@cafe.local';
        $user->password = Hash::make('admin123');
        $user->save();
    }
}