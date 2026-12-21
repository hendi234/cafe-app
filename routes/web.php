<?php

use App\Http\Controllers\AuthController;
use App\Http\Controllers\CafeController;
use App\Http\Controllers\LaporanExportController;
use App\Http\Controllers\TampilanController;
use Illuminate\Support\Facades\Route;

Route::prefix('api')->group(function () {
    // Public (untuk halaman pembeli)
    Route::get('/menus', [CafeController::class, 'getMenus']);
    Route::get('/tampilan', [TampilanController::class, 'show']);
    Route::post('/jual', [CafeController::class, 'jual'])->middleware('throttle:30,1');

    // Autentikasi Admin
    Route::get('/auth/me', [AuthController::class, 'me']);
    Route::post('/login', [AuthController::class, 'login'])->middleware('throttle:6,1');
    Route::post('/logout', [AuthController::class, 'logout']);

    // Protected (wajib login)
    Route::middleware('auth')->group(function () {
        Route::put('/auth/profile', [AuthController::class, 'updateProfile']);
        Route::put('/auth/password', [AuthController::class, 'updatePassword']);

        Route::get('/bahans', [CafeController::class, 'getBahans']);
        Route::post('/bahans', [CafeController::class, 'storeBahan']);
        Route::put('/bahans/{bahan}', [CafeController::class, 'updateBahan']);
        Route::delete('/bahans/{bahan}', [CafeController::class, 'deleteBahan']);
        Route::post('/bahans/{bahan}/media', [TampilanController::class, 'uploadBahanMedia'])->whereNumber('bahan');

        Route::post('/menus', [CafeController::class, 'storeMenu']);
        Route::put('/menus/{menu}', [CafeController::class, 'updateMenu']);
        Route::delete('/menus/{menu}', [CafeController::class, 'deleteMenu']);
        Route::post('/menus/{menu}/media', [TampilanController::class, 'uploadMenuMedia'])->whereNumber('menu');

        Route::post('/tampilan', [TampilanController::class, 'update']);
        Route::delete('/tampilan/slides', [TampilanController::class, 'deleteSlide']);

        Route::get('/laporan', [CafeController::class, 'laporan']);
        Route::get('/laporan/export', [LaporanExportController::class, 'export']);
    });
});

Route::get('/admin', function () {
    return view('app');
})->name('login');

Route::get('/{any?}', function () {
    return view('app');
})->where('any', '.*');