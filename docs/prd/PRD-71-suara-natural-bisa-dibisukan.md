# PRD-71: Suara natural dan jelas, bisa diputar dan dibisukan

Pemilik, 2026-12-06 (membatalkan "tidak ada TTS" yang dikatakan pagi harinya): "Saya berubah pikiran iya ada TTS,
lanjutkan. Pastikan suara itu bisa di trigger atau mute. Rancang prdnya. Generate dan pastikan natural dan jelas."
Keberatan sebelumnya: "lambat dan jelek". Lalu: "Nggak usah TTS indo. Yg butuh tts itu english aja" (2026-12-06).

## 1. Penyebab "lambat dan jelek" (dibaca dari kode dan mesin)

- Lambat: suara dibuat saat halaman berjalan (suara peramban `speechSynthesis`) atau diunduh per kata tanpa cache.
- Jelek: suara Indonesia dari MMS-TTS (`facebook/mms-tts-ind`), mesin riset dengan intonasi datar. Suara peramban
  berbeda di tiap perangkat, dan banyak tablet Android tidak punya suara Indonesia yang baik.

## 2. Keputusan

1. Tidak ada suara yang dibuat di perangkat. Semua suara dibuat lebih dulu di mesin rumah, diperiksa, lalu dikirim
   sebagai berkas. Suara peramban (`speechSynthesis`) dimatikan permanen.
2. Hanya bahasa Inggris yang bersuara. Tidak ada suara Indonesia; teks Indonesia tetap tulisan saja.
   Mesin: kokoro (`~/.venvs/kokoro`, lokal, tanpa layanan daring), suara `af_heart` (nilai tertinggi di daftar
   suara kokoro). Pemilik boleh menggantinya; satu suara untuk semua klip supaya konsisten.
3. Kejelasan diukur dengan mesin: setiap klip ditranskripsi ulang dengan faster-whisper `small` dan harus cocok
   dengan teksnya (§5 S2). Klip yang gagal dibuat ulang dengan suara kedua atau ditandai tanpa suara.

Pipeline yang dipakai ulang: `tools/english_tts.py` dan `tools/spelling_tts.py` (kokoro, kalimat pembawa, uji balik
Whisper, `assets/english/audio/verified.json`). Hari ini ada 595 klip kata yang lolos. Pembuatan untuk kalimat dan bank
kata menambah daftar masukan, bukan mesin baru.

## 3. Kendali suara (bisa diputar, bisa dibisukan)

| # | Kendali | Perilaku |
|---|---|---|
| K1 | Tombol speaker di bilah atas, di semua halaman yang bersuara | Bisukan atau nyalakan semua suara. Pilihan disimpan per anggota keluarga dan berlaku di semua game. Ikon dan label berubah ("Suara: nyala" / "Suara: mati"). |
| K2 | Tombol putar di tiap kata, kalimat, dan soal | Memutar klip itu sekali. Bila suara sedang dibisukan, satu ketukan pada tombol putar tetap memutar klip itu saja, karena itu permintaan langsung. |
| K3 | Putar otomatis (setelan) | Nyala atau mati per anggota keluarga. Bawaan: nyala untuk anak kecil, mati untuk dewasa. |
| K4 | Satu suara pada satu waktu | Klip baru menghentikan klip yang sedang berjalan. Pindah halaman atau tab tersembunyi menghentikan suara. |
| K5 | Volume dan kecepatan | Kecepatan 0,8x dan 1x untuk latihan dengar dewasa, memakai `playbackRate` dengan pitch tetap. |
| K6 | Hormati perangkat | Tidak ada suara sebelum ketukan pertama, sesuai aturan putar otomatis peramban. Senyap bila klip tidak ada, tanpa galat, tanpa permintaan 404. |

Satu modul bersama `games/data/dunia-voice.js` (`window.DuniaVoice`) dipakai semua game:

- `play(id)`, `stop()`, `muted()`, `setMuted(b)`, `autoplay()`, `has(id)`, `preload(ids)`.
- Tidak ada game yang memutar `<audio>` sendiri untuk ucapan.

## 4. Contoh dengar

`docs/voice/compare.html` memuat 10 kata dan 5 kalimat dari game dalam suara terpilih, untuk didengar pemilik
sebelum pembuatan massal. Pembuatan massal tetap berjalan; mengganti suara berarti menjalankan ulang skrip.

## 5. Hukum

| Hukum | Bukti |
|---|---|
| S1 suara dibuat lebih dulu: 0 pemanggilan `speechSynthesis` di semua halaman | grep + gate browser yang memasang pengintai pada `speechSynthesis.speak` |
| S2 jelas: transkrip whisper `small` dari setiap klip cocok dengan teksnya. Untuk kata, kata yang sama. Untuk kalimat, tingkat salah kata <= 10 %. | skrip `tools/voice/check.py`, laporan per klip, jumlah gagal = 0 di yang dikirim |
| S3 natural: diam di awal dan akhir <= 150 ms, puncak tidak terpotong, kekerasan suara rata -16 LUFS ± 1,5 | ffmpeg `silencedetect`, `ebur128` per klip |
| S4 bisu bekerja: setelah bisu, 0 klip diputar oleh game saat bermain 60 detik; tombol putar di kata tetap memutar klip itu | gate browser dengan pengintai `HTMLMediaElement.play` |
| S5 bisu tersimpan per anggota keluarga, bertahan setelah dimuat ulang dan luring | gate browser |
| S6 satu suara pada satu waktu; tab tersembunyi = senyap | gate browser |
| S7 0 permintaan audio 404 di semua halaman bersuara | gate browser |
| S8 ukuran: klip Opus mono 24 kbps; satu kata <= 12 kB, satu kalimat <= 40 kB; dimuat per tingkat, tidak semuanya di paket luring | uji node atas berkas |

## 6. Cakupan dan urutan

1. 71A: modul `DuniaVoice`, kendali K1-K6, dan migrasi pemutar yang ada (English, Ejaan, Kosakata, Rangkai, SIM).
   Klip lama dipakai sementara.
2. 71B: pembuatan ulang semua klip Inggris yang ada dengan suara terpilih, lolos S2 dan S3. Klip Indonesia lama
   tidak lagi diputar.
3. 71C: suara untuk bank kata (PRD-66B) per tahap: kata dan contoh kalimat. Tahap 3.000 kata kira-kira 6.000 klip,
   atau sekitar 120 MB untuk dimuat per tingkat.
4. 71D: soal SIM mode "Inggris saja" dibacakan, dan latihan dengar dewasa (PRD-70) dibuka.

## 7. Batas

- Whisper bisa salah dengar pada kata sangat pendek ("a", "I"). Kata satu atau dua huruf diperiksa dengan kalimat
  contohnya, bukan sendirian.
