# PRD-72: SoalEngine yang pintar dan dipakai bersama

Pemilik, 2026-12-06: "Soal engine dunia emosi, buat bener2 powerful, rancang system dengan lebih2 powerful dan
pintar" dan "Integrate to soal engine dan sempurnakan. Agar bener2 scalable dan shared dan sempurna."

Sumber: audit arsitektur 2026-12-06 (hanya membaca kode). Angka di bawah adalah hitungan grep atas baris sumber.
Angka itu diukur ulang dengan `SoalEngine.items()` di node pada fase P0, sebelum dipakai sebagai patokan.

## 1. Keadaan sekarang

### Inti
`games/data/soal-engine.js` (700 baris, `VERSION 1.0.0`) sudah memiliki:
- 13 paket dan sekitar 12 generator;
- 12 topik dan kelas 1-4;
- profil per game;
- larangan ulang per anggota keluarga (`soal-seen-<avatar>`, 1.500 id);
- validasi dan saringan keamanan anak.

### Pemakai
Hanya 9 dari 35 halaman game memakai SoalEngine. Sisanya punya bank dan pengacak sendiri, sekitar 900 baris jawaban:
- Mario/Pokemon memakai `G23_pickQuestions` dengan `Math.random`;
- gt-quiz;
- math-rules;
- Berhitung;
- bank hub;
- museum-kereta.

Soal dari halaman-halaman ini tidak mendapat cek keamanan bersama, riwayat bersama, atau umpan balik kemampuan.

### Kecerdasan
- `DuniaMastery` hanya punya satu skor 0-100 per topik besar.
- Ada 5 model kemampuan lain yang berjalan sendiri-sendiri: TKQuiz, Berhitung, Leitner English, Leitner Kosakata,
  dan IRT Cek.
- Tingkat kesulitan soal ditulis tangan dan tidak pernah belajar dari jawaban sungguhan.
- Tidak ada catatan pilihan salah mana yang dipilih anak, sehingga salah paham tidak bisa dikenali.
- Ulangan berjarak hanya untuk soal hitung `{a,b,op}` dan huruf/kata.
- Belum ada peta prasyarat antar keterampilan.

### CI
Workflow Pages tidak menjalankan satu pun gate engine. Semua gate hanya berjalan di mesin lokal lewat
`ci-verify.sh`.

## 2. Tujuan

Satu mesin soal untuk semua game, yang:
1. tahu kemampuan tiap anak per keterampilan, bukan hanya per topik;
2. memilih soal yang tingkat kesulitannya pas: peluang benar sekitar 75 %;
3. mengulang yang lupa pada waktunya;
4. mengenali salah paham dan memberi petunjuk yang tepat;
5. belajar dari jawaban sungguhan untuk menemukan soal yang terlalu mudah, terlalu sulit, atau membingungkan;
6. memberi orang tua laporan "apa yang sudah kuat, apa yang perlu dilatih".

API yang ada (`pick`, `one`, `registerPack`, `registerGenerator`, `defineGame`) tidak berubah, sehingga semua
pemakai sekarang tetap jalan.

## 3. Rancangan

| Modul | Isi |
|---|---|
| `skill-graph.js` | Sekitar 60 keterampilan `{id, topic, grades, prereq[], label}`. Soal dipetakan ke keterampilan lewat `item.skill`, lalu `gen:kind`, lalu topik. |
| `learner-model.js` (`DuniaLearner`) | Rating Elo per keterampilan per anak, disimpan di `dunia-avatar-<slug>-learner` sebagai `{v:1, s:{skill:[rating,n,lastDay,due]}, mc:{skill:{why:n}}}`. Diisi awal dari `dunia-mastery`. `DuniaMastery` tetap ada sebagai fasad: skor topik = rata-rata keterampilannya. |
| `item-stats.js` | Per soal `[n, benarPertama, msTotal, b, sebaranPilihan]` per perangkat, paling banyak sekitar 2.000 soal (yang lama dibuang lebih dulu). Elo memperbarui anak dan soal sekaligus. Alat di `tools/` melaporkan soal yang terlalu mudah (p > .95), terlalu sulit (p < .25), atau membingungkan (>= 40 % jawaban salah jatuh ke satu pengecoh). |
| Penjadwal | Pemilih opsional di `pick`. Dari soal yang belum terlihat, dipilih yang peluang benarnya paling dekat 0,75. Keterampilan baru menunggu prasyaratnya kuat. Satu dari tiga slot untuk ulangan yang jatuh tempo. Tanpa model, perilakunya sama persis dengan sekarang. |
| Salah paham | Generator boleh mengembalikan `distractors: {nilai: why}` (misalnya `lupa-simpan`, `tukar-digit`, `kurang-satu`). Peristiwa jawaban membawa `chosen`, lalu model menghitung `why` per keterampilan. |
| Tangga petunjuk | `hints: [h1, h2, contoh-penyelesaian]`. `hint1`, `hint2` dan `step1` yang lama dipetakan ke sini. `hintsUsed` mengecilkan kenaikan rating. |
| Ulangan bersama | `DuniaReview` menerima `{id}` soal apa saja, tidak hanya hitungan. Kosakata, jalur dewasa (PRD-70) dan bank kata (PRD-66B) memakai penjadwal yang sama. |
| Bahasa Inggris | `EnglishBank` (PRD-66B) didaftarkan sebagai paket dan generator SoalEngine. |

## 4. Fase dan hukum

| Fase | Isi | Hukum (perintah, hasil yang diharapkan) |
|---|---|---|
| P0 | Gate engine masuk workflow CI; anggaran ukuran; `extendGame` menggantikan tiga kali `defineGame('kereta')` | `grep -c "node tools/" .github/workflows/pages.yml` >= 3; `tools/test-soal-size.mjs` gagal dengan anggaran 1 kB (merah), lulus dengan 40 kB gz; `qa-soal-engine` exit 0 sebelum dan sesudah |
| P1 | Peristiwa jawaban lengkap: `item`, `skill`, `chosen`, `hintsUsed`, `ms`; ditambah `item-stats` | 50 jawaban bersemai menghasilkan `chosen` di 50/50 baris log; statistik 1.000 jawaban < 120 kB JSON |
| P2 | `DuniaLearner` dengan fasad `DuniaMastery` | migrasi 20 simpanan contoh: beda tier 0/20; 20 anak simulasi x 40 jawaban, rating dalam ±0,5 logit untuk >= 18; tanpa kunci learner, keluaran `pick` bersemai sama dengan sebelumnya (hash) |
| P3 | Penjadwal dan prasyarat | anak simulasi benar-pertama 0,70-0,80; 0 pelanggaran prasyarat dalam 5.000 pilihan; sebaran bobot topik tetap ±5 |
| P4 | Salah paham, tangga petunjuk, laporan orang tua | >= 90 % pengecoh angka `mat-a`/`mat-sulit` punya `why` (10.000 soal); DashInsight menampilkan 3 salah paham teratas, 0 galat konsol di 390 px |
| P5 | Memindahkan bank yang terpisah: G23 dulu (hanya ganti panggilan), lalu G29, math-rules, bank hub | `grep -c "G23_pickQuestions(" games/*.html` = 0, dan seterusnya per bank; setiap bank pindahan lolos `validateItem`, jumlah karantina dicetak |

Setiap fase dirilis sendiri dan hanya bila hukumnya hijau.

## 5. Risiko

| Risiko | Penanganan |
|---|---|
| Kunci simpanan `soal-seen-<avatar>` tidak lewat `avatarScoped*` | Kunci lama tidak diubah. Kunci baru lewat `avatarScoped*`. Ditambah uji untuk riwayat yatim. |
| Kuota localStorage | Batas keras per penyimpanan, ditambah gate ukuran byte (P1). |
| Tulis berulang setiap jawaban | Satu tulisan tertunda per penyimpanan per jawaban; waktunya diukur dengan CPU diperlambat 4x. |
| Tablet lemah | Daftar soal yang layak di-cache per (profil, kelas). `pick(count:10)` p95 < 8 ms pada CPU 4x. |
| Perilaku berubah diam-diam | Pemilih bersifat opsional, ditambah hukum hash P2. |
| Belajar dari data satu keluarga | Statistik soal tetap di perangkat. Ekspor ke penulis soal dilakukan tangan, tidak pernah diterapkan otomatis. |
