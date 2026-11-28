# PRD-61: di mana ada suara bicara, tombol mute / unmute selalu terlihat

- **Sumber:** owner 2026-11-28, "jika ada sound tts itu selalu ada visible button utk mute/unmute suara".
- **Status:** tahap 1 selesai (v65.05). Tahap 2 belum dikerjakan.

## Keadaan sebelum (diukur 2026-11-28, 48 halaman: 31 `games/*.html` + 17 film)
- Suara mesin (TTS) mati di seluruh aplikasi sejak PRD-55 (`SPEECH_OFF` di `games/data/speak.js`); `speechSynthesis.speak`
  terpanggil 0 kali di 48 halaman. Jadi suara bicara yang masih ada adalah rekaman.
- Hub (`index.html`): tombol speaker di setiap header game (PRD-55, gate `qa-prd55-mute`).
- **Film (17 game, `film-play.html`): ada voice-over rekaman, musik dan efek, tanpa tombol suara sama sekali, dan game
  tidak mengikuti pengaturan suara.** Ini celah terbesar.
- Ejaan Inggris: klip huruf dan kata hanya di layar main, tombol suara ada di bilah atas layar itu.

## Hukum
- **M1** setiap `games/film/<slug>/index.html` memuat `../film-mute.js` sebagai skrip pertama; manifest film bersama
  (pasang offline) memuatnya.
- **M2** `film-play.html` menampilkan `#snd` (>= 48 px, di layar, paling atas, tidak menimpa `#back`) di 390x844 dan
  844x390: saat memuat, saat main, dan setelah peredupan idle.
- **M3** satu ketuk menulis pengaturan suara yang sama dengan hub (`dunia-emosi-sound`), tombol berubah
  (`aria-pressed`), dan di dalam game semua jalur Web Audio ke pengeras bernilai 0 serta `<audio>` yang main dibisukan;
  ketuk kedua mengembalikan keduanya.
- **M4** pengaturan bertahan setelah reload: game yang dibisukan mulai dalam keadaan bisu.
- **M5** halaman film yang dibuka sendiri (tanpa pembungkus) menampilkan tombolnya sendiri dan berfungsi.
- **Aturan ke depan:** bila suara mesin dihidupkan lagi (`SPEECH_OFF = false`), halaman yang memakai `DuniaSpeak` wajib
  punya tombol suara yang terlihat di setiap keadaan sebelum rilis; gate untuk itu ditulis bersama perubahan tersebut.

## Rancangan
- `games/film/film-mute.js`: tidak mengubah kode game. Setiap sambungan ke `AudioDestinationNode` dilewatkan satu gain
  per `AudioContext`; setiap `<audio>` / `<video>` yang main dibisukan selama pengaturan mati (hanya yang dibisukan berkas
  ini yang dibunyikan lagi).
- `film-play.html`: tombol `#snd` kanan atas, bentuk sama dengan `#back`, ikon SVG.

## Bukti (v65.05)
- `qa-prd61-film-mute`: 31/0. Merah di keadaan lama: tanpa tombol, gain induk tidak ada.
- 3 game diuji di browser (`thomas-track-repair`, `thomas-lift-load-haul`, `batwheels-breakdown`); 17 diuji statis (M1).

## Batas jujur
- 14 game film lain hanya diuji statis. Mekanismenya sama, tetapi belum dijalankan satu per satu.
- Belum diperiksa per game apakah tombol kanan atas menutupi kontrol milik game di sudut itu.
- Bunyi nyata di pengeras tidak didengar; yang diukur nilai gain dan `muted`.

## Tahap 2 (belum dikerjakan)
Halaman berdiri sendiri yang punya bunyi (efek atau musik, bukan suara bicara) dan pada audit awal tidak menunjukkan
tombol suara di salah satu keadaan: `garasi-tempur`, `mojo-swoptops` (layar awal), `stinky-dirty`, `kuis-matematika`,
`lokomotif-pemberani`, `selamatkan-kereta`, `ejaan-inggris` (layar kategori: musik). Audit itu kasar (satu ketuk per
halaman); tiap halaman perlu dibuktikan ulang sebelum diubah.
