# PRD-96: Bengkel Balok, musik latar dan tombol Angka

Permintaan owner, 2026-12-19:
- "Bengkel balok kasih background music ini volume 20-30% aja. Ada 2 ini gantian aja terus. Rancang prd". Dua berkas
  diberikan: lagu tema instrumental dan lagu tema bervokal, masing-masing 21 detik.
- "Kasih button utk trigger ada angka bisa ditaruh di atas baloknya. Bisa ditaruh dimana aja."

## 1. Musik latar

**Berkas**
- `assets/audio/bengkel-tema-1.mp3` (instrumental) dan `bengkel-tema-2.mp3` (bervokal).
- Keduanya disamakan kerasnya di -20 LUFS (aslinya -20,4 dan -24,1, jadi lagu 2 terdengar jauh lebih pelan).
- Metadata dibuang. 96 kbps, 248 kB per berkas.

**Perilaku**
- Kedua lagu bergantian terus: 1, 2, 1, 2, ...
- Volume 25 %, di dalam rentang owner 20-30 %.
- Mulai pada ketukan pertama, karena aturan autoplay peramban.
- Tab tersembunyi menjeda musik; tab tampil lagi, musik lanjut.
- Tombol suara halaman mematikan dan menyalakan musik bersama semua bunyi lain.
- Menu punya tombol **Musik latar**. Musik bisa dimatikan sementara bunyi balok tetap ada. Pilihan disimpan di
  perangkat (`bengkel-musik-latar`).
- Saat Pesta musik berbunyi, musik latar turun ke 30 % dari volumenya (sekitar 7,5 %), lalu kembali setelah pesta.

**Mesin.** Dipakai ulang `games/dunia-music.js` (DuniaMusic, pemutar Mojo).
- `track()` kini juga menerima dua lagu: tiap player memegang satu lagu.
- Serah-terima 0,35 s di akhir berkas yang sudah ada otomatis mengganti lagu.
- Jalur satu lagu (Mojo) tidak berubah.
- `state()` mendapat `src`.

**Hak cipta.** Kedua lagu adalah lagu tema acara TV yang diberikan owner. Repo dan situs ini publik, jadi berkasnya ikut
tersebar ke umum. Ini sama dengan lagu tema Mojo (commit e2f14754). Pemilik hak cipta bisa meminta berkas diturunkan.
Bila itu terjadi, gantinya bisa:
- lagu orisinal, atau
- lagu yang dimuat dari perangkat sendiri, tanpa unggah.

### Hukum (gate `tools/qa-bengkel-bgm.mjs`, di CI)

| Hukum | Isi | Hasil baru | Pohon v66.13 |
|---|---|---|---|
| L1 | sunyi sebelum ketukan; setelahnya lagu 1 di 20-30 % | sebelum: tidak main; sesudah: tema-1 di 20 % (naik ke 25 %) | merah (tanpa musik) |
| L2 | bergantian 1, 2, 1 | lagu 2 di 25 %, lalu lagu 1 lagi | merah |
| L3 | tombol suara mematikan dan menyalakan | mati: tidak main; nyala: 21 % | merah |
| L4 | Musik latar mati, tetap mati setelah muat ulang, nyala lagi | lulus | merah |
| L5 | turun di bawah 10 % saat Pesta musik, kembali sesudahnya | pesta 9 %, sesudah 20 % | merah |
| L6 | tab tersembunyi menjeda | lulus | merah |
| L7 | kedua berkas terlayani, < 400 kB, 0 galat halaman | 248 + 248 kB, 0 galat | merah |

Baru 7/7, lama 0/7.

## 2. Tombol Angka

Menu, lalu **Angka**. Alat ini menaruh label angka.
- **Ketuk tokoh atau menara** (dengan atau tanpa wajah): label hijau muncul di atasnya, berisi jumlah baloknya.
  - Label menempel pada balok atas dan ikut bila tokoh dipindah, jatuh, atau dibelah.
  - Angkanya ikut berubah: balok tambahan, Belah, atau Gabung langsung mengubahnya.
  - Satu label per tokoh. Ketuk tokoh yang sudah berlabel untuk memilih labelnya.
- **Ketuk tempat kosong:** label oranye bebas muncul.
  - Nilai awal = angka bebas terakhir (awalnya 1).
  - Pegangan [-] angka [+] Hapus mengubahnya, 0 sampai 100.
- **Seret label** ke mana saja.
  - Dilepas di atas tokoh: menjadi label tokoh itu.
  - Dilepas di tempat kosong: menjadi label bebas dan menyimpan angka yang tadi tampil.
  - Tokoh yang sudah berlabel menolak label kedua.
- Pegangan muncul di atas label terpilih (di bawahnya bila tidak ada ruang). Tombolnya 48 px.
  - Untuk label tokoh, [-] dan [+] mati dan tertulis "(ikut tokoh)".
- Urungkan berlaku per langkah. Label tersimpan bersama karya (`vector: 'num'`, `n` 0-100, divalidasi di core).
- Gerak dikurangi: label memudar masuk, bukan membesar.

### Hukum (N39 di `tools/qa-prd88-bengkel-material.mjs`)

Hasil baru:
- menara 3 berlabel 3 di atasnya;
- balok ke-4 membuat label menjadi 4;
- label bebas 1 menjadi 3 dengan + +;
- diseret ke (3, 1);
- Belah membuat label menjadi 2, Urungkan mengembalikannya ke 4;
- muat ulang menyimpan kedua label;
- tombol pegangan 48 px.

Pohon v66.13 merah: tombol `#angka` tidak ada.

Bug yang ditemukan gate sebelum rilis: setelah + pertama, pegangan hilang. Penyebabnya, `change()` menggambar sebelum
label terpilih diperbarui. Sekarang label dipilih sebelum `change()`.

Screenshot 1000x657 sudah dilihat: label hijau "4" di atas menara, label oranye "3" bebas dengan pegangannya.
