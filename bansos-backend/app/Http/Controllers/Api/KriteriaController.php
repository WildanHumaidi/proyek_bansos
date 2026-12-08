<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Kriteria;
use App\Models\SubKriteria;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class KriteriaController extends Controller
{
    /**
     * GET /api/admin/kriteria
     * Ambil semua kriteria beserta jumlah sub-kriteria.
     */
    public function index()
    {
        $kriteria = Kriteria::withCount('subKriteria')
            ->orderBy('id_kriteria', 'asc')
            ->get();

        return response()->json(['success' => true, 'data' => $kriteria]);
    }

    /**
     * GET /api/kriteria-publik
     *
     * Daftar kriteria untuk halaman publik (landing page), tanpa autentikasi.
     *
     * Kenapa terpisah dari index(): index() dipakai staf dan mengembalikan
     * seluruh kolom termasuk `tipe` (benefit/cost). Arah penilaian SENGAJA tidak
     * boleh tampil di halaman publik: kalau warga tahu kriteria mana yang makin
     * besar makin menguntungkan, jawabannya bisa diatur supaya skornya maksimal.
     * Endpoint ini hanya membuka nama, bobot, dan jumlah sub-kriteria — cukup
     * untuk menampilkan daftar yang selalu sinkron dengan database, tanpa
     * membocorkan arah penilaian.
     *
     * Tanpa angka warga, tanpa data pribadi: aman untuk publik.
     */
    public function publik()
    {
        $kriteria = Kriteria::withCount('subKriteria')
            ->orderBy('id_kriteria', 'asc')
            ->get(['id_kriteria', 'nama_kriteria', 'bobot']);

        return response()->json([
            'success' => true,
            'data' => $kriteria->map(fn ($k) => [
                'id' => $k->id_kriteria,
                'nama' => $k->nama_kriteria,
                'bobot' => $k->bobot,
                'jumlah_pilihan' => $k->sub_kriteria_count,
            ]),
            'meta' => [
                'jumlah_kriteria' => $kriteria->count(),
                // Semua bobot sama? Dipakai halaman untuk memilih kalimat yang
                // benar: "bobot sama" vs menyebutkan bobot per kriteria.
                'bobot_seragam' => $kriteria->pluck('bobot')->unique()->count() === 1,
                'total_bobot' => $kriteria->sum('bobot'),
            ],
        ]);
    }

    /**
     * PUT /api/admin/kriteria/{id}
     * Update nama, tipe, dan bobot kriteria.
     *
     * BUG FIX:
     * 1. Validasi bobot diubah dari max:1 → max:100 (DB simpan nilai 0–100, bukan 0–1)
     * 2. Tambahkan update nama_kriteria yang sebelumnya tidak ada
     * 3. Tolak perubahan yang membuat total bobot seluruh kriteria ≠ 100
     */
    public function update(Request $request, $id)
    {
        $request->validate([
            'nama_kriteria' => 'sometimes|string|max:255',
            'tipe' => 'required|in:benefit,cost',
            // BUG FIX: sebelumnya 'max:1' — bobot di DB disimpan 0–100
            'bobot' => 'required|numeric|min:0|max:100',
        ]);

        $kriteria = Kriteria::where('id_kriteria', $id)->first();
        if (! $kriteria) {
            return response()->json(['success' => false, 'message' => 'Kriteria tidak ditemukan'], 404);
        }

        // Total bobot harus tetap 100 agar persentase di UI bermakna. SawController
        // memang menormalisasi otomatis, tetapi membiarkan total 180% atau 30% membuat
        // laporan ke RW menyesatkan dan menyembunyikan salah input.
        $totalSetelahUpdate = (float) Kriteria::where('id_kriteria', '!=', $id)->sum('bobot')
            + (float) $request->bobot;

        if (abs($totalSetelahUpdate - 100) > 0.001) {
            return response()->json([
                'success' => false,
                'message' => sprintf(
                    'Total bobot seluruh kriteria harus 100%%. Dengan bobot %s, totalnya menjadi %s%%. Sesuaikan kriteria lain terlebih dahulu.',
                    rtrim(rtrim(number_format((float) $request->bobot, 2, '.', ''), '0'), '.'),
                    rtrim(rtrim(number_format($totalSetelahUpdate, 2, '.', ''), '0'), '.')
                ),
                'total_bobot' => round($totalSetelahUpdate, 2),
            ], 422);
        }

        $data = [
            'tipe' => $request->tipe,
            'bobot' => $request->bobot,
        ];
        // BUG FIX: update nama jika dikirim
        if ($request->filled('nama_kriteria')) {
            $data['nama_kriteria'] = $request->nama_kriteria;
        }

        $kriteria->update($data);

        LogController::catatLog(
            auth()->user()->name ?? 'sistem',
            auth()->user()->role ?? 'admin',
            "Update kriteria C{$id}: {$kriteria->nama_kriteria}, bobot={$request->bobot}, tipe={$request->tipe}"
        );

        return response()->json([
            'success' => true,
            'message' => 'Kriteria berhasil diperbarui',
            'data' => $kriteria->fresh(),
        ]);
    }

    /**
     * PUT /api/admin/kriteria/bobot
     * Simpan bobot seluruh kriteria sekaligus.
     *
     * Bobot diubah bersama-sama karena totalnya wajib 100%: mengubah satu kriteria
     * saja selalu merusak total, sehingga penyesuaian harus dilakukan serentak.
     */
    public function updateBobotBulk(Request $request)
    {
        $request->validate([
            'bobot' => 'required|array|min:1',
            'bobot.*' => 'required|numeric|min:0|max:100',
        ]);

        $semuaKriteria = Kriteria::orderBy('id_kriteria')->get();

        if ($semuaKriteria->isEmpty()) {
            return response()->json(['success' => false, 'message' => 'Data kriteria tidak ditemukan.'], 404);
        }

        // Setiap kriteria yang ada wajib punya nilai bobot; kalau tidak, total 100
        // bisa tercapai dengan mengabaikan kriteria tertentu secara diam-diam.
        $idDikirim = array_map('intval', array_keys($request->bobot));
        $idWajib = $semuaKriteria->pluck('id_kriteria')->map(fn ($id) => (int) $id)->all();

        sort($idDikirim);
        sort($idWajib);

        if ($idDikirim !== $idWajib) {
            return response()->json([
                'success' => false,
                'message' => 'Semua kriteria harus disertakan saat mengubah bobot.',
                'kriteria_wajib' => $idWajib,
            ], 422);
        }

        $total = array_sum(array_map('floatval', $request->bobot));

        if (abs($total - 100) > 0.001) {
            return response()->json([
                'success' => false,
                'message' => sprintf(
                    'Total bobot harus tepat 100%%, saat ini %s%%.',
                    rtrim(rtrim(number_format($total, 2, '.', ''), '0'), '.')
                ),
                'total_bobot' => round($total, 2),
            ], 422);
        }

        DB::transaction(function () use ($request) {
            foreach ($request->bobot as $id => $bobot) {
                Kriteria::where('id_kriteria', (int) $id)->update(['bobot' => (float) $bobot]);
            }

            LogController::catatLog(
                auth()->user()->name ?? 'sistem',
                auth()->user()->role ?? 'admin',
                'Update bobot seluruh kriteria: '.json_encode($request->bobot)
            );
        });

        return response()->json([
            'success' => true,
            'message' => 'Bobot kriteria berhasil diperbarui.',
            'data' => Kriteria::orderBy('id_kriteria')->get(),
        ]);
    }

    /**
     * GET /api/admin/kriteria/{id}/subkriteria
     * Ambil semua sub-kriteria untuk kriteria tertentu.
     * (Endpoint baru yang dibutuhkan AdminDashboard)
     */
    public function getSubKriteria($id)
    {
        $kriteria = Kriteria::where('id_kriteria', $id)->first();
        if (! $kriteria) {
            return response()->json(['success' => false, 'message' => 'Kriteria tidak ditemukan'], 404);
        }

        $subKriteria = SubKriteria::where('id_kriteria', $id)
            ->orderBy('nilai', 'asc')
            ->get();

        return response()->json([
            'success' => true,
            'data' => $subKriteria,
            'kriteria' => $kriteria,
        ]);
    }

    /**
     * PUT /api/admin/subkriteria/{id}
     * Update keterangan dan nilai sub-kriteria.
     * (Endpoint baru yang dibutuhkan AdminDashboard)
     */
    public function updateSubKriteria(Request $request, $id)
    {
        $request->validate([
            'keterangan' => 'required|string|max:255',
            'nilai' => 'required|numeric|in:2.5,5,7.5,10',
        ]);

        $sub = SubKriteria::where('id_subkriteria', $id)->first();
        if (! $sub) {
            return response()->json(['success' => false, 'message' => 'Sub-kriteria tidak ditemukan'], 404);
        }

        $sub->update([
            'keterangan' => $request->keterangan,
            'nilai' => $request->nilai,
        ]);

        LogController::catatLog(
            auth()->user()->name ?? 'sistem',
            auth()->user()->role ?? 'admin',
            "Update sub-kriteria #{$id}: '{$request->keterangan}', nilai={$request->nilai}"
        );

        return response()->json([
            'success' => true,
            'message' => 'Sub-kriteria berhasil diperbarui',
            'data' => $sub->fresh(),
        ]);
    }
}
