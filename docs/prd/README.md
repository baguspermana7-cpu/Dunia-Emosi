# PRD — semua perbaikan tersisa (Dunia Emosi)

Disetujui owner 2026-11-14. Satu berkas per ide; status diperbarui di tabel ini tiap rilis.

## Konteks
`docs/PRODUCT-ASSESSMENT-2026-11-10.md` punya 32 ide. Sudah live: #1, #2, #3, #4, #5, #8, #9, #12, #16 A+B, #30.
#17 sebagian (napas setelah 3 salah, `games/data/breathe.js:176`).
Owner minta PRD untuk SEMUA sisanya, supaya tiap ide dikerjakan sampai tuntas — bukan setengah jalan.

**Yang dihasilkan setelah plan disetujui:**
1. Folder `docs/prd/`: satu berkas per ide (lihat Indeks) + `docs/prd/README.md` (indeks, urutan, status).
   Isi tiap berkas = PRD di bawah, ditulis lengkap.
2. Pengerjaan gelombang demi gelombang dengan aturan "selesai" di bawah.

**Keadaan kode yang dicek (2026-11-14):**
- Bus hanya dipancarkan oleh 3 tempat: `games/kuis-matematika.html`, `games/ayo-berhitung.html`, `games/tk-quiz.js`.
- `TKQuiz.mastery` (`games/tk-quiz.js:64`) adalah satu-satunya model penguasaan.
- `LearningLog` (`games/data/learning-log.js`) menyimpan ringkasan harian + 100 jawaban terakhir per avatar.
- Getar sudah ada di `game.js:2153`; setelannya global (`dunia-emosi-vibrate`, `game.js:2176`).
- Audit yang sudah ada:
  - `tools/touch-target-audit.mjs` dan `tools/audit-no-emoji.mjs` (lokal, hardcode port, belum masuk runner — sejak v64.45–46 masuk runner lewat `qa-no-emoji` dan `qa-game-a11y`);
  - `tools/qa-index-contrast.mjs` (index saja);
  - gate offline per game (`qa-tk-offline`, `qa-gt-offline`, `qa-sd-offline`, `qa-g27-offline`, `qa-app-offline`).
- `adb devices` kosong: tablet belum tersambung.

## Aturan "selesai" (berlaku untuk tiap PRD)
1. **Laws dulu.** Tulis 2–6 klaim yang bisa diukur. Gate harus **merah di kode lama** (atau pada mutasi sengaja), baru hijau di kode baru.
2. **Gate disambungkan.**
   - Gate jalan di `tools/run-gates.mjs` (membaca env URL, `// run-gates: timeout N` bila >600 s).
   - Gate cepat (<60 s, tanpa GPU) juga masuk `tools/ci-verify.sh`.
3. **Mata, bukan hanya angka.** Setiap perubahan visual dapat screenshot di 390×844, 844×390 dan 800×1280, dan saya lihat sendiri.
4. **Regresi.** Gate milik game yang disentuh lulus lewat runner; `bash tools/ci-verify.sh` lulus.
5. **Ship.**
   - token bump (`node tools/normalize-cache-tokens.mjs --token vXX.YY-...`);
   - push `HEAD:main`;
   - cek live github.io + Vercel;
   - bila sprite/asset Dunia berubah, bump token game1 juga.
6. **Catatan.** Baris ide di dokumen asesmen (Deliverable 5) diperbarui dengan angka merah→hijau. Status PRD di `docs/prd/README.md` → `live vXX`.
7. **Satu PRD = satu rilis.** PRD berikutnya tidak dimulai sebelum yang sekarang live. Kalau satu law tidak bisa dibuktikan, dilaporkan PERTAMA, bukan dibulatkan jadi "selesai".

**Batasan owner yang berlaku di semua PRD:**
- tanpa emoji;
- tanpa outline putih;
- perempuan/anak perempuan hanya berhijab;
- pakai ulang engine yang ada;
- satu browser headless (flock + timeout);
- owner tidak menguji — saya yang menguji.

**Fitur baru untuk anak** ditandai **[ANAK]** di bawah. Menyetujui plan ini = "ya" eksplisit untuk semua item [ANAK] yang tidak dicoret owner. Setiap hal baru yang muncul di peta/menu tetap saya sebutkan namanya ke owner sebelum ship.

---

## Indeks
| PRD | Judul | Gelombang | Status |
|---|---|---|---|
| [PRD-19a](PRD-19a-verifikasi-pita-usia.md) | Verifikasi pita usia | Gelombang 0 | live v64.43 |
| [PRD-24](PRD-24-penghangatan-cache-timmy-yang.md) | Penghangatan cache Timmy yang sopan | Gelombang 0 | live v64.44 |
| [PRD-32](PRD-32-getar-halus.md) | Getar halus | Gelombang 0 | live v64.43 |
| [PRD-26](PRD-26-potong-padding-sprite.md) | Potong padding sprite | Gelombang 0 | live v64.47 (4 pack) |
| [PRD-15](PRD-15-gate-instruksi-tanpa-pendamping.md) | Gate instruksi tanpa pendamping | Gelombang 0 | selesai (CI, tanpa rilis aset) |
| [PRD-27](PRD-27-gate-aturan-konten-lintas.md) | Gate aturan konten lintas game | Gelombang 0 | live v64.45 (outline 1048 → 142) |
| [PRD-28](PRD-28-kontras-target-sentuh-semua.md) | Kontras + target sentuh semua game | Gelombang 0 | live v64.46 |
| [PRD-25](PRD-25-validator-keterselesaian-level-di.md) | Validator keterselesaian level di CI | Gelombang 0 | live v64.43 |
| [PRD-08b](PRD-08b-bus-di-semua-game.md) | Bus di semua game soal | Gelombang 1 | live v64.44 |
| [PRD-10](PRD-10-model-penguasaan-lintas-game.md) | Model penguasaan lintas game **[ANAK — mengubah tingkat soal]** | Gelombang 1 | live v64.44; generator v64.48 |
| [PRD-19b](PRD-19b-usia-menyetel-tingkat-awal.md) | Usia menyetel tingkat awal | Gelombang 1 | live v64.44 |
| [PRD-11](PRD-11-antrean-pengulangan-lintas-game.md) | Antrean pengulangan lintas game **[ANAK]** | Gelombang 1 | live v64.49 |
| [PRD-13](PRD-13-petunjuk-sesuai-jenis-kesalahan.md) | Petunjuk sesuai jenis kesalahan **[ANAK]** | Gelombang 1 | live v64.50 (matematika) |
| [PRD-20](PRD-20-kartu-main-berikutnya-di.md) | Kartu "main berikutnya" di hub **[ANAK — hal baru di menu]** | Gelombang 1 | live v64.80 |
| [PRD-17b](PRD-17b-momen-tenang-versi-lebih.md) | Momen tenang → versi lebih mudah **[ANAK]** | Gelombang 1 | live v64.48 |
| [PRD-18](PRD-18-setelan-profil-dipakai-semua.md) | Setelan profil dipakai semua game | Gelombang 2 | live v64.51 |
| [PRD-14](PRD-14-cakupan-narasi-suara.md) | Cakupan narasi suara **[ANAK — suara baru]** | Gelombang 2 | dibatalkan (owner 2026-11-22: tanpa suara bicara, PRD-55) |
| [PRD-21](PRD-21-ritme-sesi.md) | Ritme sesi **[ANAK]** | Gelombang 2 | live v64.86 |
| [PRD-23](PRD-23-indikator-siap-luring-per.md) | Indikator siap luring per game | Gelombang 2 | live v64.88 |
| [PRD-22](PRD-22-satu-buku-koleksi-lintas.md) | Satu buku koleksi lintas game **[ANAK — hal baru di menu]** | Gelombang 2 | live v64.85 |
| [PRD-16C](PRD-16C-namai-perasaan-dalam-cerita.md) | Namai perasaan dalam cerita **[ANAK — mekanik emosi baru]** | Gelombang 2 | live v64.87 |
| [PRD-07](PRD-07-telemetri-lokal-kesehatan-perangkat.md) | Telemetri lokal + "Kesehatan perangkat" | Gelombang 3 | live v64.89 |
| [PRD-06](PRD-06-jalur-uji-perangkat-asli.md) | Jalur uji perangkat asli — **TERBLOKIR: owner menyalakan USB debugging + colok tablet** | Gelombang 3 | terblokir |
| [PRD-29](PRD-29-shell-game-bersama-adopsi.md) | Shell game bersama (adopsi bertahap) | Gelombang 3 | ditutup 2026-11-21 (K3) |
| [PRD-31](PRD-31-lampu-dipanggang-pilot.md) | Lampu dipanggang (pilot) | Gelombang 3 | ditutup 2026-11-21 (K3) |
| [PRD-33](PRD-33-gate-anggaran-performa.md) | Gate anggaran performa per halaman | Gelombang 4A | live (tools) 2026-11-18 |
| [PRD-34](PRD-34-diet-unduhan.md) | Diet unduhan: gambar malas, audio saat perlu | Gelombang 4A | live v64.62 |
| [PRD-35](PRD-35-dom-ringan-saat-main.md) | DOM ringan dan frame stabil saat main | Gelombang 4A | live v64.64 |
| [PRD-36](PRD-36-tepi-putih-ikon-balapan.md) | Hapus tepi putih ikon rintangan Balapan Kereta | Gelombang 4B | live v64.60 |
| [PRD-37](PRD-37-juice-bersama.md) | Juice bersama: hit-stop, combo, perayaan | Gelombang 4B | live v64.67 (CI v64.66 gagal di flake a11y) |
| [PRD-38](PRD-38-kedalaman-animasi-tokoh.md) | Kedalaman latar dan tokoh beranimasi (Birds, Bawah Laut) | Gelombang 4B | live v64.68 |
| [PRD-39](PRD-39-bank-soal-game-tipis.md) | Bank soal besar untuk game tipis [ANAK] | Gelombang 4C | live v64.65 |
| [PRD-08c](PRD-08c-bus-di-game-arkade.md) | Bus jawaban di game arkade dan kereta | Gelombang 4C | live v64.67 |
| [PRD-40](PRD-40-bos-tiap-sepuluh-level.md) | Bos tiap 10 level (Birds, G23, Bawah Laut) [ANAK] | Gelombang 4C | live v64.69 |
| [PRD-41](PRD-41-power-up-cuaca-ducky.md) | Power-up dan cuaca untuk Ducky Volley [ANAK] | Gelombang 4C | live v64.70 |
| [PRD-42](PRD-42-ronde-dengar-huruf.md) | Ronde "dengar" untuk game huruf + bank G11 besar [ANAK] | Gelombang 4C | live v64.71 |
| [PRD-43](PRD-43-gym-huruf-dari-kamus-ejaan.md) | Gym Huruf dari kamus ejaan | Gelombang 4C | ditutup: G13c tak terjangkau (owner) |
| [PRD-44](PRD-44-g10-cuaca-dan-tipe.md) | G10: cuaca nyata dan keunggulan tipe [ANAK] | Gelombang 4C | live v64.72 |
| [PRD-45](PRD-45-mobil-bantuan-dan-streak.md) | Mobil: bantuan, streak lambat, kata lebih banyak [ANAK] | Gelombang 4C | live v64.73 |
| [PRD-46](PRD-46-vfx-sakuga-tombol.md) | VFX sakuga di tombol semua game (permintaan owner) | Gelombang 4B | live v64.63 |
| [PRD-47](PRD-47-bug-bash.md) | Bug bash: Ducky, toast, MEM-06, gate GT, kode mati G13c | Gelombang 5 | live v64.74 (B4 terbukti 2026-11-25) |
| [PRD-48](PRD-48-bus-tujuh-game-buta.md) | Bus jawaban di 7 game yang belum melapor | Gelombang 5 | live v64.75 |
| [PRD-49](PRD-49-event-level-dan-gerbang-orang-tua.md) | Event level/hadiah di bus + gerbang orang tua | Gelombang 5 | live v64.76 |
| [PRD-53](PRD-53-cek-kemampuan.md) | Cek Kemampuan: 6 pulau otak, Perkiraan IQ, Papan Juara Otak [ANAK] | Gelombang 5 | live v64.77 (papan online R3 belum) |
| [PRD-54](PRD-54-cek-hidup-dan-akurat.md) | Cek Kemampuan v3: Perkiraan IQ lebih akurat (Q) + motion/shader (M) [ANAK] | Gelombang 5 | live: Q v64.78, M v64.79 |
| [PRD-50](PRD-50-g7-tebak-gambar.md) | G7 Tebak Gambar: sprite, pengecoh satu grup, ronde dengar [ANAK] | Gelombang 5 | live v64.81 |
| [PRD-51](PRD-51-g4-hitung-binatang.md) | G4 Hitung Binatang: sprite, 3 ragam ronde, petunjuk hitung [ANAK] | Gelombang 5 | live v64.82 |
| [PRD-55](PRD-55-tanpa-tts-tombol-bisu.md) | Tanpa suara bicara (TTS) + tombol bisu di layar game [ANAK] | Gelombang 5 | live v64.83 |
| [PRD-52](PRD-52-g9-jejak-huruf.md) | G9 Jejak Huruf: bunyi goresan, kata bergambar, urutan goresan [ANAK] | Gelombang 5 | live v64.84 |
| [PRD-56](PRD-56-cek-mode-cepat.md) | Cek Kemampuan: mode Normal / Cepat, ganti pemain di dalam game, soal aneh dibetulkan [ANAK] | owner 2026-11-22 | live v64.90 |
| [PRD-57](PRD-57-sisa-catatan-bug-bash.md) | Sisa catatan bug bash: G3/G7 layar miring tanpa gulir, toast pencapaian terbaca | owner 2026-11-25 | live v64.92 |
| [PRD-58](PRD-58-kembangkan-dan-sempurnakan.md) | Kembangkan dan sempurnakan: level sulit tercapai, rasa main, kurikulum kelas 1, dasbor, isi, mesin (58A-58F) [ANAK] | owner 2026-11-26 | rancangan; 58A dikerjakan |
| [PRD-59](PRD-59-orang-tua-abudhabi.md) | Relocation to UAE: Kelengkapan Dokumen (59A) + Persiapan SIM (59B) [ORANG TUA] | owner 2026-11-28 | dikerjakan |
| [PRD-59C](PRD-59C-visa-keluarga.md) | Visa keluarga istri + anak, per orang, sponsor di UAE [ORANG TUA] | owner 2026-11-28 | dikerjakan: per orang, timeline, tooltip (lihat Hasil di PRD) |
| [PRD-59D](PRD-59D-koper.md) | Kelengkapan relokasi: isi koper per orang [ORANG TUA] | owner 2026-11-28 | tahap 1 live: `koper-uae.html`, 56 barang |
| [PRD-61](PRD-61-tombol-suara-selalu-terlihat.md) | Di mana ada suara bicara, tombol mute / unmute selalu terlihat (film: 17 game) | owner 2026-11-28 | tahap 1 selesai v65.05 |
| [PRD-62](PRD-62-bengkel-balok.md) | Bengkel Balok: sandbox susun balok angka di sebelah Stinky & Dirty (mekanik dari video acuan, isi buatan sendiri) | owner 2026-11-29 | live sejak 2026-11-29; lanjut di PRD-82 sampai PRD-88 |
| [PRD-60](PRD-60-english-adventure.md) | English Adventure: korpus 10.000+ kalimat percakapan sehari-hari, 30 level x 3 mode (kecil, SD, dewasa), pengulangan berjarak, mudah/sedang/sulit (60A-60E) [ANAK] [DEWASA] | owner 2026-11-28 | 60A selesai (mesin + korpus); 60B dikerjakan |
| [PRD-63](PRD-63-sisa-tugas-game.md) | Sisa tugas semua game dalam satu daftar: butir PRD-58 yang belum terbukti selesai, status diukur dari kode, enam gelombang (63A-63F) | owner 2026-12-05 | 63A-63F dikerjakan (B5 bos v66.0d, 63F G18 v66.0e, segi lima + CI 6 pecahan menurut waktu v66.0g, kaget v66.0h, E6 hijau); sisa: gambar baru untuk audit G-02 dst. |
| [PRD-81](PRD-81-gym-duel-kartu.md) | Gym punya dua mode: Pertarungan Pokémon (tetap) dan Duel Kartu (mesin Garasi Tempur + medan gym, kartu andalan, kombo, paket kartu, 2 pemain) | owner 2026-12-12 | 81a dikerjakan, 19 hukum hijau; 81b (Buku Kartu 1.031 kartu, Paket Kartu, Tim Buatanku) v66.0i, B1-B7 hijau; 81c Turnamen 4 anak di satu perangkat v66.5, C1-C4 dan T1-T7 hijau (dua perangkat tidak dibangun: butuh server) |
| [PRD-82](PRD-82-bengkel-wajah-dan-rasa.md) | Bengkel Balok: tombol wajah, 24 wajah siap pakai + racik bagian, ubah ukuran wajah (cubit/tombol), perbaikan rasa main | owner 2026-12-12 | dikerjakan, 19 hukum hijau |
| [PRD-83](PRD-83-legenda-mengamuk.md) | Legenda Mengamuk: babak bonus 20 detik setelah setiap Duel Kartu, 25 legenda beranimasi dari aset pemilik (3x Pokémon pemain), proyektil, reruntuhan, efek khas per legenda, Kristal Legenda | owner 2026-12-12 | dikerjakan, 28 hukum hijau + L1/L6 di qa-prd81 |
| [PRD-84](PRD-84-bengkel-poles.md) | Bengkel Balok dipoles: seret wajah dari lembar ke balok, pengumuman pembaca layar, lencana wajah pertama, urungkan dan lencana terasa, tata letak tanpa pot terpotong | owner 2026-12-12 | dikerjakan |
| [PRD-85](PRD-85-bengkel-selesai.md) | Bengkel Balok selesai: pindah seluruh menara, balik wajah kiri-kanan, panah papan ketik di tab lembar wajah | sisa "nanti" PRD-84 | dikerjakan |
| [PRD-86](PRD-86-bengkel-jatuh.md) | Bengkel Balok jatuh: tombol "Jatuhkan" menjatuhkan balok yang melayang ke lantai atau ke balok di bawahnya, wajah ikut, satu langkah urungkan | butir "roboh" PRD-85 | dikerjakan |
| [PRD-87](PRD-87-duel-kartu-material.md) | Duel Kartu dipoles material: meja batu pahat, bingkai logam per tingkat (perunggu, perak, emas, Mega, Gigantamax, bantuan), lencana angka perisai/lambang/permata, tombol berbevel dengan keadaan tertekan, warna tipe tanpa violet, anggaran performa; tata letak tetap | owner 2026-12-13 | 87a v65.99o, 87b v65.99p, HUD tegak v65.99q, 87c v65.99r, 87d v65.99s, 87e v65.99t, 87f v65.99u; semua fase selesai (qa-prd87 118/0) |
| [PRD-88](PRD-88-bengkel-material.md) | Bengkel Balok dipoles material dan dibuat lebih jelas: meja kayu berserat, rel alat berbingkai berkelompok, kertas di bingkai kayu, pot cat berglasir tanpa ungu dan hijau neon, tombol berbevel dengan tekan 3 px, token di `games/data/dunia-material.css` bersama PRD-87; panduan pertama, petunjuk alat, bunyi tiap ketukan, lembar Karya bergambar, unduh utuh, Jatuhkan per jarak dengan pampat, performa diam (711 -> <= 350 ms/dtk di CPU 4x); tata letak tetap | owner 2026-12-13 | rancangan, 26 hukum, 7 fase (88a-88g) ; 88a fondasi token v65.99w, 88b performa v65.99x, 88c bingkai v65.99y, 88d baki v65.99z, 88e dialog dan karya v66.0, 88f panduan dan bunyi v66.0b, 88g jatuh v66.0c |
| [PRD-89](PRD-89-tanda-jawaban.md) | Tanda jawaban sama di semua game: benar hijau pekat, salah merah pekat, menang atas warna pilihan, soal warna, dan chip tipe; gate `qa-answer-marks` | owner 2026-12-14 |
| [PRD-90](PRD-90-air-terjun-hidup.md) | Permukaan mengalir hidup: kit shader `DuniaFlow` 12 teknik (panning noise, UV distortion, curvature mask, edge falloff, opacity, vertex displacement, depth gradient, flow map, partikel, kabut, pelangi) + audit semua game | owner 2026-12-16/18 | fase 1 dibangun v66.0j (Duel Kartu gym air); fase 3 lava gym api v66.2, Garasi Tempur Gunung Api v66.3; fase 4 caustics Bawah Laut v66.4, Garasi Tempur Bawah Laut v66.6; fase 5 `sea` laut beranda Timmy Kapal v66.6 (pantai/sungai tidak terlihat di game mana pun); Kanyon Lava v66.7; fase 5b layar main Timmy Kapal (laguna, laut dermaga, teluk, kaustik) v66.8 |
| [PRD-91](PRD-91-gerak-kontrol.md) | Gerak kontrol: 10 transisi (sakelar squash, tahan-konfirmasi, tombol magnet, pil tepi-depan, kerangka jadi kartu, tombol jadi progres, menu dari titik ketuk, cari melebar, slider miring, hati cairan) `DuniaKit` | owner 2026-12-16 | dibangun v66.0j |
| [PRD-92](PRD-92-kartu-taktik.md) | Kartu Taktik Duel Kartu: Batu Evolusi, kondisi dua slot (lumpuh, segel bayar 2 LP, tidur + soal bangun, racun, terbakar, basah), Cermin, Jaring, Panggil, kartu miring, Dek Taktik 10 kartu 20 poin dengan 4 dek siap pakai dan meta segitiga | owner 2026-12-18 | dibangun v66.1; Jurus Pamungkas v66.2 |
| [PRD-94](PRD-94-serangan-sinematik.md) | Duel Kartu serangan sinematik: 18 gerak khas per tipe, K.O. dengan letterbox, kilat, garis kecepatan dan pecahan 3D; proyektil 3D dari Sculta (daun, batu, es, baja, bintang, permata, tetes air, sarung tinju); sprite VFX DB tetap, rona ungu diganti | owner 2026-12-19 | dibangun v66.10 |
| [PRD-93](PRD-93-bengkel-wajah-gambar.md) | Bengkel Balok wajah gambar dari lembar pemilik: versi B (124) dan C (138) di samping 72 wajah gambar-vektor (versi A), saring per versi dan per 25 nomor, wajah hidup (kedip, lirik, bicara), nomor hanya di pemilih | owner 2026-12-19 | dibangun v66.8; fase 2 (tertawa saat menempel, Terakhir dipakai, Acak) v66.10 |
| [PRD-95](PRD-95-mojo-lebih-seru.md) | Mojo kejar-kejaran lebih seru: lencana Beruntun (hadiah tiap 5 bintang), nyaris berantai, kata besar, dorongan kamera, jejak turbo per kendaraan, finis pelan; gerak dikurangi tanpa zoom/guncang | owner 2026-12-19 | dibangun v66.11 |
| [PRD-99](PRD-99-duel-kartu-tingkat-lawan.md) | Duel Kartu tingkat lawan Mudah / Sedang / Sulit (pemilih per anak, Sedang serakah satu langkah, Sulit dua langkah di pandangan publik tanpa mengintip), serangan lawan selalu punya projectile (meleset lewat samping), hadiah menang gym 6 kartu, LP 0 karena racun mengakhiri duel. Gate: `tools/qa-prd99-duel-tingkat.mjs` |
| [PRD-104](PRD-104-bengkel-karakter-hidup.md) | Bengkel Balok karakter diam terlihat hidup: goyang kecil berporos di kaki untuk semua tinggi, napas, fidget; gerak dikurangi tetap bergerak lembut (diukur: samping 0 px di v66.28) |
| [PRD-105](PRD-105-efek-serangan-gerak-lembut.md) | Efek serangan tetap tampil saat perangkat minta gerak dikurangi: kebijakan penuh/lembut bersama, proyektil lembut di Duel, Legenda, klasik; setelan orang tua; Mega Greninja tegak (v66.29) |
| [PRD-106](PRD-106-relokasi-sim-sekolah-hunian.md) | Relokasi UAE: tiga sub-aplikasi. Jalan SIM (Golden Chance, 10 langkah, dokumen, YDA vs EDC dengan kontak dan paket, total biaya), Sekolah Anak (5 sekolah berdampingan, biaya per kelas, rating ADEK, jarak, kontak admisi, lembar detail dengan daftar periksa), Tempat Tinggal (8 daerah, keluarga 2 kamar atau sendiri studio/1 kamar berperabot, anggaran AED 70-100 rb, rencana gabungan: hanya pasangan daerah-sekolah <= 20 menit, total tahunan dan awal dalam AED dan IDR) (v66.30) |
| [PRD-107](PRD-107-latihan-tes-jalan.md) | Latihan tes jalan Abu Dhabi di halaman Jalan SIM: animasi tampak atas 12 situasi (parkir, pindah lajur, menyalip, polisi tidur dan zebra, roundabout kanan/lurus/kiri/U-turn, filter, berhenti, parkir pinggir) plus rute campuran; dasbor gigi, rem, rem tangan, sein/hazard, arah mata, kecepatan; daftar langkah yang bisa diketuk; mode tebak; aturan Pasal 66/68 Keputusan Kabinet 174/2026. Gate: `tools/qa-prd107-road.mjs` (v66.34) |
| [PRD-108](PRD-108-salah-vs-benar.md) | Situasi membingungkan di tes jalan, animasi salah (kiri) vs benar (kanan) berdampingan: lajur kiri disuruh belok kanan dekat roundabout, tepi penuh saat disuruh berhenti, terlewat pintu keluar, sein mobil lain menipu, ambulans, bus sekolah, rambu STOP, pejalan kaki menuju zebra; akibat pada nilai, pegangan, sumber. Gate: `tools/qa-prd108-road-vs.mjs` (v66.35) |

## Urutan & perkiraan
| Gelombang | Isi | Perkiraan |
|---|---|---|
| 0 | 19a, 24, 32, 26, 15, 27, 28, 25 | ~1,5 minggu |
| 1 | 08b, 10, 19b, 11, 13, 20, 17b | ~4 minggu |
| 2 | 18, 14, 21, 23, 22, 16C | ~5 minggu (14 paling lama; render suara berjalan paralel semalaman) |
| 3 | 07, 06 (begitu tablet ada), 29 bertahap, 31 pilot | berjalan |
| 4A | 33, 34, 35 (performa: gate anggaran dulu, lalu diet unduhan, lalu DOM/frame) | ~1,5 minggu |
| 4B | 36 (aturan owner: tepi putih), 37, 38 (detail tampilan) | ~2 minggu |
| 4C | 39, 08c, 40, 41, 42, 43, 44, 45 (gameplay lebih seru & beragam) | ~4 minggu |

**Gelombang 4 (2026-11-17).** Sumber: `docs/audit/perf-survey-2026-11-17.md` (angka terukur, dua run, kebisingan
dicatat) dan `docs/audit/gameplay-variety-2026-11-17.md` (baca kode per game, top 15, game tertipis, duplikat).
Urutan: 33 → 36 → 34 → 35 → 39 → 37 → 08c → 38 → 40 → 41 → 42 → 43 → 44 → 45. PRD-22 (buku koleksi lintas game,
Gelombang 2) adalah butir #3 audit gameplay dan dikerjakan di sela 4C. Hanya angka stabil (byte, request, node DOM)
yang menjadi gate; frame dan long task tetap laporan survey per gelombang karena kebisingannya sebesar perubahannya.

Langkah pertama setelah disetujui: tulis `docs/prd/` (25 berkas + README) — selesai, commit `docs: PRD semua perbaikan tersisa`, lalu mulai PRD-19a.

## Verifikasi keseluruhan
- **Per PRD:** gate baru merah→hijau (angka dikutip), runner lulus untuk game yang disentuh, `ci-verify.sh` lulus, screenshot 3 ukuran dilihat, live di github.io + Vercel (token + string fitur dicek dengan curl).
- **Per gelombang:** `node tools/run-gates.mjs --tag timmy` + tag baru (`content`, `learn`) lulus tanpa retry. Baris register di dokumen asesmen diperbarui.


**Gelombang 5 (2026-11-21), "sempurnakan".** Disetujui owner bersama default keputusan:
- **K1:** kode mati G13c dihapus.
- **K2:** dasbor di balik gerbang orang tua.
- **K3:** PRD-29 dan PRD-31 ditutup.

Urutan: 47 → 48 → 49 → 20 → 50 → 51 → 52 → 22 → 21 → 16C → 14 (fase 1, lalu 2) → 23 → 07.

Hal baru di menu (disebut ke owner):
- kartu "Main berikutnya";
- "Buku Koleksi";
- "Gerbang orang tua";
- "Kesehatan perangkat";
- lencana "siap luring";
- setelan "Waktu main".
