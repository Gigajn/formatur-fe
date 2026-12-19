# Formatur · Musycab XXI

Angular 21, Node.js 24. Jalankan `npm ci` dan `npm start`. Mode pengembangan memakai API lokal di http://localhost:5000/api/v1. Mode produksi membaca alamat di `src/app/core/environment/environment.ts`. Sesuaikan kebijakan keamanan di vercel.json dan FRONTEND_ORIGIN API jika domain berubah.

## Panduan admin

1. Masuk dengan identitas dan sandi. Gunakan **Ubah sandi** untuk mengganti sandi awal. **Tim admin** hanya tersedia bagi superadmin. Admin biasa hanya mengelola pemilihan buatannya.
2. Pilih **Edit draf → Pengaturan**. Jenis Ketua Umum dimulai dengan 1 pilihan dari 2 calon dan Formatur dengan 12 dari 20. Sesuaikan jumlah calon, pilihan wajib, kursi, tempat dan rentang waktu WIB. Simpan draf.
3. Buka **Calon**. Gunakan templat Excel atau tambah satu per satu. Isi nama, komisariat, visi, misi dan foto dengan persetujuan calon. Kelengkapan profil diperiksa otomatis. Simpan draf setelah perubahan. Berkas Excel memuat kolom teks dan nomor sesuai templat. Kolom calon adalah Nama, Komisariat, Visi dan Misi. Nomor urut dibuat otomatis. Unggah foto setiap calon di formulir.
4. Dari Dashboard pilih **Kelola pemilih**. Isi identitas dan nama. Komisariat pemilih boleh kosong. Pilih **Buat akun pemilih** untuk menyimpan atau unduh templat dan impor Excel (.xlsx, satu lembar, maksimal 2 MB dan 2.000 pemilih, tanpa rumus). Simpan identitas sebagai teks untuk menjaga angka nol di depan. Registrasi langsung tersimpan setelah konfirmasi. Ulangi untuk setiap pemilihan dengan identitas dan nama yang sama.
5. Gunakan **Kode & QR** untuk memberikan akses secara pribadi. Peserta memindai QR lalu memasukkan identitas, atau mengetik identitas dan kode pribadi. Pencabutan pendaftaran mengakhiri sesi pemilih. Ekspor Excel tidak memuat kode.
6. **Buka** mengunci draf. Peserta hanya dapat memilih selama jadwal aktif, mulai inklusif dan selesai eksklusif. Kirim suara satu kali setelah meninjau pilihan. Setelah waktu habis server menolak suara baru. **Tutup** memfinalkan hasil secara permanen.
7. **Monitor & laporan** memperbarui data tiap 15 detik selama tab aktif. **Tampilan presentasi** menyembunyikan daftar pemilih. Gunakan hanya di ruang admin dan pilih **Kembali ke laporan** untuk melihat detail. Gunakan Excel atau cetak ke PDF setelah ditutup. Seri pada batas kursi ditandai untuk keputusan panitia.

## Rilis dan verifikasi

Jalankan `npm run build` dan `npm audit --omit=dev`. Sajikan `dist/noirw/browser` setelah API siap. Uji alur admin dan pemilih di lingkungan terpisah. Jangan gunakan data pemilihan nyata untuk uji coba.

Logo transparan diekspor dari [Figma Logo Bulat](https://www.figma.com/design/ofh5aQoClRCbUR84Kvbm3v/HAFIZ?node-id=1783-517). Ikon tab menggunakan [Tugu IMM](https://www.figma.com/design/ofh5aQoClRCbUR84Kvbm3v/HAFIZ?node-id=486-5) dengan latar transparan. Font Plus Jakarta Sans disajikan secara lokal.
