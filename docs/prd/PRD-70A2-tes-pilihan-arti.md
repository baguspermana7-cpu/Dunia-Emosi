# PRD-70A2: Tes ukuran kosakata dengan pilihan arti

Pemilik, 2026-12-07, melihat layar tes 70A ("Kamu tahu artinya?" dengan tombol "Tahu artinya" dan "Belum tahu"):
"Ini buat apa coba. Lgsung aja opsi jawabannya arti indo atau semacamnya atau lainnya lah. Rancang prdnya".

## 1. Masalah

- Tes ya/tidak meminta pengguna menilai diri sendiri. Pengguna tidak tahu apa yang ditanyakan dan tidak ada yang
  dibuktikan: "tahu" tidak diperiksa.
- Kalimat "Ada kata buatan yang tidak ada artinya" membingungkan.
- Kata buatan hanya diperlukan karena jawaban tidak diperiksa. Dengan pilihan arti, kata buatan tidak diperlukan lagi.

## 2. Rancangan

| # | Bagian | Isi |
|---|---|---|
| T1 | Soal | Kata Inggris besar di atas, pertanyaan "Apa artinya?". Empat pilihan arti bahasa Indonesia, ditambah tombol kelima "Belum tahu". |
| T2 | Pilihan | Satu arti benar (arti bank kata). Tiga pengecoh: arti kata lain dari tingkat yang sama, kelas kata sama bila ada. Pengecoh tidak boleh berbagi kata dengan jawaban (misal "rumah" dan "rumah sakit"), tidak boleh sama satu sama lain, dan tidak boleh sama dengan arti lain dari kata soal. |
| T3 | Urutan | Dari mudah ke sulit: 8 kata per tingkat, tingkat 1 dulu. Di dalam tingkat diacak. |
| T4 | Berhenti cepat | Setelah satu tingkat selesai, bila skor dua tingkat terakhir sama-sama di bawah 0,3, tes berhenti. Tingkat sisanya dihitung 0. |
| T5 | Umpan balik | Tidak ada tanda benar atau salah per soal: tes mengukur, bukan mengajar, dan lebih cepat. Ketukan langsung lanjut ke soal berikutnya. |
| T6 | Skor | Per tingkat: p = max(0, (benar - salah / 3) / 8). Salah dibagi 3 karena menebak di antara 4 pilihan benar 1 dari 4 kali. "Belum tahu" tidak dikurangi. Perkiraan kata dikenal = jumlah p x jumlah kata tingkat itu. Titik mulai = tingkat pertama dengan p < 0,8. |
| T7 | Hasil | Sama seperti 70A: perkiraan, persen per tingkat, dan titik mulai. Kalimat hasil menyebut berapa soal dijawab dan berapa yang benar. |
| T8 | Waktu | 48 soal penuh, sekitar 4 menit. Panel menulis "48 soal pilihan arti, sekitar 4 menit". |

## 3. Hukum

| Hukum | Bukti |
|---|---|
| M1 butir: 8 per tingkat yang dikirim, urut tingkat, tiap butir 4 pilihan berbeda, tepat satu benar, pengecoh tidak berbagi kata dengan jawaban, seed sama memberi butir sama | uji node (`tools/test-prd70-adult.mjs`) |
| M2 skor: benar semua di tingkat 1-3 dan "Belum tahu" sesudahnya memberi 2.000 dan mulai di tingkat 4; menebak acak (1 dari 4 benar) di semua tingkat memberi perkiraan di bawah 500; jawaban salah tidak pernah menaikkan perkiraan | uji node, mutasi tanpa koreksi tebakan harus merah |
| M3 berhenti cepat: "Belum tahu" sejak tingkat 3 menghentikan tes setelah tingkat 4 (32 soal, bukan 48) | uji node + gate browser |
| M4 browser: soal menampilkan kata dan 5 tombol, semuanya >= 48 px, tidak ada geser ke samping di 390x844 dan 844x390; ketukan sungguhan menghasilkan perkiraan 2.000; 0 galat halaman | `tools/qa-prd70-adult.mjs` |
| M5 tidak ada kata buatan dan tidak ada teks "kata buatan" di halaman | gate browser |

## 4. Di luar cakupan

Sesi harian, penjadwal, dan sisa PRD-70 tidak berubah.
