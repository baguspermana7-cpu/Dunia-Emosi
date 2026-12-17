# PRD-91: Gerak kontrol (10 transisi, Dunia-Emosi dan semua sub-game)

Status: dibangun v66.0j (2026-12-18), hasil di bagian 5. Rancangan 2026-12-16. Permintaan pemilik: "Add these 10 high-craft transitions ... spring physics and
cubic-bezier easing, no instant jumps ... responsive, fast (60fps)". Keputusan pemilik: untuk Dunia-Emosi dan sub-game,
vanilla (tanpa Tailwind/Framer Motion: proyek tanpa build step). Larangan "magnet kursor" hanya berlaku di
resistancezero.com, bukan di sini.

## 1. Bentuk teknis
- Modul bersama `games/dunia-kit.js` → `window.DuniaKit` + gaya `games/data/dunia-kit.css` (token dari
  `dunia-material.css`). Tidak ada pustaka baru.
- **Pegas (spring):** satu pemecah per nilai, integrasi semi-implisit dengan dt dijepit (maks 1/30 dtk), kekakuan k dan
  redaman c; rasio redaman 0,7-0,9 (lewat sedikit, tidak memantul berulang: aturan pemilik untuk anak). Satu rAF untuk
  semua pegas aktif; berhenti sendiri saat diam (|v| dan |x-target| < ambang). Sama nilainya di 30 dan 60 fps.
- **Kurva:** perpindahan satu kali memakai `cubic-bezier(.22, 1, .36, 1)` (keluar) dan `cubic-bezier(.55, 0, .75, .3)`
  (masuk), sama dengan token `--gc-ease5`.
- Hanya `transform`, `opacity`, `clip-path` dan variabel CSS yang dibaca transform; tidak pernah width/height/top
  per frame (60 fps di tablet). Gerak dikurangi (`prefers-reduced-motion` / pengaturan aplikasi): nilai akhir langsung,
  tanpa lompatan tata letak, dan status tetap terbaca.
- Setiap kontrol tetap elemen asli (button, input range, role="switch"), target sentuh ≥ 48 px, fokus keyboard
  terlihat, label bahasa Indonesia.

## 2. Sepuluh transisi dan tempat dipakai
| # | Transisi | Perilaku | Dipasang di |
|---|---|---|---|
| 1 | Sakelar squash-and-stretch | kenop memanjang searah gerak (scaleX ≤ 1,35, scaleY ≥ 0,8, volume tetap) lalu mengempis saat tiba, pegas | `index.html .set-switch`, `tk-hub .tkh-tog` |
| 2 | Tahan untuk konfirmasi | isi mengalir 0→100 % selama ditahan (1,2 dtk, linear di waktu, kurva di tampilan); lepas lebih awal → isi surut dengan pegas; selesai → getar ringan + konfirmasi | tindakan yang menghapus (hapus/reset profil, reset progres) |
| 3 | Tombol utama magnetis | dalam radius 1,4× ukuran tombol, tombol condong ke penunjuk (geser ≤ 8 px, miring ≤ 4°), kembali dengan pegas; di layar sentuh condong ke titik jari saat ditekan | tombol Main/Mulai di hub dan layar mulai game |
| 4 | Pil tersegmen, tepi depan dulu | penanda pilihan: tepi depan bergerak dengan pegas kaku, tepi belakang menyusul dengan pegas lunak (penanda meregang lalu menyusut) | tab wilayah Buku Kartu, pilihan mode |
| 5 | Kerangka menjadi kartu | kotak kerangka berkilau; saat gambar siap, kerangka berubah bentuk (FLIP) menjadi kartu dan isinya memudar masuk berurutan | slot Buku Kartu, kartu paket |
| 6 | Tombol menjadi bilah progres | tombol menyempit/melebar menjadi bilah, isi mengikuti progres asli, selesai → tanda centang lalu kembali jadi tombol | simpan offline, unduh paket suara |
| 7 | Menu tumbuh dari titik ketuk | menu terbuka dengan `transform-origin` = titik ketuk, skala 0,6→1 + clip-path lingkaran, tutup kembali ke titik yang sama | menu jeda game (`game-modal.js`), menu pengaturan hub |
| 8 | Ikon cari menjadi kolom | ikon kaca pembesar melebar menjadi kolom input (pegas lebar via scaleX pada latar + clip-path), fokus otomatis, Esc/kosong menutup | Buku Kartu (cari nama atau nomor dari 1.031 kartu: fitur baru) |
| 9 | Jempol slider miring sesuai kecepatan | jempol miring sebanding kecepatan seret (≤ 18°), kembali tegak dengan pegas saat berhenti | slider volume `tk-hub`, `game-modal` |
| 10 | Hati berisi cairan merah | ketuk → cairan merah naik dalam bentuk hati dengan permukaan bergelombang yang beriak (slosh: pegas pada kemiringan permukaan), ketuk lagi → surut | kartu favorit di Buku Kartu (fitur baru: tandai kartu kesayangan) |

## 3. Hukum (gate `tools/qa-prd91-kit.mjs`)
| Hukum | Klaim | Bukti |
|---|---|---|
| M1 tanpa lompatan | untuk tiap transisi, nilai transform yang disampel tiap frame berubah ≥ 4 langkah antara awal dan akhir; tidak ada frame yang melompat > 40 % jarak total | sampel `getComputedStyle` per rAF |
| M2 pegas sungguhan | sakelar, magnet, pil, slider, hati: nilai melewati target sedikit (overshoot 1-12 %) lalu diam ≤ 900 ms | kurva sampel |
| M3 60 fps | selama tiap transisi di 390x844 dengan CPU 4x lambat: frame > 34 ms ≤ 5 %; tidak ada perubahan width/height/top per frame (layout count tetap) | `PerformanceObserver` long-animation-frame + jumlah layout |
| M4 perilaku | tahan < 1,2 dtk tidak menghapus; ≥ 1,2 dtk menghapus; cari "pika" menyaring ke Pikachu; hati tersimpan setelah muat ulang; slider tetap mengubah volume | ketuk/seret sungguhan |
| M5 aksesibel | target ≥ 48 px, fokus terlihat, role/aria benar (switch aria-checked, slider aria-valuenow, tombol tahan punya teks petunjuk) | axe + probe |
| M6 gerak dikurangi | dengan reduced motion: status akhir langsung, 0 animasi berjalan | `document.getAnimations()` |
| M7 dilihat | strip 4 frame tiap transisi di 390x844 dan 1280x800, dilihat sendiri | png |

Merah dulu: M1-M4 dijalankan pada pohon lama (kontrol melompat seketika / fitur belum ada).

## 4. Batas jujur
- Magnet tidak punya arti di tablet tanpa kursor; di sana hanya condong saat ditekan.
- Slider asli tidak bisa memutar jempolnya di semua mesin; dipakai `::-webkit-slider-thumb` / `::-moz-range-thumb`
  dengan variabel CSS. Bila tidak didukung, slider tetap jalan tanpa miring.
- Pegas dengan sedikit overshoot dipilih sesuai permintaan; kata "pegas"/"memantul" tidak muncul di teks layar anak.

## 5. Hasil (v66.0j, 2026-12-18)

`tools/qa-prd91-kit.mjs` 36/0 di pohon baru; di pohon v66.0i merah (kit tidak ada). Di CI.

Bug yang ditemukan saat membuktikan:
- **Baris tab Buku Kartu terjepit 14 px** di kolom flex layar album, jadi kartu album menutupi tab dan tab tidak bisa
  diketuk. Perbaikan `flex: none`. B9 di `qa-prd81b-album.mjs` kini memeriksa setiap tab terlihat utuh dan menerima
  ketukannya sendiri (sebelum perbaikan: 11 dari 11 tertutup).
- **Satu callback pegas yang melempar galat mematikan semua pegas di halaman** (id rAF lama tertinggal). `tick()` kini
  mengosongkan id dulu dan mengisolasi galat per pegas (`DuniaKit._errors()`).
- **Sakelar di panel yang tersembunyi saat halaman dimuat** (Pengaturan hub) tidak dipasang karena ukurannya 0; kini
  dipasang pada sentuhan/tombol/fokus pertama.

Cara ukur yang dibetulkan di gate (bukan di kit): frame diukur dengan GPU mesin (compositing perangkat lunak membuat hub
100 ms per frame di 1280 juga di pohon lama); panel Pengaturan dibuka lewat pembuka aslinya (yang menyamakan sakelar
dengan setelan tersimpan); asal menu jeda diukur di kotak tanpa transform; indikator tab diukur dalam koordinat isi
baris (baris bergulir saat tab diketuk).
