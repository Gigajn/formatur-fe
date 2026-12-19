# Formatur

Aplikasi pemilihan Angular 19. Gunakan Node.js 22 dan jalankan `npm ci`, lalu `npm start`. Mode pengembangan memakai API lokal di `http://localhost:5000/api/v1`. Mode produksi menggunakan alamat backend di `src/app/core/environment/environment.ts`. Jangan simpan kredensial Supabase atau JWT di aplikasi web.

## Alur panitia

1. Masuk dengan akun superadmin yang dibuat melalui CLI backend. Tambahkan admin melalui **Tim admin**.
2. Pilih **Buat pemilihan**, lengkapi jadwal lokal, jumlah pilihan dan daftar kandidat. Simpan draf untuk mendapatkan akses ke pendaftaran pemilih.
3. Daftarkan pemilih berdasarkan nomor identitas. Bagikan kode akses secara privat kepada peserta.
4. Periksa kembali daftar kandidat dan pemilih. **Buka** mengunci draf dan memulai pemungutan suara. Jadwal tidak mengubah status secara otomatis.
5. Pilih **Perbarui** untuk memuat rekap terbaru. **Tutup** mengakhiri pemilihan secara permanen.

## Rilis

Jalankan `npm run build`. Sajikan `dist/noirw/browser` dengan fallback SPA ke `index.html`. Rilis setelah API PostgreSQL siap. Verifikasi login kedua peran, pendaftaran, pengiriman satu suara, dan tampilan hasil dari ponsel.

## Identitas visual

Logo [Musycab XXI PC IMM Djazman Al-Kindi Kota Yogyakarta 2026](https://www.mu.or.id/media/images/2026/12/1436b1c76592a893.png?location=2&width=&height=&quality=90&fit=1) disimpan di `public/imm.webp`. Teks menggunakan Plus Jakarta Sans yang disajikan secara lokal. Animasi antarmuka dan grafik mengikuti preferensi pengurangan gerakan di perangkat pengguna.
