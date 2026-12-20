# PRD-97: Bengkel Balok, Accessories Library

Status: fase 1 dikerjakan di v66.17. Fase 2 sampai 5 dirancang di sini dan dikerjakan berurutan.

## 0. Permintaan owner (2026-12-20)

Permintaan pertama:
- Menu baru **Accessories Library**, di bawah Wajah atau dekat Angka.
- Tahap awal: 12 bentuk dasar, yaitu lingkaran, segitiga, persegi, persegi panjang, bintang, oval, belah ketupat, segi
  lima, segi enam, hati, bulan sabit, setengah lingkaran.
- Penempatan bebas dengan seret dan lepas, tidak terikat kisi balok: di dalam, di atas, di samping, di antara, atau di
  luar balok. Beberapa aksesori sekaligus.
- Ubah ukuran, putar, pindah, gandakan, balik, hapus.
- Lapisan: Bring Forward, Send Backward, Bring to Front, Send to Back.
- Aksesori menjadi bagian dari karakter dan ikut bergerak.
- Tidak boleh terpotong di luar batas balok.
- Warna per aksesori (struktur saja, color picker belum).
- Modular untuk kategori berikutnya: gitar, topi, kacamata, mahkota, sayap, sepatu.

Permintaan kedua, dengan lembar aset 100 aksesori:
1. **Ukuran 1 % sampai 1000 %** dengan rasio bentuk tetap. Posisi tetap bebas.
2. **Tangan memegang aksesori.** Posisi, panjang dan arah tangan menyesuaikan, mengikuti ukuran, putaran dan posisi
   aksesori secara langsung. Satu atau dua tangan sesuai jenisnya.
3. **Animasi sesuai fungsi**, otomatis, halus, berulang:
   - gitar: satu tangan di leher gitar, tangan lain memetik naik-turun;
   - mikrofon: dipegang dan diarahkan ke mulut;
   - drum: kedua tangan memukul bergantian.
4. **Sinkron.** Tangan, aksesori dan tubuh bergerak bersama, dengan titik jangkar (anchor), titik genggam (grip) dan
   inverse kinematics (IK).
   - Jangan hanya menggeser atau meregangkan seluruh gambar.
   - Aksesori baru beserta perilakunya mudah ditambahkan.

## 1. Yang sudah ada dan dipakai ulang

- **Tokoh hidup.** Kelompok balok berwajah menjadi tokoh (`census()`), digambar oleh `drawBody()`.
  - Tokoh bernapas dan bergoyang. Menara tinggi condong di kakinya.
  - Tokoh punya dua lengan: bahu (`limbs()` di baris lengan), satu kurva, dan tangan bulat. Ada juga dua kaki.
- **Hiasan ikut balok.** Hiasan menempel pada balok di bawah sel pertamanya (`core.attached`, `core.settle`). Karena
  itu hiasan ikut saat tokoh dipindah (Pindah, Menara), jatuh (Jatuh), dan dibelah (Belah).
- **Aksesori di tubuh.** Hiasan pada sel tokoh hidup masuk `body.stamps` dan digambar di dalam `drawBody`. Aksesori yang
  menempel pada tokoh otomatis ikut napas, goyang dan lompatnya.
- **Pola yang dipakai ulang:**
  - pegangan Wajah dan Angka (elemen di wadah kertas, tidak menutupi benda lain);
  - seret dari lembar Wajah (tahan di layar sentuh, geser dengan tetikus);
  - satu langkah urungkan per aksi;
  - `render_game_to_text` dan `BengkelView` sebagai seam tes.

## 2. Fase 1 (v66.17): wadah library, 12 bentuk, penempatan dan penyuntingan bebas

### 2.1 Antarmuka
- Menu, lalu tombol **Accessories Library** ("Bentuk bebas untuk tokoh"), tepat di bawah Angka.
  - Tombol ini membuka lembar `#acc-dialog`. Tab dibangun dari registry; tab pertama "Bentuk dasar".
  - Petak berisi 12 gambar kecil dengan nama Indonesia.
- **Ketuk bentuk**, lalu ketuk kertas: bentuk diletakkan tepat di titik jari, tanpa kisi, dan langsung terpilih.
  - Satu pilihan = satu bentuk. Ketukan berikutnya memilih atau memindah, tidak menaruh lagi.
  - Memilih bentuk baru melepas pilihan lama, supaya pegangannya tidak menutupi tempat yang mau diketuk.
- **Seret bentuk** dari lembar ke kertas (tahan sebentar di layar sentuh): bentuk diletakkan di titik lepas.
- Dengan alat Aksesori:
  - ketuk aksesori untuk memilih yang paling atas;
  - seret aksesori untuk memindah bebas;
  - ketuk kertas kosong untuk melepas pilihan.
- **Pegangan `#acc-handle`** (semua tombol 48 px):
  - ukuran: − / persen / +, x0,8 dan x1,25, 1 % sampai 1000 %;
  - putar kiri dan kanan 15°; balik; gandakan (+0,5 sel kanan bawah); hapus;
  - lapisan: paling depan, maju selapis, mundur selapis, paling belakang.
- **Letak pegangan:** di samping aksesori, di atas kertas. Dari empat posisi dipilih yang paling sedikit menutupi
  aksesori lain dan balok.

### 2.2 Data (stamp, divalidasi `validAcc` di core)
```
{ key: 'acc', vector: 'acc', acc: 'star', cells: [[0,0]], x, y, hue: 0, brightness: 0,
  ox, oy,      // pusat = pusat sel jangkar + (ox, oy) sel; bebas, |v| <= 200
  s,           // skala 0,01-10 (1-1000 %) dari ukuran asli item: bentuk tidak pernah teregang
  rot,         // 0 <= rot < 360
  flip,        // boolean
  z,           // lapisan bulat; urutan gambar = z, lalu urutan stamp
  color }      // '#rrggbb' per aksesori
```
- **Jangkar:**
  - Bila titik berada <= 1,5 sel dari balok, jangkarnya sel balok terdekat. Aksesori itu ikut tokohnya.
  - Bila tidak, jangkarnya sel di bawah titik, dan aksesori bebas.
  - Saat dipindah, jangkar dihitung ulang. Ditarik menjauh berarti lepas dari tokoh; dilepas di dekat tokoh lain berarti
    ikut tokoh itu.
- **Tidak menempati sel:** tidak menghalangi balok dan tidak masuk `core.groups()`.
- **Urutan gambar:** setelah wajah, menurut lapisan. Tidak dipotong oleh balok.
- **Item tak dikenal** tetap disimpan dan digambar sebagai kotak putus-putus, tidak dibuang.

### 2.3 Registry modular (`games/data/bengkel-accessories.js`)
```
BengkelAccessories.categories()   -> [{ id, name }]
BengkelAccessories.items(catId)   -> [{ id, name, color, w, h, path | draw | src, ...meta }]
BengkelAccessories.get(id)
BengkelAccessories.register({ id, name, items })
```
Item menggambar dirinya dengan salah satu dari tiga cara:
- `path(ctx, w, h)`: editor mengisi dengan warna aksesori, lalu menggaris tepinya dengan warna yang sama tapi lebih gelap
  (tanpa garis putih);
- `draw(ctx, w, h, color)`: item menggambar sendiri;
- `src`: gambar.

Kategori baru muncul sebagai tab baru tanpa mengubah editor.

### 2.4 Hukum fase 1
- **A1 library:**
  - tombol menu, tab "Bentuk dasar", 12 id dengan nama Indonesia;
  - kategori yang didaftarkan kemudian muncul sebagai tab.
- **A2 bebas:**
  - diketuk di sel (3,37; 1,62), pusatnya tersimpan dalam 0,05 sel;
  - lima bentuk sekaligus: di dalam balok, di atas menara, di samping, di antara dua menara, dan jauh dari balok.
- **A3 sunting:** setiap aksi tepat satu langkah urungkan: ×1,25, ×0,8, ±15°, balik, gandakan, hapus.
- **A4 lapisan:** urutan berubah persis seperti aplikasi gambar.
- **A5 ikut:**
  - aksesori di samping menara (di luar baloknya) bergeser sama jauh saat menara dipindah;
  - offset tetap setelah Jatuh.
- **A6 tidak terpotong:** separuh aksesori di luar balok tetap tergambar penuh (cek piksel).
- **A7 warna:** `BengkelView.accColor` hanya mengubah satu aksesori, dan urungkan mengembalikannya.
- **A8 simpan:**
  - muat ulang menyimpan semua field;
  - core menolak nilai buruk (`tools/test-bengkel-core.mjs` L9, merah bila pemeriksaannya dibuang).
- **A9 mutu:** di 390x844, 1000x657 dan 844x390:
  - pegangan di atas kertas; tombol >= 48 px;
  - 0 emoji, 0 galat halaman;
  - screenshot dilihat.

Gate `tools/qa-bengkel-accessories.mjs` ditulis dari kontrak ini oleh agen terpisah, sebelum fiturnya ada (merah dulu).

## 3. Fase 2: 100 aksesori dari lembar owner

### 3.1 Sumber
- Lembar 2560x2560 RGBA, 10 x 10 petak @ 256 px, latar hitam.
- Disalin ke `assets/bengkel-aksesori/sheet-1.png` sebagai sumber tetap. Lembar ini tidak dimuat oleh halaman.

### 3.2 Alat potong (`tools/build-bengkel-accessories.py`, Pillow, dapat diulang)
- **Potong** tiap petak.
- **Alfa dari latar hitam dengan isi-banjir dari tepi petak**, bukan kunci warna global.
  - Kunci warna global membuat benda hitam berlubang: topi tinggi, kacamata hitam, badan mikrofon (pelajaran memori
    sprite sheet).
  - Ambang dekat-hitam dengan toleransi kecil. Tepi lembut dibuat dari jarak ke latar, supaya tidak ada lingkaran hitam.
- **Pangkas** ke kotak isi + 4 px. Simpan **WebP lossless/90, maks 192 px** sisi panjang:
  `assets/bengkel-aksesori/<id>.webp`.
- **Manifest** `games/data/bengkel-accessories-sheet1.js` mendaftarkan kategori lewat `register()`. Tiap item:
  - `id`, `name`, `src`;
  - `w`, `h` dalam sel dari rasio gambar, dengan sisi panjang default 1,2 sel;
  - metadata fase 3-4 (bagian 4.1).
- **Offline:** berkas masuk daftar runtime game 33, lalu `build-offline-manifest`. Item tetap lolos ratchet gambar
  berat.

### 3.3 Daftar dan kategori (baris demi baris lembar)
| Baris | Item (id: nama) |
|---|---|
| 1 | glasses-round: Kacamata bulat · crown: Mahkota · mic: Mikrofon · mask-star: Topeng bintang · skirt: Rok · top-hat: Topi tinggi · glove-star: Sarung tangan bintang · glasses-star: Kacamata bintang · guitar-star: Gitar bintang · teddy: Boneka beruang |
| 2 | shoes-glitter: Sepatu kilau · fur-pad: Bantal bulu · glove-blue: Sarung tangan biru · dice: Dadu · feather-band: Bando bulu pelangi · headband: Ikat kepala · mirror: Cermin · sunglasses: Kacamata hitam · stage-disc: Panggung bulat · palette: Palet cat |
| 3 | bow: Pita · piano: Piano · backpack: Ransel · ballet-shoes: Sepatu balet · tie: Dasi · box: Kardus · frame: Bingkai · baton: Tongkat dirigen · cane: Tongkat jalan · cake: Kue ulang tahun |
| 4 | basketball: Bola basket · roller: Rol cat · paint-bucket: Ember cat · garland: Kalung bunga · mask-pink: Topeng pink · flower-hat: Topi bunga · duck: Bebek karet · ruler: Penggaris · magnet: Magnet · domino: Domino |
| 5 | watch: Jam tangan · clapper: Papan klep · popcorn: Berondong · rainbow-steps: Tangga pelangi · castle: Istana · comb: Sisir pelangi · jump-boots: Sepatu lompat · bunting: Bendera hias · shooting-star: Bintang jatuh · bulb: Bola lampu |
| 6 | ring-stack: Menara cincin · abacus: Sempoa · puzzle: Keping puzzle · key: Kunci · book: Buku · hard-hat: Helm proyek · butterfly-wings: Sayap kupu-kupu · umbrella: Payung · scepter: Tongkat raja · star-gold: Bintang emas |
| 7 | soccer-ball: Bola sepak · safari-hat: Topi safari · skateboard: Papan luncur · circus-tent: Tenda sirkus · trophy: Piala · rocket: Roket · whistle: Peluit · disco-ball: Bola disko · drum: Drum · trumpet: Terompet |
| 8 | triangle-bell: Segitiga musik · megaphone: Toa · headphones: Headphone · music-note: Not musik · magic-wand: Tongkat sihir · party-hat: Topi pesta · gift: Kado · balloon: Balon · unicycle: Sepeda roda satu · cannon: Meriam |
| 9 | hoop: Simpai · treasure-map: Peta harta · binoculars: Teropong · compass: Kompas · magnifier: Kaca pembesar · pirate-hat: Topi bajak laut · chest: Peti harta · spyglass: Teropong panjang · sailboat: Perahu layar · space-helmet: Helm antariksa |
| 10 | planet: Planet · moon: Bulan · ufo: Piring terbang · train: Kereta · race-car: Mobil balap · finish-flag: Bendera finis · medal: Medali · goal: Gawang · racket: Raket tenis · lightning: Petir |

Kategori (tab):
- **Kepala:** topi, mahkota, kacamata, topeng, bando, ikat kepala, helm, headphone.
- **Pakaian:** rok, sarung tangan, sepatu, dasi, pita, kalung, jam tangan, ransel, sayap.
- **Musik:** mikrofon, gitar, piano, drum, terompet, segitiga, toa, not, tongkat dirigen.
- **Mainan:** bola, dadu, domino, papan luncur, raket, simpai, roket, mobil, kereta, perahu, piring terbang.
- **Benda:** sisanya.
- Bentuk dasar tetap tab pertama.

Nama-nama ini usulan saya. Owner boleh mengganti satu per satu tanpa mengubah kode (cukup field `name`).

### 3.4 Hukum fase 2
- **B1:** 100 berkas ada, masing-masing <= 40 kB, total <= 2,5 MB.
- **B2 alfa:**
  - piksel sudut petak transparan;
  - bagian dalam benda hitam tetap padat (topi tinggi, kacamata hitam, badan mikrofon; alfa >= 0,9 di titik sampel);
  - tepi tanpa lingkaran gelap (luminans rata-rata pinggiran alfa 0,1-0,6 tidak jauh di bawah isinya);
  - lembar kontak dilihat.
- **B3:** tiap tab memuat itemnya; semua 112 item bisa ditaruh, disimpan dan dimuat ulang; 0 galat; 0 permintaan 404.
- **B4 offline:** item ada di manifest offline; `qa-prd23-offline` hijau.

## 4. Fase 3-5: tangan memegang, animasi, sinkron

### 4.1 Metadata item (manifest), semua dalam koordinat kotak item -0,5..0,5 (x ke kanan, y ke bawah)
```
hold: {
  hands: 1 | 2,
  grips: [ { id: 'neck', x: .34, y: -.30, hand: 'lead' },      // lead = tangan yang memegang tetap
           { id: 'body', x: -.12, y: .18, hand: 'play' } ],   // play = tangan yang bergerak
  carry: { x: .15, y: .10 },   // titik aksesori yang diletakkan di depan dada saat dipegang
  angle: -35                   // sudut pegang bawaan, derajat
},
aim: { x: 0, y: -.45, at: 'mouth' },     // mikrofon, terompet, toa: titik ini diarahkan ke mulut
strike: [ { x: -.2, y: -.32 }, { x: .2, y: -.32 } ],   // drum, segitiga: titik pukul
props: [ { kind: 'stick', len: .55, hand: 'both' } ],   // benda kecil di tangan: stik drum, pemukul segitiga
behaviour: 'strum' | 'sing' | 'drum' | 'blow' | 'strike' | 'keys' | 'wave' | 'hold'
```
- Item tanpa `hold` adalah benda pakai atau taruh (topi, kacamata, sepatu): tidak dipegang.
- Metadata ditulis untuk tiap item yang bisa dipegang. Titik genggam diukur pada gambar aslinya.
- Alat `tools/bengkel-acc-grips.html` (halaman pembantu, tidak dimuat aplikasi) menampilkan titik di atas gambar, untuk
  dicek dan dilihat.

### 4.2 Kapan dipegang
- Aksesori ber-`hold` yang jangkarnya pada **tokoh hidup** (berwajah) dan pusatnya dalam jangkauan bahu dipegang.
  - Jangkauan = 2,2 × tinggi lengan tokoh.
- Aksesori bebas, atau pada balok tanpa wajah, tidak dipegang. Tokoh tanpa lengan tidak bisa memegang.
- **Satu tangan:** bahu terdekat ke titik genggam. **Dua tangan:** genggam kiri ke bahu kiri, kanan ke kanan, mengikuti
  posisi setelah putar dan balik.
- **Satu aksesori yang dipegang per tangan.** Bila dua aksesori bersaing, yang di lapisan lebih depan menang.
- Tangan yang tidak memegang tetap berayun seperti sekarang.

### 4.3 IK dua ruas
- **Lengan = lengan atas + lengan bawah.** Panjang dasar L1 = L2 = 0,42 sel × skala tubuh, dari tinggi baris lengan.
- **Target** = titik genggam setelah transformasi aksesori (posisi, skala, putar, balik), ditambah gerak perilaku pada
  frame yang sama.
- **Solusi analitik** (hukum cosinus):
  - siku ditekuk ke luar dan ke bawah, dan tidak membalik arah tekuk di antara frame (histeresis);
  - jarak < |L1 − L2| + ε: lengan dilipat, siku pada sudut minimum.
- **Panjang menyesuaikan**, seperti permintaan owner:
  - bila target > L1 + L2, kedua ruas memanjang rata sampai 2,2 × panjang dasar;
  - lebih jauh dari itu, tangan berhenti di ujung jangkauan, dan aksesori tidak dianggap dipegang.
- **Gambar:**
  - dua ruas bertinta, sendi siku bulat;
  - tangan berupa lingkaran warna kulit di titik genggam, digambar **di atas** aksesori (genggaman menutupi pegangan);
  - lengan di belakang aksesori bila genggam berada di sisi jauh: urutan per tangan dari `grip.front`, bawaan depan.
- **Kontinuitas:** saat mulai atau berhenti memegang, tangan berpindah dari ayunan ke genggam dalam 220 ms, dan
  sebaliknya.

### 4.4 Perilaku (animasi kontekstual), modul `games/data/bengkel-acc-behaviours.js`
`BengkelAccBehaviours.register(id, fn)`:
- `fn(t, ctx)` dipanggil tiap frame dengan `t` = jam tokoh (detik).
- Fungsi mengembalikan:
  - `{ grip: { [gripId]: {dx, dy} } }`: geser titik genggam dalam koordinat item;
  - `pose: { rot, dx, dy }`: putaran dan geser kecil aksesori, kaku, tanpa regang;
  - `body: { bob, lean }`: angguk dan condong tubuh;
  - `face: { mouth: 'open' }`.
- **Siklus:** semua gerak berasal dari `phase = (t / period) % 1`, jadi tanpa sambungan.
- **strum (gitar):**
  - tangan lead diam di leher gitar;
  - tangan play bergerak naik-turun melintasi senar, ±0,18 tinggi item, 2 petikan per ketukan, kurva sinus dengan
    puncak sedikit tertahan;
  - gitar miring ±2° mengikuti petikan; tubuh mengangguk 1 kali per ketukan;
  - tempo 100 bpm.
- **sing (mikrofon):**
  - tangan memegang gagang; aksesori diputar agar titik `aim` menghadap mulut;
  - jarak kepala mikrofon ke mulut dijaga 0,35 sel (aksesori bergeser kaku ke posisi itu, jangkar tetap);
  - mulut terbuka-tutup 2,5 kali per detik; tubuh condong 3° ke mikrofon.
- **drum:**
  - drum diam di depan tokoh;
  - dua stik di tangan (`props`), karena stik yang ada di gambar drum dihapus pada salinan aset drum di alat potong;
  - kedua tangan bergantian, fase berlawanan, 2,4 pukulan per detik per tangan;
  - ujung stik menyentuh titik `strike` di bawah ayunan; drum bergetar 1 px saat dipukul.
- **Lainnya:**
  - blow (terompet, toa, peluit): diarahkan ke mulut, pipi menggembung, aksesori bergetar ±1°;
  - strike (segitiga): satu tangan memegang tali, tangan lain memukul;
  - keys (piano): dua tangan bergantian menekan;
  - wave (bendera, tongkat sihir, payung): ayunan lengan lebar;
  - hold (bawaan): ayunan pelan.
- **Gerak dikurangi:** genggaman tetap, amplitudo 30 % dan tempo 60 %. Lebih lembut, tidak hilang.
- **Sinkron:**
  - satu jam per tokoh: tubuh, aksesori, genggam dan IK dihitung dari `t` yang sama, dalam urutan pose tubuh,
    transformasi aksesori, target genggam, IK, lalu gambar;
  - aksesori hanya diberi transformasi kaku; gambarnya tidak pernah diregang.
- **Ekstensibel:** aksesori baru cukup menambah entri manifest (gambar + `hold`/`aim`/`strike`) dan, bila perlu, satu
  fungsi perilaku. Editor, IK dan gambar tidak berubah.

### 4.5 Seam tes
`BengkelView.hands()` -> per tokoh:
```
[{ side, shoulder: [x,y], elbow: [x,y], hand: [x,y], target: [x,y] | null, acc, grip, stretch }]
```
dalam piksel kanvas.

`BengkelView.clock(ms)`: memaku jam animasi untuk tes yang deterministik.

### 4.6 Hukum fase 3-5
- **C1 IK:** untuk putaran 0..345 (langkah 15°) dan skala 25 %..400 %:
  - tangan berada <= 2 px dari target;
  - |siku − bahu| = |tangan − siku| (± 1 px, atau sama-sama diregang);
  - siku di sisi luar.
- **C2 jumlah tangan:** mikrofon memegang dengan 1 tangan; gitar dan drum dengan 2. Tokoh tanpa wajah: 0.
- **C3 ikut langsung:**
  - aksesori digeser, diputar, diperbesar: tangan sudah di genggam baru pada frame berikutnya;
  - menara dipindah: tangan tetap menggenggam.
- **D1 gitar:**
  - tangan lead diam (<= 2 px) di leher;
  - tangan play bergerak dengan amplitudo >= 0,3 tinggi gitar dan periode 0,3 s ± 10 %;
  - pose pada t dan t + periode sama (berulang tanpa sambungan).
- **D2 mikrofon:** sumbu aim menghadap mulut dalam 10°; jarak ke mulut 0,35 ± 0,05 sel.
- **D3 drum:**
  - fase kedua tangan berlawanan (korelasi < −0,8);
  - ujung stik menyentuh titik pukul (<= 3 px) di bawah ayunan.
- **D4 gerak dikurangi:** amplitudo 20-40 % dari normal dan bukan 0; genggaman tetap.
- **D5 tanpa regang:** rasio lebar/tinggi gambar aksesori di setiap frame sama dengan aslinya (± 0,5 %).
- **E1 performa:** 3 tokoh beranimasi dengan 6 aksesori, 1000x657:
  - waktu frame median <= 8 ms di headless;
  - 0 galat; tidak ada frame yang memicu tata letak ulang DOM.
- **E2:** screenshot dan rekaman GIF pendek (gitar, mikrofon, drum) dilihat.

## 5. Batas jujur
- Tokoh Bengkel adalah balok dengan lengan garis. IK ini dua ruas analitik untuk lengan itu, bukan kerangka tulang
  penuh.
- Gambar aksesori kaku. Gerak alat musik dibuat oleh tangan, stik, putaran kecil dan tubuh, bukan oleh deformasi gambar.
- Urutan lapisan berlaku di antara aksesori dalam satu gambar tokoh, dan di antara aksesori bebas. Aksesori tokoh
  digambar bersama tokohnya.
- Titik genggam diukur per item oleh saya dari gambar. Bila owner melihat genggaman yang meleset, cukup koreksi angka
  di manifest.
- Perangkat iOS sungguhan tidak tersedia. Performa dibuktikan di headless dan diukur, bukan dijanjikan.

## 6. Rilis
- **v66.17:** fase 1 dan fase 2 sekaligus: wadah, 12 bentuk, ukuran 1-1000 %, 100 gambar owner dalam 5 kategori, offline.
- **v66.18:** fase 3, genggam dan IK, dengan metadata pegang untuk semua item yang bisa dipegang.
- **v66.19:** fase 4-5, perilaku strum, sing, drum, blow, strike, keys, wave, hold; sinkron dan performa.

## 7. Hasil v66.17 (2026-12-20)
- Gate `tools/qa-bengkel-accessories.mjs` ditulis oleh agen terpisah dari kontrak, sebelum fiturnya ada: 0/9 di v66.16.
  Sesudahnya 11/11 (A1-A9, B3, B4).
- Lima kesalahan ada di gate, bukan di fitur, dan diperbaiki dengan alasan tertulis di kodenya:
  - `pxAt` membaca piksel memakai koordinat halaman, bukan koordinat kanvas;
  - DOMRect tidak bisa diserialisasi;
  - A4 mengetuk titik yang tertutup bentuk lain;
  - A5 memakai Pindah (satu balok), padahal hukumnya menara, yaitu Menara;
  - A2 mengetuk di bawah kertas, dan di 844x390 menu tidak digulir.
- Dua kesalahan ada di fitur dan diperbaiki:
  - pilihan tetap aktif setelah menaruh, jadi ketukan kedua menaruh bentuk lagi (A3/A4 merah);
  - pegangan pilihan lama tetap tampil saat bentuk baru dipilih.
- Gambar kecil di lembar memakai `<img>`. Kanvas kecil tetap kosong sampai berkasnya tiba.
- `build-bengkel-accessories.py --check` (B1/B2) gagal pada dua mutasi:
  - kunci warna global: lubang di topi tinggi, alfa 0;
  - berkas 55 kB.
  
  Gambar nyata: 100 berkas, 1001 kB, terbesar 16 kB. Rasio terang tepi/isi terendah 0,68 (topi tinggi), tanpa
  lingkaran gelap.
- B3 merah bila `drawImage` dimatikan: lima gambar 0,0 % terisi.
- Lembar sumber 4,5 MB disimpan sebagai 10 strip lossless di bawah 1 MB, supaya ratchet gambar berat tetap. Strip itu
  tidak masuk manifest offline.

Tiap rilis harus melewati:
- hukum fasenya, merah dulu di pohon lama;
- semua gate Bengkel dan ci-verify static;
- pemeriksaan live.

## 8. Hasil v66.18 (2026-12-20): fase 3, tangan memegang
- 30 item punya titik genggam. Titik diukur di atas kisi 0,1 pada gambarnya: satu tangan (mikrofon, tongkat, balon,
  ...) atau dua tangan (gitar, drum, piano, piala, buku, bola, ...).
- **Titik genggam** mengikuti posisi, ukuran, putaran, balik, dan seretan yang sedang berjalan, pada frame yang sama.
- **Pembagian tangan:**
  - aksesori paling depan didahulukan;
  - item dua tangan memakai kedua tangan, dipasangkan dengan jarak total terpendek;
  - item satu tangan memakai tangan bebas terdekat;
  - di luar jangkauan 2 × 0,42 sel × 2,2, aksesori tidak dipegang.
- **Lengan dua ruas sama panjang** (hukum cosinus), siku ke luar dan ke bawah, memanjang rata sampai 2,2 kali.
  Masuk dan lepas genggam 220 ms.
- **Urutan gambar** (perubahan dari 4.3, sesudah dilihat di screenshot): balok, lengan yang memegang, aksesori yang
  dipegang, lalu tangan.
  - Lengan yang memegang ada di depan dada. Bila di belakang tubuh, gitar dan drum tampak dipegang tangan melayang.
  - Lengan bebas tetap di belakang tubuh.
- **Gate `tools/qa-bengkel-hold.mjs`** 5/5; merah 0/4 di v66.17.
  - C1: 120 pose (putaran 0..345, ukuran 25..400 %). Ujung tangan 0,00 px dari genggam, selisih ruas 0,12 px. Merah
    bila arah siku dibalik ("elbow bends inward/up (-4.3)").
  - C2: mikrofon 1 tangan, gitar 2, drum 2, menara tanpa wajah 0.
  - C3: seretan +12/+18 px dan tangan di genggam; Menara +51 px dan tangan di genggam.
  - C4: tangan di atas aksesori, di 3 ukuran.
  - C5: lengan di depan. Merah bila lengan digambar di belakang tubuh (piksel warna balok 246,30,30).
- Seam: `BengkelView.hands()`, dan `BengkelView.accPatch(i, {rot, s, ...})` lewat `core.validStamp`, yang kini
  diekspor.


## 9. Hotfix v66.19 (2026-12-20): balok tidak bisa ditaruh (macet)

Laporan owner di tablet: "CRITICAL BUG, ini tidak bisa di taruh baloknya stuck". Ketukan di kertas tidak menaruh apa
pun sampai halaman dimuat ulang.

**Akar masalah.** `games/bengkel-balok.js` menyimpan setiap jari yang turun di map `pointers`, dan jari kedua dianggap
pinch (zoom, tanpa menaruh). Sentuhan yang diambil sistem tidak pernah mengirim `pointerup` maupun `pointercancel`:
gestur tiga jari untuk tangkapan layar, menarik panel notifikasi, gelembung aplikasi lain, pindah aplikasi. Akibatnya
jari itu tertinggal di map, sehingga setiap ketukan berikutnya terbaca sebagai jari kedua (pinch) dan tidak pernah
menaruh balok. Fitur aksesori tidak terlibat. Repro di live v66.16 dengan ketukan biasa tetap menaruh (4/4); macet
hanya muncul setelah sentuhan yang hilang.

**Perbaikan.**
- Pointer primer selalu memulai kontak baru. Jari yang dilacak tetapi tidak lagi memegang capture kanvas dibuang.
- `visibilitychange` (hidden) dan `blur` mengosongkan map dan gestur.
- `setPointerCapture` yang gagal (pointer sudah hilang menurut browser) tidak dimasukkan ke map.

**Bukti.** `tools/qa-bengkel-stuck.mjs`, terpasang di `ci-verify.sh`:
- S1: sentuhan hilang, lalu 3 ketukan menaruh 3 balok.
- S2: capture gagal tidak meracuni map.
- S3: pindah aplikasi di tengah sentuhan, ketukan berikutnya menaruh.
- S4: pinch dua jari tetap zoom (51 ke 72) dan tidak menaruh.

Merah pada v66.18: 1/4 (S1 3 ketukan = 0 balok, S2 = 0, S3 = 0). Hijau sesudah perbaikan: 4/4. 10 gate Bengkel lain
tetap hijau.

## 10. Hasil v66.20 (2026-12-20): fase 4, karakter memainkan yang dipegang, plus suara

- `games/data/bengkel-acc-behaviours.js` (baru): satu perilaku per `act`.
  - `strum`: gitar, satu petikan tiap .3 s, tangan leher diam.
  - `sing`: mikrofon diarahkan ke mulut, berjarak .35 sel.
  - `drum`: dua tangan bergantian, ujung stik tepat di kepala drum.
  - Lainnya: `blow`, `strike`, `keys`, `wave`, `hold`.
  - Reduced motion: amplitudo 30 %, tempo 60 %. Gerak tetap ada.
- `games/bengkel-balok.js`:
  - `perform()` menghitung pose tiap aksesori yang dipegang dari jam yang sama dengan animasi tubuh.
  - Tidak ada yang dimainkan selama alat Aksesori dipegang.
- **Suara** (permintaan owner: "petik gitar, suara drum, jangan di level mengganggu dan tidak terus-terusan"):
  - `games/data/bengkel-acc-sfx.js` (baru): sintesis Web Audio, tanpa file audio. Master level 0,10. Tiap nada
    ≤ 350 ms, attack ≥ 5 ms.
  - Jeda minimum per alat: petik 280 ms, drum 210 ms.
  - Batas: 4 s main, lalu 12 s diam. Paling banyak 2 suara per detik untuk semua alat. Ikut tombol suara.
  - Satu peristiwa per pukulan animasi, jadi suara jatuh tepat di pukulan.
- **Perbaikan selama kerja:**
  - `render()` di dalam tick `live()` memulai rantai animasi kedua tiap frame sampai halaman macet (gate pertama
    timeout di semua hukum). `live()` kini dijadwalkan lewat microtask, sesudah tick memasang `liveRaf`.
  - Gitar ditambah drum memenuhi batas lama 4/detik (17 suara dalam 4 s). Dirasa terlalu ramai, jadi batas turun ke
    2/detik dan sesi main jadi 4 s.
- **Gate** `tools/qa-bengkel-play.mjs` (terpasang): D1-D5, E1, E2, F1.
  - D1-D3: petikan .3 s; mikrofon 0,0° dan .350 sel; drum r −1,000, ujung stik 0,00 px.
  - D4: reduced motion 30 %.
  - E1: median frame 1,30 ms untuk 3 karakter.
  - F1: suara nyala 8 dalam 4 s, mati 0, alat Aksesori 0.

## 11. v66.21 (2026-12-20): wajah bebas posisi

Owner: "di bengkel balok wajahnya harus di positioning bebas. Ini sepertinya terkunci ke posisi balok."

**Sebelumnya.** Wajah selalu jatuh di tengah satu kotak, baik saat ditaruh maupun setiap kali digeser.

**Sekarang.** Wajah punya kotak jangkar di balok (`x, y`): wajah tetap milik karakter itu dan ikut bergerak bersamanya.
Di atas jangkar ada geser bebas `fx, fy` dalam sel (ketelitian 0,01, |v| ≤ 1,5).
- Ketukan menaruh wajah tepat di jari.
- Geseran mendarat tepat di tempat jari dilepas. Balok di bawah pusat wajah menjadi jangkar baru.
- Di luar balok, jangkar tetap, dan wajah boleh menggantung sampai 1,5 sel dari jangkarnya.
- Lebih jauh dari itu ditolak.

Halaman lama yang masih di cache tidak menolak kunci yang tidak dikenalnya, jadi simpanan tidak pernah terhapus.

**Bukti.** `tools/qa-bengkel-face-free.mjs`, terpasang.
- Merah di live v66.20: 1/5. G1 meleset 0,38 sel. G2 tergeser 0. G3 terkunci ke 1,00/2,00 untuk geseran 1,2/1,7.
- Hijau: 5/5. Ketuk 1,15/1,35 menghasilkan pusat 1,16/1,34. Geser 0,40/0,30 tepat. Geser 1,2/1,7 tepat dengan jangkar
  1,2. Setelah muat ulang posisi tetap, dan satu urungkan mengembalikannya.

### 11.1 v66.22 hotfix: the size handle on its first frame
CI run 50588886804 failed prd82 K13-1280x800 "the size handle sticks out of the paper". `updateHandle()` measured the
handle while it was still `hidden` (0 x 0, so the 230 x 62 guess was used; the real handle is 290 x 60) and the cached
place key kept that first wrong spot. Now the handle is unhidden and labelled before it is measured, and its size is
part of the key. Probe (face on the last cell at the right edge, animation frozen so the tap's own render is the one
read): right edge 1210 px inside paper 1214 px.

## 12. v66.23: limbs with a shape, seven places for works (owner 2026-12-20)
- **Limbs.** "Bentuk lengannya tidak hanya garis tapi ada bentuknya dari kecil membesar, begitu juga kakinya. Warnanya
  ikut warna balok dimana lengan atau kaki itu menempel." Every arm and leg (free, swinging or holding) is a tapered
  shape: width grows from the joint to a round end (arm .09 -> .27 cell, leg .12 -> .34 cell, growth `t^1.6`, so it
  stays slim near the body). Fill = the block it grows from, 9 points darker; edge 30 points darker. A holding arm and
  the hand over the accessory use the same tone. Seam `BengkelView.limbShapes()` (the older `limbs()` seam, N27, is
  unchanged). qa-bengkel-hold C5 now proves "arm in front" by the arm's own fill instead of ink.
- **Seven places.** "Tambahkan fitur save ... 7 slot. Klw penuh harus tindih existing." Places 1-3 stay in
  `bengkel-balok-v1` in its old 3-entry shape; places 4-7 live in `bengkel-balok-extra` (`{cur, slots[4]}`), so a page
  cached before v66.23 still reads and writes only its three places and can never wipe the other four. The Karya sheet
  shows 7 cards and a "Kertas baru" button: it opens the first empty place; when all 7 are full the sheet scrolls to
  its top, shows "Ketujuh tempat sudah penuh. Ketuk karya yang mau ditimpa." and every card gets a dashed outline. The
  first tap on a card only marks it ("Ketuk lagi untuk menimpa"); the second tap replaces it with a new paper. The 6
  others are untouched.
- Gate `tools/qa-bengkel-limbs-save.mjs` M1-M7. Red on live v66.22: 1/7 (only "0 errors" passed). Green: 7/7.
  prd88 N16 now expects 7 cards.

## 13. v66.26: two owner "critical bug" reports (2026-12-20)
- **"susah positioningnya karena gerak2 ... ditambahkan buton up-down-left-right"** (tablet video: a 5 x 10 tower
  swaying while its face was being placed). (a) The face handle and the accessory handle get an arrow row
  (`[data-nudge]`, `.nudge-row`): .1 cell per tap, one undo step each; a face keeps the free-position rules (re-anchors
  to the block under it, at most 1.5 cell past it). (b) `holdStill(body)`: while a character's face or accessory is
  selected or dragged it stops breathing, swaying, hopping and bobbing.
- **"di random kondisi karakter tidak mau pegang"** (screenshot: guitar at the belly of a 5 x 10 tower, arms hanging).
  Reach was a fixed 2 x .42 x 2.2 = 1.85 cells from the shoulders. Now any grip on the body or within .6 cell of it is
  in reach; arms are as long as needed (part length = max(.42 x limbScale, .55 x distance), so the elbow still bends);
  `limbScale` = longest side / 4, clamped 1..3; limb widths grow up to 2x on big characters.
- Gate `tools/qa-bengkel-nudge-hold.mjs` R1-R6. Red on v66.25: 1/6 (R1 "guitar-star at 2,5: 0 hands (want 2)").
  Green 6/6.
- Found by `qa-prd101` Y8 while releasing: the taller handles (arrow row) covered the paper's star button (main menu)
  at 390 px, so the child's next tap on the star hit the handle. `menuBox()`: the accessory handle scores covering
  the star at 10000 per px (its own item 100); the face handle goes below its face when above would cover the star.
  Law R7 (12 cases, 390x844 + 844x390, character on the floor, 2 and 4 rows up): red on the old placement
  ("the star centre hits face-handle"), green after. Gates whose old assumptions counted the new buttons:
  `qa-prd82` K4 (counts non-arrow buttons, arrows checked separately), `qa-prd88` N10 (button order skips `[data-nudge]`).
- v66.27 follow-up (CI v66.26 failed `qa-prd103-tantangan-main` H5 "gabung@390x844: the card did not finish"): after the
  first face of a "gabung" card its open handle covered the second character's face cell, so the next tap hit the handle.
  (a) `pickFace()` clears the selection, as `armAcc()` already did for accessories: picking a face from the sheet means
  "place a new one". (b) The face handle picks the least-covering slot of above / below / right / left (star 10000 per px,
  its own face 100, blocks 1), above on a tie.
- v66.28: `qa-bengkel-accessories` A8 compared canvas px across a reload; CI's camera zoom settled 2 % differently
  ("w: 55 -> 56.1"). It now compares `s` and the size in cells (px / zoom): 11/11.
