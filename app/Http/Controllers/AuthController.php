<?php

namespace App\Http\Controllers;

use App\Models\User;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\Hash;
use Illuminate\Validation\Rule;

class AuthController extends Controller
{
    public function me(Request $request): JsonResponse
    {
        $user = $request->user();

        return response()->json([
            'authenticated' => (bool) $user,
            'user' => $user ? [
                'id'       => $user->id,
                'name'     => $user->name,
                'username' => $user->username ?? $user->email,
                'email'    => $user->email,
            ] : null,
            'csrf_token' => csrf_token(),
        ]);
    }

    public function login(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'username' => 'required|string|max:120',
            'password' => 'required|string|max:255',
            'remember' => 'nullable|boolean',
        ]);

        $login = trim($validated['username']);

        $user = User::query()
            ->where('username', $login)
            ->orWhere('email', $login)
            ->first();

        if (!$user || !Hash::check($validated['password'], $user->password)) {
            return response()->json([
                'message' => 'Username atau password salah.',
            ], 422);
        }

        Auth::login($user, (bool) ($validated['remember'] ?? false));
        $request->session()->regenerate();

        return response()->json([
            'message' => 'Login berhasil',
            'user' => [
                'id'       => $user->id,
                'name'     => $user->name,
                'username' => $user->username ?? $user->email,
                'email'    => $user->email,
            ],
            'csrf_token' => csrf_token(),
        ]);
    }

    public function updateProfile(Request $request): JsonResponse
    {
        $user = $request->user();

        $validated = $request->validate([
            'name' => 'required|string|max:100',
            'username' => [
                'required',
                'string',
                'min:3',
                'max:60',
                'regex:/^[a-zA-Z0-9._-]+$/',
                Rule::unique('users', 'username')->ignore($user->id),
            ],
            'email' => [
                'nullable',
                'email',
                'max:120',
                Rule::unique('users', 'email')->ignore($user->id),
            ],
        ], [
            'name.required'     => 'Nama lengkap wajib diisi.',
            'username.required' => 'Username wajib diisi.',
            'username.min'      => 'Username minimal 3 karakter.',
            'username.regex'    => 'Username hanya boleh berisi huruf, angka, titik (.), strip (-), atau underscore (_).',
            'username.unique'   => 'Username ini sudah digunakan akun lain.',
            'email.email'       => 'Format email tidak valid.',
            'email.unique'      => 'Email ini sudah digunakan akun lain.',
        ]);

        $user->name = trim($validated['name']);
        $user->username = trim($validated['username']);

        if (isset($validated['email']) && trim((string) $validated['email']) !== '') {
            $user->email = trim($validated['email']);
        }

        $user->save();

        return response()->json([
            'message' => 'Profil berhasil diperbarui.',
            'user' => [
                'id'       => $user->id,
                'name'     => $user->name,
                'username' => $user->username ?? $user->email,
                'email'    => $user->email,
            ],
            'csrf_token' => csrf_token(),
        ]);
    }

    public function updatePassword(Request $request): JsonResponse
    {
        $user = $request->user();

        $validated = $request->validate([
            'current_password' => 'required|string|max:255',
            'password'         => 'required|string|min:6|max:255|confirmed',
        ], [
            'current_password.required' => 'Password lama wajib diisi.',
            'password.required'         => 'Password baru wajib diisi.',
            'password.min'              => 'Password baru minimal 6 karakter.',
            'password.confirmed'        => 'Konfirmasi password baru tidak cocok.',
        ]);

        if (!Hash::check($validated['current_password'], $user->password)) {
            return response()->json([
                'message' => 'Password lama tidak sesuai.',
                'errors'  => [
                    'current_password' => ['Password lama tidak sesuai.'],
                ],
            ], 422);
        }

        if (Hash::check($validated['password'], $user->password)) {
            return response()->json([
                'message' => 'Password baru tidak boleh sama dengan password lama.',
                'errors'  => [
                    'password' => ['Password baru tidak boleh sama dengan password lama.'],
                ],
            ], 422);
        }

        $user->password = Hash::make($validated['password']);
        $user->save();
        $request->session()->regenerate();

        return response()->json([
            'message'    => 'Password berhasil diperbarui.',
            'csrf_token' => csrf_token(),
        ]);
    }

    public function logout(Request $request): JsonResponse
    {
        Auth::logout();
        $request->session()->invalidate();
        $request->session()->regenerateToken();

        return response()->json([
            'message'    => 'Berhasil keluar',
            'csrf_token' => csrf_token(),
        ]);
    }
}