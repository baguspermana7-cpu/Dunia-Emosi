# PRD-84: Bengkel Balok dipoles dan diselesaikan

Pemilik 2026-12-12: "progress bengkel balok selesaikan, dan improve more uiux nya". Ini menyelesaikan butir "nanti" PRD-82 yang masuk akal
dan memoles tampilan agar terasa seperti aplikasi mainan: lancar, rapi, ada rasa saat menaruh, menumpuk, mengurungkan, dan merayakan.
Gerbang: `tools/qa-prd84-bengkel-polish.mjs` (dipasang di `tools/ci-verify.sh` bawah CI_SMOKE).

## 1. Selesai dari daftar "nanti" PRD-82
- Menyeret wajah dari lembar langsung ke balok. Mouse: seret saja. Sentuh: tahan sebentar (180 ms, supaya lembar tetap bisa digulir), lalu seret;
  wajah melayang 56 px di atas jari dan balok sasarannya menyala. Dilepas di atas balok: menempel dan lembar menutup. Dilepas di kertas kosong:
  tidak ada yang berubah, lembar tetap terbuka. Ketuk biasa tetap memilih wajah (cara lama).
- Pengumuman ke pembaca layar: `#announce` (`role="status"`, `aria-live="polite"`, tersembunyi secara visual saja) mengucap wajah menempel, dipilih,
  dipindah, dihapus, dan pembatalan, dengan nama bagian wajah ("mata bulat, mulut senyum, mahkota").
- Lencana buku koleksi `wajah_pertama`: wajah kustom pertama yang menempel, sekali per anak.

Tetap "nanti": menara yang bisa roboh (fisika). Memindah menara, membalik wajah, dan panah papan ketik di tab lembar selesai di PRD-85.

## 2. Rasa
- Menaruh balok: ketukan kayu lembut (derau 50 ms lewat pelolos rendah, bukan osilator, jadi tangga nada tetap bersih) di bawah nada naik.
- Urungkan: yang hilang memudar, yang kembali muncul membesar, dua nada turun, dan satu kalimat ke pembaca layar.
- Lencana baru dirayakan: medali emas jatuh di pojok kanan atas kertas, percikan, dan empat nada naik. Balok pertama hanya medali (sudah punya nadanya).
- Bilah pemberitahuan naik 160 ms (opacity dan transform saja). Gerak pelan: tanpa percikan, medali diam.

## 3. Tata letak
- Pot warna tidak lagi terpotong. Layar sempit (di bawah 430 px) memakai 8 kotak cat dalam 2 baris; layar lebar sekali (980 px ke atas; di 1000x657 kertas jadi 445 px, syarat PRD-62 F7 minimal 420) menaruhnya sebaris dengan panah.
- Baki dibuat dari satu baris lentur yang membungkus, jadi tidak ada kolom yang hilang di ukuran antara.
- Rel alat tidak lagi menyisakan satu tombol sendirian ("Putar") di jendela pendek: satu kolom yang muat, atau 4 + 3 di HP mendatar.
- Nama stempel di rak boleh dua baris (tidak lagi "Satuan tem...").
- Tidak ada ungu: topi dan baling-baling wajah kini biru langit; garis sasaran yang tak sah cokelat.

## 4. Hukum (gerbang)
P1 seret sentuh dari lembar ke balok, lepas di kertas kosong; P1b seret mouse, klik tetap memilih; P2 pengumuman; P3 lencana wajah pertama sekali;
P4 urungkan terasa; P5 lencana dirayakan; P6 lima ukuran layar (390x844, 844x390, 800x1280, 1280x800, 1000x656): pot tidak terpotong, baki tidak
menyembunyikan kontrol, rel tanpa yatim, target 48 px, bagian kertas; P7 sumber: tanpa heks ungu, tanpa emoji, tanpa pantul, tombol turun saat ditekan.

## 5. Batas jujur
- Seret sentuh diuji lewat CDP, bukan HP asli. Bagian kertas di HP tegak 390x844 sekitar 35 persen layar (naik 8 baris cat ke 2 baris mengambil tempat; sebelumnya pot terpotong).
- Di HP mendatar 844x390 baki tetap terasa padat: 4 baris kontrol di samping kertas 360 px.
- Berkas: `games/bengkel-balok.{html,css,js}`, `tools/qa-prd84-bengkel-polish.mjs`, `tools/ci-verify.sh`, `docs/prd/README.md`, PRD ini. Tidak ada naikan token rilis.
