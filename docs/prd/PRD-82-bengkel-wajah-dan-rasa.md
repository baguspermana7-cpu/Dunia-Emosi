# PRD-82: Wajah dan rasa Bengkel Balok

Status: dikerjakan di cabang kerja, belum dirilis (tanpa bump token, tanpa push). Kode lama = v65.87-20261212a.
Pemilik, 2026-12-12: Bengkel Balok dibuat lebih mulus, lebih menarik dan lebih seru (permainan, tampilan, mekanik,
efek), dengan tombol menu untuk menambah WAJAH yang bisa ditempel di balok dan diperkecil atau diperbesar.
Tambahan pemilik hari yang sama: wajah di balok harus terlihat HIDUP; dan PRD ini harus rinci. Aturan dokumen ini:
apa pun yang tertulis di sini sudah dikirim dan dijaga gerbang; yang belum dikirim ditulis "nanti" di bagian 12.

## 0. Batas isi (tetap dari PRD-62 bagian 0)

Pemilik melampirkan lembar 100 wajah dari sebuah serial televisi. Itu karakter milik pembuatnya. Yang TIDAK dibuat:
menyalin, menjiplak atau menggambar ulang wajah itu, satu mata merah untuk angka 1, wajah khas per angka, atau nama
tokohnya. Yang dibuat: himpunan wajah ASLI dari bagian yang bisa digabung (mata, mulut, alis, hiasan kepala), digambar
dengan jalur vektor di kode (Canvas 2D, mesin gambar yang sudah dipakai game ini; tanpa pustaka baru), dengan palet
aplikasi. Wajah-wajah ini milik kami dan boleh dikirim. Tidak ada emoji, tidak ada garis tepi putih pada gambar, tidak
ada gambar orang (wajah hanya wajah balok).

## 1. Masalah (dari bermain sendiri, kode v65.87, foto 390x844 dan 1000x657)

| # | Temuan | Bukti |
|---|---|---|
| M1 | Wajah hanya lewat Katalog (kaca pembesar) > map Wajah > pilih > ketuk; tidak ada tombol sendiri | `openFolder`, rel alat 5 tombol |
| M2 | Wajah tidak bisa diperbesar atau diperkecil; 1 kotak atau 2x2 kaku | `manifest.json` face-N / face-N-besar |
| M3 | Hanya 12 raut tetap; anak tidak bisa meracik | `FACES` 12 baris |
| M4 | Wajah yang sudah terpasang tidak bisa dipilih, diubah atau dihapus selain lewat Penghapus yang juga menghapus balok di bawahnya pada ketukan berikutnya | `core.erase` |
| M5 | Balok tidak bisa dipindah; salah pasang = hapus lalu pasang lagi | tidak ada alat pindah |
| M6 | Menempel ke balok lain tanpa umpan balik selain muncul 160 ms | `POP_MS` saja |
| M7 | Setiap balok berbunyi sama (392 Hz) | `tone(392)` |
| M8 | Tidak ada hitungan "berapa kotak menara ini" selain angka kecil di sudut | `#count` |
| M9 | Tokoh berwajah berkedip serempak per 4,2 detik dan hanya itu; wajah baru diam saat menara tinggi | `BLINK_EVERY` |
| M10 | Rel alat 5 tombol penuh di HP mendatar (326 px); tombol baru tidak muat | `rail` |

## 2. Perjalanan pemain menit demi menit

Anak 5 sampai 8 tahun, HP tegak 390x844 atau tablet.

| Menit | Yang dilakukan | Yang terlihat dan terdengar |
|---|---|---|
| 0:00 | Membuka Bengkel Balok | Kertas kisi kosong, rel kiri: Cap, Wajah, Pindah, Hapus, Ambil, Geser, Putar. Tidak ada teks panjang. |
| 0:10 | Mengetuk kertas 3 kali | Tiap balok membesar dari 60% ke 100% dalam 160 ms; cincin emas melebar dan memudar 260 ms; bunyi 392 Hz. Balok ke-2 dan ke-3 menempel ke yang pertama: percikan 7 kepingan, angka menara "2" lalu "3" naik di atasnya 1,1 detik, nada ikut naik (392, 441, 490 Hz bila satu goresan). |
| 0:40 | Mengetuk "Wajah" (48 px) | Lembar naik 12 px sambil memudar masuk 150 ms. 24 wajah siap pakai dengan nama ("Riang", "Ceria", "Raja"). Tab "Racik" di sebelahnya. |
| 0:50 | Mengetuk wajah "Ceria" | Lembar menutup 150 ms. Catatan: "Ketuk balok untuk menempelkan wajah". Tombol Wajah menyala. Tiap balok di bawah jari disorot emas dengan bayangan wajah. |
| 1:00 | Mengetuk balok pertama | Wajah menempel di balok itu: tumbuh 60% ke 100% (160 ms), cincin + percikan, bunyi 523 Hz. Wajah tersenyum lebar 700 ms (senang), lalu tenang. Bilah ukuran melayang di atasnya: [-] 100% [+] [Hapus] (semua >= 48 px). Bingkai putus-putus emas di wajah terpilih. Tokoh balok mendapat tangan dan kaki (PRD-62 bagian 11). |
| 1:20 | Mengetuk [+] tiga kali | 120%, 140%, 160%; tiap ketukan wajah meluncur ke ukuran baru 140 ms; nada 494 Hz. Pada 200% tombol [+] mati. |
| 1:40 | Mencubit wajah dengan dua jari | Ukuran mengikuti jari 1:1 dari 40% sampai 200%; satu cubitan = satu langkah Urungkan. |
| 2:00 | Mengetuk "Pindah", menyeret balok berwajah ke kanan 3 kotak | Balok dan wajahnya ikut jari piksel demi piksel (tanpa tunda). Wajah terkejut: mulut O, mata melebar, alis naik. Sasaran 3 kotak di kanan diberi isian emas 30%; bayangan lembut di bawah balok. Dilepas: meluncur 110 ms ke kotaknya, cincin + percikan, bunyi 262 Hz, wajah senang 700 ms. |
| 3:00 | Menyusun menara 10 kotak dengan satu goresan | 10 nada naik; saat kotak ke-10 menempel: ledakan 14 kepingan, catatan "Hore, 10 kotak!", dua nada 659 dan 784 Hz, wajah di menara senang. Menara tinggi (6 baris ke atas) bergoyang pelan. |
| 5:00 | Diam dan tidak menyentuh apa pun | Wajah berkedip sendiri-sendiri (2 sampai 6 detik, tidak serempak), melirik, kadang bicara, sesekali menguap. |
| 5:20 (20 detik tanpa sentuhan) | tetap diam | Wajah mengantuk: kelopak turun, mulut datar, alis turun. |
| 5:30 | Mengetuk di mana saja | Wajah segar kembali seketika. |
| Kunjungan berikut | Membuka lagi | Karya, wajah (bagian, ukuran, tempat), semua kembali dari penyimpanan anak itu (`avatarScopedGet`). Anak lain di perangkat yang sama melihat kertas kosong. |

## 3. Mekanik dengan angka

| Mekanik | Aturan dan angka |
|---|---|
| Alat baru di rel | `Wajah` (tombol 48x48 atau lebih) dan `Pindah` (48x48). Rel jadi 7 tombol; di HP mendatar rel membungkus jadi 2 kolom (110 px). |
| Menempel wajah | Ketuk (geseran jari <= 12 px tetap ketukan) sel yang tertutup balok. Wajah diikat ke sel itu (`x`, `y` kisi), digambar di tengah sel. Sel tanpa balok: tidak ada yang terpasang, catatan "Ketuk balok untuk menempelkan wajah". Satu wajah memakai satu sel; jumlah wajah tidak dibatasi selain batas stempel 5000. |
| Warna balok di lembar | Gambar kecil wajah memakai warna yang sedang dipilih. |
| Ukuran wajah | 100% awal. Tombol: langkah 20% (1,0 -> 1,2 -> ... 2,0 dalam 5 ketukan; 1,0 -> 0,8 -> ... 0,4 dalam 3 ketukan). Batas 40% dan 200% dari lebar satu balok; tombol yang mencapai batas mati (`disabled`). Cubit: skala jari mengikuti jarak dua jari 1:1, dijepit 0,4 sampai 2,0, hanya bila titik tengah cubit dalam jarak (ukuran/2 + 1,5) kotak dari wajah terpilih; di luar itu cubit tetap memperbesar kertas. Satu cubitan = satu langkah Urungkan; tiap ketukan tombol = satu langkah. |
| Memilih | Ketuk wajah (kotak sentuh = ukuran/2 + 0,1 kotak di sekitar pusat sel). Yang paling akhir dipasang menang bila bertumpuk. Ketuk di luar wajah dengan alat Wajah memasang wajah baru bila ada balok, atau melepas pilihan. |
| Hapus | Tombol Hapus di bilah: wajah memudar 140 ms dan hilang; Urungkan mengembalikan. |
| Memindah (alat Pindah) | Sentuh balok: balok itu dan semua wajah/tanda yang berpusat di selnya ikut. Mengikuti jari 1:1 setiap `pointermove`, tanpa pelunakan. Gerak di bawah 5 px dianggap ketukan: tidak memindah. Lepas: berpindah ke kotak terdekat, yaitu `round(geser / ukuran kotak)`; jadi balok pindah satu kotak setelah digeser sedikitnya setengah kotak (14,5 px pada kotak 29 px, 24,5 px pada kotak 49 px). Sisa (selisih jari dan kotak) meluncur ke 0 dalam 110 ms. Kurang dari setengah kotak: balok meluncur kembali 110 ms. Satu seretan = satu langkah Urungkan; balok dan wajahnya kembali bersama. |
| Memindah wajah saja | Dengan alat Wajah, seret wajah terpilih. Hanya boleh mendarat di sel yang ada balok; kalau tidak, ia kembali 110 ms dengan catatan "Wajah menempel di balok ya". |
| Menumpuk | Balok baru yang bersentuhan sisi dengan balok lain memperbesar menara (kelompok sel tersambung). Tidak ada fisika jatuh; balok menempel di kisi, bukan jatuh. Hitungan menara = jumlah sel kelompok. |
| Goyangan | Tokoh (kelompok bersambung dengan wajah) setinggi 6 baris ke atas bergoyang: kemiringan sisi `sin(t / 900 + x) * 0,012 * min(4, baris - 5)` terhadap kakinya (puncak 1,2% pada 6 baris, 4,8% pada 9 baris ke atas); periode 5,65 detik. |
| Simpan | Seluruh karya, termasuk `parts` dan `scale` tiap wajah, disimpan lewat `avatarScopedSet('bengkel-balok-v1')` setiap perubahan (sama dengan sebelumnya), per anak, 3 slot. Muat: bagian tak dikenal atau ukuran di luar 0,4 sampai 2 dianggap karya rusak, halaman terbuka kosong tanpa galat. |
| Urung | 100 langkah; pindah, ukuran, hapus wajah, pasang wajah masing-masing satu langkah. |

## 4. Wajah: bagian dan 24 wajah siap pakai

Bagian (semua jalur vektor di kotak 0 sampai 1; palet: tinta `#2b1d14`, putih mata, emas `#f59e0b`, ungu `#8B5CF6`,
hijau `#22c55e`, merah muda `#ff7d94`):

| Jenis | Pilihan (jumlah) |
|---|---|
| Mata (6) | bulat, oval, ngantuk, kedip (satu mata menutup), bintang, kacamata |
| Mulut (6) | senyum, cengar, O, lidah, kucing, datar |
| Alis (4 + tanpa) | lurus, terangkat, miring, berkerut |
| Hiasan kepala (6 + tanpa) | topi, cap, mahkota, bunga, baling-baling (berputar), ikat kepala |

Lembar Wajah punya dua tab:
- **Siap pakai**: 24 wajah dengan nama: Riang, Teduh, Penasaran, Kaget, Jeli, Malu, Kantuk, Bangga, Geli, Santai,
  Bingung, Sigap, Ceria, Kucing, Manis, Jenaka, Bosan, Takjub, Raja, Cerdik, Usil, Pintar, Rapi, Unik. Tiap kartu
  = gambar kecil di balok berwarna aktif + nama (kartu >= 76 px tinggi).
- **Racik**: empat baris pilihan bagian (tiap pilihan tombol 48x48 yang menampilkan wajah dengan bagian itu), pratinjau
  besar 88 px, dan tombol "Pasang". Wajah racikan masuk sebagai "Racikan".

12 raut lama (`face-0` sampai `face-11`) dan wajah besar 2x2 di Katalog tetap ada dan tetap terbuka dari karya lama.

## 5. Keadaan layar

| Keadaan | Tampilan |
|---|---|
| Kosong (belum ada balok) | Kertas kisi; alat Wajah dipilih: catatan "Ketuk balok untuk menempelkan wajah", tidak ada yang terpasang |
| Wajah belum dipilih (alat Wajah pertama kali) | Tombol Wajah membuka lembar langsung |
| Lembar terbuka | Dialog asli (fokus terkunci, Esc menutup); tab Siap pakai aktif; 24 kartu |
| Tab Racik | 4 baris bagian + pratinjau + Pasang |
| Wajah menunggu ditempel | Tombol Wajah menyala; kursor/jari: sorotan emas 25% di balok + bayangan wajah 62% |
| Banyak balok (ratusan) | Satu kanvas; bilah ukuran tetap di dalam kertas (dijepit 4 px dari tepi); anggaran bagian 10 |
| Wajah terpilih | Bingkai putus-putus emas, bilah ukuran di atas wajah (di bawah bila tak ada ruang); persen ditampilkan |
| Ukuran di batas | Tombol [+] atau [-] mati |
| Dihapus | Wajah memudar; Urungkan memunculkan lagi |
| Dibawa jari | Wajah terkejut, sasaran emas, bayangan di bawah |
| Karya rusak | Terbuka kosong, tanpa galat (K9) |
| Penyimpanan perangkat tak ada | Catatan "Penyimpanan perangkat tidak tersedia" (tetap) |
| Luring | Game statis; tidak ada permintaan jaringan baru; katalog tetap dari manifest yang sudah ada |
| Suara mati | Tidak ada nada (satu bacaan `DuniaSpeak.soundOn()`, tetap) |

## 6. Animasi dan efek (semua)

Kurva: gambar di kanvas memakai `ease(k) = 1 - (1 - k)^3` (keluar melambat); CSS memakai `cubic-bezier(.23, 1, .32, 1)`.
Tidak ada pantulan, tidak ada elastis, tidak ada lewat-batas. Hanya skala, geser dan transparansi (kanvas: transformasi
dan alfa). Tidak ada angkat saat hover. Gerak dikurangi (`prefers-reduced-motion`): tanpa pop, tanpa percikan, tanpa naik,
tanpa goyang, cincin hanya memudar 120 ms.

| Pemicu | Elemen | Properti | Durasi | Easing | Gerak dikurangi | Bunyi |
|---|---|---|---|---|---|---|
| Balok dipasang | balok | skala 0,6 ke 1 | 160 ms | ease-out kubik | langsung | 392 Hz (+49 Hz tiap balok dalam satu goresan, sampai 7 langkah) |
| Balok/wajah mendarat | cincin emas | skala 1 ke 1,4, alfa 1 ke 0 | 260 ms | ease-out kubik | memudar 120 ms, skala tetap 1,1 | - |
| Menempel ke menara | 7 percikan | geser keluar, alfa 1 ke 0 | 260 ms | ease-out kubik | tidak ada | 587 Hz (di luar goresan; dalam goresan nada naik sudah cukup) |
| Angka menara | pil hitung | naik 0,35 kotak, alfa penuh lalu pudar di 30% akhir | 1100 ms | ease-out kubik (naik 25% pertama) | tanpa naik, 700 ms | - |
| Menara kelipatan 10 | ledakan 14 kepingan + catatan | geser keluar dan naik, alfa 1 ke 0 | 416 ms | ease-out kubik | tidak ada kepingan, catatan tetap | 659 Hz lalu 784 Hz (+90 dan +180 ms) |
| Balok dihapus | balok | skala 1 ke 0,65, alfa 1 ke 0 | 140 ms | ease-out kubik | langsung | 196 Hz |
| Wajah dipasang | wajah | skala 0,6 ke 1 + cincin + percikan | 160 ms / 260 ms | ease-out kubik | langsung | 523 Hz |
| Ketuk [+] atau [-] | wajah | skala lama ke baru | 140 ms | ease-out kubik | langsung | 494 Hz naik, 440 Hz turun |
| Cubit | wajah | skala = jari | 1:1 | tanpa easing | sama (1:1) | - |
| Wajah dihapus | wajah | skala 1 ke 0,65, alfa 1 ke 0 | 140 ms | ease-out kubik | langsung | 196 Hz |
| Balok diangkat | balok + wajah | geser = jari | 1:1 | tanpa easing | sama | 330 Hz |
| Balok dilepas | balok + wajah | sisa geser ke 0 | 110 ms | ease-out kubik | langsung | 262 Hz |
| Balok kembali (kurang setengah kotak) | balok + wajah | geser ke 0 | 110 ms | ease-out kubik | langsung | - |
| Lembar Wajah buka/tutup | dialog | alfa 0 ke 1, naik 12 px ke 0 | 150 ms | `cubic-bezier(.23,1,.32,1)` | alfa saja 80 ms | tik tombol bisu (tetap) |
| Bilah ukuran muncul/pindah | bilah | pindah dengan `transform` seketika ke tempat wajah; alfa 150 ms | 150 ms | sama | alfa 80 ms | - |
| Menara >= 6 baris | tokoh | kemiringan sisi terhadap kaki | berulang, periode 5,65 detik | sinus | diam | - |
| Kamera (tombol zoom/arah, tetap) | kertas | x, y, zoom | 180 ms | ease-out kubik | langsung | - |
| Baling-baling | hiasan kepala | tekan lebar (cos sudut) | berulang | linear | diam | - |

## 7. Wajah hidup

Satu fungsi murni `beat(wajah, waktu)` menentukan irama tiap wajah dari letaknya (hash `x,y`), sehingga dua wajah tidak
pernah selaras. Gambar memakai nilai yang sama.

| Perilaku | Aturan | Gerak yang tergambar |
|---|---|---|
| Kedip | Satu kedipan di tiap slot 4 detik, pada saat acak dalam 2 detik pertama slot: jarak antar kedipan 2 sampai 6 detik (terukur 2035 sampai 5620 ms dalam 300 detik simulasi). Lama 160 ms | skala Y mata 1 ke 0,1 ke 1 (sinus) |
| Lirikan | Slot 5 detik, saat acak dalam 3 detik pertama, 700 ms, arah kiri atau kanan ditentukan hash | pupil geser sampai 70% sisa ruang mata |
| Bicara kecil | Slot 7 detik, saat acak dalam 4,5 detik pertama, 1,4 detik, tiga suku kata | mulut membuka sampai 38% lalu menutup |
| Menguap | Slot 17 detik, saat acak dalam 12 detik pertama, 1,6 detik | mulut O besar 95%, mata menyipit sampai skala 0,5 |
| Mengikuti jari | Pupil mengarah ke jari/kursor (tetap dari PRD-62) | geser pupil |
| Terkejut | Selama balok dibawa jari | mulut O, mata melebar 30%, pupil mengecil, alis naik (alis dipasang walau wajahnya tanpa alis) |
| Senang | 700 ms setelah: balok menempel ke menara wajah ini, balok/wajah mendarat, wajah dipasang, menara mencapai kelipatan 10 | mata jadi busur tersenyum, mulut cengar, pipi lebih merah (alfa .55 ke .8), alis naik sedikit |
| Mengantuk | Setelah 20 detik tanpa sentuhan atau tombol | kelopak berat, mulut datar, alis turun; bangun seketika pada sentuhan atau tombol berikutnya |
| Baling-baling | Terus | berputar |
| Gerak dikurangi | Tidak ada kedip, lirikan, bicara, menguap, putaran, goyang; hanya pertukaran keadaan (terkejut, senang, mengantuk) | - |
| Hemat | Satu kanvas; gambar ulang ~30 kali per detik hanya bila ada tokoh atau balok berkilau, berhenti saat tab tersembunyi | - |

Tidak ada loop CSS atau SVG per wajah (wajah ada di kanvas); jadwal dihitung sekali per bingkai untuk tiap wajah yang
tampak.

## 8. Rasa main yang dikirim (juice)

1. Seret memindah balok 1:1 dengan bayangan dan sasaran emas (M5).
2. Cincin pendaratan dan percikan saat menempel (M6).
3. Nada naik dalam satu goresan, 8 langkah; nada berbeda untuk angkat, mendarat, tempel wajah, ukuran, hapus (M7).
4. Hitungan menara naik di atas menara (M8).
5. Sorak kecil tiap kelipatan 10 kotak: ledakan, catatan, dua nada, wajah senang.
6. Tokoh tinggi bergoyang.
7. Wajah hidup (bagian 7), baling-baling berputar.
8. Sorotan balok yang akan ditempeli dan bayangan wajah sebelum ketukan.

## 9. Aksesibilitas

- Semua tombol baru berlabel bahasa Indonesia (`aria-label` dan `title`), 48 px atau lebih (terukur dari ukuran tata letak).
- Alat memakai `aria-pressed`; bilah ukuran adalah `role="group"` berlabel "Ukuran wajah"; persen di `<output aria-live="polite">`.
- Lembar memakai `<dialog>` asli (fokus terkunci, Esc menutup, fokus kembali).
- Kontras teks UI baru terendah 10,6:1 (terukur, batas 4,5:1).
- Gerak dikurangi dihormati (bagian 6 dan 7).
- Pilihan tidak hanya lewat warna: terpilih = bingkai putus-putus + bilah berpersen.
- Tanpa emoji di UI, label, teks, kode.
- Tidak ada gulir ke samping pada empat ukuran layar.
- Kekurangan (bagian 12): wajah di kanvas tidak diumumkan ke pembaca layar; tab lembar belum bisa dengan panah.

## 10. Anggaran performa

| Hal | Anggaran | Terukur |
|---|---|---|
| Kanvas | 1 | 1 |
| Simpul DOM, lembar terbuka | <= 450 | 292 simpul |
| Bingkai per detik dengan 12 wajah hidup (Chrome tanpa kepala, gambar perangkat lunak) | >= 15 | 60 bingkai per detik |
| Lembar dan pilihan racik | dibuat saat dibuka, bukan saat memuat | 24 + 25 kanvas kecil dibuat saat ketuk Wajah |
| Pemuatan | tanpa berkas baru dan tanpa pustaka | 0 berkas baru (semua di berkas Bengkel yang ada) |
| HP menengah | 30 bingkai per detik sebagai target gambar ulang | dibatasi kode (`time - last > 30`) |

## 11. Hukum dan gerbang

Perintah: `TMPDIR=$HOME/.cache/qa-tmp flock -w 600 /tmp/claude-1000/kereta-browser.lock timeout 600 env QA_BASE=http://127.0.0.1:<port> node tools/qa-prd82-bengkel-wajah.mjs`
(sentuhan nyata `touchscreen`, tetikus nyata `page.mouse`, dua jari lewat `Input.dispatchTouchEvent`; bukan `evaluate`).
Merah di kode lama = tombol Wajah tidak ada, jadi 18 dari 19 hukum gagal (K2 lulus tanpa arti di kode lama karena tidak ada bagian untuk dibandingkan; ia hanya bermakna bersama K1). Hijau di kode baru: 19 dari 19 (K1 sampai K15 termasuk K11b dan empat K13).

| Hukum | Isi yang dibuktikan | Merah di kode lama |
|---|---|---|
| K1 | Tombol Wajah >= 48 px; lembar berisi 24 wajah; racik: 6 mata, 6 mulut, 4 alis (+tanpa), 6 hiasan (+tanpa) | gagal |
| K2 | Tiap bagian tergambar beda dari saudaranya (pasangan terdekat > 0,3% piksel) | lulus kosong, lihat catatan |
| K3 | Ketuk wajah lalu ketuk balok: menempel dengan bagian yang benar; ketuk kertas kosong: tidak ada | gagal |
| K4 | Tombol + dan - (>= 48 px): langkah 20%, jepit 40% dan 200%, persen tampil | gagal |
| K5 | Cubit dua jari: 40 px ke 60 px = skala 1,5 (+-0,06); satu Urungkan | gagal |
| K6 | Ketuk wajah memilih; Hapus menghapus; Urungkan mengembalikan | gagal |
| K7 | Pindah: balok dan wajah pindah 3 kotak bersama; wajah terkejut (mulut O, alis naik) saat dibawa, senang setelah mendarat; satu Urungkan | gagal |
| K8 | Ditahan jari 10 px: tepi kiri balok tergambar 10 px (+-2,2) | gagal |
| K9 | Wajah (bagian, ukuran, tempat) bertahan sesudah muat ulang; anak lain tidak melihatnya; mata "laser" + ukuran 9 terbuka kosong tanpa galat | gagal |
| K10 | Kedip tergambar (piksel mata turun > 38%), skala Y < 0,3 dalam 7,2 detik, dua wajah tidak selaras (tumpang tindih < 40% dalam 300 detik simulasi), jarak kedip 2 sampai 6 detik, lirikan + bicara + menguap ada | gagal |
| K11 | Senang saat balok menumpuk; mengantuk sesudah diam; bangun saat ketuk | gagal |
| K11b | Gerak dikurangi: 4 detik tanpa kedip/lirik/bicara; terkejut tetap bertukar | gagal |
| K12 | Nada naik dalam goresan; hitungan menara = 10; "Hore, 10 kotak!"; efek mendarat; menara 7+ baris bergoyang, menara pendek tidak | gagal |
| K13 | 390x844, 844x390, 800x1280, 1280x800: tanpa gulir samping, target >= 48 px, 0 emoji, kontras >= 4,5:1, bilah di dalam kertas (4 hukum) | gagal |
| K14 | Sumber: 0 emoji, tanpa kata pantulan/elastis, kurva 0..1, tanpa angkat hover, transisi hanya alfa dan transform | gagal |
| K15 | Anggaran: <= 450 simpul DOM, >= 15 bingkai per detik dengan 12 wajah hidup | gagal |
| Lama | `qa-prd62-bengkel.mjs` (8 + 10 + 6 hukum), `qa-bengkel-reward.mjs`, `test-bengkel-core.mjs` (+ uji inti wajah, ukuran, pindah), `audit-no-emoji.mjs`, `ci-verify.sh --static` tetap hijau | - |

Tangkapan layar yang dilihat (QA_SHOTS): lembar siap pakai dan racik, wajah terpilih, di empat ukuran.

## 12. Batas jujur dan "nanti"

Dikirim tetapi dengan batas:
- Diuji di emulasi sentuh dan dua jari lewat CDP; tablet atau HP asli belum.
- "Enak dimainkan" diukur dari hukum dan foto, bukan dari anak bermain.
- Pindah memindah satu stempel beserta wajahnya. Menara yang disusun dari balok satuan terpisah bergerak balok demi balok; stempel besar (Lembar 10, Petak 5) bergerak utuh. Wajah ikut balok yang diikatnya, bukan seluruh menara.
- Tidak ada fisika jatuh atau tumpukan yang bisa roboh: balok menempel di kisi. "Goyang" hanya gerak tampilan tokoh tinggi.
- Wajah diikat pada satu sel balok; ukuran 200% menutupi sel tetangga.
- Di HP mendatar rel alat membungkus jadi 2 kolom, kertas menyempit sekitar 58 px.
- Kecepatan bingkai diukur di Chrome tanpa kepala; angka perangkat nyata belum ada.

NANTI (belum dibuat):
- Menyeret gambar wajah dari lembar langsung ke balok (sekarang: ketuk wajah, lalu ketuk balok).
- Memindah seluruh menara sekaligus.
- Memutar atau membalik wajah; mewarnai bagian wajah.
- Pengumuman wajah ke pembaca layar; panah papan ketik di tab lembar; pintasan papan ketik untuk alat Wajah dan Pindah.
- Lencana buku koleksi untuk wajah pertama.
- Menara yang bisa roboh (fisika).

## 13. Berkas yang berubah

`games/bengkel-balok.html` (tombol Wajah dan Pindah, lembar, bilah ukuran), `games/bengkel-balok.css`, `games/bengkel-balok.js`,
`games/data/bengkel-balok-core.js` (bagian wajah, ukuran, pindah, hapus-per-indeks, validasi ketat),
`tools/qa-prd82-bengkel-wajah.mjs` (gerbang baru), `tools/test-bengkel-core.mjs` (uji inti), `docs/prd/README.md` (baris indeks), PRD ini.
Tidak ada naikan token rilis, tidak ada dorong ke `main`.

## Tambahan v66.13: wajah sampai 1000%

Owner 2026-12-19: "ZOOM WAJAH BUAT BISA 1000% MAX INI 200%". Tujuannya wajah yang pas untuk tokoh besar, misalnya
lembar 10 x 10 = 100 balok.
- Batas atas `SCALE_MAX` naik dari 2 menjadi 10 (`games/data/bengkel-balok-core.js`). Batas bawah tetap 40%.
- Tombol [+]: langkah 20% sampai 200%, lalu 100% per ketukan sampai 1000%. Dari 100%, 1000% tercapai dalam 13 ketukan,
  bukan 45. Tombol [-] memakai langkah yang sama ke arah sebaliknya.
- Cubit dua jari dijepit 0,4 sampai 10.
- Data simpanan dengan skala di atas 10 tetap ditolak.

Hukum K4 diubah:
- Naik: 1.2 ... 2, 3 ... 10. Turun: 9 ... 2, 1.8 ... 0.4.
- Label "1000%" tampil di puncak, dan tombol [+] mati di sana.
- Pohon lama merah ("label at the top 200%"), baru hijau 19/19.

`test-bengkel-core` memeriksa `clampScale(12) = 10` dan `clampScale(9) = 9`. Screenshot 1000% di 1000x657 sudah dilihat:
pegangan tetap di dalam layar.
