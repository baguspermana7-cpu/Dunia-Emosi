# PRD-104: Bengkel Balok, karakter balok yang diam terlihat hidup (goyang kecil)

Status: dirancang 2026-12-21. Basis: `origin/main` 706957c7 (v66.28).

## 0. Permintaan owner (2026-12-21, foto tablet)

> "Kok static dan tidak bergoyang2 kecil? Rancang prd"

Foto: menara merah 1 x 5 berwajah, memegang gitar bintang, alat Balok aktif ("Corak: polos"), tidak ada bagian yang dipilih.

## 1. Temuan (diukur, bukan dibaca)

Probe `scratchpad/probe-idle.mjs`: viewport 1000 x 657, zoom 51 px per kotak, piksel kanvas dibaca 40 kali dalam 4 detik.

| Karakter | Gerak normal | Gerak dikurangi |
|---|---|---|
| 1 x 5 + gitar | atas tubuh naik-turun 10 px, tepi kiri/kanan 0 px, gitar 8 px | atas 1 px, samping 0 px |
| 1 x 5 polos | atas 9 px, samping 0 px | 0 px |
| 2 x 3 polos | atas 7 px, samping 0 px | 0 px |

Penyebab di `games/bengkel-balok.js` v66.28:
1. **Tidak ada goyang ke samping.** Satu-satunya gerak diam adalah "napas" vertikal. Rumusnya: angkat ±0,03 kotak ditambah pipih 1,2 % dari kaki (`:982-983`, `:1020`), periode 3,3 detik. `swayOf` (`:1114`) bernilai 0 untuk karakter yang tingginya di bawah 6 kotak. Untuk tinggi 6 nilainya 0,012, dan baru jadi 0,048 di tinggi 9. Akibatnya hampir semua karakter tidak pernah bergoyang ke samping.
2. **Gerak dikurangi = diam total.** Di sini `calmly = reduced() || still` membuat napas, goyang, dan lambaian lengan jadi 0 (`:982`, `swing = .2` tetap). Tablet Android yang menyalakan "Hapus animasi" memicu `prefers-reduced-motion`. Ini melanggar aturan owner: gerak dikurangi harus lebih halus, bukan hilang.
3. **Lengan yang memegang terkunci di pegangan.** Bentuk lengan mengikuti napas yang kecil itu saja. Tidak ada gerak tambahan, jadi karakter bergitar terlihat seperti foto.
4. **Tidak ada gerak sesekali.** Gerak kaki, melihat sekeliling, atau lompat kecil hanya muncul saat tumbuh dan saat Pesta. Kedip ada, tapi mati saat gerak dikurangi (`:717`).
5. **Tidak konsisten dengan simbol angka.** Simbol angka PRD-101 sudah bergoyang dengan geser 0,02 (`:2443`). Karakter balok di sebelahnya tidak.

Sudah benar, dan dipertahankan:
- Diam selama wajah atau aksesorinya dipilih atau diseret (v66.26, permintaan owner "susah positioningnya karena gerak2", gerbang R4).

## 2. Tujuan dan bukan tujuan

Tujuan:
1. Setiap karakter balok berwajah yang tidak dipilih terlihat hidup saat diam:
   - napas;
   - goyang kecil ke samping yang berporos di kaki;
   - lengan bebas melambai;
   - lengan yang memegang ikut bergerak bersama benda yang dipegang.
2. Gerak sesekali (fidget) tiap 6-11 detik, berbeda tiap karakter: tengok kiri/kanan (mata), angkat bahu, atau ketuk kaki.
3. Gerak dikurangi tetap hidup, dengan amplitudo 40 % dan 1,5 kali lebih lambat. Tidak ada lompat dan fidget, kedip tetap ada.
4. Satu rumus goyang untuk balok dan simbol angka, supaya keduanya terlihat satu keluarga.

Bukan tujuan:
- Tidak mengubah aturan diam saat dipilih atau diseret (v66.26).
- Tidak mengubah Pesta, lompat saat tumbuh, jatuh, atau pipih saat mendarat.
- Tidak menambah suara.
- Tidak menambah lompatan atau "pantulan" sebagai gerak diam, karena kaki tetap di lantai.

## 3. Desain gerak

Semua gerak memakai fase sendiri per karakter (`x0 * 0,37 + y1 * 0,61`), supaya dua karakter tidak bergerak serempak.

| Gerak | Normal | Gerak dikurangi |
|---|---|---|
| Goyang samping (geser horizontal berporos di kaki) | sudut sampai ±4 derajat, periode 2,9 dtk. Ujung atas bergeser paling banyak 0,22 kotak: makin tinggi, sudut makin kecil (`min(4°, atan(0,22 / tinggi))`). Revisi saat implementasi: dengan batas 1,6° di draf, karakter 1x1 hanya bergeser 3 px, nyaris tak terlihat. | 40 % dari normal, periode 4,4 dtk |
| Napas (angkat + pipih dari kaki) | seperti sekarang: ±0,03 kotak, pipih 1,2 %, 3,3 dtk | 40 %, 5 dtk |
| Lengan bebas | seperti sekarang (±0,35) | ±0,12, lebih lambat (sekarang tetap 0,2) |
| Lengan memegang | pegangan ikut goyang dan napas tubuh, karena benda digambar dalam transformasi tubuh. Tangan tetap di pegangan (≤ 2 px). | sama |
| Fidget | satu dari 3 gerak (angkat bahu, ketuk kaki kanan, condong), 0,9 dtk, tiap 9 dtk per karakter, digeser 2,3 dtk menurut urutan karakter sehingga dua karakter tidak fidget bersamaan. Jadwal deterministik, diuji lewat `BengkelView.fidget(i, ms)` | tidak ada |
| Kedip | seperti sekarang | dinyalakan, dengan jadwal 2 kali lebih jarang |

Detail goyang:
- Geser (`ctx.transform(1, 0, s, 1, 0, 0)`) dihitung di kaki (`translate(cx, foot)`), menggantikan `swayOf`. Kaki tidak bergeser. Lengan, wajah, dan benda yang dipegang ikut, karena digambar di dalam transformasi yang sama.
- Lekuk sinus ditambah harmonik kecil (`sin(t) + 0,25 sin(2,3 t)`), supaya geraknya tidak mekanis.
- Simbol PRD-101 memakai fungsi yang sama (`idleSway(phase, height, now)`) dan tidak lagi punya rumus sendiri.

Kembali bergerak setelah pilihan dilepas: amplitudo naik dari 0 ke 1 selama 400 ms (ease-out). Tidak ada lompatan posisi.

Biaya: tidak ada loop baru. Gerak dihitung di `drawBody` yang sudah digambar tiap bingkai oleh loop yang ada. Tambahannya beberapa `Math.sin` per karakter.

Revisi saat implementasi: di tingkat lembut ada biaya baru, karena v66.28 tidak menggambar apa pun saat diam di tingkat itu. Loop lembut dibuat satu bingkai per 200 ms dari timer, bukan `requestAnimationFrame` 60 Hz. Bukti `qa-prd88` N20: 20 ms/detik pada CPU 1x, 53 pada 4x. Versi pertama yang memakai rAF: 253 dan 689, melewati batas 120 dan 350.

## 4. Hukum dan bukti (setiap hukum harus merah di v66.28)

Gerbang baru: `tools/qa-bengkel-idle-alive.mjs`, dipasang di `ci-verify.sh` setelah `qa-bengkel-nudge-hold`. Cara ukurnya: piksel kanvas dibaca 40 kali dalam 4 detik, seperti probe di bagian 1.

| Hukum | Isi | Merah di v66.28 |
|---|---|---|
| I1 | Bentuk 1x1, 2x3, 1x5 dan 5x10 berwajah. Tepi kiri badan bagian atas (deretan merah ≥ 0,5 kotak, jadi lengan tidak terhitung) bergeser puncak-ke-puncak ≥ 0,08 dan ≤ 0,5 kotak. Baris balok paling bawah bergeser ≤ 2 px (anti-aliasing kanvas). | 1x1, 2x3, 1x5: 0-2 px; 5x10: 45 px (0,86 kotak, terlalu besar) |
| I2 | Gerak dikurangi tidak diam. Geser samping ≥ 2 px dan ≤ 50 % dari normal. Tidak ada lompat. Kedip terjadi dalam 10 detik (dibaca dari `render_game_to_text().faces[0].blink`). | 0 px |
| I3 | Gitar pada 1 x 5 dan 5 x 10: gitar bergerak ≥ 4 px, dan kedua tangan berada ≤ 2 px dari pegangan di setiap sampel. | gitar hanya bergerak vertikal; tangan harus tetap lulus |
| I4 | Fidget: dalam 30 detik jam semu, tiap karakter melakukan ≥ 2 fidget. Dua karakter tidak pernah fidget di bingkai yang sama. Gerak dikurangi: 0 fidget. | tidak ada fidget |
| I5 | Wajah atau aksesori dipilih: kanvas identik selama 1 detik (R4 tetap). Setelah pilihan dilepas, gerak kembali dalam ≤ 500 ms, dengan lompatan ≤ 2 px per bingkai. | bagian kedua merah (sekarang langsung lompat) |
| I6 | 0 page error. Biaya tidak dijadikan gerbang: headless memakai software compositing, sehingga angka waktu per bingkai tidak stabil (pelajaran v64.29). Tambahan kodenya beberapa `Math.sin` per karakter, tanpa loop baru. | - |
| I7 | Tidak ada regresi: `qa-bengkel-nudge-hold`, `qa-bengkel-limbs*`, `qa-bengkel-accessories`, `qa-prd82`, `qa-prd88`, `qa-prd97*`, `qa-prd101`, `qa-prd103` hijau. | hijau sekarang |

Tangkapan layar yang dilihat sendiri:
- 390 x 844 dan 1280 x 800;
- 3 bingkai goyang (kiri, tengah, kanan) untuk menara 1 x 5 bergitar;
- satu set dengan gerak dikurangi.

## 5. Rilis

v66.29:
1. Token cache.
2. Manifest luring.
3. Gerbang I1-I7.
4. `ci-verify --static`.
5. Commit hanya berkas sendiri, lalu push.
6. CI hijau, situs live memuat token baru.

## 6. Batas jujur

- Angka amplitudo dipilih dengan mata dan diuji di layar 390 px dan 1280 px. Belum diuji pada anak. Bila owner menilainya terlalu ramai, satu konstanta (`IDLE_AMP`) mengecilkan semuanya.
- Gerak dikurangi tetap bergerak, sesuai aturan owner. Ini berbeda dari kebiasaan sistem operasi yang mematikan semua animasi.

## 7. Hasil
v66.29 (2026-12-21). Gerbang `qa-bengkel-idle-alive`: 13 lulus, 0 gagal. Di v66.28 hasilnya 3 lulus, 10 gagal.

| Hukum | v66.28 | v66.29 |
|---|---|---|
| I1 goyang (puncak-ke-puncak) | 1x1 0 px, 2x3 2 px, 1x5 0 px, 5x10 45 px (0,86 kotak) | 1x1 5 px (0,10 kotak), 2x3 19 px, 1x5 19 px, 5x10 20 px (0,39 kotak); kaki <= 2 px |
| I2 gerak dikurangi | 0 px, tidak berkedip | 8 px (normal 19), kedip (bukaan mata terendah 0,10) |
| I3 gitar | genggaman 19,7 px, tangan 0 px | genggaman 19,9 px, tangan 0,00 px dari pegangan |
| I4 fidget | [0,0,0] | [4,4,3], 0 bingkai bersamaan; lembut 0 |
| I5 lepas pilihan | gerak kembali 0 px | 17 px dalam 500 ms, langkah terbesar 2 px |
| I6 | 0 error | 0 error |

Regresi hijau: `qa-bengkel-nudge-hold` 7/7, `limbs-save` 7/7, `hold` 5/5, `play` 8/8, `accessories` 11/11, `face-free` 5/5, `qa-prd82` 19/19 (K11b diubah: kedip tetap ada), `qa-prd101` 10/10 (Y5b diubah: separuh gerak normal), `qa-prd88` 47/47 (N20 20 ms/detik pada 1x, 53 pada 4x).

Tangkapan dilihat: menara 1 x 5 bergitar condong dari kaki, kaki tetap di lantai, tangan di pegangan.
