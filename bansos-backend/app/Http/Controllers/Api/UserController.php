<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\User;
use App\Models\Warga;
use App\Services\RtFormatter;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;

class UserController extends Controller
{
    public function index()
    {
        $users = User::all();

        return response()->json(['success' => true, 'data' => $users]);
    }

    /**
     * POST /api/users — dipakai layar Kelola Akun Admin.
     *
     * Akun berperan warga WAJIB punya identitas `warga` dan tautan id_warga
     * dalam satu transaksi. Sebelumnya endpoint ini hanya membuat baris `users`,
     * sehingga akun warga buatan Admin tidak pernah bisa mengirim kuesioner
     * (ditolak 409 "akun belum tertaut") dan tidak muncul di Database Warga.
     */
    public function store(Request $request)
    {
        $request->validate([
            'name' => 'required|string|max:255',
            'username' => 'required|string|unique:users,username',
            'password' => 'required|string|min:6',
            'role' => 'required|in:admin,rw,rt,warga',
            'rt' => 'nullable|string',
            'alamat' => 'nullable|string',
        ]);

        $user = DB::transaction(function () use ($request) {
            $dataUser = [
                'name' => $request->name,
                'username' => $request->username,
                'password' => Hash::make($request->password),
                'role' => $request->role,
                'rt' => $request->rt,
                'alamat' => $request->alamat ?? '',
            ];

            if ($request->role === 'warga') {
                if (RtFormatter::intValue($request->rt) === null) {
                    throw \Illuminate\Validation\ValidationException::withMessages([
                        'rt' => 'Wilayah RT wajib dipilih untuk akun warga.',
                    ]);
                }

                $warga = Warga::create([
                    'nama_lengkap' => $request->name,
                    'alamat' => $request->alamat ?? '',
                    'rt' => RtFormatter::formatRt($request->rt),
                    'rw' => '008',
                ]);

                $dataUser['rt'] = $warga->rt;
                $dataUser['id_warga'] = $warga->id_warga;
            }

            return User::create($dataUser);
        });

        return response()->json([
            'success' => true,
            'message' => 'User berhasil ditambahkan',
            'data' => $user,
        ], 201);
    }

    /**
     * Update data user.
     */
    public function update(Request $request, $id)
    {
        $user = User::findOrFail($id);

        $request->validate([
            'name' => 'sometimes|string|max:255',
            'username' => 'sometimes|string|unique:users,username,'.$id,
            'password' => 'nullable|string|min:6',
            'role' => 'sometimes|in:admin,rw,rt,warga',
            'rt' => 'nullable|string',
            'alamat' => 'nullable|string',
        ]);

        $data = $request->only(['name', 'username', 'role', 'rt', 'alamat']);

        if (array_key_exists('alamat', $data) && is_null($data['alamat'])) {
            $data['alamat'] = '';
        }

        if ($request->filled('password')) {
            $data['password'] = Hash::make($request->password);
        }

        $user->update($data);

        return response()->json([
            'success' => true,
            'message' => 'User berhasil diupdate',
            'data' => $user,
        ]);
    }

    /**
     * Hapus User.
     *
     * Admin tidak boleh menghapus akunnya sendiri — tanpa gerbang ini sistem
     * bisa kehilangan seluruh akun administrator dan tidak ada yang bisa masuk.
     */
    public function destroy($id)
    {
        if ((int) auth()->id() === (int) $id) {
            return response()->json([
                'success' => false,
                'message' => 'Anda tidak dapat menghapus akun Anda sendiri.',
            ], 422);
        }

        User::destroy($id);

        return response()->json([
            'success' => true,
            'message' => 'User berhasil dihapus',
        ]);
    }
}
