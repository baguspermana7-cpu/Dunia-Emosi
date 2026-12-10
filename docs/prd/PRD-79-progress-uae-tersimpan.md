# PRD-79: Progress Relokasi UAE selalu tersimpan

Pemilik, 2026-12-10: "Continue, jangan sampai ada bug, progress yg relokasi uae harus bisa simpan".

## 1. Masalah (dibuktikan dengan klik nyata di kode v65.81)

Penyimpanan memakai `localStorage`, satu kunci per alat (`games/uae/uae-store.js`). Muat ulang sudah aman. Bugnya
ada di tempat lain: setiap halaman memegang seluruh catatannya di memori sejak dibuka, lalu menulis seluruhnya kembali
pada setiap centang. Catatan yang lebih baru di penyimpanan pun ikut tertimpa.

- **Dua tab.** Tab A dibuka, tab B mencentang langkah, lalu tab A mencentang langkah lain. Centang dari tab B hilang.
  Terjadi di Dokumen, Visa, Koper, dan SIM.
- **Tombol Kembali.** Peramban menyimpan halaman di back/forward cache. Halaman Dokumen dibuka, lalu Beranda, lalu
  centang dibuat di tempat lain, lalu Kembali dan mencentang lagi: centang yang dibuat saat pergi hilang.
- **Beranda terbuka lama.** "Tandai selesai" di Beranda menulis catatan dari saat Beranda dimuat, jadi centang yang
  dibuat di tab lain sejak itu terhapus.
- Tab lain tidak menggambar ulang, jadi tampilan menunjukkan keadaan basi.
- Tidak ada permintaan penyimpanan permanen. Safari menghapus data situs yang 7 hari tidak dikunjungi, sementara
  relokasi berlangsung berbulan-bulan.

## 2. Rancangan

| # | Isi |
|---|---|
| P1 | `UAEStore` mencatat teks terakhir yang dibaca atau ditulis per kunci. `UAEStore.sync(keys, reload, redraw)`: sebelum ketukan atau ketikan apa pun sampai ke halaman (listener fase capture), catatan dimuat ulang bila penyimpanan berubah. Handler halaman tidak diubah. |
| P2 | Saat tab lain menyimpan (`storage`), saat halaman kembali dari back/forward cache (`pageshow`), atau saat tab kembali terlihat, catatan dimuat ulang dan digambar ulang. Bila orang tua sedang mengetik catatan, gambar ulang ditunda sampai kolom ditinggalkan. Ujian SIM yang sedang berjalan tidak digambar ulang. |
| P3 | Dipasang di Dokumen dan Visa (`uae-docs.js`), Koper (pemuatan dipindah ke `load()`), dan SIM. |
| P4 | "Tandai selesai" di Beranda membaca catatan yang tersimpan saat itu juga. Beranda dimuat ulang saat catatan berubah dari tempat lain. |
| P5 | Simpanan pertama per halaman meminta `navigator.storage.persist()` bila belum permanen. |

## 3. Hukum

Semua hukum dibuktikan oleh `tools/qa-prd79-save.mjs`.

| Hukum | Isi |
|---|---|
| S1 | Centang bertahan setelah muat ulang (Dokumen, Visa, Koper, SIM). |
| S2 | Dua tab: 3 centang dibuat, 3 tersimpan. |
| S3 | Tombol Kembali: centang yang dibuat saat pergi tetap ada, ditambah centang baru. |
| S4 | Tab A menampilkan centang dari tab B tanpa muat ulang. |
| S6 | Beranda terbuka, langkah dicentang di tab lain, lalu Tandai selesai di Beranda: keduanya tersimpan. |
| S7 | Simpanan pertama meminta penyimpanan permanen, sekali per halaman. |
| S5 | 0 galat halaman. |

## 4. Hasil (2026-12-10)

- Kode lama (v65.81, port 8089): 5 lolos, 14 gagal.
  - S2, S4, dan S6 gagal di semua tempat. Contoh S6: Beranda menyimpan 1 dari 2 langkah.
  - S3 gagal di Dokumen, Visa, dan Koper.
  - S7: 0 permintaan.
- Kode baru: 19/0.
- Gate yang ditulis lebih dulu salah membaca SIM: daftar langkahnya ada di tampilan "Langkah dan biaya" yang harus
  dibuka dulu. Itu kesalahan selektor di gate, bukan bug. Sudah dibetulkan sebelum gate dipakai.

## 5. Batas

- Penyimpanan tetap di perangkat. Pindah HP memakai "Pindah ke HP lain" atau file cadangan yang sudah ada. Tidak ada
  sinkron awan.
- `persist()` hanya permintaan; peramban yang memutuskan. Chrome dan Safari memutuskan tanpa bertanya. Firefox bisa
  menampilkan satu pertanyaan izin.
- Daftar anak di halaman Visa (`dunia-uae-family-meta-v1`) disimpan dari formulir utuh dan tidak ikut `sync`.
