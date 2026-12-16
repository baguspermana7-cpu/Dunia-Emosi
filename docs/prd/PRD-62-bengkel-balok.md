# PRD-62: Bengkel Balok, sandbox susun balok angka

Status: RANCANGAN v0.1 (2026-11-29). Belum ada kode. Menunggu video tambahan dari owner dan persetujuan PRD ini.

Status 2026-12-16: dikerjakan dan live. Kode `games/bengkel-balok.*` sejak 2026-11-29 (commit bfcf0e56, sekitar v65.18), diperluas di bagian 10-12, lanjut di PRD-82, 84, 85, 86 dan 88 (v66.0c). Gate `qa-prd62-bengkel` di CI.

Owner, 2026-11-29: "pelajarin video ini. Dan buat game yg sama persis utk ditaruh di salah satu game tambahan di
dunia emosi. Taruh di sebelah yg game stinky and dirty di landing page. Pelajari bener2 accurate logic, uiux dstnya,
Rancang prd dg sangat detail satu persatu analisa behaviour dll. Set up dulu agentnya."

## 0. Batas: mekanik sama, isi buatan sendiri

Video itu rekaman aplikasi web milik orang lain (itch.io, "NB Sandbox"), berisi tokoh serial Numberblocks.
Yang dibuat di sini:
- SAMA: cara kerja sandbox. Kisi, stempel balok, pratinjau bayangan, warna dan kecerahan, hapus, penetes warna,
  geser layar, zoom, putar, undo, simpan, katalog, mode malam, tombol arah.
- BUATAN SENDIRI: nama, tata letak dan gambar tombol, palet, wajah dan aksesori tokoh, musik, bunyi, teks.
  Tidak ada tokoh, wajah, logo, nama, atau gambar yang diambil dari aplikasi atau serial itu.

Alasan: meniru aplikasi dan tokoh pihak lain bukan hal yang boleh saya kerjakan. Mekanik sandbox berkisi adalah
genre umum.

## 1. Sumber yang dipelajari

- Berkas: `~/Downloads/vidssave_com_Building_41_50_in_numberblocks_sandbox_and_yeah!_theres.mp4`
  (867 detik, 1036x720, rekaman layar tablet mendatar, ada suara).
- Cara: 145 potongan (1 per 6 detik) + 1 potongan ukuran penuh + 160 pergantian adegan terdeteksi.
  Potongan di `~/.cache/qa-tmp/sandbox-study/` (`f_*.jpg`, `s_*.jpg`, `full_200.png`).
- Dilihat langsung: lembar 1, 2, 3, 4, 6, 7, 10, 13 (85 potongan) dan potongan penuh detik 200.
- BELUM dilihat: lembar 5, 8, 9, 11, 12 (60 potongan). Suara belum didengar. Video kedua belum ada.

## 2. Perilaku yang teramati (satu per satu)

Kolom "Bukti": T = terlihat di potongan, D = dugaan dari bentuk tombol, belum terlihat dipakai.

### 2.1 Kanvas
| # | Perilaku | Bukti |
|---|---|---|
| K1 | Bidang putih dengan kisi garis tipis, satu kotak kisi = satu satuan balok | T |
| K2 | Dunia lebih besar dari layar; karya lama (deret 21 sampai 40) tetap ada di bawah saat membangun yang baru di atas | T |
| K3 | Kiri bawah: nama alat/stempel aktif (contoh bentuk: "Mouse2", "Two", "Ten(Rai…", "42belt/…", "Eraser(…") dan koordinat kisi "x, y" yang berubah saat kursor bergerak; y bisa negatif | T |
| K4 | Stempel aktif tampil sebagai bayangan tembus pandang di posisi kursor sebelum dipasang | T |
| K5 | Ketuk memasang stempel pada kisi (menempel ke kotak) | T |
| K6 | Balok yang dipasang bersebelahan tampak menyatu jadi satu bentuk dengan garis satuan di dalamnya | T |

### 2.2 Bilah atas
| # | Kontrol | Perilaku | Bukti |
|---|---|---|---|
| A1 | "ERASE ALL" | menghapus seluruh kanvas | D (tidak terlihat ditekan) |
| A2 | "Zoom" + angka + penggeser | nilai 20, 26, 29, 43, 68 terlihat; angka naik = tampak lebih besar | T |
| A3 | tombol bulat bergaris dua | belum jelas (dugaan: urutan lapis depan/belakang) | D |
| A4 | tombol bulat panah melengkung | dugaan: putar stempel | D |
| A5 | penetes | ambil stempel/warna dari balok di kanvas | D |
| A6 | penunjuk (mouse) | mode geser layar; teks halaman asal: "Use the mouse tool to drag the screen" | T |
| A7 | penghapus | hapus balok yang diketuk; petunjuk "Select eraser." muncul saat disorot | T |

### 2.3 Kolom kanan
| # | Kontrol | Perilaku | Bukti |
|---|---|---|---|
| R1 | not musik bercoret | musik mati/nyala | D |
| R2 | bidik | kembali ke titik tengah / posisi awal | D |
| R3 | tanda pagar | kisi tampil/sembunyi | D |
| R4 | panah putar | hanya muncul saat stempel balok dipilih (dugaan: putar/ulang) | T (muncul), D (fungsi) |
| R5 | disket | simpan karya | D |
| R6 | kaca pembesar | buka katalog | T |

### 2.4 Kolom kiri
| # | Kontrol | Perilaku | Bukti |
|---|---|---|---|
| L1 | panah balik | urung (undo) | D |
| L2 | lingkaran "+" bercoret | belum jelas | D |
| L3 | bulan | mode malam | D |

### 2.5 Tombol arah (tengah bawah)
| # | Kontrol | Perilaku | Bukti |
|---|---|---|---|
| D1 | atas, bawah, kiri, kanan | menggeser pandangan atau stempel satu kisi | D |
| D2 | dua tombol "kotak panah kotak" (kiri dan kanan) | ganti stempel ke sebelumnya/berikutnya; teks halaman asal: "[LEFT/RIGHT] - switch blocks" | T (teks), D (tombol) |

### 2.6 Penggeser warna
| # | Perilaku | Bukti |
|---|---|---|
| W1 | "Color" + angka (52, 53, 73, 100 terlihat) dan "Brightness" + angka (0 terlihat) muncul hanya saat stempel balok polos aktif | T |
| W2 | Mengubah Color mengubah rona bayangan stempel seketika (biru pucat di 100, hijau di 52) | T |
| W3 | Rentang dan arah Brightness | belum terlihat |

### 2.7 Katalog (layar gelap, bisa digulir)
| # | Perilaku | Bukti |
|---|---|---|
| C1 | Halaman bagian: wajah, mata, mulut, topi, mahkota, pita, lencana, sabuk; tiap butir satu stempel | T |
| C2 | Halaman balok: tab ukuran "(1x10) (2x5) (5x2) (10x1)", lalu kotak satuan, potongan bentuk L, garis tepi, tangga | T |
| C3 | Panah kembali di kiri atas; penggulung di kanan | T |
| C0 | Kaca pembesar membuka layar map: tombol rumah, lalu map bernomor 0 sampai 19, "20-80", "90", map tanda hitung (+ - x :), "OTHER", "CUSTOM". Tiap map berisi bagian untuk angka itu | T |
| C5 | Nama stempel memakai pola angka + bagian: "Three", "Ten3", "Ten4", "Ten7", "Ten22", "43arrow", "45(+)", "50(+)". Keluarga "Ten" punya banyak bentuk: garis, L, bingkai kosong, tangga | T |
| C4 | Memilih butir menutup katalog dan menjadikannya stempel aktif (nama muncul di kiri bawah) | T |

### 2.8 Alur kerja pemain di video
1. Pilih balok tinggi (1x10), atur Color sampai hijau, pasang 4 kolom berdampingan = 40.
2. Tambah satuan di atas dengan warna lain = 41, 42, dan seterusnya.
3. Buka katalog, pilih wajah, pasang di atas balok.
4. Tambah aksesori (sabuk, lencana, bunga, pita, topi).
5. Geser layar ke kanan, bangun angka berikutnya; ulangi sampai 50.
6. Sesekali perbesar (zoom 26, 29) untuk memeriksa hasil.

## 3. Rancangan game (versi Dunia Emosi)

- Nama kerja: **Bengkel Balok**. Berkas: `games/bengkel-balok.html`, `games/bengkel-balok.js`, `.css`,
  data di `games/data/bengkel-balok-data.js`. Tanpa build, tanpa pustaka baru, tanpa jaringan.
- Tempat: petak baru di `index.html` tepat setelah `#gtile-28` (Stinky & Dirty), `id="gtile-29"` (nomor dicek saat
  membangun).
- Model data: peta `"x,y" -> { k: jenis, h: rona 0..100, b: kecerahan -50..50, r: putaran 0..3, z: lapis }`.
  Stempel multi-kotak disimpan per kotak dengan `g` (id kelompok) agar hapus/urung bekerja per stempel.
- Gambar: satu `<canvas>` dunia + lapisan DOM untuk tombol. Kamera `{x, y, zoom}`; zoom 10..40, awal 20
  (angka = piksel per kotak pada lebar acuan).
- Masukan: sentuh (ketuk = pasang, seret dengan alat penunjuk = geser, cubit = zoom), mouse, papan ketik
  (panah = geser, kiri/kanan dengan Shift = ganti stempel, Z = urung, E = hapus, G = kisi).
- Urung: tumpukan 100 langkah; "hapus semua" juga bisa diurungkan dan bertanya dulu (dua ketukan, tanpa dialog).
- Simpan: otomatis ke `avatarScopedSet('bengkel-balok-v1')`, per anak; 3 slot karya + ekspor PNG.
- Isi buatan sendiri: 12 wajah, 20 aksesori, bentuk balok (garis, L, bingkai, tangga, satuan), digambar vektor
  di kode; tanpa emoji. Katalog disusun per map angka seperti sumber (0 sampai 19, puluhan, tanda hitung, lain-lain).
- Folder aset: katalog dibaca dari `games/assets/bengkel-balok/manifest.json` (nama, map, ukuran kisi, berkas).
  Bawaan = gambar buatan sendiri. Owner menyatakan punya izin (2026-11-29, tidak bisa saya periksa): aset berizin
  ditaruh owner sendiri di folder itu; kode tidak berubah. Saya tidak menggambar ulang tokoh sumber.
- Belajar angka (pembeda dari sumber): penghitung "jumlah kotak di bentuk ini" saat balok menyatu, dan 10 kartu
  tantangan "bangun angka N" yang diperiksa dari jumlah kotak.
- Suara: mengikuti `dunia-emosi-sound` dan `page-mute.js` (PRD-61).

## 4. Hukum (masing-masing merah dulu)

| Hukum | Isi | Cara bukti |
|---|---|---|
| L1 | Ketuk memasang stempel tepat di kotak kisi di bawah jari, pada zoom 10, 20, 40 dan setelah geser | puppeteer: ketuk 20 titik, baca model |
| L2 | Bayangan stempel mengikuti kursor dan sama bentuk/warna dengan yang terpasang | bandingkan piksel bayangan dan hasil |
| L3 | Color/Brightness mengubah bayangan seketika dan hanya stempel berikutnya, bukan yang sudah terpasang | model sebelum/sesudah |
| L4 | Hapus menghapus satu stempel utuh; urung mengembalikan persis; 100 langkah | uji model + ketuk nyata |
| L5 | Geser, zoom, bidik: koordinat kiri bawah benar di setiap keadaan | bandingkan dengan hitungan |
| L6 | Katalog: tiap butir bisa dipilih, menjadi stempel aktif, namanya tampil | ketuk semua butir |
| L7 | Simpan per anak, bertahan setelah muat ulang; data rusak tidak menjatuhkan halaman | pola A2 dari `qa-prd59-audit` |
| L8 | 390x844, 844x390, 800x1280, 1280x800: tanpa geser samping, target >= 48 px, kontras >= 4.5, 0 emoji, 0 error | gate |
| L9 | Tidak ada aset, nama, atau tokoh dari aplikasi sumber | daftar aset + tinjauan mata |
| L10 | Petak di beranda tepat setelah Stinky & Dirty; luring (manifest) | `qa-local-refs`, `qa-prd23-offline` |

## 5. Rencana agen (disiapkan, belum dijalankan)

Model: Fable merancang dan meninjau; subagen mengerjakan; tiap brief <= 4k token dari `~/.claude/templates/ark-brief.md`.

| Tahap | Agen | Tugas | Selesai bila |
|---|---|---|---|
| 0 | sesi utama | lihat sisa 97 potongan + video kedua, dengar suara, tutup semua baris "D" di bagian 2 | tabel bagian 2 tanpa "D" atau ditandai "tidak terlihat" |
| 1 | `tdd-guide` | mesin model murni (`bengkel-balok-core.js`: pasang, hapus, urung, kelompok, hitung) + uji node | L3, L4 hijau di node |
| 2 | `general-purpose` | kanvas, kamera, masukan sentuh/mouse/papan ketik | L1, L2, L5 |
| 3 | `general-purpose` | katalog + isi vektor buatan sendiri | L6, L9 |
| 4 | `general-purpose` | simpan, slot, PNG, suara, petak beranda, manifest | L7, L10 |
| 5 | `code-reviewer` + sesi utama | tinjauan, gate `tools/qa-prd62-bengkel.mjs`, tangkapan layar dilihat | L8, semua hukum |

Satu peramban sekaligus (kunci `kereta-browser.lock`); commit hanya berkas sendiri; rilis satu versi.

## 6. Yang masih harus dijawab video

1. Fungsi tombol A3, A4, R2, R4, L2 dan tombol arah D1.
2. Rentang Color dan Brightness; apakah Color memengaruhi wajah/aksesori.
3. Apakah hapus bekerja per kotak atau per stempel; apakah ada seret-untuk-menggambar.
4. Urutan lapis: aksesori selalu di atas balok, atau menurut urutan pasang.
5. Isi layar simpan (disket) dan apakah ada muat karya.
6. Bunyi saat memasang dan menghapus; musik latar.

## 9. Tampilan v2: meja kerja kayu (owner 2026-11-29: "terlalu basic dan ai design slop, gunakan figcraft")

Mockup FigCraft: `docs/prd/mockups/prd62-bengkel-phone.png` (pembuatnya `prd62-bengkel-gen.py`).
- Balok jadi ubin timbul: dinding sisi di bawah, cahaya di atas, bayang di kaki, garis tepi tebal.
- Alat di rel kiri dengan nama (Cap, Hapus, Ambil, Geser, Putar); tampilan di rel kanan (Besar, Kecil, Tengah,
  Kisi, Malam). Kertas kerja di tengah, tidak tertutup tombol.
- Tujuh pot cat menggantikan geser warna tanpa nama; geser halus (perbesaran, warna, kecerahan) di "Atur halus".
- Rak stempel: stempel aktif dan tetangganya sebagai gambar kecil, dalam warna yang sedang dipilih.
- HP miring: baki pindah ke samping meja.
- Huruf rumah (Fredoka One, Nunito) dari `assets/fonts`.

Bukti: `qa-prd62-bengkel` 8/8 (termasuk 48 px dan 4 ukuran layar), tangkapan layar 390x844 dan 844x390 dilihat.
Tetap: semua gambar asli; tidak ada karakter, wajah, nama atau tampilan dari app rujukan, dan tidak ada berkas
dari app itu yang diunduh atau disalin.

## 10. Enak dimainkan dan wajah (owner 2026-12-05)

Owner, dengan foto tablet: "game balok itu sempurnakan agar smooth dan enak dimainkan dan wajah2nya buatkan juga.
rancang detail prd dan selesaikan semuanya".

### 10.1 Yang diukur hari ini (kode v65.54, foto 1000x657 dan 390x844 dilihat)

| # | Temuan | Bukti |
|---|---|---|
| T1 | Kotak kisi 20 px di tablet: balok sekecil kuku, wajah tidak terbaca | `INITIAL_ZOOM = 20`; foto |
| T2 | Jari yang bergeser lebih dari 5 px tidak memasang apa-apa | `gesture.moved` di `pointermove`, `tap()` hanya bila tidak bergerak |
| T3 | Tidak bisa menyeret untuk memasang atau menghapus berderet | sama |
| T4 | Balok muncul dan hilang tanpa gerak; zoom tombol melompat 5 langkah seketika | `render()` tanpa waktu; `zoomTo` |
| T5 | Cubit melompat per piksel bulat (10 sampai 40) | `Math.round(zoom)` |
| T6 | Kertas kerja hanya 371 dari 657 px tinggi di tablet; pot cat dan tombol arah memakai dua baris | foto |
| T7 | Wajah = dua titik dan satu garis; 12 raut hampir sama; tersebar di map 0 sampai 11; hanya 1 kotak | `drawFace` |

### 10.2 Perubahan

| # | Perubahan |
|---|---|
| P1 | Zoom awal mengikuti layar: sisi pendek kertas dibagi 9, dibatasi 26 sampai 52 px. Rentang zoom 12 sampai 72, pecahan saat mencubit |
| P2 | Alat Cap: balok terpasang saat jari menyentuh (bukan saat diangkat). Menyeret memasang di setiap kotak baru yang tidak menimpa pasangan dalam goresan yang sama. Satu goresan = satu langkah urung. Jari kedua dalam 250 ms membatalkan pasangan pertama (itu cubitan) |
| P3 | Alat Hapus: menyeret menghapus setiap stempel yang dilewati; satu goresan = satu langkah urung |
| P4 | Gerak: balok baru membesar dari 0,6 ke 1 dalam 160 ms; balok terhapus mengecil dan memudar 140 ms; tombol zoom, Tengah dan tombol arah menggeser kamera 180 ms. Reduced motion: semua seketika |
| P5 | Tablet (lebar 900 px ke atas): pot cat, tombol arah, Atur halus, Hapus semua dan Simpan dalam satu baris; kertas kerja bertambah tinggi |
| P6 | Wajah baru, digambar di kode, buatan sendiri: mata dengan putih, pupil dan kilau, alis, mulut, pipi. 12 raut berbeda sesuai namanya (riang, teduh, penasaran, kaget, jeli, malu, kantuk, bangga, geli, santai, bingung, sigap). Mata berkedip tiap beberapa detik, tidak serempak |
| P7 | Map baru "Wajah" paling atas di katalog: 12 raut ukuran 1 kotak dan 12 raut besar 2x2. Kunci lama `face-0` sampai `face-11` tetap, karya tersimpan tetap terbuka |
| P8 | Di katalog, map "Wajah" tampil pertama dengan gambar wajah. Tombol tersendiri di rel alat tidak dibuat: rel HP mendatar (326 px) hanya muat lima tombol 48 px. Gambar kecil wajah di katalog dan rak digambar di atas balok berwarna aktif |

Tetap dari bagian 0 dan 9: tidak ada tokoh, wajah, nama atau gambar dari aplikasi atau serial rujukan.

### 10.3 Hukum (`tools/qa-prd62-bengkel.mjs`, merah di v65.54)

- F1 kotak kisi awal minimal 26 px di 390x844, 844x390 dan 1000x657.
- F2 satu sentuhan yang bergeser 9 px tetap memasang 1 balok.
- F3 seret melintasi 5 kotak memasang 5 balok; satu Urungkan menghapus kelimanya.
- F4 seret Hapus melintasi 5 balok menghapus 5; satu Urungkan mengembalikan.
- F5 saat balok dilaporkan sedang membesar, sisi kirinya digambar minimal 1 px di dalam kotaknya; 400 ms sesudahnya
  0 px. Reduced motion: tidak ada balok yang membesar.
- F6 tombol Besar: 60 ms sesudah ketuk zoom berada di antara nilai lama dan baru.
- F7 di 1000x657 kertas kerja minimal 420 px tinggi; semua sasaran tetap 48 px.
- F8 map "Wajah" berisi 24 stempel; 12 raut 1 kotak saling berbeda (gambar tiap pasang berbeda lebih dari 2 % piksel).
- F9 wajah terpasang berkedip: piksel di tengah mata, diamati 5,2 detik, punya minimal dua warna; reduced motion: satu
  warna. (Versi pertama cek ini membandingkan ekor data gambar dan lulus kebetulan; diganti.)
- F10 karya lama dengan `face-3` tetap termuat. Hukum lama (8) tetap hijau.

### 10.4 Batas

- Diuji di emulasi sentuh; tablet asli belum.
- "Enak dimainkan" diukur dari hukum di atas dan foto, bukan dari anak yang bermain.

### 10.5 Hasil (v65.55)

- Kode lama (v65.54) terhadap gate baru: L1 sampai L8 lulus; F1 (20 px), F7 (371 px), F2 (0 balok), F3 (0), F4 (0),
  F5, F6 gagal; F8 berhenti di "Catalogue button missing: Wajah".
- Kode baru: 8/8 hukum lama dan 10/10 hukum baru. Kotak awal 29 px (390x844), 36 px (844x390), 49 px (1000x657);
  kertas tablet 421 px; dua wajah kecil yang paling mirip berbeda 4,1 % piksel.
- Inti: `tools/test-bengkel-core.mjs` cek goresan (lima pasangan = satu urung; tanpa `merge` merah).
- Foto dilihat: lembar 24 wajah, 1000x657 dan 390x844 sesudah menara, wajah besar dan seret lima balok.
- Hukum lama 1 sampai 8 dijalankan dengan gerak dikurangi supaya kamera terbaca tepat sesudah tombol; zoom terkecil
  di hukum 1 menjadi 12 (dulu 10).
- Catatan jujur: versi pertama F5 (satu piksel tepi) dan F9 (ekor data gambar) goyah: F5 gagal 4 dari 6 run, F9 2 dari
  5. Keduanya salah ukur, bukan salah game: F5 kini mengukur jarak sisi balok dari tepi kotak, F9 mengamati piksel mata.

## 11. Balok hidup: tokoh bergerak dan corak warna (owner 2026-12-05)

Owner: "Buat wajah dan type2 warna animasi mirip kharakter number block", "Yg colourful seru full animated".

### 11.1 Batas (tetap dari bagian 0)

Tokoh, wajah, warna-per-angka dan gaya gambar serial Numberblocks milik pembuatnya; itu tidak ditiru. Yang dibuat:
gagasan umum "balok yang hidup" dengan rupa sendiri: wajah bagian 10, tangan dan kaki garis, corak buatan sendiri.
Anak tetap bebas memilih warna apa pun untuk angka apa pun.

### 11.2 Perubahan

| # | Perubahan |
|---|---|
| H1 | Tokoh: kelompok balok tersambung yang diberi wajah menjadi hidup. Ia bernapas (naik-turun dan sedikit memipih), punya dua tangan yang melambai dan dua kaki |
| H2 | Mata tokoh mengikuti jari atau kursor |
| H3 | Tokoh melompat senang saat balok baru menempel padanya |
| H4 | Corak: tombol "Corak" memilih polos, garis, bintik, pelangi atau kilau untuk balok berikutnya. Kilau bergerak. Corak disimpan per stempel; karya lama (tanpa corak) tetap polos |
| H5 | Gerak dikurangi: tokoh diam, kilau diam, mata tetap mengikuti jari (itu jawaban atas sentuhan, bukan hiasan) |

### 11.3 Hukum (`tools/qa-prd62-bengkel.mjs`, merah di v65.57)

- H-a menara berwajah dilaporkan sebagai 1 tokoh; tanpa wajah 0.
- H-b di samping tokoh ada tangan: piksel di luar kotak balok, setinggi wajah, bukan kertas. Sebelum wajah dipasang: kertas.
- H-c dua tangkapan tokoh berjarak 450 ms berbeda; gerak dikurangi: sama.
- H-d kursor jauh di kiri lalu jauh di kanan: gambar wajah berbeda.
- H-e lima corak: balok bercorak berbeda dari balok polos sewarna; `pattern` tersimpan dan bertahan sesudah muat ulang.
- H-f inti: stempel tanpa `pattern` sah; `pattern` 7 atau "x" ditolak (karya dianggap rusak, halaman tetap terbuka).

## 12. Wajah lebih menarik, warna lebih hidup (owner 2026-12-05)

Owner: "balok2 itu wajahnya kurang menarik dan warnanya kurang vibrant dan yang bagus seperti number block".
Batas bagian 11.1 tetap: mutu yang dituju setara, rupa tetap buatan sendiri.

| Perubahan | Sebelum | Sesudah |
|---|---|---|
| Warna balok | `hsl(h 69% 55%)` | `hsl(h 92% 54%)`; 8 pot: merah, jingga, kuning, hijau, toska, biru, ungu, merah muda |
| Mata | jari-jari 0,11 kotak | 0,155 (lebar 0,175), pupil 60 % mata, dua kilau |
| Mulut | lebar 0,40 | lebar 0,50, gigi dan lidah di raut riang dan geli |
| Pipi | merah pudar | merah muda terang |
| Kilap balok | pita persegi | pita membulat |
| Tangan tokoh | warna stempel wajah (salah: bisa hijau di badan merah muda) | warna badan |

Hukum H-f (`qa-prd62-bengkel`): saturasi warna badan tokoh di layar minimal 85 %; tangan tokoh berwarna sama
dengan badannya (selisih rona di bawah 12 derajat). Ukuran mata dan mulut dinilai dari tangkapan layar, bukan hukum.
