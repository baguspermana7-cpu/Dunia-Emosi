# PRD-94: Duel Kartu, serangan sinematik per tipe

Owner 2026-12-19: "projectile dan effect serangannya kurang cinematic kurang wow ... serangan api muncul dari banyak
sumber terus menembak ke lawan, projectile daun itu banyak, tornado ... bener2 heboh dan keren dan cinematic. Harus
unique"; "kurang bagus, harus sangat bagus"; "VFX yang sekarang di database jangan dihilangkan"; "gunakan sculta
untuk buat 3D".

## Isi

- `VFX.Poke.signature(type, from, to, o)` di `games/vfx-poke.js`: satu gerak khas per tipe (18 tipe). Contoh:
  - api: sumber nyala muncul di sekitar penyerang lalu menembak bergantian;
  - daun: badai daun berputar menyempit ke lawan;
  - terbang: tornado melintasi arena dan membawa puing;
  - air: arus tetes yang berpilin;
  - batu: bayangan membesar lalu batu jatuh.
- Serangan biasa <= 900 ms. K.O. atau serangan besar 1,4-2,3 s dan lebih padat, dengan bingkai sinematik:
  - letterbox hitam dan vignette gelap netral;
  - gerak lambat di bagian akhir;
  - saat kena: kilat putih, garis kecepatan ke arah target, guncang;
  - pecahan 3D tipe itu menyembur dari target.
- Model 3D dibuat di Sculta (`tools/vfx3d/*.sculta`): daun, batu, kristal es, shuriken baja, bintang, permata, tetes air,
  sarung tinju.
  - Dirender Blender headless menjadi 16 frame berputar dengan cahaya, latar transparan.
  - Dimainkan sebagai strip yang digeser dengan `transform`, jadi dikerjakan compositor tanpa repaint.
- Sprite pustaka VFX (`games/data/vfx-db.js`) tetap dipakai: ledakan, kilau, kritikal, dan sprite yang menumpang pada
  proyektil selama terlihat (api, gelembung, asap, nyala naga).
- Tanpa ungu: pustaka mewarnai racun, hantu, naga dan gelap dengan rona 252-285. Di serangan sinematik sprite yang sama
  diputar ronanya: racun hijau-kuning, hantu teal, naga jingga, gelap merah tua.
- `gym-card.js`:
  - HP dan angka turun pada saat kena (`landMs`);
  - kartu tidak digambar ulang sebelum efek selesai (`ms`).
- Gerak dikurangi (reduced motion): semua tipe menjadi pudar 370 ms, tanpa sapuan.

## Hukum dan bukti

- `tools/test-poke-signatures.mjs`, di CI: 8/8.
  - 18 gerak berbeda;
  - K.O. lebih panjang dan lebih padat;
  - biasa <= 900 ms;
  - reduced motion hanya pudar;
  - tidak ada node yang bocor.
  - Merah pada kode lama: "18 distinct motion kinds (1: projectile)".
- `tools/qa-poke-cinematic.mjs`, dijalankan manual di mesin yang tenang karena hukum fps:
  - terisolasi >= 50 fps untuk setiap tipe;
  - di meja duel tidak lebih lambat dari efek lama (median 3 sampel);
  - node sebelum = sesudah.
- Regresi: `qa-prd81-gym-card`, `qa-freeze-card`, `test-gym-card-engine`.

## Tambahan v66.12: tujuh kepingan 3D lagi

Owner 2026-12-19: "Banyak vfx utk pertarungan add sebagai tambahan".

Tidak ada efek lama yang dibuang. Tujuh kepingan baru dibuat di Sculta, lewat jalur yang sama (`tools/vfx3d/`):

| Kepingan | Tipe |
|---|---|
| flame | fire; juga separuh serpihan dragon |
| bolt | electric |
| feather | flying, berselang dengan leaf |
| bubble | poison (hijau-kuning) |
| scale | dragon (oranye) |
| wisp | ghost (teal) |
| crescent | dark (merah tua) |

- Kepingan itu terbang sebagai serpihan saat serangan mendarat. Kini ke-18 tipe melempar kepingan 3D.
- Warna mengikuti `HUEFIX`, jadi tidak ada violet.
- Serpihan K.O. memendek bila serangan mendarat lambat. Contoh: api mendarat di 1340 ms, jadi K.O. tetap di bawah 2,2 s.

Hukum L5 di `tools/test-poke-signatures.mjs`:
- Setiap tipe melempar kepingan 3D pada pukulan besar.
- Ada 15 kepingan berbeda, dan setiap file strip ada.
- Reduced motion tidak melempar kepingan.
- Merah pada kode lama: "without: fire, electric, poison, ghost, dragon, dark". Kode baru 11/11.

Paket "kue-labs" di itch.io tidak dipakai. Ketujuh paketnya berbayar (USD 2,45 per paket), dan isinya scene Godot, bukan
gambar. Bila owner membelinya, efeknya bisa dirender ke strip dengan Godot headless. Lisensinya mengizinkan pemakaian di
game, tetapi melarang redistribusi file mentah.
