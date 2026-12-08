/* ─── Ikon Material Symbols ─────────────────────────────────────────────────
   Satu komponen untuk seluruh aplikasi. Dipisah dari helper lain supaya
   file ini hanya mengekspor komponen (aturan Fast Refresh).
   ─────────────────────────────────────────────────────────────────────────── */
/** Ikon Material Symbols. */
export default function Ikon({ nama, isi = false, ukuran = 20, warna, className = '' }) {
  return (
    <span
      className={`material-symbols-outlined select-none ${className}`}
      aria-hidden="true"
      style={{
        fontSize: ukuran,
        fontVariationSettings: isi
          ? "'FILL' 1,'wght' 400,'GRAD' 0,'opsz' 24"
          : "'FILL' 0,'wght' 400,'GRAD' 0,'opsz' 24",
        lineHeight: 1,
        color: warna,
      }}
    >
      {nama}
    </span>
  );
}
