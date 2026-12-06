# PRD-65: Persiapan SIM — penjelasan di setiap jawaban, simulasi berkendara, bank soal lebih besar dan lebih teliti

Status: rancangan, 2026-12-06. Belum ada kode. Melanjutkan PRD-59B.

## 1. Komentar pemilik (2026-12-06, apa adanya, dengan foto layar soal 1 dari 45)

1. "Saat menjawab ada indikasi salah atau benar, baik salah atau benar itu dikasih penjelasan."
2. "Uiux visual mash belun ada perbaikan."
3. "Dan combine dan improve more tampilan kayak pov dari dalam mobil lihat jalanan di uae terus ada sign/rambu2 atau
   scenario 2lain muncul lalu soal mncul. Jadi buat latihan simulasi berkendara. Design prd dg super detail."
4. "Jafi mungkn animation remotion 2-4 detik."
5. "Soal2, ujian sim masih kurang bnyk dan kurang accurate."

## 2. Keadaan sekarang (audit baca-kode 2026-12-06)

| Hal | Fakta | Bukti |
|---|---|---|
| Umpan balik benar/salah + penjelasan | ada, tetapi hanya di latihan topik | `games/uae/uae-sim.js:88` `answered = picked != null && run.kind !== 'exam'` |
| Tombol utama | "Ujian simulasi" dan "Mulai ujian" dua-duanya memulai mode ujian yang diam | `games/ujian-sim-abudhabi.html:37`, `:49` |
| Ulasan akhir ujian | hanya soal yang salah atau kosong | `uae-sim.js:129-131` |
| Bank | 90 soal, 6 topik (rambu 37, hak jalan 10, kecepatan 10, lajur 10, keselamatan 12, denda/poin/SIM 11) | `games/uae/uae-sim-bank.js` |
| Tingkat | semua `level:1` (PRD-59B merencanakan 1-3) | bank |
| Penjelasan | 90 dari 90, dua bahasa | bank |
| Sumber | 90 dari 90 punya URL, tetapi hanya 2 dari TAMM; 22 blog sekolah, 22 media, 16 Wikipedia, 18 teks hukum | bank |
| Jawaban berangka | 33 dari 90 (denda AED, black point, km/jam, hari) | bank |
| Format ujian | 45 soal, 30 menit, lulus 36; ditandai `verified:false` | bank `format` |
| Gambar rambu | 125 berkas Wikimedia Commons (112 domain publik, 11 CC0, 2 CC BY) | `games/uae/signs/` |
| Gambar jalan dari dalam mobil | tidak ada | `assets/` |
| Gate fakta | tidak ada yang mencocokkan angka dengan sumber resmi | `tools/test-uae-data.mjs` |

Kesimpulan: komentar 1 benar untuk jalur yang dipakai pemilik (foto menunjukkan mode ujian). Komentar 5 benar: 90
soal, dan angka denda bersumber dari media, bukan tabel resmi.

## 3. Tujuan

- G1. Setiap jawaban, di semua mode, langsung diberi tanda benar atau salah dan penjelasan.
- G2. Mode baru "Simulasi berkendara": pandangan dari kursi pengemudi di jalan UAE, kejadian muncul, lalu soal.
- G3. Bank naik dari 90 ke minimal 400 soal dalam tahap, setiap angka terikat sumber primer atau ditandai jelas.
- G4. Tampilan halaman dirapikan: hierarki, ruang kosong, kartu jawaban, layar hasil.

Bukan tujuan: menyalin bank soal sekolah mengemudi; emirat selain Abu Dhabi; simulator setir bebas (tidak ada
kemudi; anak dewasa menjawab, mobil bergerak sendiri).

## 4. 65A — Penjelasan di setiap jawaban (rilis pertama, kecil)

### 4.1 Perilaku

| Saat | Sekarang (mode ujian) | Sesudah |
|---|---|---|
| Ketuk jawaban | pilihan ditandai ungu, bisa diganti | terkunci; pilihan benar hijau dengan ikon centang, pilihan salah merah dengan ikon silang |
| Di bawah pilihan | kosong | baris putusan ("Benar." / "Belum tepat. Jawaban: …"), penjelasan, pasal bila ada, tautan sumber |
| Tombol | Sebelumnya / Keluar / Berikutnya | sama; "Berikutnya" mendapat fokus setelah menjawab |
| Layar hasil | hanya soal salah | semua 45 soal, salah dulu, tiap soal dengan penjelasan; saringan "Salah saja / Semua" |
| Waktu | 30 menit berjalan | sama; waktu berhenti selama penjelasan dibaca? Tidak: ujian asli tidak berhenti, dan pemilik tidak memintanya |

Tanda benar/salah tidak boleh hanya warna: ikon + kata. Penjelasan tampil dalam bahasa yang dipilih (ID/EN) dan
bahasa kedua di bawahnya seperti soal.

### 4.2 Yang hilang dari "ujian diam"

PRD-59B:58 sengaja meniru ujian asli yang tidak memberi tahu jawaban. Komentar 1 membatalkan itu. Tidak ada tombol
pilihan untuk mode diam: satu perilaku saja.

### 4.3 Hukum 65A

| Hukum | Bukti |
|---|---|
| A1 di mode ujian, sesudah ketuk: tepat satu pilihan bertanda benar; bila pilihan salah, pilihan itu bertanda salah; teks penjelasan > 20 huruf terlihat di layar tanpa gulir pada 390x844 atau terlihat setelah gulir otomatis | gate browser, merah di kode sekarang |
| A2 jawaban terkunci: ketuk kedua tidak mengubah pilihan atau nilai | gate browser |
| A3 jawab benar dan jawab salah dua-duanya memunculkan penjelasan | gate browser, dua jalur |
| A4 layar hasil memuat 45 butir, masing-masing dengan penjelasan | gate browser |
| A5 nilai akhir sama dengan jumlah jawaban benar yang ditandai selama ujian | gate browser |
| A6 tanda tidak hanya warna: ada ikon dan kata | gate browser membaca DOM |

## 5. 65B — Simulasi berkendara

### 5.1 Pengalaman, langkah demi langkah

1. Kartu awal: pilih rute (5.3), panjang 8 atau 15 kejadian.
2. Layar jalan: pandangan dari kursi pengemudi. Dasbor dan setir di bawah (20 % tinggi), kaca depan di atas.
   Speedometer menunjukkan angka; batas kecepatan rute tampil kecil di dasbor.
3. Mobil melaju 2-4 detik (klip atau adegan hidup, 5.5). Sebuah kejadian mendekat: rambu di kanan jalan, lampu
   berubah, pejalan kaki di zebra, mobil memotong, bundaran, kabut, radar.
4. Adegan membeku pada bingkai keputusan. Soal muncul di lembar bawah, kaca depan tetap terlihat di atasnya.
5. Jawab. Tanda benar/salah + penjelasan (aturan 65A). Lalu adegan lanjut 1,5 detik menunjukkan akibatnya:
   benar → mobil melakukan hal yang benar (berhenti di garis, memberi jalan); salah → adegan menunjukkan tindakan
   yang benar juga, dengan teks "Yang benar: …". Tidak ada tabrakan, tidak ada adegan menakutkan.
6. Akhir rute: ringkasan (benar per jenis kejadian, denda dan black point yang "terhindar" dihitung dari soal yang
   dijawab benar, dan yang "terkena" dari yang salah), tombol ulangi kejadian yang salah.

### 5.2 Jenis kejadian (tiap jenis = satu templat adegan)

| Kode | Kejadian | Yang ditanya | Sumber soal |
|---|---|---|---|
| S1 | rambu mendekat di sisi jalan | arti rambu; apa yang dilakukan | topik rambu (37 → 150) |
| S2 | rambu batas kecepatan + speedometer | boleh berapa; radar memotret di angka berapa | kecepatan |
| S3 | lampu lalu lintas berubah | berhenti atau jalan; kuning | keselamatan |
| S4 | bundaran | siapa dulu; lajur mana untuk keluar ke-2 | hak jalan |
| S5 | simpang tanpa lampu / rambu beri jalan | siapa dulu | hak jalan |
| S6 | zebra cross dengan pejalan kaki | wajib berhenti; denda | keselamatan |
| S7 | bus sekolah berhenti dengan lengan STOP | wajib berhenti, jarak | keselamatan |
| S8 | kendaraan darurat di belakang (kaca spion) | minggir ke mana | hak jalan |
| S9 | menyalip: garis putus / garis penuh / bahu jalan | boleh atau tidak | lajur |
| S10 | jarak aman, mobil depan mengerem | jarak, aturan detik | lajur |
| S11 | kabut atau badai pasir | lampu apa, kecepatan | keselamatan |
| S12 | ponsel berbunyi di dasbor | hukuman | denda |
| S13 | pindah lajur di jalan raya 5 lajur | lampu sein, lajur truk | lajur |
| S14 | zona sekolah / kawasan perumahan | batas, polisi tidur | kecepatan |
| S15 | parkir: garis kuning, tempat difabel | boleh atau tidak | denda |
| S16 | kecelakaan ringan di depan | apa yang dilakukan, lapor ke mana | keselamatan |

### 5.3 Rute (latar)

| Rute | Latar | Batas dasar | Kejadian yang sering |
|---|---|---|---|
| Kota Abu Dhabi | jalan 3 lajur, gedung, palem, median | 60-80 | S1 S3 S6 S9 S15 |
| Jalan raya E11 | 5 lajur, gurun, papan gantry | 120-140 | S2 S10 S13 S11 |
| Kawasan perumahan | 1 lajur per arah, vila, polisi tidur | 25-40 | S7 S14 S5 |
| Bundaran dan simpang | bundaran 2 lajur | 40-60 | S4 S5 S8 |
| Malam dan cuaca | kota malam, kabut, pasir | menurut rambu | S11 S3 S16 |

Angka batas tiap rute diisi hanya dari sumber yang lolos 65C; sampai itu rute menampilkan batas dari rambu di adegan.

### 5.4 Benda yang harus benar untuk UAE

Setir kiri, jalan di kanan. Rambu di sisi kanan jalan dan di gantry. Teks rambu dua bahasa (Arab di atas, Inggris
di bawah) hanya dari berkas rambu asli yang sudah ada (125 berkas); tidak ada teks Arab buatan. Marka: garis tepi
kuning, garis lajur putih. Pelat, merek mobil, gedung nyata: tidak digambar.

### 5.5 Cara menggambar adegan — dua pilihan, satu disarankan

| | A. Klip Remotion 2-4 detik (saran pemilik) | B. Adegan hidup di kanvas |
|---|---|---|
| Rupa | paling bagus: cahaya, bayangan, kabur gerak, dibuat sekali di `~/anim-studio` (Remotion + three) | lebih sederhana: jalan perspektif, lapisan paralaks |
| Berat | sekitar 250-400 kB per klip 720p WebM; 16 templat x 5 rute x varian = 150+ klip = 40-60 MB | sekitar 300 kB kode + gambar, untuk semua kejadian |
| Variasi | tetap; rambu lain = klip lain | bebas: rambu, cuaca, angka diganti saat jalan |
| Offline | paket besar | kecil |
| Perangkat lemah | video selalu lancar | perlu penjaga FPS |

**Disarankan: gabungan.** Adegan dasar tiap rute = klip Remotion 3 detik yang berulang mulus (5 rute x siang/malam
= 10 klip, sekitar 4 MB), diputar sebagai latar kaca depan. Di atasnya lapisan hidup (DOM/kanvas) untuk benda yang
berubah: rambu asli yang membesar mendekat, lampu, pejalan kaki, speedometer, hujan atau kabut. Dengan begitu rupa
dari Remotion, variasi dari lapisan hidup, dan berat tetap kecil. Dasbor dan setir = satu gambar yang dirender dari
model Blender (pakai `~/tools/blender`, ekspor PNG transparan), bukan foto mobil nyata.

Urutan pembuatan: satu rute (Kota Abu Dhabi, siang) + tiga kejadian (S1, S3, S6) dulu sebagai contoh yang dilihat
pemilik; sisanya menyusul setelah rupa itu diterima.

### 5.6 Aturan gerak dan kenyamanan

- Klip tidak menyentak: kecepatan konstan, tanpa goyang kamera. Dengan `prefers-reduced-motion`: bingkai diam +
  rambu muncul dengan pudar.
- Soal tidak pernah menutupi benda yang ditanyakan: rambu yang ditanya tetap terlihat di atas lembar soal.
- Tidak ada batas waktu per kejadian pada mode latihan. Mode "seperti di jalan" (opsional di tahap akhir) memberi
  8 detik.
- Suara: mesin pelan dan klik sein hanya bila tombol suara halaman menyala; tidak ada ucapan (PRD-55).

### 5.7 Data

```
scene = { id, route, kind: 'S1'..'S16', clip: 'city-day', layer: { sign: 'stop', at: 'right', lights: null,
          actor: null, weather: null, speed: 60 }, freezeAt: 2.4, q: '<id soal di bank>', after: 'stop-at-line' }
```

Satu kejadian menunjuk tepat satu soal bank. Soal tanpa adegan tetap dipakai di ujian biasa. Gate memastikan setiap
`scene.q` ada dan topiknya cocok dengan `kind`.

### 5.8 Hukum 65B

| Hukum | Bukti |
|---|---|
| B1 setiap kejadian punya soal yang ada, dan rambu di adegan = rambu soal itu | uji node |
| B2 benda yang ditanya terlihat (tidak tertutup lembar soal) di 390x844, 844x390, 1000x657 | gate browser `elementFromPoint` |
| B3 satu rute 8 kejadian dimainkan sampai ringkasan dengan ketukan nyata, 0 galat | gate browser |
| B4 paket awal mode simulasi (satu rute) di bawah 1,5 MB; tiap rute tambahan di bawah 1 MB | ukur jaringan |
| B5 di perangkat lambat (CPU 4x diperlambat) lapisan hidup tetap >= 30 fps atau turun ke bingkai diam | jejak performa |
| B6 `prefers-reduced-motion`: tidak ada klip berjalan | gate browser |
| B7 tidak ada teks Arab selain di dalam berkas rambu asli | uji node: cari huruf Arab di kode adegan = 0 |
| B8 tangkapan layar tiap jenis kejadian dilihat sebelum rilis | daftar di PRD |

## 6. 65C — Bank soal: lebih banyak, lebih teliti

### 6.1 Aturan sumber (baru, lebih ketat dari PRD-59B)

| Tingkat sumber | Contoh | Boleh untuk |
|---|---|---|
| P1 primer | Federal Decree-Law 14/2024 dan peraturan pelaksananya; daftar pelanggaran dan black point Kementerian Dalam Negeri / Abu Dhabi Police; TAMM; buku pegangan pengemudi resmi (Abu Dhabi Mobility / ITC, Emirates Driving Company) | semua soal, termasuk angka |
| P2 sekunder | media besar yang mengutip P1 dengan tanggal | soal tanpa angka; soal berangka hanya dengan tanda "angka dari media, periksa lagi" |
| P3 | blog sekolah, agregator, Wikipedia | arti rambu yang juga terlihat di berkas rambu resmi; tidak untuk angka |

Setiap soal berangka menyimpan `quote` (kalimat sumber apa adanya, bahasa asli) di samping `src` dan `asOf`. Angka di
jawaban harus muncul di `quote`. Soal berangka tanpa P1 tidak masuk ujian simulasi; hanya di latihan, dengan tanda.

### 6.2 Audit 33 jawaban berangka yang ada

Sebelum menambah satu soal pun: tiap dari 33 soal berangka dicocokkan dengan P1. Hasil per soal: cocok / berbeda
(diperbaiki, dicatat) / tidak ditemukan di P1 (diturunkan ke latihan bertanda). Tabel hasil masuk PRD ini.
Dikerjakan dengan `agent-reach` (halaman sumber dibaca penuh, URL dikutip), bukan dari ingatan model.

### 6.3 Target isi

| Topik | Sekarang | Tahap 1 | Tahap 2 |
|---|---|---|---|
| Rambu (tiap dari 125 berkas rambu punya minimal 1 soal "arti" dan 1 soal "tindakan") | 37 | 150 | 250 |
| Hak jalan dan bundaran | 10 | 35 | 50 |
| Kecepatan | 10 | 25 | 35 |
| Lajur dan menyalip | 10 | 30 | 45 |
| Keselamatan dan kecelakaan | 12 | 35 | 50 |
| Denda, poin, SIM | 11 | 25 | 40 |
| Kendaraan dan perawatan dasar (baru, bila ada di buku pegangan resmi) | 0 | 15 | 30 |
| Jumlah | 90 | 315 | 500 |

Tingkat 1-3 diisi (PRD-59B 2.3): 1 = arti, 2 = tindakan, 3 = kasus dengan dua aturan. Ujian mengambil campuran
tetap 40/40/20.

### 6.4 Cara menulis soal baru

- Agen Opus menulis paket 25 soal per topik dari kutipan sumber yang diberikan kepadanya (bukan dari ingatan).
- Agen kedua yang bebas menjawab soal itu tanpa kunci; soal yang dijawabnya berbeda dari kunci masuk antrean baca.
- Sesi utama membaca setiap soal berangka dan sampel 20 % sisanya.
- Pengecoh harus salah dengan jelas menurut sumber, bukan "hampir benar" yang bisa diperdebatkan.

### 6.5 Hukum 65C

| Hukum | Bukti |
|---|---|
| C1 setiap soal berangka di ujian: sumber P1, `quote` ada, angka jawaban ada di `quote` | uji node, merah di bank sekarang |
| C2 tidak ada dua soal dengan teks soal sama; tidak ada pilihan ganda dalam satu soal | uji node |
| C3 tiap berkas rambu dipakai minimal sekali | uji node |
| C4 kunci tidak selalu di tempat yang sama setelah diacak: sebaran posisi benar dalam 1.000 ujian berbiji merata (20-30 % tiap posisi) | uji node |
| C5 penjawab buta sepakat dengan kunci >= 97 %; sisanya dibaca dan diputuskan satu per satu | catatan di PRD |
| C6 `asOf` tidak lebih tua dari 12 bulan untuk soal berangka; gate memberi peringatan pada 9 bulan | uji node |
| C7 mutasi: ubah satu angka kunci → C1 merah | `--mutate` |

## 7. 65D — Tampilan halaman

Diukur di foto pemilik: sepertiga bawah layar kosong, kartu jawaban selebar layar dengan teks kecil di kiri, label
topik melayang di kanan atas, tiga tombol dengan bobot berbeda tanpa urutan jelas.

| Bagian | Perubahan |
|---|---|
| Lebar | kolom isi paling lebar 720 px di tablet/desktop, di tengah; di layar lebar >= 1000 px: soal kiri, gambar rambu atau kaca depan kanan |
| Kepala soal | "Soal 1 dari 45" + bilah kemajuan + label topik dalam satu baris; sisa waktu di kanan |
| Soal | teks utama 22-26 px; bahasa kedua 16 px, warna redup tetapi kontras >= 4,5 |
| Pilihan | tinggi minimal 64 px, huruf A-D dalam lingkaran, teks 18 px; keadaan: biasa, dipilih, benar, salah, redup |
| Penjelasan | kartu di bawah pilihan: putusan, penjelasan, pasal, sumber; tidak berupa lembar yang menutupi soal |
| Tombol bawah | "Berikutnya" utama di kanan, "Sebelumnya" sekunder di kiri, "Keluar" pindah ke kepala (ikon X dengan konfirmasi) |
| Ruang kosong | kolom mengisi tinggi layar: pilihan melebar merata sampai batas, tombol menempel di bawah |
| Layar hasil | lingkaran nilai, lulus/belum, nilai per topik sebagai bilah, daftar ulasan |

Dikerjakan dengan alur anti-slop yang berlaku (hallmark dulu, pemeriksa taste, impeccable), selera pemilik menang.
Hukum: kontras, target sentuh >= 48 px, tidak ada gulir samping, tiga ukuran layar, tangkapan layar dilihat; isi
layar terpakai >= 80 % pada 1000x657 (ukur kotak isi dibagi tinggi layar).

## 7a. 65E — Alasan untuk setiap pilihan, benar atau salah

Pemilik (2026-12-06): "baik salah atau benar itu ada penjelasannya dan dasarnya saat pilih itu. Agar aware oh jawaban
saya salah karena xxx, or oh jawaban saya benar ya ternyata alasannya ini ini."

**Aturan.** Setiap soal membawa empat alasan, satu per pilihan, berurutan seperti `opts`, dalam bahasa Indonesia dan
Inggris (peta `WHY` di `games/uae/uae-sim-bank.js`, dipasang ke `q.why` sesudah `q()`, jadi id soal dan kunci simpan
tidak berubah). Pilihan yang benar: mengapa benar. Pilihan yang salah: apa yang keliru dari pilihan itu. Setelah
menjawab (latihan dan ujian) tampil: "Pilihan Anda: <pilihan> — <alasan>" dengan ikon dan kata Benar/Salah (bukan
warna saja); bila salah juga "Jawaban benar: <pilihan> — <alasan>"; lalu penjelasan umum `q.ex` dan baris "Dasar:"
(pasal + tautan sumber + tanggal cek). Mode Inggris memakai teks en. Daftar ulasan di layar hasil memuat isi yang sama
untuk pilihan pengguna.

**Batas ketelitian.** Sebuah alasan hanya memakai fakta yang sudah ada di `ex`, `opts`, `rule` soal itu atau di sumber
yang dikutipnya. Tidak boleh ada angka baru (denda, poin, kecepatan, umur, biaya) selain yang sudah ada di `ex`, `opts`
atau `rule` soal itu. Kalimat pendek (<= 160 huruf), tanpa retorika. `tools/sample-65e.txt` berisi 30 soal acak
(seed tetap) dengan pilihan salah, alasannya dan dasarnya untuk diperiksa tangan oleh sesi utama.

**Hukum 65E.**

| Hukum | Bukti |
|---|---|
| E1 data: 90 soal x 4 alasan id+en tidak kosong; tidak sama dengan `ex`; <= 160 huruf; angka ⊆ angka di ex/opts/rule; alasan benar tanpa "salah/wrong", alasan salah tanpa "benar/correct" | `node tools/test-prd65e-why.mjs` (di `ci-verify --static`) |
| E2 layar: pilihan benar menampilkan "Pilihan Anda" + alasannya; pilihan salah menampilkan alasannya dan alasan jawaban benar; baris "Dasar" dengan tautan; sama dalam bahasa Inggris; daftar ulasan memuat alasan pilihan pengguna; blok tetap terlihat sesudah gulir otomatis; 390x844, 1000x657, 1280x800 | `tools/qa-prd65-sim-feedback.mjs` (E2a-E2d) |
| E3 gerbang lama tetap hijau | qa-prd59-uae, qa-prd59-audit, qa-prd59-ux, test-uae-data, qa-game-a11y abudhabi, ci-verify --static |

## 7b. 65F — Ujian simulasi yang terasa seperti ujian

Pemilik (2026-12-06): "Ujian simulasinya. Bener2 improve sempurnakan. Perbaiki." Audit di 390x844: tab modul menutup
layar ujian, gambar rambu mendorong pilihan ke bawah layar, "Keluar" dua ketukan tanpa pilihan simpan, tidak ada peta
soal atau tanda, waktu hanya angka, hasil tanpa langkah berikutnya.

| | Aturan |
|---|---|
| F1 | "Mulai ujian" membuka dialog di halaman: "Seperti ujian asli" (benar/salah baru di hasil, jawaban boleh diganti sebelum dikumpulkan, dicatat sekali saat dikumpulkan) atau "Belajar" (seperti 65A/65E, terkunci dan langsung dijelaskan). Pilihan "Teks soal bahasa Inggris saja". Pilihan terakhir diingat (`saved.examMode`, `saved.examEnOnly`). |
| F2 | Di ponsel tegak (lebar < 600 px) rambu (128 px) diletakkan DI SAMPING teks soal, teks mengalir di sebelah dan di bawahnya, pilihan di bawah; layar lebar/mendatar tetap memakai rambu besar di bawah soal. Diukur untuk ke-47 soal rambu di 390x844: mode bahasa Inggris saja semua muat (soal, rambu, empat pilihan di atas bilah aksi); dwibahasa >= 90 % muat, sisanya tetap menampilkan soal + rambu + pilihan pertama tanpa menggulir ke atas. Percobaan pertama (rambu 150-180 px di baris sendiri) hanya memuat 32 dari 47 (150 px) dan 0 dari 47 (180 px). qa-prd67 F6 (rambu >= 180 px) kini hanya berlaku bila tata letak berdampingan tidak aktif; di ponsel batasnya >= 120 px. "Berikutnya"/"Sebelumnya"/lompat dari peta membuka soal dari atasnya. |
| F3 | Selama ujian tab modul (Beranda/Dokumen/...) disembunyikan (`body.u-exam-on`), hanya satu bilah aksi. "Keluar" membuka dialog di halaman (bukan `window.confirm`): Lanjutkan ujian / Simpan dan keluar (`saved.paused`, tombol "Lanjutkan ujian" di beranda, waktu yang terpakai ikut tersimpan) / Keluar tanpa menyimpan (tidak dihitung). |
| F4 | Tombol "Tandai" per soal dan "Peta": kisi 1..45 dengan status terjawab (ikon centang), ditandai (ikon bendera), sedang dibuka (garis tepi), masing-masing juga di `aria-label`; ketuk untuk lompat. Mengumpulkan selalu bertanya dulu dengan jumlah belum dijawab dan ditandai. |
| F5 | Waktu: bilah + mm:ss. Sisa 5:00: kalimat peringatan (`role=status`) dan timer bergaris bawah, bukan warna saja. Pada 0:00 ujian dikumpulkan otomatis dan hasil menyebut "Waktu habis". |
| F6 | Hasil: spanduk Lulus/Belum lulus (ikon + kata), nilai, batas lulus, waktu terpakai, bilah per topik, tombol utama "Latih topik terlemah: <topik>", lalu "Ulang yang salah", lalu daftar ulasan dengan alasan 65E. |
| F7 | Undian tetap seimbang per topik; di dalam topik, soal yang paling lama tidak keluar (atau belum pernah) didahulukan, dicatat per anggota keluarga (slot pemain aktif Dunia, `saved.draws[slot]`). Tumpang tindih dua ujian berturut-turut = batas terendah yang dimungkinkan bank: jumlah per topik dari max(0, 2 x kursi - isi topik) = 11 dari 45 untuk bank 90 soal ini. |
| F8 | Format dicek ulang ke sumber yang dikutip (YDA, 2026-12-06): 45 soal dan lulus minimal 36 tertulis, jadi `verified: true` dengan nama sumber dan tanggal. Waktu ujian tidak disebut sumber: 30 menit tetap ditulis "perkiraan" (`minutesVerified: false`). Gulf News (aturan 2027): ujian teori dinilai dari 100, lulus 75 % mulai 1 Januari 2027 (Pasal 65). |

Juga di 65F: setelah menjawab, blok penjelasan digulir sampai tepinya >= 8 px dari bilah aksi (pembulatan ke atas; sebelumnya
bisa jatuh tepat di tepi bilah karena sub-piksel). Mode bahasa Inggris tidak lagi menampilkan "Sisa" pada timer atau nama
pasal berbahasa Indonesia ("UU Federal 14/2024 Pasal 6" menjadi "Federal Law 14/2024, Article 6"); dijaga oleh E2e.
Akurasi (cek tangan koordinator atas sample-65e): alasan "112 bukan nomor ambulans UAE" terlalu mutlak; kini "Nomor
ambulans UAE adalah 998; 112 adalah nomor darurat umum di banyak negara, bukan nomor ambulans yang diajarkan untuk ujian".
Dengan pola sama dilunakkan: sf-ambulance-no 911 dan sp-fog-vms "Tidak ada batas rata-rata".

Hukum: `tools/qa-prd65f-exam.mjs` (F1-F7) di 390x844, 844x390, 1280x800, merah dulu pada halaman sebelum 65F; gerbang
lama (qa-prd59-uae, qa-prd59-audit, qa-prd59-ux, qa-prd65-sim-feedback, qa-prd67-uae-depth, test-uae-data,
qa-game-a11y abudhabi, ci-verify --static) diperbarui hanya untuk langkah dialog baru dan tetap hijau.

## 8. Pembagian kerja dan urutan

Fable merancang, membaca hasil, memutuskan. Opus 5.5 mengerjakan (agen `model: opus`).

1. 65A (penjelasan di setiap jawaban). Rilis sendiri.
2. 65D tampilan. Rilis.
3. 65C audit 33 angka, lalu tahap 1 bank. Rilis per topik.
4. 65B contoh: satu rute, tiga kejadian; tangkapan layar dan klip untuk pemilik.
5. 65B sisanya setelah contoh diterima.

## 9. Batas yang diketahui sejak awal

- Bank resmi ujian teori Abu Dhabi tidak diterbitkan; soal tetap buatan sendiri dari aturan.
- Format ujian: 45 soal dan lulus 36 terverifikasi ke YDA (65F); waktu 30 menit masih perkiraan.
- Simulasi menguji pengetahuan aturan, bukan keterampilan mengemudi.
- Belum diuji di perangkat nyata; semua bukti dari browser tanpa kepala.
