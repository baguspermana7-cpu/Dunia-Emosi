# PRD-87: Duel Kartu, material permukaan: batu, logam, bingkai bertingkat, lencana angka

Status: rancangan (2026-12-13). Belum ada kode. Dasar: kode v65.97 (`games/gym-card.css?v=v65.97-20261213a`).
Asal: permintaan pemilik 2026-12-13 (bagian 0). Lanjutan dari PRD-81 bagian 15-16 dan PRD-83.

Isi:
- 0. Permintaan pemilik
- 1. Aturan pemilik yang mengalahkan permintaan
- 2. Keadaan sekarang (diukur)
- 3. Tujuan
- 4. Bukan tujuan
- 5. Sistem token
- 6. Aturan komposisi lapisan
- 7. Komponen satu per satu
- 8. Lencana angka
- 9. Gerak
- 10. Anggaran performa
- 11. Hukum
- 12. Rilis bertahap
- 13. Risiko
- 14. Batas jujur
- 15. Keputusan yang menunggu pemilik
- 16. Berkas

## 0. Permintaan pemilik (2026-12-13, aslinya bahasa Inggris)

Teks asli, diringkas per butir, dengan tempat jawabannya di PRD ini:

| # | Permintaan | Arti untuk Duel Kartu | Dijawab di |
|---|---|---|---|
| P1 | Pertahankan tata letak, posisi grid dan alur. Yang diubah hanya komponen visual dan gaya. | Grid `.gc-table`, posisi `.gc-slot`, `.gc-side`, `.gc-tray`, `.gc-quit`, urutan layar dan aturan mesin tetap. | 4, 11 (M15) |
| P2 | Seimbang di HP: tidak ada ruang kosong mati, tidak ada kotak placeholder kosong. Slot dek, zona tangan, dan sudut HUD dijangkar dengan wadah berbingkai. | Baki diberi sumur tangan dan soket dek; slot arena diberi alas batu; HUD jadi pelat berbingkai. Tidak ada kotak kosong bergaris putus-putus. | 7.1, 7.8, 11 (M16) |
| P3 | Hierarki fokus jelas: kartu aktif, bar HP, aksi utama di atas ornamen latar. | Ornamen rendah kontras dan di bawah isi; kartu aktif, bar HP dan tombol Selesai paling terang dan paling kontras. | 6, 7, 11 (M17) |
| P4 | Permukaan berlapis: tekstur batu pahat, tepi logam disikat, bayangan dalam, bevel timbul. | Token permukaan batu, logam disikat, bayangan dalam, bevel. | 5, 6 |
| P5 | Bingkai kartu dan potret: bingkai emas atau logam berornamen, trim beda per tingkat kartu. | Perunggu, perak, emas, Mega, Gigantamax, bantuan, pelatih, legenda. | 5.10, 7.6, 7.7 |
| P6 | Kontrol yang terasa: tombol tebal berbevel, trim logam atau emas, sorot dalam, keadaan tertekan yang jelas. | Selesai, Keluar, tombol soal, tombol jurus, tombol layar mulai. | 7.9, 7.10 |
| P7 | Umpan balik keadaan: cahaya rarity dan cahaya aktif (box-shadow berlapis atau gradien radial) untuk rarity dan untuk kartu yang bisa dimainkan atau aktif di tangan. | Cahaya statis per tingkat dan per keadaan; gerak hanya lewat opacity/transform. | 5.5, 7.6, 9 |
| P8 | Lencana angka kontras tinggi: serangan, HP, biaya bintang di lencana berornamen (perisai, permata, lambang), terbaca di ukuran HP kecil. | Perisai = kerusakan, lambang = HP, permata = biaya bintang. | 8 |
| P9 | Token dulu: variabel CSS untuk bingkai, gradien bevel, cahaya rarity, tekstur permukaan. | Semua nilai di bagian 5; tidak ada hex lepas di aturan komponen baru. | 5, 11 (M1) |
| P10 | Komposisi berlapis per elemen: tekstur dasar, lalu bayangan dalam atau bevel, lalu bingkai ornamen, lalu isi dan huruf, lalu lapisan cahaya aktif. | Lima lapisan, dipetakan ke mekanisme CSS yang murah. | 6 |

## 1. Aturan pemilik yang mengalahkan permintaan

Aturan ini selalu menang. Di mana permintaan bertabrakan, jalan keluarnya tertulis di kolom kanan.

| Aturan pemilik | Bertabrakan dengan | Jalan keluar di PRD ini |
|---|---|---|
| Tanpa emoji. | tidak ada | Gate K12 `qa-prd81` tetap berlaku; simbol digambar CSS/SVG. |
| Tidak ada garis putih di sekeliling sprite atau kartu. | P5 "gilded frame", P7 glow | Sorot bevel memakai krem keemasan (`--gc-emboss` memakai `rgba(255,236,190,.55)`), tidak pernah putih murni. Cincin luar putih yang ada sekarang dibuang (daftar di 2.4). Hukum M5. |
| Tanpa ungu/violet, tanpa warna biru dongker, tanpa glassmorphism, tanpa hijau neon, tanpa aurora. | P7 rarity glow, warna tipe Racun/Hantu/Naga/Gelap | Warna tipe yang ungu dipindah ke rona lain (5.9). Holo pelangi kehilangan stop ungu dan hijau neon. Pelat gelap memakai pernis cokelat hitam, bukan biru dongker. Tidak ada blur di belakang panel. Cahaya rarity memakai emas, perak, perunggu, merah tembaga. Hukum M2, M3, M4. |
| Tanpa hover lift; di headless dan sentuh hanya keadaan tertekan. | P6 | Semua umpan balik lewat `:active` dan kelas keadaan. 0 aturan `:hover` di `gym-card.css` (sekarang 0, dijaga). Hukum M10. |
| Perempuan dan anak perempuan hanya tampil berhijab. | P5 bingkai potret | Tidak ada gambar orang baru. Bingkai potret tidak mengubah `faceFit()` dan tidak memperkecil lingkaran dalam, supaya hijab tokoh `hijab-girl-*` tetap utuh. Hukum M18. |
| Pakai ulang mesin dan kode yang ada. | P4 tekstur batu | Butiran batu dibuat oleh `texture()` + FastNoiseLite yang sudah dimuat untuk kartu (`games/gym-card.js:149`), bukan pustaka baru. Bevel mengikuti pola `--u-lit/--u-rim` PRD-76. `layoutHand`, `hpBar`, `lpTo`, `sweep` tidak diganti. |
| Setiap target sentuh >= 48 px. | P6 tombol tebal | Bevel dan bibir tombol menambah tinggi visual, tidak mengurangi kotak sentuh. Gate K12 tetap. |
| Kontras teks >= 4,5. | P5 emas di bawah teks | Teks tidak pernah duduk di stop emas terang dengan warna putih; aturan pasangan teks di 5.6. Hukum M8. |
| Hormati `prefers-reduced-motion`. | P7 cahaya hidup | Gerak kurang: cahaya diam pada opacity penuh, tidak ada denyut. Hukum M11. |
| Tekstur hanya CSS atau aset lokal kecil; tanpa jaringan; jalan luring; tanpa build. | P4 | Butiran dari kanvas runtime (0 byte unduhan) dengan cadangan gradien CSS; nol berkas gambar baru di fase 87a-87e; paling banyak 2 berkas lokal <= 24 KB total kalau pemilik minta ukiran nyata (15, K4). Hukum M19. |
| Performa tablet Android murah. | P4 berlapis, P7 glow | Anggaran tertulis di bagian 10: tidak ada animasi box-shadow atau filter per frame, batas lapisan blend, batas animasi berjalan. Hukum M12, M13, M14. |

## 2. Keadaan sekarang (diukur 2026-12-13 pada kode v65.97)

### 2.1 Cara mengukur
Server statis lokal (`python3 -m http.server`), puppeteer headless, ketukan nyata dari mode ke duel (Petualangan, tim
ke-2, gym Misty), meja diam setelah lemparan koin. Skrip ukur sekali pakai di scratchpad, bukan gate. Screenshot
dilihat di 390x844, 844x390, 1000x656, 800x1280.

### 2.2 Ukuran yang terukur

| Ukuran (B) | Huruf kartu arena | Kartu arena (px) | Angka kerusakan arena | Pip biaya arena | Huruf kartu tangan | Kartu tangan (px) | HUD (px) | Wajah | Bar LP | Bar HP kartu | Baki |
|---|---|---|---|---|---|---|---|---|---|---|---|
| B1 390x844 | 18,5 px | 185x259 | 15,2 px | 10 px | 7,8 px | 91x118 | 234x72 | 40 | 127x12 | 151x18 | 390x160 |
| B2 844x390 | 12,0 px | 120x168 | 9,8 px | 7 px | 6,6 px | 77x100 | 300x74 | 40 | 181x12 | 101x14 | 844x124 |
| B3 1000x656 | 16,6 px | 166x233 | 13,6 px | 9 px | 10,5 px | 123x159 | 380x84 | 52 | 245x12 | 131x18 | 1000x181 |
| B4 1280x800 | 20,5 px | 205x288 | 16,8 px | 12 px | 12,8 px | 150x194 | 460x100 | 64 | 302x14 | 162x18 | 1280x213 |
| B5 800x1280 | 28,0 px | 280x392 | 23,0 px | 16 px | 14,0 px | 164x213 | 368x100 | 64 | 210x14 | 221x18 | 800x230 |

Angka kartu di tangan dihitung dari aturan CSS (`.gk-atk .gk-d { font-size: .82em }`, `.gk-atk .gk-pip { .56em }`):
kerusakan 6,4 px dan pip 4,4 px di B1; kerusakan 5,4 px dan pip 3,7 px di B2. Tidak terbaca oleh anak.
Tombol Selesai 96x64, Keluar 81x48 di semua ukuran.

Beban render meja diam (#gc-root):

| Ukuran | Elemen | Animasi berjalan | Elemen dengan mix-blend-mode | Elemen dengan filter | Elemen dengan box-shadow |
|---|---|---|---|---|---|
| B1 | 218 | 69 | 14 | 8 | 44 |
| B2 | 217 | 69 | 14 | 8 | 45 |
| B3 | 213 | 77 | 14 | 13 | 43 |
| B4 | 254 | 79 | 15 | 7 | 49 |
| B5 | 289 | 97 | 16 | 11 | 53 |

Waktu frame, meja diam, 4 detik `requestAnimationFrame`, B1, satu kali jalan per baris (headless, compositing
perangkat lunak, mesin yang sama, menit yang sama):

| Kondisi | Frame dalam 4 dtk | p50 | p95 | Frame > 50 ms |
|---|---|---|---|---|
| Kode sekarang, CPU normal | 102 | 33,3 ms | 83,4 ms | 18 |
| Kode sekarang tanpa orbit cahaya, tanpa holo/cahaya/kilau, ikon tipe diam (gaya disuntik) | 205 | 16,7 ms | 33,4 ms | 1 |
| Kode sekarang, CPU diperlambat 4x | 32 | 100 ms | 416,6 ms | 29 |
| Tanpa efek di atas, CPU diperlambat 4x | 92 | 33,3 ms | 233,2 ms | 9 |
| Kode sekarang, B5, CPU 4x | 26 | 116,7 ms | 450 ms | 25 |

Satu kali jalan per baris belum cukup untuk angka anggaran (pelajaran A/B: ulang 3 kali, ambil median). Arahnya
jelas: lapisan kartu yang sekarang memotong laju frame kira-kira separuh.

### 2.3 Permukaan dan warna yang ada sekarang

| Bagian | Selector | Nilai sekarang |
|---|---|---|
| Latar meja | `#gc-root .gc-table` (table v2, baris 441) | `linear-gradient(rgba(10,20,35,.05), rgba(10,20,35,.25))` di atas `--gc-arena-bg` (gambar gym) |
| Arena | `.gc-arena` (444) | gradien radial putih `rgba(255,255,255,.45)` di tengah |
| Bayangan lantai kartu | `.gc-slot::before` (451) | elips radial `rgba(0,0,0,.35)`, 22 px |
| HUD | `.gc-side` (454-455) | `background:#fff`, radius 16 px, `box-shadow: 0 8px 22px rgba(10,25,45,.28), inset 0 -3px 0 rgba(19,35,58,.08)`, lebar `min(380px,56%)`, 60 % di <= 420 px, `min(460px,46%)` di >= 700x700 |
| Wajah HUD | `.gc-face` (458-459) | 52 px (40 / 64 per ukuran), cincin `0 0 0 3px #F5B400` (lawan), `#2F7BE0` (sendiri) |
| Bar LP | `.gc-lpbar` (465-470) | 12-14 px, palung `#DCE6F1`, isi `linear-gradient(#5BD38E, #22A35A 60%, #1B8A4B)`, jejak `#FFD9CC`, rendah `#FF8A5C -> #B83A10`, kilau `::after rgba(255,255,255,.45)` |
| Bintang tenaga | `.gc-starbar .gc-star` (125, 599, 609, 680) | bintang clip-path 18 px (14 / 12 / 22), mati `#C9D6E6`, nyala `--gc-sun #F5B400` |
| Jagoan tersisa | `.gc-left i` (387-389) | titik 9 px (7 / 11), nyala `#E8541E` |
| Bar HP kartu | `.gc-hpbar` (480-486, 649-651) | tinggi 18 px (14 di B2), palung `#1B2A3D`, **cincin putih `0 0 0 2px #fff`**, isi `#6BE39B -> #23B05F`, sedang `#FFE07A -> #F5B400`, rendah `#FF8A5C -> #E8541E` berkedip `gcLowHp` tanpa henti, angka `.gc-hpn` 12 px putih dengan stroke 3 px `#13233A` |
| Kartu | `.gk` (72-75, 217-219) | `--t` warna tipe, 10x14 em, radius .7em, gradien 3 stop dari `--t`, **`inset 0 0 0 .08em rgba(255,255,255,.7)`** (tepi putih di dalam), `::before` garis miring putih opacity .18 |
| Kepala kartu dan baris jurus | `.gk-head` (78), `.gk-atk` (93) | `linear-gradient(#1D2A4E, #0E1630)` (biru dongker) |
| Pita kartu bantuan | `.gk-rib` (107) | `linear-gradient(#24365F, #101A36)` + **border `.1em rgba(255,255,255,.6)`** |
| Holo | `.gk-holo` (227-231) | pelangi `#ff3d7f, #ffd93d, #3dffb0, #3dc5ff, #b23dff`, `mix-blend-mode: color-dodge` |
| Cahaya dan kilau | `.gk-light`, `.gk-spec`, `.gk-win::after` | soft-light, overlay, overlay (3 lapisan blend lagi per kartu) |
| Orbit cahaya | `.gk.gk-idle { animation: gkOrbit 9s linear infinite }` (220) | menganimasikan properti terdaftar `--lx/--ly`, yang dipakai bayangan jatuh `.gk` (box-shadow) |
| Tingkat | `.gk.gk-t3`, `.gk-t2 .gk-holo`, `.gk-t3 .gk-holo` (102, 230-231) | **tidak pernah dipakai**: `monCard` tidak menulis kelas `gk-t*` |
| Mega | `.gk-look-mega` (403) | **`0 0 0 .15em #FFFFFF`** lalu `0 0 0 .3em #F5B400` |
| Gigantamax | `.gk-look-gmax .gk-win::before` (406) | radial `rgba(255,77,109,.6)` berdenyut `gkAura` |
| Tangan | `.gc-hand .gk.can` (149), `.tip` (150, 548), `.no` (547) | `.can` cincin biru `rgba(24,102,199,.35)`; `.tip` terangkat 14 %; `.no` `filter: saturate(.55) brightness(.8)` |
| Baki | `.gc-tray` (541-542) | `linear-gradient(rgba(20,30,58,.92), rgba(8,12,26,.96))` (biru dongker), `border-top: 2px solid #2E4476` |
| Selesai | `.gc-end` (549-552) | `linear-gradient(#FFD34D, #F5B400 60%, #D99A00)`, bibir `0 4px 0 #A87400`; mati `#3A4A66` (dongker) teks `#A9B6CA`; `.tip` **menganimasikan box-shadow tanpa henti** (`gcEndPulse`) |
| Keluar | `.gc-quit` (477) | `.gc-btn.ghost`: putih, teks `#1866C7`, border 1,5 px; tertekan hanya `scale(.96)` |
| Tombol umum | `.gc-btn` (45-48) | `#1866C7`, radius 14, tertekan `scale(.96)`, mati `opacity .45` |
| Panel soal | `.gc-q` (165), `.gc-choice` (169-173) | panel putih radius 22; pilihan `#F7FAFE` border `#D3E3F3`; benar `#E3F6EA` + cincin hijau; Tebak Tipe: teks putih di atas warna tipe |
| Tombol jurus | `.gc-atkbtn` (291-298) | `linear-gradient(#1D2A4E, #0E1630)` (dongker), `inset 0 0 0 2px rgba(255,255,255,.25)` |
| Banner | `.gc-banner span` (183-184) | pil `#1866C7`; `.gold` `#F5B400 -> #E8541E` |
| Pita lewat | `.gc-sweep` (691-711) | pita 2 warna per jenis, garis laju putih opacity .22, teks stroke 6 px `#13233A` |
| Cut-in evolusi | `.gc-cutin-band` (525) | **cincin putih `0 0 0 6px #fff`** |
| Koin | `.gc-coin` (186) | **border `4px solid #fff`** |
| Layar nama | `.gc-pl` (656-661), `.gc-av` (663-667) | kartu putih, garis atas 6 px warna kursi; avatar lingkaran cincin `#C5D3E4`, nyala `#F5B400` |
| Paket tim | `.gc-pack` (311-328) | gradien `--t`; terpilih **`0 0 0 3px #fff`** lalu emas; centang dengan **cincin `0 0 0 3px #fff`** |
| Kartu gym | `.gc-tcard` (332-353) | gradien `--t`; lencana tipe **`0 0 0 2px #fff`**; menang = cincin emas di gambar |
| Pemilih mode Gym | `#gm-mode` (9) | `linear-gradient(180deg, #0F2A52, #1B3F78, #0F2A52)` (dongker) |
| Layar versus | `.gc-vs` (66) | `linear-gradient(180deg, #0F2A52, #1B3F78)` (dongker) |

### 2.4 Pelanggaran aturan pemilik yang sudah ada (dibereskan sebagai bagian dari PRD ini)

Warna (hue diukur; pita violet = gate PRD-74: 235-300 derajat, saturasi >= 25 %):

| Token sekarang | Nilai | HSL | Masalah |
|---|---|---|---|
| `TYPE_COLOR.poison` (`games/data/gc-cards.js:21`) | `#8E44AD` | 282, 44 %, 47 % | violet; terlihat di kartu gym Koga dan setiap kartu Racun |
| `TYPE_COLOR.ghost` | `#5D4E8C` | 255, 28 %, 43 % | violet |
| `TYPE_COLOR.dragon` | `#5B3FD1` | 252, 61 %, 53 % | violet |
| `TYPE_COLOR.dark` | `#4A4058` | 265, 16 %, 30 % | rona violet; lolos gate hanya karena saturasi 16 % < 25 % |
| `TYPE_COLOR.psychic` | `#E0457B` | 339, 71 %, 57 % | bukan violet (merah muda). Tidak perlu diubah. Catatan: permintaan menyebut "Dark/Psychic violet"; menurut kode, yang violet adalah Racun, Hantu, Naga, dan rona Gelap. |
| `TYPE_COLOR.flying` | `#5B7BD5` | 224, 59 %, 60 % | di luar pita, dekat batas; tetap |
| `SUP_COLOR.skip` (`games/gym-card.js:229`) | `#5B6FD0` | 230, 55 %, 59 % | 5 derajat dari pita violet; digeser |
| `.gc-badge.poison` (css 138) | `#6A3A8C` | 275, 41 %, 39 % | violet |
| `.gk-holo` stop | `#b23dff` | 276, 100 %, 62 % | violet |
| `.gk-holo` stop | `#3dffb0` | 156, 100 %, 62 % | hijau neon |
| `.gk-foot .gk-good b` | `#9BEA5B` | 93, 77 %, 64 % | hijau neon |
| `@keyframes gcHeal` | `#7BEA9F` | 139, 73 %, 70 % | hijau neon |
| `.gk-head`, `.gk-atk`, `.gc-atkbtn` | `#1D2A4E -> #0E1630` | 224-226, 46-55 %, 12-21 % | biru dongker |
| `.gc-tray`, `.gk-rib` | `rgba(20,30,58)`, `#24365F` | 224 | biru dongker |
| `#gm-mode`, `.gc-vs` | `#0F2A52`, `#1B3F78` | 216 | biru dongker |
| `.gc-end:disabled` | `#3A4A66` | 219 | biru dongker |

Garis putih di sekeliling kartu atau gambar: `.gk` (tepi dalam putih .08em alpha .7), `.gk-look-mega` (.15em
`#FFFFFF`), `.gc-hpbar` (2 px), `.gc-pack.on` (3 px), `.gc-pack-ok` (3 px), `.gt-badge-type .gk-type` (2 px),
`.gc-cutin-band` (6 px), `.gc-coin` (border 4 px), `.gk-rib` (border .1em alpha .6), `.gk-type` (`0 0 0 .07em
rgba(255,255,255,.7)`), `.gc-pack-art`, `.gt-art`, `.gm-art` (`inset 0 0 0 2px` alpha .7-.75).

Performa: `gkOrbit` (properti terdaftar yang dipakai box-shadow), `gcEndPulse` (box-shadow tanpa henti), `tyZap`
(filter tanpa henti), `tyGlow` di setiap ikon tipe (termasuk ikon kecil di kaki kartu tangan), 4 lapisan blend per
kartu termasuk kartu di tangan.

Pengamatan lain dari screenshot:
- B2 dan B3: kartu tangan di tengah baki, kiri dan kanan baki kosong (ruang mati), tidak ada tanda dek.
- B3: satu screenshot menangkap gambar Staryu keluar dari jendela kartu lawan. Kemungkinan sedang animasi serangan;
  dicek ulang saat fase 87b, tidak diklaim sebagai cacat.
- Kartu tangan saat bukan giliran (`.no`) jadi kusam dan teksnya tidak terbaca (memang sengaja kusam, tetapi angka
  tetap harus terbaca sebagai informasi).
- Tebak Tipe: tulisan putih di atas warna tipe Listrik `#C99A00` kontrasnya 2,59; Es 2,89; Serangga 3,25.

## 3. Tujuan

1. Duel Kartu terasa seperti meja kartu nyata yang dibuat dari batu pahat dan logam, dengan tata letak yang sama.
2. Setiap tingkat kartu bisa dibedakan dari bingkainya tanpa membaca: dasar, evolusi 1, evolusi 2, Mega, Gigantamax,
   bantuan. Pelatih dan legenda punya bingkai sendiri.
3. Angka yang menentukan permainan (kerusakan, HP, biaya bintang) duduk di lencana berornamen dan terbaca di semua
   ukuran, termasuk kartu di tangan di HP miring.
4. Kartu yang bisa dimainkan, kartu saran, kartu aktif, tombol mati, tombol tertekan, dan kartu K.O. bisa dibedakan
   dari bentuk dan cahaya, bukan dari warna saja.
5. Semua pelanggaran aturan pemilik di 2.4 hilang.
6. Laju frame di meja diam tidak lebih buruk dari sekarang, dan target di bagian 10 tercapai.

## 4. Bukan tujuan

- Mengubah aturan, angka, atau mesin (`games/gc-engine.js`, angka di `games/data/gc-cards.js`). Hanya nilai warna
  `TYPE_COLOR` yang berubah.
- Mengubah grid, posisi, ukuran kartu (aturan `font-size` kartu di 441-688), alur layar, urutan giliran, soal.
- Menambah tombol atau langkah baru. Soket dek (7.8) hanya menampilkan jumlah kartu dek dan tidak bisa diketuk.
- Babak Legenda Mengamuk (`games/gym-legend.js`, `gym-legend.css`, PRD-83). Token legenda didefinisikan di sini
  dan dipakai di baris hasil (`.gc-legend-line`); layar babaknya tetap milik PRD-83.
- Pertarungan Pokémon lama (`games/battle-arena.js`, `poke-type-chart.js`) memakai warna tipe sendiri yang juga
  ungu. Itu utang terpisah, dicatat di bagian 14.
- Garasi Tempur. Dipakai sebagai acuan saja (`games/garasi-tempur.css`: `#hand-tray`, `.gc`, `.guide`).
- Gambar baru (orang, Pokémon, ukiran raster). Lihat 15, K4.

## 5. Sistem token

Semua token ditulis sekali di `games/gym-card.css` dalam satu blok di atas, pada selector
`#gm-mode, #gc-root, .gk` (kartu `.gk` juga dipakai di luar `#gc-root` oleh overlay). Aturan komponen baru hanya
memakai `var(--...)`. Hex lepas di aturan komponen baru = gagal (hukum M1).

### 5.1 Permukaan (10)

| Token | Nilai | Dipakai untuk |
|---|---|---|
| `--gc-stone-hi` | `#5A5149` | sisi terang batu, tepi atas alas |
| `--gc-stone` | `#4A423B` | badan batu (baki, alas, bar atas) |
| `--gc-stone-lo` | `#2E2925` | batu dalam bayangan, palung, tombol mati |
| `--gc-stone-deep` | `#1F1B18` | dasar sumur tangan, dasar legenda |
| `--gc-stone-grain` | `url(<tile 96 px dari texture('stone')>)`, cadangan `none` | butiran batu; dibuat sekali per sesi oleh `texture()` yang sama dengan tekstur kartu, warna dasar `--gc-stone`, opacity lapisan .35 |
| `--gc-stone-vein` | `repeating-linear-gradient(115deg, rgba(0,0,0,.07) 0 2px, transparent 2px 23px), repeating-linear-gradient(25deg, rgba(255,236,190,.04) 0 1px, transparent 1px 37px)` | guratan pahat, CSS murni, dipakai bila butiran belum siap |
| `--gc-lacquer` | `#2A2420` | pelat gelap pengganti dongker: kepala kartu, baris jurus, pita, tombol jurus, pelat angka |
| `--gc-lacquer-lo` | `#17130F` | bawah pelat gelap, palung bar |
| `--gc-parch` | `#F4E9D2` | panel terang: soal, hasil, layar nama, teks kartu bantuan |
| `--gc-parch-lo` | `#E6D5B0` | bawah panel terang, isian nama |

### 5.2 Logam (23)

Setiap logam punya 4 stop: sorot, badan, bayangan, tepi gelap. Stop paling terang tidak pernah putih (L <= 86 %).

| Token | Nilai | Token | Nilai |
|---|---|---|---|
| `--gc-gold-1` | `#FFE7A3` | `--gc-crimson-1` | `#FF9A84` |
| `--gc-gold-2` | `#F2C14E` | `--gc-crimson-2` | `#E0402F` |
| `--gc-gold-3` | `#B8861B` | `--gc-crimson-3` | `#8E1A12` |
| `--gc-gold-4` | `#6E4B0A` | `--gc-crimson-4` | `#4A0D08` |
| `--gc-silver-1` | `#D9DCDA` | `--gc-iron-1` | `#A39C93` |
| `--gc-silver-2` | `#AEB3B0` | `--gc-iron-2` | `#7A736B` |
| `--gc-silver-3` | `#7A807D` | `--gc-iron-3` | `#514B45` |
| `--gc-silver-4` | `#434845` | `--gc-iron-4` | `#2F2B27` |
| `--gc-bronze-1` | `#F0C08E` | `--gc-rose-1` | `#F7C6A8` |
| `--gc-bronze-2` | `#C98A4B` | `--gc-rose-2` | `#D98C6A` |
| `--gc-bronze-3` | `#8E5A2B` | `--gc-rose-3` | `#9A5638` |
| `--gc-bronze-4` | `#4F2F14` | | |

Perak dibuat netral sedikit hangat (hue 90-160, saturasi <= 7 %) supaya tidak terbaca biru dongker.

### 5.3 Gradien bevel dan logam disikat (8)

| Token | Nilai |
|---|---|
| `--gc-bevel-gold` | `linear-gradient(160deg, var(--gc-gold-1) 0%, var(--gc-gold-2) 24%, var(--gc-gold-3) 56%, var(--gc-gold-2) 80%, var(--gc-gold-4) 100%)` |
| `--gc-bevel-silver` | sama, dengan `--gc-silver-*` |
| `--gc-bevel-bronze` | sama, dengan `--gc-bronze-*` |
| `--gc-bevel-crimson` | sama, dengan `--gc-crimson-*` |
| `--gc-bevel-iron` | sama, dengan `--gc-iron-*` |
| `--gc-bevel-rose` | `linear-gradient(160deg, var(--gc-rose-1), var(--gc-rose-2) 45%, var(--gc-rose-3))` |
| `--gc-bevel-stone` | `linear-gradient(180deg, var(--gc-stone-hi) 0, var(--gc-stone) 40%, var(--gc-stone-lo) 100%)` |
| `--gc-brush` | `repeating-linear-gradient(90deg, rgba(255,236,190,.08) 0 1px, rgba(0,0,0,.06) 1px 3px)` (guratan sikat, lapisan atas logam) |

### 5.4 Bayangan, bevel timbul, bibir (7)

| Token | Nilai | Arti |
|---|---|---|
| `--gc-emboss` | `inset 0 1px 0 rgba(255,236,190,.55), inset 0 -2px 0 rgba(0,0,0,.35)` | bevel timbul pada permukaan terang dan logam |
| `--gc-emboss-dark` | `inset 0 1px 0 rgba(255,236,190,.18), inset 0 -2px 0 rgba(0,0,0,.45)` | bevel timbul pada pernis dan batu |
| `--gc-inset-deep` | `inset 0 .12em .3em rgba(0,0,0,.55)` | pahatan: jendela gambar, sumur tangan, palung bar |
| `--gc-inset-soft` | `inset 0 1px 2px rgba(0,0,0,.35)` | pahatan dangkal: isian nama, lencana |
| `--gc-drop` | `0 .35em .8em rgba(15,10,5,.5)` | bayangan jatuh statis kartu dan panel |
| `--gc-lip-gold` | `0 4px 0 #7A5208` | bibir tombol emas (tebal tombol) |
| `--gc-lip-stone` | `0 4px 0 #120F0C` | bibir tombol batu dan besi |

### 5.5 Cahaya keadaan dan cahaya rarity (10)

Semua cahaya statis. Yang bergerak hanya opacity lapisan pembawanya (bagian 9).

| Token | Nilai | Dipakai untuk |
|---|---|---|
| `--gc-glow-play` | `0 0 0 .12em rgba(242,193,78,.9), 0 0 .9em rgba(242,193,78,.5)` | kartu di tangan yang bisa dimainkan |
| `--gc-glow-tip` | `0 0 0 .18em var(--gc-gold-2), 0 0 1.4em rgba(255,170,40,.75)` | kartu atau jurus saran |
| `--gc-glow-active` | `0 0 0 .16em var(--gc-gold-1), 0 0 1.2em rgba(255,214,107,.6)` | kartu arena yang bisa menyerang (pengganti biru `#7FC4FF`) |
| `--gc-glow-live` | `0 0 0 4px var(--gc-gold-2), 0 0 18px rgba(242,193,78,.55)` | HUD pemain yang sedang giliran (Lawan Teman) |
| `--gc-rar-base` | `none` | tingkat dasar |
| `--gc-rar-evo1` | `radial-gradient(closest-side, rgba(217,220,218,.45), transparent 70%)` | evolusi 1 (perak) |
| `--gc-rar-evo2` | `radial-gradient(closest-side, rgba(242,193,78,.5), transparent 70%)` | evolusi 2 (emas) |
| `--gc-rar-mega` | `radial-gradient(closest-side, rgba(255,231,163,.6), rgba(217,140,106,.3) 55%, transparent 75%)` | Mega |
| `--gc-rar-gmax` | `radial-gradient(closest-side, rgba(224,64,47,.55), transparent 72%)` | Gigantamax (pengganti `rgba(255,77,109,.6)`) |
| `--gc-rar-legend` | `radial-gradient(closest-side, rgba(255,138,61,.5), rgba(242,193,78,.25) 50%, transparent 75%)` | legenda |

### 5.6 Teks (5) dan pasangan yang diizinkan

| Token | Nilai |
|---|---|
| `--gc-ink` | `#1A1410` |
| `--gc-cream` | `#FFF4DC` |
| `--gc-goldtext` | `#FFD66B` |
| `--gc-mute` | `#A39C93` (teks redup di atas gelap) |
| `--gc-mute-lt` | `#5A4A3A` (teks redup di atas perkamen) |

Pasangan teks yang boleh dipakai (rasio WCAG dihitung dari nilai token; stop paling buruk di bawah kotak teks):

| Teks di atas | Rasio | Teks di atas | Rasio |
|---|---|---|---|
| krem di pernis `#2A2420` | 15,3 | tinta di emas-2 `#F2C14E` | 10,9 |
| krem di batu `#4A423B` | 9,0 | tinta di emas-3 `#B8861B` | 5,6 |
| krem di batu gelap `#2E2925` | 13,2 | tinta di perak-1 `#D9DCDA` | 13,2 |
| emas-teks di batu gelap | 10,3 | tinta di perak-2 `#AEB3B0` | 8,6 |
| redup `#A39C93` di pernis | 5,6 | tinta di perunggu-2 `#C98A4B` | 6,3 |
| krem di besi-3 `#514B45` | 7,9 | tinta di perunggu-1 `#F0C08E` | 11,0 |
| krem di merah-tembaga-3 `#8E1A12` | 8,3 | tinta di perkamen `#F4E9D2` | 15,1 |
| krem di kursi-1-3 `#1B4F94` | 7,4 | redup-terang `#5A4A3A` di perkamen | 7,0 |
| krem di kursi-2-3 `#8E2A08` | 7,7 | tinta di HP-ok-1 `#5CC47E` | 8,4 |
| krem di HP-rendah-2 `#C2410F` | 4,7 | tinta di HP-sedang-2 `#D99A00` | 7,4 |

Dilarang: krem di emas mana pun; krem di merah-tembaga-2 `#E0402F` (3,9); krem di besi-2 `#7A736B` (4,3); krem di
HP-ok-2 `#1F8A47` (4,0); krem di kursi-1-2 `#2F7BE0` (3,8). Aturan sederhana: teks di atas logam selalu tinta,
teks di atas batu atau pernis selalu krem atau emas-teks.

### 5.7 Kursi pemain (6)

| Token | Nilai | Token | Nilai |
|---|---|---|---|
| `--gc-seat1-1` | `#A9CCF5` | `--gc-seat2-1` | `#FFB08A` |
| `--gc-seat1-2` | `#2F7BE0` | `--gc-seat2-2` | `#E8541E` |
| `--gc-seat1-3` | `#1B4F94` | `--gc-seat2-3` | `#8E2A08` |

Dipakai hanya sebagai cincin logam dan rel tipis (luas < 600 px persegi), tidak pernah sebagai permukaan panel,
supaya tidak menjadi panel biru dongker.

### 5.8 Bar dan bintang (9)

| Token | Nilai | Token | Nilai |
|---|---|---|---|
| `--gc-hp-ok-1` | `#5CC47E` | `--gc-hp-low-1` | `#FF8A5C` |
| `--gc-hp-ok-2` | `#1F8A47` | `--gc-hp-low-2` | `#C2410F` |
| `--gc-hp-mid-1` | `#FFD66B` | `--gc-hp-trail` | `#F7C6A8` |
| `--gc-hp-mid-2` | `#D99A00` | `--gc-star-off` | `#6A625A` |
| | | `--gc-star-on` | `var(--gc-gold-2)` |

Hijau penuh sekarang `#6BE39B` (144, 68 %, 65 %) digeser ke `#5CC47E` (138, 46 %, 56 %): tidak lagi mendekati neon.
Palung semua bar = `--gc-lacquer-lo`.

### 5.9 Warna tipe (18) dan tinta per tipe

`games/data/gc-cards.js` `TYPE_COLOR` tetap satu-satunya sumber; CSS mendapat salinan sebagai `--gc-type-<tipe>`
(hukum M1 memeriksa keduanya sama). Kolom "tinta" adalah warna teks untuk tulisan yang duduk langsung di atas warna
tipe (tombol Tebak Tipe), dipilih yang rasionya lebih tinggi.

| Tipe | Sekarang | Usulan | HSL usulan | Tinta | Rasio |
|---|---|---|---|---|---|
| normal | `#8A8F6A` | tetap | 68, 15, 49 | tinta | 5,4 |
| fire | `#E8541E` | tetap | 16, 81, 51 | tinta | 5,0 |
| water | `#2F7FE0` | tetap | 213, 74, 53 | tinta | 4,5 |
| grass | `#3E9B3A` | tetap | 118, 46, 42 | tinta | 5,2 |
| electric | `#C99A00` | tetap | 46, 100, 39 | tinta | 7,0 |
| ice | `#2FA6B8` | tetap | 188, 59, 45 | tinta | 6,3 |
| fighting | `#C0392B` | tetap | 6, 63, 46 | krem | 5,4 |
| poison | `#8E44AD` | `#8A2D5F` (anggur) | 328, 51, 36 | krem | 8,0 |
| ground | `#B07A2A` | tetap | 36, 61, 43 | tinta | 4,9 |
| flying | `#5B7BD5` | tetap | 224, 59, 60 | tinta | 4,6 |
| psychic | `#E0457B` | tetap | 339, 71, 57 | tinta | 4,6 |
| bug | `#7A9A12` | tetap | 74, 79, 34 | tinta | 5,6 |
| rock | `#9A8540` | tetap | 46, 41, 43 | tinta | 5,0 |
| ghost | `#5D4E8C` | `#2D5F63` (asap teal) | 184, 38, 28 | krem | 6,6 |
| dragon | `#5B3FD1` | `#136B4F` (giok tua) | 161, 70, 25 | krem | 5,9 |
| dark | `#4A4058` | `#3E3631` (arang hangat) | 23, 12, 22 | krem | 10,8 |
| steel | `#6E8494` | tetap | 205, 15, 51 | tinta | 4,7 |
| fairy | `#D9579E` | tetap | 327, 63, 60 | tinta | 5,0 |

Supaya empat tipe yang berubah tetap terbaca sebagai tipenya walau warnanya baru:
- ikon tipe (SVG di `TYPE_SVG`, tidak berubah) tetap pembeda utama;
- Racun (anggur gelap) dan Peri (merah muda terang) dibedakan oleh terang-gelap (L 36 % vs 60 %), Psikis vs Peri
  sudah beda sekarang;
- Naga (giok tua, L 25 %) dan Rumput (L 42 %, hue 118) dibedakan oleh terang-gelap dan ikon;
- Hantu (teal gelap) dan Es (teal terang, L 45 %) dibedakan oleh terang-gelap;
- tekstur kartu per tipe dari `texture()` ikut berubah otomatis karena memakai `TYPE_COLOR`.
Ini mengubah identitas warna Pokémon yang dikenal anak. Keputusan akhir di 15, K1.

Warna kartu bantuan `SUP_COLOR` (12, di `games/gym-card.js:229`): semua tetap kecuali `skip` `#5B6FD0` ->
`#3F68A8` (217, 45 %, 45 %, krem 5,1). `typeQuiz` `#D2478F` tetap (tidak ada teks langsung di atasnya).

### 5.10 Status di kartu arena (6)

| Token | Sekarang | Usulan | Teks |
|---|---|---|---|
| `--gc-st-shield` | `#1866C7` | `#2B66B8` | krem |
| `--gc-st-stun` | `#C99A00` | `#C99A00` | tinta (sekarang putih 2,6, gagal) |
| `--gc-st-down` | `#6B5B4B` | `#6B5B4B` | krem |
| `--gc-st-boost` | `#E8541E` | `#C2410F` | krem (sekarang putih di `#E8541E` 3,7, gagal) |
| `--gc-st-poison` | `#6A3A8C` | `#8A2D5F` | krem |
| `--gc-st-sleep` | `#4A5D75` | `#514B45` | krem |

### 5.11 Gerak dan ukuran (9)

| Token | Nilai | Arti |
|---|---|---|
| `--gc-dur-press` | `90ms` | turun saat ditekan (sudah dipakai sebagai angka lepas di `.gc-btn`) |
| `--gc-dur-glow` | `180ms` | masuk dan keluar cahaya keadaan (opacity) |
| `--gc-dur-breath` | `2400ms` | denyut cahaya saran (opacity) |
| `--gc-num-arena` | `14px` | angka lencana terkecil di kartu arena |
| `--gc-num-hand` | `10px` | angka lencana terkecil di kartu tangan |
| `--gc-num-hud` | `16px` | angka LP terkecil |
| `--gc-frame` | `.14em` | tebal bingkai logam kartu |
| `--gc-frame-hand` | `.12em` | tebal bingkai di tangan (tetap >= 1 px pada huruf 6,6 px) |
| `--gc-target` | `48px` | sisi terkecil target sentuh |

`--gc-ease` dan `--gc-ease5` yang ada dipakai ulang.

Jumlah: 10 + 23 + 8 + 7 + 10 + 5 + 6 + 9 + 18 + 6 + 9 = **111 token CSS** (`--gc-*`), ditambah 12 warna kartu bantuan
di data JS (`SUP_COLOR`), satu di antaranya berubah.

### 5.12 Pemetaan tingkat kartu

Kelas baru yang ditulis `monCard` (perubahan JS hanya nama kelas): `gk-s0`, `gk-s1`, `gk-s2` dari `live.evo`
(0 bila kartu di tangan), di samping `gk-look-<look>` yang sudah ada. Tingkat mengikuti tahap evolusi yang terjadi di
permainan, bukan `d.tier` paket (lihat 15, K2).

| Tingkat | Syarat di kode | Bingkai luar (border-box) | Trim dalam | Mahkota di tengah atas | Cahaya rarity (di belakang gambar) |
|---|---|---|---|---|---|
| Dasar | `gk-s0`, `look: base` | `--gc-bevel-bronze` | `--gc-emboss-dark` | tidak ada | `--gc-rar-base` |
| Evolusi 1 | `gk-s1`, `look: evo` | `--gc-bevel-silver` | `--gc-emboss-dark` + garis `--gc-silver-3` 1 px | 1 paku perak | `--gc-rar-evo1` |
| Evolusi 2 | `gk-s2`, `look: evo` | `--gc-bevel-gold` | `--gc-emboss-dark` + garis `--gc-gold-3` 1 px | 2 paku emas | `--gc-rar-evo2` |
| Tahap kuat tanpa spesies baru | `look: power` (PRD-81 bagian 16 menyatakan tidak lagi terjadi di paket; tetap ditangani) | menurut `gk-s1` / `gk-s2` | sama | sama | sama |
| Mega | `look: mega` | `--gc-bevel-gold` | cincin dalam `--gc-bevel-rose` .06em | permata batu kunci (bulat, `--gc-rose-2` dengan sorot `--gc-gold-1`) | `--gc-rar-mega` |
| Gigantamax | `look: gmax` | `--gc-bevel-crimson` | cincin dalam `--gc-bevel-gold` .06em | mahkota bergerigi `--gc-crimson-2` | `--gc-rar-gmax` |
| Kartu bantuan | `.gk-sup` | `--gc-bevel-iron` | `--gc-emboss-dark` | tidak ada | tidak ada; warna efek hanya di jendela dan pita |
| Belakang kartu | `.gk-back` | `--gc-bevel-iron` | pola batu `--gc-stone-vein` | tidak ada | tidak ada |

Badan kartu tetap gradien warna tipe `--t` (identitas tipe), di dalam bingkai logam. Paku dan mahkota digambar
dengan gradien di `::before` (tanpa elemen baru).

### 5.13 Pemetaan pelatih dan legenda

| Siapa | Syarat di kode | Bingkai | Cahaya |
|---|---|---|---|
| Gym pemula | `gymLevel(t) === 'pemula'` | `--gc-bevel-bronze` | tidak ada |
| Gym penantang | `'penantang'` | `--gc-bevel-silver` | tidak ada |
| Gym juara (pemimpin terakhir, Rival, Roket) | `'juara'` | `--gc-bevel-gold` | `--gc-rar-evo2` pelan di belakang wajah |
| Gym terkunci | `aria-disabled="true"` | `--gc-bevel-iron`, wajah tetap `grayscale(1)` (sudah ada) | tidak ada |
| Gym sudah dimenangkan | `.won` | bingkai menurut tingkat + pelat bintang `--gc-gold-2` | tidak ada |
| Pemain sendiri (Petualangan), Pemain 1 | `.gc-side.me`, kursi 0 | cincin potret `--gc-seat1-*` dengan sorot `--gc-gold-1` | `--gc-glow-live` saat giliran (Lawan Teman) |
| Lawan komputer | `.gc-side.op`, Petualangan | cincin potret menurut tingkat gym (perunggu, perak, emas) | tidak ada |
| Pemain 2 | `.gc-side.op`, Lawan Teman | cincin potret `--gc-seat2-*` | `--gc-glow-live` saat giliran |
| Legenda (PRD-83) | `.gc-legend-line .gc-legend-art` dan token untuk `gym-legend.css` | dasar `--gc-stone-deep`, bingkai `--gc-bevel-gold` | `--gc-rar-legend` |

## 6. Aturan komposisi lapisan

Setiap komponen ditulis dalam urutan lima lapisan dari permintaan P10. Agar murah, lapisan tidak menambah elemen DOM:
setiap lapisan dipetakan ke mekanisme CSS di elemen yang sudah ada.

| Lapisan | Isi | Mekanisme CSS |
|---|---|---|
| L1 tekstur dasar | batu, pernis, perkamen, warna tipe | lapisan `background` paling bawah pada `padding-box` (`--gc-stone-grain`, `--gc-stone-vein`, gradien) |
| L2 bayangan dalam / bevel | pahatan, timbul | `box-shadow: inset ...` (`--gc-emboss*`, `--gc-inset-*`) |
| L3 bingkai ornamen | logam berbevel, paku, mahkota | `border: <tebal> solid transparent` + `background: <isi> padding-box, var(--gc-bevel-*) border-box` (bekerja dengan `border-radius`, berbeda dengan `border-image`); ornamen sudut di `::before` dengan gradien radial/konik, `pointer-events: none` |
| L4 isi dan huruf | gambar, nama, angka | elemen anak yang ada, `z-index` di atas L1-L3 |
| L5 cahaya aktif | cahaya keadaan dan rarity | `box-shadow` luar statis yang ditukar per kelas, atau `::after` dengan cahaya tetap dan `opacity` yang dianimasikan; untuk kartu arena, cahaya di `.gc-slot::after` (pembungkus yang sudah ada, karena `.gk` memotong isinya dengan `overflow: hidden`) |

Batas per elemen:
- paling banyak 4 lapisan `background` (L1 + L3), 4 entri `box-shadow` (L2 + L5), 2 pseudo-elemen;
- `mix-blend-mode` hanya di kartu arena dan kartu besar di overlay (paling banyak 2 per kartu: cahaya dan kilau);
  kartu di tangan 0;
- `filter` hanya pada gambar Pokémon di kartu arena dan overlay (`drop-shadow`), tidak di kartu tangan (bayangan
  `.gk-shadow` yang sudah ada cukup).

Hierarki fokus (P3):
- ornamen L1 dan L3 tidak boleh lebih kontras dari isi: guratan batu alpha <= .07, butiran opacity <= .35;
- ornamen tidak pernah di atas kartu aktif, bar HP, atau tombol Selesai (`z-index` lebih rendah, hukum K16 tetap);
- kartu aktif dan bar HP memakai stop paling terang dan cahaya keadaan, latar meja digelapkan pelan di tepi
  (vinyet `radial-gradient` statis di `.gc-arena`, alpha <= .35).

## 7. Komponen satu per satu

Singkatan ukuran: B1 390x844, B2 844x390 (cabang `max-height: 520px`), B3 1000x656 (cabang landscape
`min-height: 521px`), B4 1280x800, B5 800x1280. 320x568 tetap diuji sebagai regresi. Ukuran yang tidak disebut
tetap seperti sekarang (tabel 2.2).

Keadaan: diam, bisa dimainkan, aktif/terpilih, mati, tertekan, K.O. "Tidak berlaku" ditulis bila keadaan itu tidak
ada untuk komponen tersebut.

### 7.1 Permukaan meja

Sekarang: `.gc-table` gradien tipis di atas gambar gym; `.gc-arena` radial putih; `.gc-slot::before` elips bayangan.

| Lapisan | Isi |
|---|---|
| L1 | gambar gym tetap (`--gc-arena-bg`); di atasnya vinyet hangat statis `radial-gradient(ellipse 75% 65% at 50% 55%, transparent 55%, rgba(31,27,24,.35) 100%)` menggantikan radial putih `.gc-arena` |
| L2 | tidak ada (latar adalah gambar) |
| L3 | alas batu di bawah tiap slot: `.gc-slot::before` menjadi elips batu `--gc-bevel-stone` dengan butiran, tinggi 18 % lebar kartu, tepi atas `--gc-stone-hi`, bayangan `--gc-drop`; menggantikan elips bayangan polos |
| L4 | kartu |
| L5 | cahaya keadaan kartu arena di `.gc-slot::after` (7.6) |

Keadaan: diam = alas terlihat walau slot kosong (pengganti kotak kosong: slot kosong menunjukkan alas saja, tanpa
garis kotak); K.O. = alas tetap, kartu jatuh seperti sekarang. Lain tidak berlaku.

Ukuran: alas lebar 84 % kartu arena; B1 155x28, B2 100x18, B3 140x25, B4 172x31, B5 235x42 (dari ukuran kartu 2.2).
Posisi `.gc-slot` tidak berubah.

### 7.2 Panel HUD dengan bingkai potret

Sekarang: `.gc-side` putih radius 16; `.gc-face` lingkaran dengan cincin 3 px emas/biru.

| Lapisan | Isi |
|---|---|
| L1 | batu: `--gc-stone-grain` di atas `--gc-bevel-stone` |
| L2 | `--gc-emboss-dark`, sisi bawah lebih gelap |
| L3 | bingkai 3 px `--gc-bevel-iron` (lawan Petualangan: logam tingkat gym, 5.13), sudut kiri atas dan kanan bawah dengan paku kecil di `::before`; bingkai potret = cincin logam 4 px (kursi atau tingkat) di `border-box` lingkaran, cincin dalam gelap 1 px `--gc-lacquer-lo` supaya tidak ada tepi putih di antara wajah dan cincin |
| L4 | nama krem 15/18 px, angka LP krem, bar LP, titik jagoan, bintang |
| L5 | `--gc-glow-live` saat giliran pemain itu (Lawan Teman), menggantikan `0 0 0 4px #F5B400` |

Keadaan:
- diam: seperti di atas;
- aktif (giliran, Lawan Teman): L5 menyala, masuk 180 ms opacity;
- kena (`.hit`): goyang `gcHudHit` tetap (transform), angka berkedip `gcNumHit` tetap (warna + transform);
- pulih (`.heal`): `gcHeal` sekarang menganimasikan `filter` dengan hijau neon; diganti kilau opacity di `::after`
  dengan `--gc-hp-ok-1` (bagian 9);
- mati, tertekan, K.O.: tidak berlaku (HUD tidak bisa diketuk).

Ukuran (lebar HUD tetap seperti aturan sekarang): wajah B1 40, B2 40, B3 52, B4 64, B5 64 px (tidak berubah, hukum
M18); cincin 4 px di luar lingkaran itu (diameter luar 48 / 48 / 60 / 72 / 72). Tinggi HUD bertambah paling banyak
6 px karena bingkai 3 px; hukum K16 (tidak menimpa kartu) harus tetap lulus.

Hijab: `faceFit()` dan `--z/--oy` tidak disentuh; lingkaran dalam tidak mengecil; potret hijab diperiksa di
screenshot nama dan meja Lawan Teman.

### 7.3 Bar HP kartu

Sekarang: `.gc-hpbar` 18 px, palung `#1B2A3D`, cincin putih 2 px, angka putih stroke di atas isi.

| Lapisan | Isi |
|---|---|
| L1 | palung `--gc-lacquer-lo` |
| L2 | `--gc-inset-deep` (palung dipahat) |
| L3 | bingkai 2 px `--gc-bevel-iron` di `border-box` (pengganti cincin putih); ujung kiri sebuah pelat lambang HP kecil (8, lambang) |
| L4 | isi `.fl` gradien `--gc-hp-ok-1 -> --gc-hp-ok-2` (sedang: `--gc-hp-mid-*`, rendah: `--gc-hp-low-*`), jejak `.tr` `--gc-hp-trail`; kilau atas 3 px `rgba(255,236,190,.4)` |
| L5 | rendah: denyut opacity yang sekarang (`gcLowHp`) tetap tetapi hanya 3 kali lalu berhenti (bukan tanpa henti) |

Angka "HP x / y" pindah dari atas isi ke pelat pernis di ujung kanan bar (krem di pernis 15,3), sehingga tidak
bergantung pada stroke. Bar tetap satu elemen `hpBar()`; pelat = `.gc-hpn` yang sudah ada, diberi latar pernis.

Keadaan: diam, kena (jejak menyusul 420 ms, sudah ada), rendah, K.O. (isi 0, pelat angka tetap). Bisa dimainkan,
aktif, mati, tertekan tidak berlaku.

Ukuran: tinggi B1 18, B2 14, B3 18, B4 20, B5 22 px; angka `--gc-num-arena` (14 px) kecuali B2 12 px dengan pelat
kontras >= 7 (lihat 8.3 untuk alasan batas B2).

### 7.4 Bar LP

Sekarang: `.gc-lpbar` 12-14 px, palung `#DCE6F1` terang di HUD putih.

| Lapisan | Isi |
|---|---|
| L1 | palung `--gc-lacquer-lo` |
| L2 | `--gc-inset-deep` |
| L3 | bingkai 2 px `--gc-bevel-gold` (pengganti kotak terang), ujung kiri lencana "LP" kecil berbentuk perisai emas |
| L4 | isi `--gc-hp-ok-*` (rendah <= 30 %: `--gc-hp-low-*`), jejak `--gc-hp-trail`; angka LP krem `--gc-num-hud` di samping bar (pelat sudah batu) |
| L5 | kena: goyang HUD (sudah ada); pulih: kilau opacity |

Keadaan: diam, kena, pulih, rendah. Lain tidak berlaku.

Ukuran: tinggi B1 12, B2 12, B3 14, B4 16, B5 16 px; angka LP B1 17 px (sekarang 17), B2 20, B3 20, B4 24, B5 24.

### 7.5 Bar bintang tenaga

Sekarang: 4 bintang clip-path, mati `#C9D6E6` (terang di HUD putih), nyala `#F5B400`.

| Lapisan | Isi |
|---|---|
| L1 | rel batu dipahat di belakang 4 bintang (`--gc-stone-lo`, `--gc-inset-soft`), satu latar di `.gc-starbar` |
| L2 | bintang mati: `--gc-star-off` dengan sorot atas tipis (gradien di bintang itu sendiri) |
| L3 | tidak ada bingkai terpisah (rel sudah bingkai) |
| L4 | bintang nyala: gradien `--gc-gold-1 -> --gc-gold-3` |
| L5 | bintang yang baru menyala: sekali skala 1 -> 1,25 -> 1 dalam 240 ms (transform), tanpa box-shadow |

Keadaan: diam (mati/nyala), baru menyala. Lain tidak berlaku.

Ukuran bintang: B1 14, B2 12, B3 18, B4 22, B5 22 px (sekarang). Kontras bintang mati terhadap rel >= 3:1 (objek
grafis, WCAG 1.4.11): `#6A625A` di `#2E2925` dihitung 2,9, jadi rel memakai `--gc-stone-deep` di bawah bintang
(rasio 3,3). Angka ini dicek ulang dengan pixel di hukum M8.

### 7.6 Kartu jagoan

Sekarang: lihat 2.3 baris "Kartu" sampai "Gigantamax".

Lapisan:

| Lapisan | Isi |
|---|---|
| L1 | badan gradien tipe `--t` seperti sekarang; `::before` garis miring putih diganti `--gc-brush` + butiran tipe (`--gk-tex`, sudah ada) |
| L2 | `--gc-emboss-dark` di tepi dalam (pengganti tepi dalam putih `.08em`); jendela gambar `--gc-inset-deep` |
| L3 | bingkai logam `--gc-frame` per tingkat (5.12) di `border-box`; paku dan mahkota di `::before` |
| L4 | kepala, jendela, baris jurus, kaki (urutan anatomi PRD-81 4.1 tetap) |
| L5 | arena: cahaya keadaan di `.gc-slot::after`; tangan: `box-shadow` luar statis per kelas `.can` / `.tip` |

Bagian-bagian:
- Kepala `.gk-head`: pelat pernis `--gc-lacquer -> --gc-lacquer-lo` (pengganti dongker), garis bawah 1 px logam
  tingkat; nama krem; ikon tipe dalam cincin logam tingkat (pengganti cincin putih `.07em`); lencana HP lambang di
  kanan (8.2).
- Jendela gambar `.gk-win`: dipahat (`--gc-inset-deep`), latar tekstur tipe tetap; cahaya rarity tingkat sebagai
  lapisan latar paling atas jendela di belakang gambar (pengganti `.gk-win::before` berdenyut untuk Mega/Gmax/aura).
- Baris jurus `.gk-atk`: pelat pernis (pengganti dongker), permata biaya di kiri, nama krem di tengah, perisai
  kerusakan di kanan (8.1, 8.3).
- Kaki `.gk-foot`: simbol kuat/lemah tetap; `+` memakai `--gc-hp-ok-1` (pengganti `#9BEA5B`), `-` memakai
  `--gc-hp-low-1`; titik evolusi `.gk-evo` tetap.
- Holo `.gk-holo`: stop pelangi diganti logam hangat `#FFE7A3, #F7C6A8, #F2C14E, #9FD3D6, #FFE7A3` (tanpa violet, tanpa
  hijau neon); hanya di kartu arena dan overlay; opacity: evo1 .14, evo2 .22, Mega .3, Gmax .3, dasar 0.
- Kilau kaca `.gk-win::after`: tetap di kartu arena dan overlay, tidak di tangan.

Keadaan:

| Keadaan | Di arena | Di tangan |
|---|---|---|
| diam | bingkai tingkat, cahaya rarity, orbit cahaya pelan (hanya 2 kartu arena) | bingkai tingkat, tanpa blend, tanpa orbit, ikon tipe diam |
| bisa dimainkan | `.can-atk`: `--gc-glow-active` di `.gc-slot::after` | `.can`: `--gc-glow-play` |
| aktif / terpilih | `.tip` (jurus saran): `--gc-glow-tip` dengan denyut opacity | `.tip`: terangkat 14 % (sudah ada) + `--gc-glow-tip` statis |
| mati | lawan dan bukan giliran: bingkai tetap, tanpa cahaya | `.no`: badan `saturate(.55) brightness(.8)` diganti lapisan gelap statis `rgba(23,19,15,.35)` di `::after` (bukan filter), lencana angka tetap penuh kontras (8.4) |
| tertekan | kartu arena yang bisa menyerang: turun 2 px dan bayangan jatuh memendek (transform), 90 ms | `:active`: angkat dan besar 1,12 (sudah ada, transform) |
| K.O. | jatuh abu-abu 900 ms yang ada (`koFx`, satu kali, filter pada satu kartu; dikecualikan di anggaran); alas tetap | tidak berlaku |

Ukuran: ukuran kartu tidak berubah. Tebal bingkai `.14em`: B1 2,6 px, B2 1,7 px, B3 2,3 px, B4 2,9 px, B5 3,9 px;
di tangan `.12em`: B1 0,9 px dibulatkan ke 1 px minimum (`max(1px, .12em)`).

### 7.7 Kartu bantuan

Sekarang: `.gk-sup`, jendela radial putih, pita dongker dengan border putih, teks di kotak `#F4F6FA`.

| Lapisan | Isi |
|---|---|
| L1 | badan gradien warna efek `SUP_COLOR` (seperti sekarang) |
| L2 | `--gc-emboss-dark`; jendela ikon dipahat |
| L3 | bingkai `--gc-bevel-iron` |
| L4 | ikon efek (SVG yang ada), pita, teks aturan di pelat perkamen `--gc-parch` dengan tinta (15,1) |
| L5 | sama dengan kartu jagoan di tangan (`.can`, `.tip`) |

Pita `.gk-rib`: pelat pernis dengan bingkai 1 px `--gc-bevel-gold` (pengganti border putih), huruf krem.
Jendela: radial `--gc-parch -> color-mix(--t 28%, --gc-parch)` (pengganti putih).

Keadaan: sama dengan kartu di tangan; di overlay pratinjau (`preview()`), kartu besar memakai cahaya overlay arena.
Tidak ada cahaya rarity dan tidak ada holo.

Ukuran: sama dengan kartu jagoan.

### 7.8 Baki, sumur tangan, soket dek

Sekarang: `.gc-tray` dongker; kartu di tengah; kiri dan kanan kosong di B2 dan B3; dek tidak terlihat.

Struktur (tanpa mengubah posisi grid):
- Baki `.gc-tray` = lempeng batu.
- Sumur tangan = latar `.gc-hand` yang dipahat, selebar seluruh ruang di antara tepi kiri baki (atau Keluar di
  Lawan Teman) dan soket dek; kartu tetap dikipas oleh `layoutHand()` yang sama. Sisi kosong sumur terbaca sebagai
  ceruk yang dirancang, bukan ruang mati.
- Soket dek = satu elemen baru `.gc-deck` (span, `aria-hidden="true"`, tidak bisa diketuk) di kiri tombol Selesai,
  menunjukkan tumpukan belakang kartu (`.gk-back` mini, 3 lapis bayangan statis) dan angka jumlah kartu dek
  `P.deck.length`. Diperbarui di `render()` pada baris yang sudah mengisi baki. Ini satu-satunya tambahan DOM di meja
  (dua elemen per baki). Pembaca layar sudah mendengar keadaan lewat teks pelatih; angka dek ditambah ke label baki.

| Lapisan | Baki | Sumur tangan | Soket dek |
|---|---|---|---|
| L1 | `--gc-stone-grain` + `--gc-bevel-stone` | `--gc-stone-deep` | `--gc-stone-deep` |
| L2 | `--gc-emboss-dark` (tepi atas terang krem 1 px, bukan putih) | `--gc-inset-deep` | `--gc-inset-deep` |
| L3 | rel atas 3 px `--gc-bevel-iron` (pengganti `border-top #2E4476`); di Lawan Teman rel baki yang menyala `--gc-bevel-gold` | sudut membulat 14 px, tanpa garis | bingkai 2 px `--gc-bevel-iron` |
| L4 | isi | kartu | tumpukan + angka krem `--gc-num-hand` minimal 12 px |
| L5 | baki giliran (Lawan Teman): rel emas; baki bukan giliran: kartu kusam (sudah ada, `opacity .45` + `saturate(.5)`; filter ini statis, tidak dianimasikan) | tidak ada | tidak ada |

Keadaan: diam, giliran (Lawan Teman), bukan giliran. Dek kosong: soket menunjukkan dasar batu dengan angka 0, bukan
kotak kosong bergaris. Tertekan dan K.O. tidak berlaku.

Ukuran soket dek: B1 40x56, B2 34x48, B3 48x66, B4 56x78, B5 60x84 px. Lebar sumur = lebar baki dikurangi padding,
soket, dan Selesai. Tinggi baki tidak berubah lebih dari 4 px (rel atas). Hukum M16: sumur + soket + Selesai menutup
>= 90 % lebar dalam baki.

### 7.9 Tombol Selesai dan Keluar

Sekarang: Selesai emas `#FFD34D -> #D99A00` dengan bibir `#A87400`, mati dongker, saran = box-shadow berdenyut tanpa
henti. Keluar putih ghost, tertekan `scale(.96)`.

Selesai (aksi utama):

| Lapisan | Isi |
|---|---|
| L1 | `--gc-bevel-gold` + `--gc-brush` |
| L2 | `--gc-emboss` (sorot krem di atas, gelap di bawah) |
| L3 | bingkai 2 px `--gc-gold-4` (garis cetak logam), bibir `--gc-lip-gold` |
| L4 | "Selesai" tinta 17 px (tinta di emas-3 5,6 sebagai stop terburuk) |
| L5 | saran (`.tip`): `::after` dengan cahaya `--gc-glow-tip` tetap, denyut opacity 2,4 dtk (pengganti `gcEndPulse` box-shadow) |

Keluar (aksi sekunder):

| Lapisan | Isi |
|---|---|
| L1 | `--gc-bevel-iron` dibatasi ke stop `#5E5750 -> #3A3530` (krem 6,5 di stop terburuk) |
| L2 | `--gc-emboss-dark` |
| L3 | bingkai 2 px `--gc-iron-4`, bibir `--gc-lip-stone` |
| L4 | "Keluar" krem 16 px |
| L5 | tidak ada |

Keadaan (keduanya):
- diam: bibir 4 px terlihat;
- tertekan (`:active`): muka turun 3 px (`translateY(3px)`), bibir 4 px -> 1 px, sorot dalam meredup; 90 ms masuk,
  140 ms keluar; transform + box-shadow satu kali (bukan berulang);
- mati (Selesai bukan giliran): `--gc-bevel-stone`, teks `--gc-mute` (5,6), bibir `--gc-lip-stone`, tanpa cahaya;
- saran: hanya Selesai, L5;
- K.O.: tidak berlaku.

Ukuran (tidak mengecil): Selesai 96x64 di semua ukuran, Lawan Teman B2 84x48 (sudah ada); Keluar tinggi 48, lebar
mengikuti teks (81 px sekarang). Bibir di luar kotak sentuh tidak dihitung; kotak sentuh tetap >= 48 (K12).

### 7.10 Tombol di overlay soal dan pemilih jurus

Sekarang: panel `.gc-q` putih radius 22; pilihan `.gc-choice` `#F7FAFE`; benar hijau; Tebak Tipe putih di atas warna
tipe; tombol jurus `.gc-atkbtn` dongker; bar waktu `.gc-timer` terang.

Panel soal `.gc-q`, `.gc-result`:

| Lapisan | Isi |
|---|---|
| L1 | perkamen `--gc-parch -> --gc-parch-lo` + butiran sangat tipis (opacity .15) |
| L2 | `--gc-emboss` |
| L3 | bingkai 4 px `--gc-bevel-gold`, paku di 4 sudut (`::before`) |
| L4 | soal tinta, label `--gc-mute-lt` |
| L5 | tidak ada |

Pilihan jawaban `.gc-choice`:

| Lapisan | Isi |
|---|---|
| L1 | ubin batu terang: `linear-gradient(#EFE3C8, #DCCBA6)` (diturunkan dari perkamen; tinta >= 12) |
| L2 | `--gc-emboss` |
| L3 | bingkai 2 px `--gc-bevel-bronze`, bibir `0 3px 0 var(--gc-bronze-4)` |
| L4 | angka tinta 26 px |
| L5 | benar: bingkai `--gc-bevel-gold` + cahaya `0 0 0 4px rgba(92,196,126,.45)` statis; salah dipilih (`.was`): bingkai `--gc-bevel-iron`, opacity .7 (sudah ada) |

Tebak Tipe `.gc-choice.type`: badan warna tipe dengan tinta per tipe dari 5.9 (perbaikan kontras Listrik 2,59 ->
7,0), bingkai `--gc-bevel-bronze`.

Tombol jurus `.gc-atkbtn`: pelat pernis, bingkai 2 px `--gc-bevel-gold`, permata biaya dan perisai kerusakan memakai
lencana 8.1/8.3 versi besar; mati: bingkai besi, teks `--gc-mute`; saran `.tip`: `--gc-glow-tip`; teks butuh bintang
`.gc-need` `--gc-goldtext` (10,3 di batu gelap; di pernis lebih tinggi).

Bar waktu `.gc-timer`: palung `--gc-lacquer-lo` dipahat, isi `--gc-hp-ok-*` lalu `--gc-hp-mid-*` (zona +1), garis
tengah krem 3 px (pengganti putih), angka detik tinta di pelat kecil perkamen.

Keadaan semua tombol: diam, tertekan (muka turun 2 px, bibir 3 -> 1 px, 90 ms), mati (besi, `--gc-mute`), terpilih
(benar/salah seperti di atas). K.O. tidak berlaku.

Ukuran: pilihan min-tinggi 60 (tetap); tombol jurus min-tinggi 60 (tetap); panel lebar `min(560px, 100%)` (tetap).

### 7.11 Banner dan pita lewat

Banner `.gc-banner span` (pil biru / emas):

| Lapisan | Isi |
|---|---|
| L1 | pernis `--gc-lacquer` (biasa) atau `--gc-bevel-gold` (`.gold`) |
| L2 | `--gc-emboss-dark` / `--gc-emboss` |
| L3 | bingkai 2 px `--gc-bevel-gold` (biasa) atau `--gc-gold-4` (`.gold`) |
| L4 | krem di pernis (15,3) atau tinta di emas (5,6) |
| L5 | tidak ada |

Pita lewat `.gc-sweep`: warna per jenis tetap (tidak ada yang violet), tetapi rel atas-bawah 7 px menjadi logam
disikat per jenis: K.O. `--gc-bevel-crimson`, SANGAT EFEKTIF dan KOMBO `--gc-bevel-gold`, DITAHAN, CUACA, TERTIDUR
`--gc-bevel-silver`, BANGKIT dan BONUS `--gc-bevel-bronze`. Garis laju putih opacity .22 diganti krem `--gc-gold-1`
opacity .22. Stroke teks `#13233A` (dongker) diganti `--gc-ink`. Animasi pita (transform, dua easing per segmen)
tidak diubah; hukum pita di `qa-prd81` tetap.

Cut-in evolusi `.gc-cutin-band`: cincin putih 6 px diganti rel 6 px `--gc-bevel-gold` atas dan bawah. Koin
`.gc-coin`: border putih 4 px diganti bingkai `--gc-bevel-gold` 4 px dengan bibir `--gc-gold-4`.

Keadaan: hanya muncul-lewat-hilang (gerak yang ada). Gerak kurang: memudar (sudah ada di `sweep()`).

Ukuran: tidak berubah.

### 7.12 Layar nama (Lawan Teman)

Sekarang: `.gc-pl` putih dengan garis atas 6 px warna kursi; `.gc-nm` isian `#F6F9FC`; `.gc-av` lingkaran dengan
cincin `#C5D3E4`, terpilih cincin emas 4 px.

| Bagian | L1 | L2 | L3 | L4 | L5 |
|---|---|---|---|---|---|
| Bagian pemain `.gc-pl` | perkamen | `--gc-emboss` | bingkai 3 px `--gc-bevel-iron`, rel atas 6 px kursi (`--gc-seat1-*` / `--gc-seat2-*` sebagai logam) | judul tinta 18 px | tidak ada |
| Isian nama `.gc-nm` | `--gc-parch-lo` | `--gc-inset-soft` (dipahat) | bingkai 2 px `--gc-bronze-3` | teks tinta 20 px | fokus: `outline 3px var(--gc-gold-3)` (pengganti biru `#2F7BE0`; garis fokus keyboard tetap terlihat, kontras emas-3 di perkamen 3,1 >= 3) |
| Avatar `.gc-av` | latar radial `--gc-parch -> --gc-parch-lo` (pengganti `#fff -> #D6E6F7`) | `--gc-inset-soft` | cincin 3 px `--gc-bevel-iron` | wajah (tidak berubah) | terpilih: cincin `--gc-bevel-gold` 4 px + `--gc-glow-play` |

Keadaan avatar: diam, terpilih, tertekan (`scale .96`, sudah ada). Mati dan K.O. tidak berlaku.

Ukuran: avatar >= 56 px (tetap), grid tetap. Hijab: 3 avatar `hijab-girl-*` tetap satu-satunya wajah perempuan
(`AVATARS`, `games/gym-card.js:78-83`); bingkai tidak memotong lebih banyak dari sekarang.

### 7.13 Daftar tim, pilihan mode, daftar gym, layar versus, pemilih mode Gym

Bar atas `.gc-bar` (semua layar mulai): pelat batu `--gc-bevel-stone`, judul krem 22 px, tombol Kembali gaya Keluar
(7.9). Dok bawah `.gc-dock`: gradien ke batu (pengganti gradien ke putih), tombol utama gaya Selesai.

Paket tim `.gc-pack`:
- L1 gradien `--t` tetap; L2 `--gc-emboss-dark`; L3 bingkai 3 px `--gc-bevel-bronze`; jendela seni `.gc-pack-art`
  dipahat `--gc-inset-deep` (pengganti tepi dalam putih); pelat nama `--gc-lacquer` dengan krem;
- terpilih `.on`: bingkai `--gc-bevel-gold` + `--gc-glow-play` (pengganti `0 0 0 3px #fff`); centang `.gc-pack-ok`
  di cincin `--gc-gold-4` (pengganti cincin putih);
- tertekan `scale(.97)` (sudah ada); mati tidak berlaku.

Kartu mode `.gc-mode` (Petualangan emas, Lawan Teman jingga): warna tetap; tambah bingkai 4 px logam (emas /
merah-tembaga) dan `--gc-emboss`; jendela `.gm-art` dipahat (pengganti tepi dalam putih). Pelat judul krem di pernis.

Kartu gym `.gc-tcard`: bingkai tingkat dari 5.13; jendela `.gt-art` dipahat; lencana tipe `.gt-badge-type` cincin
logam tingkat (pengganti `0 0 0 2px #fff`); pelat bintang `.gt-stars` pernis; kunci `.gt-lock` batu gelap
`rgba(31,27,24,.6)` (pengganti `rgba(13,24,40,.55)` dongker); keadaan terkunci = bingkai besi.

Layar versus `.gc-vs` dan pemilih mode Gym `#gm-mode`: latar dongker diganti batu gelap
`linear-gradient(180deg, var(--gc-stone-lo), var(--gc-stone-deep))` + butiran; tanda tangan `.gc-vs-sig` pelat
pernis dengan bingkai emas (pengganti `rgba(255,255,255,.1)` yang bersifat kaca).

Ukuran: grid `repeat(auto-fill, minmax(168px, 1fr))` tetap; tinggi kartu bertambah paling banyak 6 px oleh bingkai.

## 8. Lencana angka

Tiga bentuk, satu arti masing-masing, sama di kartu, tombol jurus, dan HUD.

### 8.1 Perisai = kerusakan jurus (`.gk-d`)
- Bentuk: perisai `clip-path: polygon(0 0, 100% 0, 100% 62%, 50% 100%, 0 62%)` dengan `--gc-bevel-gold` dan
  `--gc-emboss`; angka tinta di tengah.
- Kenapa emas dan tinta: tinta di stop terburuk emas-3 = 5,6; di emas-2 = 10,9.

### 8.2 Lambang = HP kartu (`.gk-hp b`)
- Bentuk: lambang bulat-bawah (crest) `border-radius: 40% 40% 50% 50% / 30% 30% 70% 70%` dengan `--gc-bevel-crimson`
  dibatasi ke stop `--gc-crimson-3 -> --gc-crimson-4`, angka krem (8,3 di stop terang yang dipakai).
- HP rendah (<= 1/3, kelas `.low` yang ada): angka tetap krem, lambang mendapat cincin dalam `--gc-hp-low-1` 1 px.
  Sekarang angka rendah berubah ke `#FF7B6B` di pelat gelap; diganti agar kontras tidak turun.
- Tulisan kecil "HP" tetap di dalam lambang di atas angka bila ruang cukup (arena), hilang di tangan (angka saja,
  label aria kartu sudah menyebut HP).

### 8.3 Permata = biaya bintang (`.gk-cost`)
- Bentuk: permata segi enam `clip-path` pernis dengan sisi `--gc-gold-3`, berisi bintang emas sebanyak biaya
  (simbol, bukan angka, seperti sekarang). Bintang di dalam permata minimal 8 px di arena dan 6 px di tangan.
  Bila 2 bintang tidak muat 6 px di tangan B2, permata menampilkan satu bintang dan angka "2" tinta di pelat emas
  (keputusan pemilik K3, bawaan: angka).

### 8.4 Ukuran minimum dan kontras

| Tempat | Angka (px, `font-size` terhitung) | Kotak lencana (px) | Kontras angka (rasio token) | Sekarang di ukuran terburuk |
|---|---|---|---|---|
| Kartu arena, semua ukuran kecuali B2 | >= 14 | perisai >= 22x22, lambang >= 24x24, permata >= 18x18 | >= 5,6 (perisai), >= 8,3 (lambang), bintang di permata: objek >= 3 | B3 kerusakan 13,6 px, pip 9 px |
| Kartu arena B2 | >= 12 | >= 18x18 | sama | 9,8 px, pip 7 px |
| Kartu tangan, semua ukuran | >= 10 | >= 14x14 | sama; di kartu `.no` lencana tidak ikut digelapkan | 5,4 px (B2), pip 3,7 px |
| Tombol jurus (overlay) | >= 24 | >= 40x40 | sama | 28 px, pip 18 px (sudah cukup) |
| HUD: LP | >= 16 (B1 17) | tidak berlaku | krem di batu >= 9 | 17 px |
| Bar HP kartu | >= 14 (B2 12) | pelat pernis >= 20 px tinggi | krem di pernis 15,3 | 12 px putih dengan stroke |
| Soket dek | >= 12 | 34x48 minimum | krem di batu dalam >= 13 | tidak ada |

Cara mencapai angka minimum tanpa mengubah ukuran kartu: `font-size: max(var(--gc-num-arena), .82em)` pada angka,
dan kotak lencana `max(<px>, <em>)`. Di B2 dan di tangan, baris jurus jadi sedikit lebih tinggi dan jendela gambar
(flex 1) yang mengecil. Risiko teks terpotong dicek oleh K12 (`qa-prd81`).

Nama jurus di kartu tangan (sekarang 0,6em = 4-5 px) tidak menjadi target keterbacaan; lihat 15, K3.

Kenapa B2 boleh 12 px, bukan 14: kartu arena di B2 hanya 120x168 px dengan dua baris jurus; 14 px untuk tiga
lencana per baris membuat jendela gambar < 45 % tinggi kartu. 12 px dengan kontras >= 5,6 dan huruf tebal 900
memenuhi WCAG (ukuran tidak diatur WCAG; batas ini aturan kita sendiri) dan tetap dua kali angka sekarang di tangan.

## 9. Gerak

Hanya `transform` dan `opacity` yang bergerak terus atau sering. `box-shadow`, `filter`, `background` dan properti
terdaftar yang dipakai keduanya tidak boleh dianimasikan berulang.

| Apa | Kapan | Properti | Durasi | Easing | Ulang | Gerak dikurangi |
|---|---|---|---|---|---|---|
| Tombol tertekan | `:active` | transform, box-shadow (bibir) | 90 ms masuk, 140 ms keluar | `--gc-ease` | sekali per tekan | sama (gerak kecil, umpan balik wajib) |
| Cahaya keadaan masuk/keluar (`.can`, `.can-atk`, `.live`) | ganti kelas | opacity `::after` / `.gc-slot::after` | 180 ms | `--gc-ease` | sekali | langsung (0 ms) |
| Cahaya saran (`.tip` arena, Selesai `.tip`) | selama saran | opacity .55 -> 1 | 2400 ms | `ease-in-out` | tanpa henti | diam pada opacity 1 |
| Kartu saran di tangan | `.tip` | transform naik 14 % (ada) | 280 ms | `--gc-ease` | sekali | langsung |
| Orbit cahaya kartu | diam, hanya 2 kartu arena dan kartu overlay | `--lx/--ly` hanya pada lapisan `.gk-light`/`.gk-spec`, tidak lagi pada box-shadow `.gk` | 9 s | linear | tanpa henti | mati (sudah ada) |
| Bayangan jatuh kartu | selalu | statis `--gc-drop` | - | - | - | - |
| Ikon tipe hidup (PRD-81 7.10) | hanya ikon di kepala kartu arena dan overlay | transform/opacity; `tyZap` mengganti `filter: drop-shadow` dengan opacity | seperti sekarang | seperti sekarang | tanpa henti | mati (sudah ada) |
| Cahaya ikon tipe (`tyGlow`) | hanya kepala kartu arena | opacity | 2,4 s | ease-in-out | tanpa henti | mati |
| Bintang baru menyala | event `star` | transform scale 1 -> 1,25 -> 1 | 240 ms | `--gc-ease5` | sekali | tanpa skala |
| HP rendah | `.gc-hpbar.low` | opacity | 900 ms | ease-in-out | 3 kali lalu berhenti | mati |
| Pulih (HUD, bar) | `.heal` | opacity kilau `::after` (pengganti `filter` di `gcHeal`) | 700 ms | `--gc-ease` | sekali | memudar 150 ms |
| Cahaya rarity Mega/Gmax | selalu (arena) | statis; `gkAura` (transform + opacity) tetap hanya pada lapisan jendela, tidak di tangan | 2,4 s | ease-in-out | tanpa henti | mati (sudah ada) |
| Pita lewat, banner, cut-in, koin, K.O. | event | seperti sekarang | seperti sekarang | seperti sekarang | sekali | seperti sekarang (memudar / tanpa cut-in) |

Kartu di tangan: 0 animasi berulang. Aturan `prefers-reduced-motion` yang ada (baris 206-208, 255, 433, 535, 567)
tetap, ditambah blok untuk animasi baru.

## 10. Anggaran performa

Target perangkat: tablet Android murah (misalnya 4 inti Cortex-A53, GPU Mali kelas bawah). Tidak ada perangkat di
`adb devices` (PRD README), jadi pengukuran memakai Chrome headless dengan perlambatan CPU 4x sebagai wakil, plus
angka struktural yang tidak bergantung mesin.

| Ukuran | Sekarang (2.2) | Batas |
|---|---|---|
| Animasi berjalan di meja diam (`document.getAnimations()` dalam `#gc-root`) | 69-97 | <= 24 di semua ukuran |
| Animasi berjalan berulang tanpa henti yang menyentuh `box-shadow`, `filter`, atau properti terdaftar yang dipakai `box-shadow`/`filter` | 3 jenis (`gkOrbit` lewat bayangan, `gcEndPulse`, `tyZap`) | 0 |
| Elemen dengan `mix-blend-mode` di meja | 14-16 | <= 6 (2 kartu arena x 2 + cadangan) |
| Elemen dengan `filter` di meja | 7-13 | <= 6 (kecuali animasi K.O. satu kali, dan baki Lawan Teman yang tidak giliran, keduanya statis atau sekali) |
| Lapisan `background` per elemen | tidak diukur | <= 4 |
| Entri `box-shadow` per elemen | sampai 4 | <= 4 |
| Elemen DOM baru di meja | - | <= 4 (dua `.gc-deck` per baki di Lawan Teman) |
| DOM halaman (`perf-budget.json`, `games/gym-pokemon.html`) | 1927 | tidak naik > 5 % (gate `qa-perf-budget` yang ada) |
| Byte unduhan layar pertama | 10.477.604 | tidak naik > 5 % (gate yang ada); fase 87a-87f menambah 0 berkas gambar |
| Frame, meja diam, B1, CPU normal, headless | 102 frame / 4 dtk, p95 83 ms | >= 180 frame / 4 dtk, p95 <= 40 ms |
| Frame, meja diam, B1 dan B5, CPU 4x | 32 dan 26 frame / 4 dtk, p95 417 dan 450 ms | >= 75 frame / 4 dtk, p95 <= 250 ms |
| Tekstur batu dibuat | - | sekali per sesi (cache `S.tex.stone`), < 15 ms di CPU normal |

Cara mengukur (gate `tools/qa-prd87-material.mjs`, bagian 11):
1. Server statis di port bebas (bukan port tetap milik gate lain), satu browser headless, tidak bersamaan dengan
   sesi headless lain (kunci browser bersama).
2. Masuk meja dengan ketukan nyata seperti `qa-prd81`; tunggu koin, tutup tutorial, tunggu 1 dtk.
3. Hitung animasi, blend, filter dari `getComputedStyle` dan `document.getAnimations()`; daftar keyframe tiap
   animasi berulang dari `effect.getKeyframes()`.
4. Frame: 4 dtk `requestAnimationFrame`, CDP `Emulation.setCPUThrottlingRate` 1 dan 4, tiga kali, median.
5. Kode lama diukur di menit yang sama dalam worktree terpisah (A/B), supaya beban mesin sama.

## 11. Hukum

Gate baru: `tools/qa-prd87-material.mjs` (puppeteer, ketukan nyata, ukuran B1-B5 + 320x568, `QA_BASE`, laporan
satu baris per hukum). Dijalankan lewat `tools/run-gates.mjs` dan `tools/ci-verify.sh` di samping `qa-prd81`.
Sebuah test seam ditambahkan: `GymCard._card(d, live, o)` mengembalikan HTML `monCard`/`supCard` agar semua tingkat
(dasar, evo1, evo2, Mega, Gmax, bantuan) bisa dirender di overlay tanpa menunggu evolusi di permainan.

Setiap hukum harus merah dulu. Kolom "Merah dulu" menyebut cara membuktikannya.

| Hukum | Klaim | Perintah / bukti | Merah dulu |
|---|---|---|---|
| M1 | Semua 111 token di bagian 5 terdefinisi (computed `getPropertyValue` tidak kosong) di `#gc-root`; `--gc-type-*` sama dengan `GCCards.TYPE_COLOR`; aturan komponen baru tidak memakai hex lepas (pindai teks CSS di antara penanda `/* PRD-87 */`) | `qa-prd87` probe computed style + `node tools/qa-prd87-material.mjs --static` | Kode v65.97: 0 dari 111 token ada |
| M2 | Tidak ada warna violet (hue 235-300, saturasi >= 25 %, alpha >= .15) di teks, latar, border, gradien, box-shadow elemen terlihat di semua layar Duel Kartu dan di `TYPE_COLOR`, `SUP_COLOR`; rona Gelap juga diperiksa (hue 235-300, saturasi >= 10 %, L <= 35 %) | pemindai pita hue dari `qa-prd74-shell-palette.mjs` dipakai ulang | v65.97: Racun `#8E44AD`, Hantu, Naga, `.gc-badge.poison`, stop holo `#b23dff`, kartu gym Koga |
| M3 | Tidak ada permukaan biru dongker: latar elemen dengan luas >= 600 px persegi, L <= 25 %, hue 200-250, saturasi >= 25 % | sama, aturan permukaan | v65.97: `.gk-head`, `.gk-atk`, `.gc-tray`, `.gc-atkbtn`, `.gk-rib`, `.gc-vs`, `#gm-mode`, `.gc-end:disabled` |
| M4 | Tidak ada hijau neon: hue 75-165, saturasi >= 70 %, L >= 55 % pada warna terhitung atau stop gradien | sama | v65.97: `#3dffb0` holo, `#9BEA5B` kaki kartu, `#7BEA9F` di keyframe `gcHeal` (dibaca dari `getKeyframes()`) |
| M5 | Tidak ada garis putih di sekeliling kartu, gambar, bar, atau potret: tidak ada `box-shadow` spread-ring, `border`, atau `outline` (kecuali `:focus-visible`) dengan warna L >= 90 %, saturasi <= 20 %, alpha >= .5 pada `.gk`, `.gk-*`, `.gc-hpbar`, `.gc-face`, `.gc-av`, `.gc-pack*`, `.gc-tcard`, `.gt-*`, `.gc-coin`, `.gc-cutin-band`; `qa-white-outline` untuk sprite tetap lulus | probe computed style + `node tools/qa-white-outline.mjs` | v65.97: 12 tempat di 2.4 |
| M6 | Tingkat terlihat beda: kartu dasar, evo1, evo2, Mega, Gmax, bantuan yang dirender lewat `GymCard._card` punya `background-image` border-box yang berbeda satu sama lain dan cocok dengan token 5.12; pixel di tengah bingkai kiri screenshot masuk rona logamnya (perunggu hue 25-35, perak saturasi <= 8 %, emas hue 38-48, merah-tembaga hue 0-12) | probe + sampel pixel screenshot | v65.97: dasar, evo1, evo2 memakai bingkai yang sama (hanya `--t`); Mega punya cincin putih; `gk-t2/gk-t3` tidak pernah dipakai |
| M7 | Ukuran lencana: angka kerusakan dan HP >= 14 px di kartu arena (12 di B2), >= 10 px di kartu tangan, kotak lencana sesuai 8.4, di semua ukuran | probe `font-size` dan `getBoundingClientRect` | v65.97: kerusakan arena B2 9,8 px, B3 13,6 px; kartu tangan 5,4-6,4 px |
| M8 | Kontras: setiap teks di `#gc-root` (angka lencana, HUD, tombol, pita, pilihan, Tebak Tipe, soket dek) >= 4,5 diukur dari pixel render (metode `qa-game-a11y`: screenshot kedua dengan teks transparan); angka lencana dan bar HP dinilai TANPA pengecualian stroke; objek grafis (bintang mati, bingkai) >= 3 | `qa-prd87` memakai fungsi kontras `qa-game-a11y` | v65.97: Tebak Tipe Listrik 2,6, Es 2,9; status Pusing putih 2,6; angka HP bar hanya terbaca karena stroke |
| M9 | Tombol tertekan jelas: saat sentuhan ditahan (CDP `Input.dispatchTouchEvent` touchStart tanpa touchEnd), Selesai, Keluar, Kembali, pilihan, tombol jurus turun >= 2 px (`transform`) dan bibir bawahnya berkurang >= 2 px; setelah lepas kembali dalam <= 200 ms | probe | v65.97: `.gc-btn:active` hanya `scale(.96)`, Keluar tanpa bibir, pilihan tanpa bibir |
| M10 | Tidak ada hover lift: 0 selector `:hover` di `games/gym-card.css`; menggerakkan tetikus di atas tombol dan kartu tidak mengubah `transform` atau `box-shadow` | `grep -c ':hover' games/gym-card.css` = 0 + probe | Mutasi: tanam `.gc-btn:hover{transform:translateY(-2px)}`, gate harus gagal |
| M11 | Gerak dikurangi: dengan `prefers-reduced-motion: reduce`, 0 animasi tanpa henti di `#gc-root`, cahaya saran terlihat penuh (opacity 1), duel tetap selesai | probe + jalannya `qa-prd81` reduced | Mutasi: hapus blok reduced-motion baru, gate harus gagal |
| M12 | Tidak ada animasi berulang pada `box-shadow`, `filter`, atau properti terdaftar yang dipakai `box-shadow`/`filter` di meja diam | `getAnimations()` + `getKeyframes()` + `getComputedStyle(el).boxShadow` mengandung `var(--lx)` terlacak lewat perubahan nilai antar dua frame | v65.97: `gkOrbit` (bayangan `.gk` berubah antar frame), `gcEndPulse`, `tyZap` |
| M13 | Batas lapisan di meja diam: animasi berjalan <= 24, blend <= 6, filter <= 6, per elemen <= 4 latar dan <= 4 box-shadow, kartu tangan 0 blend | probe | v65.97: 69-97 / 14-16 / 7-13 |
| M14 | Laju frame sesuai tabel 10 (median 3 jalan) dan tidak lebih buruk dari kode lama yang diukur di menit yang sama | CDP throttle 1 dan 4, rAF 4 dtk | v65.97 B1 CPU normal 102 frame / p95 83 ms (gagal batas 180 / 40) |
| M15 | Tata letak tetap: kotak `.gc-slot.op/.me`, `.gc-side.op/.me`, `.gc-tray`, `.gc-end`, `.gc-quit`, `.gc-hand` di 6 ukuran, mode Petualangan dan Lawan Teman, berada dalam +-6 px dari rekaman v65.97 (`tools/qa-prd87-layout-baseline.json`); K16 (tidak menimpa) dan K12 tetap lulus | probe vs rekaman | Mutasi: geser `.gc-slot.me` 20 px, gate harus gagal |
| M16 | Tidak ada ruang mati di baki: lebar gabungan sumur tangan + soket dek + Selesai (+ Keluar di Lawan Teman) >= 90 % lebar dalam baki; slot arena kosong menampilkan alas, bukan kotak bergaris | probe | v65.97 B2: kartu + Selesai menutup kira-kira 50 % lebar baki; soket dek tidak ada |
| M17 | Hierarki fokus: semua ornamen (`::before` kartu, butiran, guratan) `pointer-events: none` dan di bawah isi; kontras luminans maksimum-minimum butiran batu dalam sampel 64x64 px baki <= 0,12; kartu aktif, bar HP, dan Selesai tidak tertutup elemen lain (`elementsFromPoint` di tengah masing-masing mengembalikan elemen itu atau anaknya) | probe + sampel pixel | Mutasi: butiran opacity 1, gate harus gagal |
| M18 | Hijab dan potret: `AVATARS` sama dengan v65.97; diameter dalam `.gc-face` dan `.gc-av` tidak lebih kecil dari v65.97 di 6 ukuran; `faceFit` tidak berubah (`git diff` fungsi kosong) | probe + `git diff` | Mutasi: perkecil `.gc-face` 4 px, gate harus gagal |
| M19 | Luring dan tanpa jaringan: 0 permintaan ke luar origin selama duel; 0 berkas gambar baru (atau <= 2 berkas <= 24 KB total bila K4 disetujui, dan terdaftar di `games/data/offline-manifest.json`); tekstur batu dibuat dari kanvas | log permintaan CDP + `git diff --stat assets/` | Mutasi: tanam `url(https://...)` di token butiran, gate harus gagal |
| M20 | Mata: screenshot 6 ukuran x 8 keadaan (mode, tim, daftar gym, versus, meja diam, kartu saran + Selesai saran, soal, pita K.O.) + kartu tingkat via test seam, semuanya saya lihat sendiri, dicatat di bagian Hasil | `QA_SHOTS=<dir> node tools/qa-prd87-material.mjs` | tidak berlaku (bukti visual); temuan yang dilihat dicatat |

Regresi yang wajib tetap lulus: `node tools/test-gym-card-engine.mjs` (mesin tidak berubah, `git diff
games/gc-engine.js` kosong), `qa-prd81-gym-card.mjs` (semua hukum, ditambah `QA_SIZES` dengan 1000x656),
`qa-prd83-legenda.mjs`, `qa-game-a11y.mjs` (ratchet tidak naik), `qa-perf-budget.mjs`, `qa-white-outline.mjs`,
`qa-no-emoji`, `bash tools/ci-verify.sh`.

## 12. Rilis bertahap

Satu fase = satu rilis = satu token bump. Fase berikutnya tidak dimulai sebelum fase sekarang live dan dicek di
github.io dan Vercel. Setiap fase: hukum fase merah di kode lama, hijau di kode baru; screenshot B1-B5 dilihat.

| Fase | Isi | Hukum yang dibuktikan | Kira-kira ukuran perubahan |
|---|---|---|---|
| 87a Fondasi | blok token (5); warna tipe dan `SUP_COLOR.skip`; status poison; buang garis putih (2.4) diganti token; pelat dongker kartu jadi pernis; holo tanpa violet/neon; performa: orbit hanya kartu arena dan tidak lagi lewat box-shadow, `gcEndPulse` jadi opacity, `tyZap` tanpa filter, ikon tipe dan blend hanya di kartu arena; gate `qa-prd87` dengan M1-M5, M10-M14, rekaman M15 | M1-M5, M10-M15 | CSS ~150 baris, JS < 10 baris, data 4 nilai |
| 87b Kartu | bingkai tingkat (kelas `gk-s*`), paku dan mahkota, lencana perisai/lambang/permata, kartu bantuan, keadaan kartu di tangan dan arena, test seam `GymCard._card` | M6, M7, M8 (kartu), M20 (kartu) | CSS ~120, JS ~10 |
| 87c HUD dan bar | panel HUD batu, bingkai potret, bar LP, bar bintang, bar HP dengan pelat angka, status | M8 (HUD), M18 | CSS ~80 |
| 87d Meja dan baki | vinyet meja, alas slot, sumur tangan, soket dek (`.gc-deck`), Selesai dan Keluar berbevel dengan keadaan tertekan | M9, M16, M17, M15 ulang | CSS ~80, JS ~10 |
| 87e Lapisan atas | panel soal, pilihan, Tebak Tipe, tombol jurus, bar waktu, banner, pita lewat, cut-in, koin, hasil | M8 (overlay), M9 (overlay) | CSS ~70 |
| 87f Layar mulai | bar atas, dok, paket tim, kartu mode, kartu gym bertingkat, versus, `#gm-mode`, layar nama | M2-M5 untuk layar mulai, M8, M18, M20 | CSS ~90 |

Setelah 87f: M1-M20 hijau di 6 ukuran, laporan Hasil ditambahkan ke PRD ini, status README diperbarui.

## 13. Risiko

| Risiko | Akibat | Penanganan |
|---|---|---|
| Warna tipe baru membingungkan anak yang hafal Racun ungu, Naga ungu | anak salah menebak tipe di Tebak Tipe | ikon tetap; keputusan pemilik K1 sebelum 87a; bila ditolak, Racun/Hantu/Naga memakai warna di luar pita dengan rona sedekat mungkin (Racun magenta tua `#8A2D5F` sudah yang terdekat di luar pita) |
| Angka lencana yang dibesarkan menekan jendela gambar di B2 dan di tangan | gambar Pokémon kecil, teks terpotong | batas 12 px di B2; K12 memeriksa teks terpotong; screenshot B2 di tiap fase |
| Bingkai tebal menambah tinggi HUD dan baki | HUD menimpa kartu (K16) | bingkai lewat `border-box` di dalam ukuran yang sama (`box-sizing: border-box`); M15 +-6 px |
| Batu gelap membuat meja terasa berat atau kusam | pemilik menolak tampilan | contoh visual satu layar (meja B1) di FigCraft atau HTML statis sebelum 87b; owner taste menang |
| Butiran dari kanvas belum siap saat render pertama | meja tanpa butiran sekejap | cadangan `--gc-stone-vein` (CSS) selalu ada; butiran muncul saat `loadNoise()` selesai (pola yang sama dengan tekstur kartu, `render()` diulang) |
| Headless bukan tablet sungguhan | angka frame salah arah | angka struktural (M12, M13) tidak bergantung mesin; A/B di menit yang sama; tablet diukur saat `adb` tersambung |
| Sesi lain menjalankan headless bersamaan | frame palsu buruk | gate frame menunggu kunci browser; ulang 3 kali, median |
| Tingkat visual dianggap menambah kekuatan | keluhan keadilan | tingkat hanya mengikuti tahap evolusi yang sama untuk semua jagoan (PRD-81 5.5); tidak ada angka yang berubah |
| Kelas `gk-t2/gk-t3` dan aturan holo lama yang mati | kebingungan saat merawat | aturan yang digantikan fase ini dihapus di fase yang sama (yatim buatan perubahan ini) |

## 14. Batas jujur

- Laju frame diukur di Chrome headless dengan compositing perangkat lunak dan perlambatan CPU 4x. Itu wakil, bukan
  tablet sungguhan. Tidak ada tablet di `adb devices`.
- Angka frame di 2.2 adalah satu kali jalan per baris. Batas di bagian 10 dipilih dari arah perubahan, bukan dari
  sebaran; fase 87a merekam median 3 kali sebelum batas dikunci.
- Kontras di 5.6 dan 5.9 dihitung dari nilai token. Gradien dan butiran menggeser warna di bawah teks; hukum M8
  memakai pixel render, dan angka akhirnya bisa berbeda dari tabel.
- "Batu pahat" dan "logam disikat" dibuat dari gradien dan noise kanvas. Ukiran filigri sungguhan tidak bisa dibuat
  dengan baik dari CSS saja; hasilnya lebih sederhana dari kartu game AAA. Lihat K4.
- Warna tipe di Pertarungan Pokémon lama (`games/battle-arena.js:57`, `games/data/poke-type-chart.js`) tetap ungu
  untuk Racun, Hantu, Naga. Di luar lingkup; dicatat sebagai utang.
- Satu screenshot B3 menunjukkan gambar Staryu keluar dari jendela kartu; belum diketahui apakah itu cacat atau
  sedang animasi. Dicek di 87b.
- Permintaan menyebut Psikis violet; menurut kode Psikis merah muda (`#E0457B`) dan tidak diubah.

## 15. Keputusan pemilik (2026-12-13: "pilih yang terbaik walaupun ultraeffort")
Diputuskan:
1. Warna tipe Poison, Ghost, Dragon dan Dark diganti ke rona bukan ungu, tetap saling beda. Gate rona ungu harus
   hijau.
2. Tier bingkai mengikuti tahap evolusi: dasar perunggu, evo 1 perak, evo 2 emas, Mega emas dengan trim merah muda,
   Gigantamax tembaga-merah, kartu bantuan besi.
3. Di tangan hanya lencana angka besar (serangan, HP, biaya bintang); nama jurus tampil saat kartu dibuka (pratinjau).
4. Tekstur dari CSS ditambah ornamen SVG buatan sendiri (lokal, tanpa unduhan, tanpa gambar raster).
5. HUD jadi panel batu gelap abu hangat (bukan navy) dengan bingkai logam.

Catatan asli sebelum keputusan:

| # | Pertanyaan | Bawaan bila tidak dijawab |
|---|---|---|
| K1 | Boleh mengganti warna Racun, Hantu, Naga, Gelap ke anggur, asap teal, giok tua, arang hangat (5.9)? Ini mengubah warna Pokémon yang dikenal anak, karena aturan tanpa violet. | ya (aturan pemilik tanpa violet menang) |
| K2 | Bingkai tingkat mengikuti tahap evolusi di permainan (perunggu, perak, emas), bukan tingkat paket (`d.tier` 1-3, yang sekarang tidak digambar). Setuju? | ya, menurut tahap evolusi |
| K3 | Di kartu tangan, nama jurus 4-5 px tidak terbaca. Boleh disembunyikan di tangan (tetap di arena dan pratinjau) sehingga lencana angka mendapat ruang? Dan permata biaya di tangan B2 memakai angka bila 2 bintang tidak muat? | nama jurus tetap tampil kecil; permata memakai angka |
| K4 | Cukup CSS dan noise kanvas (0 berkas baru), atau boleh 1-2 gambar ukiran lokal kecil (<= 24 KB total, webp) untuk sudut filigri? | CSS saja |
| K5 | HUD menjadi pelat batu gelap dengan teks krem (sekarang putih dengan teks gelap). Setuju, atau HUD tetap terang (perkamen) dengan bingkai logam? | batu gelap |

## 16. Berkas

Diubah:
- `games/gym-card.css`: blok token, semua aturan komponen di bagian 7, penghapusan aturan yang digantikan
  (`.gk-t2`, `.gk-t3`, holo lama, garis putih, pelat dongker, `gcEndPulse`, `gcHeal` filter).
- `games/gym-card.js`: kelas `gk-s0/1/2` di `monCard`, tinta per tipe di `askType`, soket dek di `startDuel` dan
  `render`, `SUP_COLOR.skip`, `texture('stone')` (pakai ulang `texture()`), test seam `GymCard._card`, status Racun.
- `games/data/gc-cards.js`: empat nilai `TYPE_COLOR` (poison, ghost, dragon, dark). Angka tidak berubah.
- `games/gym-pokemon.html`: token cache CSS/JS.
- `tools/ci-verify.sh`, `tools/run-gates.mjs`: sambungan gate baru.
- `docs/prd/README.md`: baris PRD-87 dan status per fase.
- `docs/prd/PRD-81-gym-duel-kartu.md`: tautan dari bagian 7.9 dan 7.10 ke PRD ini (tidak ada perubahan aturan).

Baru:
- `tools/qa-prd87-material.mjs`: gate M1-M20.
- `tools/qa-prd87-layout-baseline.json`: rekaman kotak tata letak v65.97 untuk M15.

Tidak berubah (dibuktikan dengan `git diff` kosong): `games/gc-engine.js`, `games/gt-engine.js`, `games/gt-cards.js`,
`games/gym-legend.js`, `games/gym-legend.css`, `games/garasi-tempur.css`, semua berkas di `assets/` (kecuali K4).

Dipakai ulang: `texture()` + `games/vendor/fastnoiselite/` (butiran), `layoutHand`, `hpBar`, `lpTo`, `sweep`,
`banner`, `cutIn`, `coin`, `faceFit`, `AVATARS`, pemindai pita hue `qa-prd74-shell-palette.mjs`, metode kontras
`qa-game-a11y.mjs`, `qa-white-outline.mjs`, pola `--u-lit/--u-rim` PRD-76.

## 17. Hasil 87a (v65.99o, 2026-12-15)

Gate `tools/qa-prd87-material.mjs`, 6 ukuran (390x844, 844x390, 800x1280, 1280x800, 1000x656, 320x568), ketukan nyata
dari layar mode sampai meja diam.

| Hukum | Kode lama (v65.99n) | Kode baru |
|---|---|---|
| M1 token | 92 dari 95 token hilang; 18 `--gc-type-*` tidak ada | 95/95; `--gc-type-*` = `TYPE_COLOR` |
| M2 violet | data: Racun `#8E44AD`, Hantu `#5D4E8C`, Naga `#5B3FD1`, Gelap `#4A4058`; 8 permukaan (paket tim, kartu gym, chip tipe) | 0 |
| M3 dongker | 12 permukaan (`.gk-head`, `.gk-atk`, `.gc-vs`, pelat bintang/kunci kartu gym, isian paket) | 0 (pelat jadi pernis `--gc-lacquer`) |
| M4 hijau neon | 2 (`#9BEA5B` kaki kartu) | 0 |
| M5 garis putih | 43 (cincin paket, chip tipe, centang paket, koin, kartu gym) | 0 |
| M10 hover | 0 selector; mutasi `.gc-btn:hover` -> gagal | 0 |
| M11 gerak dikurangi | `gkGlare` tanpa henti | 0 |
| M12 animasi bayangan/filter | `tyZap` | 0; bayangan kartu diam tidak berubah |
| M13 lapisan (390x844) | 40 animasi, 15 blend, 7 filter, 3 elemen > 4 lapisan, 9 blend di tangan | 10 animasi, 6 blend, 6 filter, 0, 0 |
| M15 tata letak | rekaman dibuat dari kode lama | 6/6 ukuran dalam 6 px; mutasi `.gc-slot.me` 20 px -> gagal |

M14 (bukan bagian CI, `QA_PERF=1`, 390x844, tiga jalan bergantian lama/baru di menit yang sama, median):
CPU 1x lama 84 frame / p95 100 ms, baru 107 frame / p95 67 ms. CPU 4x lama 26 frame, baru 25 frame (rentang
10-36, bising). Target tabel 10 (180 frame / 40 ms) belum tercapai di headless; profil sebelumnya menunjukkan waktu
habis di rasterisasi perangkat lunak ("(program)"), bukan JS. Kode baru tidak lebih buruk dari lama.

Perubahan:
- Blok token 95 nilai (bagian 5) di `#gm-mode, #gc-root, .gk`.
- `TYPE_COLOR` Racun `#8A2D5F`, Hantu `#2D5F63`, Naga `#136B4F`, Gelap `#3E3631`; `SUP_COLOR.skip` `#3F68A8`.
- Pelat dongker kartu, tombol jurus, versus, pelat bintang dan kunci kartu gym, isian paket menjadi pernis.
- Garis putih diganti token bevel; holo tanpa violet dan neon.
- Bayangan kartu statis (4 lapisan); orbit cahaya hanya pada kartu arena dan overlay.
- Kartu di tangan datar: tanpa lapisan cahaya, spekular, holo, kilau, dan drop-shadow gambar.
- Kilau `gkGlare` berhenti saat gerak dikurangi.

Regresi: `qa-prd81-gym-card` 185/0 (5 ukuran, screenshot meja 390 dan 1280 dilihat), `test-gym-card-engine`,
`qa-prd83-legenda`, `qa-game-a11y`, `qa-perf-budget`, `qa-white-outline`; `games/gc-engine.js` tidak berubah.

Batas jujur 87a:
- PRD menyebut 111 token; tabel bagian 5 menamai 95 token unik. Gate membaca daftar dari PRD, jadi angkanya 95.
- M1 belum memindai hex lepas di aturan komponen baru (tidak ada penanda blok yang bisa dipindai); aturan 87a
  memakai `var()` dan `color-mix()` dengan token.
- M15 merekam mode Petualangan saja; Lawan Teman dijaga oleh K16 di `qa-prd81`.
- Pemilik 2026-12-15 ("kok masih samping-sampingan? tidak berhadap-hadapan", 1280x800): di layar lebar dua kartu
  arena Petualangan kini satu kolom, lawan di atas, seperti Lawan Teman (v65.99l). Ini perubahan tata letak yang
  diminta, jadi rekaman M15 direkam ulang dari kode baru di rilis yang sama. Hukum `qa-prd81` "face each other" kini
  mewajibkan satu kolom dengan lawan di atas di semua ukuran; merah di kode lama: 1280x800 dx 207, 844x390 dx 131.
- M14 hanya dicatat, tidak menggagalkan CI (headless tanpa GPU).

## 18. Hasil 87b (v65.99p, 2026-12-15)

| Hukum | Sebelum 87b | Sesudah |
|---|---|---|
| M6 tingkat | `GymCard._card` tidak ada; dasar, evo1, evo2 berbingkai sama | 6 bingkai border-box berbeda; piksel tengah bingkai kiri: perunggu, perak, emas, emas (Mega), merah tembaga, besi |
| M7 lencana | 390x844: angka kerusakan arena 13,5 px, kotak 8x15, permata 16x9, lambang HP 20x23; 844x390: angka HP arena 7,8 px, kerusakan 6,4 px | semua di batas 8.4 di 6 ukuran (arena 14 px, layar landscape pendek 12 px, tangan 10 px) |
| M8 angka kartu | lulus (putih di pelat pernis) | lulus; perisai dibatasi stop emas 1-3 karena tinta di emas-4 hanya 2,0 (ditemukan oleh gate di percobaan pertama) |

Perubahan:
- Kelas `gk-s0/1/2` di `monCard` dari `live.evo`; test seam `GymCard._card(d, live, o)`.
- Bingkai logam = lapisan `border-box` dari latar kartu sendiri; border `max(2px, .14em)` dan padding dikurangi
  sama besar, jadi ukuran kartu tetap (M15 hijau). Chrome membulatkan border 1,96 px ke 1 px, maka minimum 2 px di
  arena; di tangan 1 px.
- Trim dalam 1 px perak/emas, cincin dalam Mega (mawar) dan Gmax (emas); cincin luar putih/emas Mega lama dihapus.
- Garis miring putih di badan kartu diganti `--gc-brush`. Cahaya rarity per tingkat di belakang gambar.
- Lencana: perisai emas (kerusakan), lambang merah tembaga (HP, angka krem, cincin `--gc-hp-low-1` saat HP rendah),
  permata segi enam emas (biaya). Ukuran minimum per tempat lewat variabel `--gk-num/--gk-shield/--gk-crest/--gk-gem`.
- Kartu bantuan: bingkai besi, jendela dan teks aturan di perkamen dengan tinta.
- Kartu tangan: `.can`/`.tip` memakai `--gc-glow-play`/`--gc-glow-tip`; `.no` digelapkan dengan lapisan latar dan
  jendela gambar redup, tanpa `filter` dan tanpa meredupkan lencana.

Penyimpangan dari 5.12 (jujur): paku, permata batu kunci Mega, dan mahkota Gmax tidak digambar. `.gk` memakai
`overflow: hidden`, yang memotong apa pun di area bingkai, dan di dalam kartu ornamen itu akan menimpa nama. Tingkat
dibaca dari logam bingkai, trim, cahaya rarity, dan pip evolusi yang kini berwarna logam tingkatnya.

### 18.1 Tata letak tegak (v65.99q, permintaan pemilik 2026-12-15)

HUD tegak di samping kartu masing-masing dan tanpa dialog tutorial (rincian di PRD-81 "Kartu lurus"). Kotak
`.gc-slot` dan `.gc-side` di 390x844, 800x1280, 320x568 berubah dengan sengaja, jadi rekaman M15 direkam ulang di
rilis ini. Bar LP kini membaca `--k` dari `lpTo`, sehingga satu aturan CSS memilih `scaleX` (HUD mendatar) atau
`scaleY` (HUD tegak).

### 18.2 CI v65.99o dan v65.99p gagal, diperbaiki di v65.99q

- `qa-game-a11y` L2: tombol "Kembali" pemilih mode berteks putih di atas lapis putih 10 % pada batu (87a mengganti
  latar dongker) = 4,4:1. Kini krem di pelat pernis. Merah: CI dua kali dan run lokal penuh ("Kembali" 4.4); hijau
  sesudahnya (gym 0 teks kontras rendah, gate 3/0).
- M10 di CI: gate membaca dua kartu tangan yang berbeda karena tangan dibagi ulang di antara dua pembacaan. Kini gate
  membandingkan elemen yang sama (`data-inst` dan urutan), hanya saat meja diam, dan mengulang bila tangan berubah.
  Kemiringan kartu (K10) memang hanya untuk kartu arena dan overlay (`onMove`), bukan kartu tangan.
- M7b baru: baris pilih jagoan sesudah K.O. dibuka lewat test seam `GymCard._pick(insts)` dengan empat jagoan bernama
  terpanjang, di setiap ukuran; nama dan jurus tidak boleh terpotong. Lencana di kartu pilih dibuat ringkas.
  Batas jujur: kegagalan K12 lokal (800x1280, nama 8,52 px = langkah pertama pas-bungkus) tidak bisa diulang secara
  pasti; M7b lulus dengan dan tanpa lencana ringkas, jadi lencana ringkas adalah tambahan ruang, bukan perbaikan
  yang terbukti merah-hijau.

## 19. Hasil 87c (v65.99r)

| Hukum | Klaim | Merah | Hijau |
|---|---|---|---|
| M8h | Teks HUD (nama, angka LP, label LP) >= 4,5:1 terhadap kedua ujung pelat batu (`--gc-stone-hi`, `--gc-stone-lo`) | v65.99q: 6 teks, 1,10:1 (tinta gelap di batu) | 0 |
| M18 | Potret tetap 36/40/52/64 px, tanpa cincin terang (luminans > 0,6) | tidak bisa merah secara alami (cincin lama emas, bukan putih); diuji mutasi cincin `#fff` | 2 potret per ukuran |
| M13 | Anggaran lapisan tetap: HUD 3 latar, 4 bayangan | versi pertama 87c: 6 bayangan | 4 |
| M15 | HUD tidak berubah ukuran | versi pertama 87c (border 3 px): HUD +12 px | dalam 6 px |

Perubahan:
- `.gc-side` menjadi pelat batu (`--gc-stone-vein` di atas `--gc-bevel-stone`) dengan rim besi 3 px yang digambar ke dalam
  (`inset` box-shadow) supaya ukuran HUD tetap; teks krem, label LP `--gc-parch-lo`.
- Potret: latar perkamen, cincin logam 4 px di luar lingkaran (emas lawan, biru kursi 1 untuk kita) dengan cincin pernis
  1 px di dalam dan di luar, sehingga tidak ada tepi terang.
- Bar LP dan HP: palung `--gc-lacquer-lo` dengan `--gc-inset-deep`; LP berbingkai emas 2 px, HP berbingkai besi 2 px;
  isi dan jejak dari token `--gc-hp-*`. Denyut HP rendah 3 kali lalu berhenti.
- Bintang tenaga di rel batu dalam (`--gc-stone-deep`); bintang mati gradien besi (kontras rel ~3,5), nyala emas.
- Titik jagoan dan kombo: lubang pernis berbibir besi; nyala oranye.

Penyimpangan dari rancangan 7.3/7.5 (jujur):
- Angka "HP x / y" tetap di atas isi bar (stroke kini pernis, bukan dongker `#13233A`), tidak dipindah ke pelat di ujung
  kanan. Pelat akan menutupi ujung isi, sehingga bar penuh dan bar 70 % tampak sama.
- Animasi "bintang baru menyala" (skala 1,25 sekali) belum dibuat; perlu kait di JS.
- Bingkai besi berupa satu warna (`--gc-iron-2`), bukan gradien bevel, karena gradien membutuhkan border yang menambah
  ukuran HUD (M15) dan rim berlapis melanggar anggaran bayangan (M13).

## 20. Hasil 87d (v65.99s)

| Hukum | Klaim | Merah (v65.99r) | Hijau |
|---|---|---|---|
| M16 | Sumur tangan + soket dek + Selesai >= 90 % lebar dalam baki; soket ada dan angkanya = `P.deck.length`; sumur punya latar; setiap slot arena berdiri di alas (bukan kotak bergaris) | soket tidak ada, sumur tanpa latar | 95 % (390x844) sampai 98 %, angka dek cocok |
| M17 | Ornamen (`::before`/`::after` absolut) tidak menerima ketukan; kartu aktif, bar HP, Selesai paling atas di titik tengahnya; sebaran luminans butiran batu dalam sampel 64 px <= 0,12 | `.gc-slot::before` dan kilau bar LP `.fl::after` menerima ketukan | 0 ornamen, 0 tertutup, sebaran 0,08 |
| M9 (meja) | Ditekan dan ditahan, Selesai dan Keluar turun >= 2 px dan bibirnya berkurang >= 2 px; dilepas, kembali | turun 0, bibir 0 (`scale(.96)`, Keluar tanpa bibir) | turun 3, bibir 4 -> 1 |
| M15 | Rekaman tata letak direkam ulang: tangan menyempit karena soket dek, rel baki 3 px (+1 px) | | dalam 6 px |

Perubahan:
- Arena: vinyet hangat statis menggantikan cahaya putih; `.gc-slot::before` menjadi alas batu berelips (84 % lebar
  kartu, tinggi 18 %), juga terlihat di slot kosong.
- Baki: rel atas besi 3 px (Lawan Teman: emas saat giliran). Sumur tangan = ceruk batu (lapis gelap transparan di
  atas batu baki, `--gc-inset-deep`). Versi pertama memakai `--gc-stone-deep` pekat dan terbaca sebagai lubang hitam
  kosong di screenshot, jadi diganti.
- Soket dek baru `.gc-deck` (`aria-hidden`, tidak bisa diketuk): punggung kartu krimson bertumpuk dan angka krem
  12/14 px; dek kosong = dasar batu dengan angka 0. Label sumur tangan untuk pembaca layar ditambah ", dek N kartu".
- Selesai: bevel emas + guratan sikat, bingkai dalam `--gc-gold-4`, bibir `--gc-lip-gold`; mati = batu. Keluar: besi
  `#5E5750 -> #3A3530`, teks krem, bibir batu (aturan lama `.gc-btn.ghost` putih mengalahkan `.gc-quit` karena
  spesifisitas; kini `.gc-btn.gc-quit`). Tertekan: turun 3 px, bibir 1 px, 90 ms masuk, 140 ms keluar.
- `layoutHand()`: pengecilan kartu tangan dibatasi minimal 75 %. Rumus lama `fit / cw` dengan `fit` sedikit di atas
  20 px mengecilkan kartu ke sepertiga atau kurang. Soket dek membuat tangan 390x844 selebar 210 px; dengan 4 kartu
  nama kartu menjadi 1 px (`qa-prd81` K12 merah). Cacat ini sudah ada, baru muncul karena lebar berubah.
- `qa-prd81`: luka buatan (jagoan 1 HP supaya pilih-jagoan sesudah K.O. teruji) mulai giliran 2, bukan 4. CI v65.99q
  gagal karena duel selesai sebelum tangan memegang 2 jagoan (`picks []`).
- Gate: tunggu giliran pemain sebelum mengukur apa pun (giliran pertama acak; saat lawan jalan Selesai mati dan
  angka dek belum dirender).

Batas jujur:
- M9 di meja memakai tekan-tahan tetikus (`:active` sama), bukan `Input.dispatchTouchEvent`. Tombol overlay (pilihan,
  jurus) masuk 87e.
- M17 butiran: mutasi urat krem opacity 1 -> sebaran 0,827 (merah). Mutasi urat hitam pekat tidak tertangkap
  (0,085), karena batu sudah gelap; hukum ini menjaga kilau butiran, bukan urat gelap.
- Sampel butiran M17 adalah bahan baki yang digambar ulang di kotak 64 px, bukan potongan screenshot baki (sumur dan
  kartu menutupi hampir seluruh baki).

## 21. Hasil 87e (v65.99t)

Overlay dibuka lewat ketukan nyata: jagoan diberi 2 bintang (seam di gate), ketuk kartu -> pemilih jurus, ketuk jurus
-> soal.

| Hukum | Klaim | Merah (v65.99s) | Hijau |
|---|---|---|---|
| M5o | Panel soal, tombol Batal pemilih jurus tidak putih (luminans stop <= 0,9); palung bar waktu gelap (<= 0,2) | panel 1,0, Batal 1,0, palung 0,83 | semua lulus |
| M8o | Teks overlay (jurus, butuh bintang, nilai, soal, label, pilihan, detik) >= 4,5:1 terhadap lapisan latar teratas | lulus (panel putih bertinta) | lulus |
| M8t | Label Tebak Tipe >= 4,5:1 di setiap warna tipe, dibangun seperti overlay (`GymCard._typeChoice`) | 13 dari 18 tipe; Listrik 2,59, Es 2,89 | 18/18 |
| M9o | Tombol jurus dan pilihan jawaban, ditekan dan ditahan: turun >= 2 px, bibir berkurang >= 2 px | turun 0, bibir 0 | turun 2, bibir 3 -> 1 |

Perubahan:
- `.gc-q` dan `.gc-result`: perkamen dalam bingkai emas 4 px; label `--gc-mute-lt`.
- `.gc-choice`: ubin batu terang `#EFE3C8 -> #DCCBA6`, tepi perunggu, bibir `--gc-bronze-4`. Tanda benar/salah tetap
  aturan PRD-89 (hijau/merah pekat, teks putih). Teks tanda kini `!important`, karena label Tebak Tipe berwarna inline.
- Tebak Tipe: `chipColours()` memilih tinta di warna terang (Listrik, Es) dan putih di warna gelap. Warna tengah
  (Air, Api, Rumput, ...) digelapkan bertahap 6 % sampai putih >= 4,5, rona tetap.
- `.gc-atkbtn`: pelat pernis dengan rim emas dan bibir pernis. Tombol mati kini besi dengan teks `--gc-mute`, tidak
  lagi `opacity .55`. Saran memakai `--gc-glow-tip`. Batal di pemilih jurus memakai besi seperti Keluar (sebelumnya
  ghost putih).
- Bar waktu: palung pernis dipahat, isi memakai token HP, garis tengah krem, angka detik di pelat perkamen.
- Banner: pil pernis dengan rim emas dan teks krem; `.gold` emas disikat dengan tinta.
- Pita lewat: rel 7 px atas dan bawah memakai logam disikat per jenis (K.O. krimson; perisai, cuaca, tidur perak;
  bangkit dan bonus perunggu; lainnya emas). Garis laju krem, stroke teks `--gc-ink`.

- Kartu hasil: baris dan label hangat (baris putih-kebiruan dan label abu-biru terbaca sebagai permukaan asing di
  perkamen); bar hitung mundur berupa palung pernis dengan isi emas.
- Perbaikan 87d yang terlihat di screenshot 800x1280: alas slot dan bar HP mengikuti lebar kartu (10em), bukan slot
  58 %. M16 kini juga menuntut alas <= 90 % dan bar HP <= 102 % lebar kartu. Merah: alas 1,62, bar HP 1,78
  (800x1280) dan 1,00 / 1,10 (390x844).
- `qa-prd81`: hasil akhir dibaca sebelum screenshot. Di bawah beban, screenshot melewati 3 detik tampilan hasil dan
  barisnya terbaca kosong (`rows []`, 2 ukuran).
- Tombol jurus berstatus saran kini juga punya bibir saat diam (M9o 1280x800 merah: bibir -1).

Batas jujur:
- Paku di 4 sudut panel soal tidak dibuat. Panel sudah memakai 2 lapis latar (perkamen dan bingkai).
- Banner dan pita lewat tidak punya hukum piksel baru. Keduanya hanya diperiksa lewat gate pita `qa-prd81` dan
  screenshot.

## 22. Hasil 87f (v65.99u)

Layar mulai memakai bahan yang sama dengan meja:
- Bar atas: pelat batu dengan rel besi 3 px dan judul krem (sebelumnya putih).
- Tombol utama (Lanjut, Mulai duel, Lanjut pilih tim) memakai pelat emas Selesai. Tombol sekunder (Kembali, Ganti
  gym) memakai pelat besi Keluar. Keduanya punya bibir yang hilang saat ditekan.
- Tombol mati: pelat batu dengan teks redup (sebelumnya opacity .45).
- Dok bawah memudar ke batu, bukan ke putih.
- Paket tim dan kartu gym: cincin dalam warna tipe dicampur perunggu, jendela seni dipahat. Paket terpilih diberi
  cincin emas dan cahaya main.
- Kartu mode: bingkai dalam 4 px (emas untuk Pertarungan, merah-tembaga untuk Lawan Teman). Kartu kipas di pemilih
  Gym kini perkamen dengan tepi perunggu (sebelumnya badan putih dengan tepi putih).
- Layar versus: pelat tanda tangan pernis dengan bingkai emas, kotak medan perkamen.
- Layar nama: panel perkamen dengan cincin besi, isian perkamen dipahat, avatar bercincin besi (terpilih: emas).
  Layar ini kini memakai latar arena yang sama dengan layar tim; sebelumnya warna langit polos terlihat di bawah
  kedua panel.

Pelat emas berlabel kini memakai gradien tanpa titik `gold-4`. Teks tinta di titik itu hanya 2,0:1. Hukum M8s merah
pada Lanjut dan Mulai duel, dan M8b baru menjaga Selesai dan Keluar.

Hukum baru di `qa-prd87`:

| Hukum | Isi | Merah di v65.99t |
|---|---|---|
| M5s | bar, tombol, dok dan kartu kipas bukan putih | 9 permukaan di tiap ukuran |
| M8s | judul bar dan label tombol >= 4,5:1 | 2 label 2,01 (sesudah gaya baru, sebelum perbaikan gradien) |
| M9s | Kembali, Ganti gym, Mulai duel turun dengan bibir | turun 0, bibir 0 |
| M5n | layar nama: tanpa permukaan terang, tanpa cincin terang, latar arena | panel 1,0, isian .94, 10 cincin terang, latar langit polos |
| M8b | label Selesai dan Keluar >= 4,5:1 pada titik terburuk pelat | penjaga, hijau sejak awal |

Pembantu kontras, permukaan terang dan tekan (`OVC`, `LIGHT`, `pressOf`, `shadowLip`) dipindah ke tingkat atas
berkas supaya layar mulai juga memakainya. `OVC` kini mengambil lapisan latar teratas yang punya warna buram, sehingga
kilau tipis di atas pelat tidak dihitung sebagai latar.

Hasil: `qa-prd87` 118/0 di 6 ukuran. Screenshot yang dilihat: mode, tim, daftar gym, versus, nama (390x844), daftar
gym dan versus (1280x800), tim (844x390).

Dengan 87f, semua fase PRD-87 (87a-87f) selesai.
