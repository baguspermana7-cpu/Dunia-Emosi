# PRD-61: di mana ada suara bicara, tombol mute / unmute selalu terlihat

- **Sumber:** owner 2026-11-28, "jika ada sound tts itu selalu ada visible button utk mute/unmute suara".
- **Status:** tahap 1 selesai (v65.05). Tahap 2 selesai (v65.46), dengan dua batas di bawah.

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

## Tahap 2: halaman game yang berbunyi (efek, musik) punya tombol suara di setiap layar

Diukur 2026-11-28 dengan menjalani layar tiap halaman: bunyi dibuat di layar tanpa tombol suara pada `garasi-tempur`
(7 dari 8 layar), `mojo-swoptops` (2 dari 4), `stinky-dirty`, `selamatkan-kereta`, `ejaan-inggris` (kategori, daftar kata).

- **P1** di setiap layar, 390x844 dan 844x390, ada tombol suara di layar: milik halaman atau salinan mengambang;
  >= 48 px, paling atas, di dalam layar, tidak menutupi kontrol lain.
- **P2** ketuk salinan membalik keadaan suara halaman (tombol asli berubah) dan salinan menunjukkan keadaan yang sama.
- **P3** selama tombol asli terlihat, salinan disembunyikan.

Rancangan: `games/data/page-mute.js`. Salinan tidak menyimpan keadaan: ketuk = klik tombol asli halaman. Tempat: kanan
atas; bila sudut itu sudah dipakai kontrol layar, salinan turun ke bawahnya.

| Tahap | Halaman | Status | Bukti |
|---|---|---|---|
| 2a | `garasi-tempur`, `mojo-swoptops` | selesai v65.07 | `qa-prd61-page-mute` 12/0; merah dulu: 7 dan 2 layar tanpa tombol |
| 2b-1 | `stinky-dirty`, `ejaan-inggris` | selesai v65.09 | `qa-prd61-page-mute` 24/0. Tiga sakelar (narasi, efek, musik) digerakkan satu sakelar induk milik halaman (`__sdSound`, `__ejSound`); pilihan tersimpan tidak ditimpa. Terukur: bunyi yang dimulai setelah satu ketuk 1 (suara nyala) menjadi 0 (dibisukan) di kedua halaman |
| 2b-2 | `selamatkan-kereta` | selesai v65.12 | Banyak jalur bunyi (tag audio, TrainBGM, Web Audio), jadi halaman memuat mesin bisu film (`film-mute.js`, `data-button="off"`) dan tombol melayang (`page-mute.js data-api="DuniaFilmMute"`, `data-avoid` supaya tidak menutup HUD). `qa-prd61-page-mute` P4: menu dan bermain, 2 ukuran; gain 1 → 0 → 1, audio yang sedang main dibisukan |

Batas jujur 2a: layar dibuat aktif oleh gate (bukan lewat alur main), jadi isi dinamis (misalnya kartu saat bertarung)
belum ikut diukur.

## Tahap 2 (v65.46): semua 17 game film di browser, tombol tidak menutupi kontrol game

- **M6** tombol suara tidak berada di atas kontrol game (elemen DOM yang menerima ketukan, dibaca di bingkai game).
- **M7** HP mendatar (tinggi < 480 px): tombol kembali hanya ikon, 52x52. HP tegak: tetap dengan kata "Beranda", tinggi 48 px.
- `FILM_ALL=1 node tools/qa-prd61-film-mute.mjs` menjalankan ke-17 game (bergantian tegak dan mendatar);
  `FILM_SHOTS=<dir>` menyimpan foto tiap game. Tidak di CI (17 browser); CI tetap 3 game + halaman film sendiri.

**Hasil sapuan 17 game (2026-12-05):** 169 lulus, 3 gagal.
- M2, M3, M4 (tombol terlihat, bisu, bertahan setelah reload) lulus di 16 game.
- M6: tidak ada kontrol DOM game di bawah tombol suara, di 17 game.
- **Temuan dari foto, bukan dari gate:** di HP mendatar tombol "Beranda" (114 px) menutupi separuh tombol "i" milik
  game di Rail Muddle dan menyentuh tombol "i" Batwheels Jigsaw. Tingginya juga 44 px. Diperbaiki oleh M7 (merah dulu:
  114x44); foto Rail Muddle sesudahnya dilihat, tombol "i" dan pengeras game bebas.

**Batas jujur tahap 2:**
- `batwheels-pranking-prank` dan `thomas-jigsaw` diulang sendiri-sendiri (`FILM_ONLY=<slug>`): 16 lulus, 0 gagal
  masing-masing. Jadi ke-17 game lulus M2, M3, M4, M6. Yang pertama tidak menjawab hanya saat sapuan 17 browser
  berturut-turut (sebab pastinya tidak dicari). Galat dekode di yang kedua berasal dari `sounds/empty.mp3` milik game
  (443 byte, berkas kosong yang dimuat `src/Preloader.js`); gate mencatatnya sebagai galat yang dikenal untuk game itu.
- Game berbasis kanvas (8 dari 9 yang diuji mendatar): kontrol di dalam kanvas tidak terbaca oleh M6. Foto diambil
  di layar muat atau judul, belum di tengah permainan; 9 game lain hanya difoto tegak.
- Bunyi nyata di pengeras tetap tidak didengar.
