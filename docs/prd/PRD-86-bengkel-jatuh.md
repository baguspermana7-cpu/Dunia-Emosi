# PRD-86: Bengkel Balok jatuh

Menutup butir "roboh" yang ditunda di PRD-85. Bukan fisika yang berjalan sendiri, tetapi satu tombol yang menghitung satu kali:
semua balok yang melayang dijatuhkan sampai bertumpu. Gerbang: `tools/qa-prd86-bengkel-jatuh.mjs` dan hukum G1 di `tools/test-bengkel-core.mjs`.

## 1. Cara kerja
- Tombol baru "Jatuhkan" (id `jatuh`, label "Jatuh") di rel alat kiri, di bawah "Menara". Berupa aksi, bukan alat: tidak ada `aria-pressed`, alat yang sedang dipakai tidak berganti.
- Lantai ada di baris `GROUND_Y = 3` (garis atas baris 3). Balok yang sel terbawahnya ada di baris 2 sudah bertumpu di lantai. Lantai digambar sebagai pita coklat tipis di bawah kisi.
- Balok **bertumpu** bila salah satu selnya ada tepat di atas lantai, atau tepat di atas sel balok lain yang bertumpu. Selain itu balok **melayang**.
- Yang melayang jatuh lurus ke bawah, kaku (bentuknya tidak berubah), sejauh jarak ke penyangga terdekat. Hitungan diulang sampai tidak ada yang melayang.
  Dua balok yang ditumpuk dan sama-sama melayang jatuh bersama dan tetap bertumpuk.
- Wajah dan tanda ikut balok yang ada di bawah sel pertamanya (aturan yang sama dengan Pindah, PRD-82).
- Balok yang sudah ada di lantai atau di bawah lantai tidak bergerak.

## 2. Inti (`games/data/bengkel-balok-core.js`)
- `settle(state, groundY = GROUND_Y)` adalah fungsi murni: mengembalikan state baru, tidak pernah mengubah masukan, dan mengembalikan **state yang sama** bila tidak ada yang melayang.
- Satu panggilan = satu langkah urungkan (`edit` dipanggil sekali, bukan per baris). Hasilnya disimpan seperti suntingan lain karena hanya mengubah `y` stempel.
- Tidak ada waktu, acak, atau urutan sentuhan di dalamnya, jadi urungkan dan simpan tetap deterministik: nilai yang sama selalu menghasilkan hasil yang sama, dan `settle(settle(x))` sama dengan `settle(x)`.
- Jumlah stempel tidak berubah.

## 3. Tampilan
- Jatuh 420 md, hanya `translate` pada kanvas, makin cepat ke bawah (`k * k`). Setiap balok yang melayang menempuh jaraknya sendiri.
- `prefers-reduced-motion`: tidak ada animasi, hasil langsung.
- Tidak ada yang melayang: pita pesan "Semua balok sudah berdiri" dan pengumuman pembaca layar; tidak ada langkah urungkan, tidak ada simpanan baru.
- Tombol 48 px, ikon panah ke garis lantai, tanpa emoji. Rel kiri di HP tegak (di bawah 430 px) memakai dua kolom 5 + 4, seperti HP mendatar, bukan 8 + 1. Lebar kertas tidak berubah. Lihat bagian 5: gerbang PRD-84 P6 belum hijau di ukuran ini.

## 4. Hukum (gerbang)
G1 (node): balok melayang jatuh ke lantai; balok jatuh ke balok di bawah kolomnya; menara yang sudah bertumpu tidak berubah (sama persis); idempoten; masukan yang dibekukan tidak berubah; jumlah tetap; wajah ikut; stempel bentuk L bertumpu pada sel mana pun; satu langkah urungkan; simpan dan muat sama. Tiga mutasi model ditolak.
G2 (peramban, 390x844, 844x390, 1280x800, ketukan sentuh asli): bangun balok melayang (taruh dua balok bertumpuk, hapus yang bawah) dan balok bermuka melayang; ketuk Jatuhkan, semua mendarat dan balok yang sudah berdiri diam; satu Urungkan mengembalikan stempel persis sama; muat ulang mempertahankan hasil; ketukan saat tidak ada yang melayang hanya menampilkan pesan; tombol minimal 48 px di dalam jendela; tanpa emoji; jatuh berlangsung sekitar 300 sampai 500 md lalu berhenti, dan dengan gerak dikurangi tidak ada jatuh sama sekali; 0 galat halaman.
G3: gerbang lama tetap hijau (`test-bengkel-core`, qa-prd62, qa-prd82, qa-prd84, qa-prd85, qa-bengkel-reward). Hasil: semua hijau kecuali qa-prd84 P6-390x844 (bagian 5). qa-prd82 K13-1280x800 sempat merah sekali karena gerbang goyah di bawah beban, hijau 19 dari 19 pada ulangan.

## 5. Batas jujur
- **PRD-84 P6-390x844 gagal, belum diputuskan.** Delapan alat muat satu kolom di meja 447 px (8 x 48 + 7 x 4 + 12 = 424). Sembilan butuh 476 px, jadi tidak muat satu kolom. Percobaan 1 (kolom membungkus sendiri): 8 + 1, satu alat yatim. Percobaan 2 (grid 5 + 4): tidak ada yatim, tetapi P6 mewajibkan satu kolom per rel di layar tegak (`counts.length <= 1` bila tinggi di atas 520 px), jadi tetap gagal (`rail columns [[5,4],[5]]`). Di HEAD tanpa tombol ini P6 12 dari 12 hijau. Pilihan untuk pemilik: (a) pindahkan Jatuhkan ke rel kanan (6 alat, satu kolom, tetapi bukan "rel alat"); (b) longgarkan P6 supaya rel kiri boleh dua kolom seimbang di bawah 430 px; (c) tambah tinggi meja dengan memadatkan baki. Cabang ini memakai grid 5 + 4 dan P6 merah.
- Lantai tetap di baris 3. Balok yang anak taruh di baris 3 ke bawah dianggap sudah di lantai atau di bawahnya dan tidak pernah dipindah. Karya lama yang tinggi di atas lantai akan turun saat tombol diketuk; itu maksud tombolnya, dan satu Urungkan mengembalikannya.
- Tidak ada titik berat: balok yang menjorok jauh dari penyangganya tidak roboh. Cukup satu sel yang bertumpu.
- Tidak jatuh sendiri: kalau anak menghapus balok bawah, balok di atasnya tetap melayang sampai tombol diketuk.
- Diuji dengan ketukan sentuh di Chrome tanpa kepala; perangkat sentuh nyata belum.
- Berkas: `games/bengkel-balok.{html,js,css}`, `games/data/bengkel-balok-core.js`, `tools/test-bengkel-core.mjs`, `tools/qa-prd86-bengkel-jatuh.mjs` (dipasang di `tools/ci-verify.sh`), `docs/prd/README.md`, PRD ini, dan satu baris di PRD-85. Token cache, `sw.js`, dan manifes luring tidak diubah di cabang ini.

## Penempatan tombol (2026-12-13, rilis v65.98)
Tombol Jatuhkan ada di rel kanan, di atas Besar. Di rel kiri, alat kesembilan membuat rel itu jadi dua kolom di HP
tegak, sehingga PRD-84 P6 gagal (`rail columns [[5,4],[5]]`). Di rel kanan masih ada ruang, jadi semua gate tetap
hijau:
- qa-prd84 12/12;
- qa-prd86 20/20;
- qa-prd85 7/7;
- qa-prd82 19/19;
- qa-prd62;
- qa-bengkel-reward.
