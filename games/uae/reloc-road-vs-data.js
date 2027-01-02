/* PRD-108: "Situasi membingungkan: salah vs benar" on the Jalan SIM page. Each situation plays two top-view
   animations side by side on one clock: left the wrong reaction (what candidates do under pressure), right the
   correct one. Same geometry and keys as reloc-road-data.js (scene 'rb' roundabout, scene 'road' straight road;
   kf = [[seconds, distance along the path]], -1 = end; step keys t a d l s g b hb v carry over).
   Per side: p, kf, steps, others (other road users; their reaction differs per side), hit (wrong side only: the
   moment the danger happens, drawn as a red ring). Other road users may carry sig (their indicator), brk
   ([t0, t1] brake lights), arm ([t0, t1] school-bus stop arm out).
   rule names the law tools/qa-prd108-road-vs.mjs measures on both sides. Research read 2027-01-02: Dubai
   instructors' videos (the Abu Dhabi ones were rate-limited), Gulf News on Cabinet Resolution 174/2026, GOV.UK. */
(function (root) {
  'use strict'
  var SRC = {
    dp: { n: 'Instruktur Dubai: seluruh rute tes jalan RTA dan kesalahan umum (video)', u: 'https://www.youtube.com/watch?v=ocwZ6V4oPeM', d: '14 Des 2026' },
    drg: { n: 'Dubai Road Test Guide: 16 tips tes jalan RTA (video)', u: 'https://www.youtube.com/watch?v=7qgZCSv8FBs', d: '23 Agu 2026' },
    drd: { n: 'Dubai Royal Drive: 10 tips tes jalan RTA (video)', u: 'https://www.youtube.com/watch?v=M2CVbF8O1EQ', d: '16 Nov 2025' },
    gnov: { n: 'Gulf News: di mana menyalip dan pindah lajur dilarang (Keputusan Kabinet 174/2026 Pasal 20-21)', u: 'https://gulfnews.com/living-in-uae/transport/uae-new-traffic-rules-overtaking-allowed-prohibited-1.500731264', d: '1 Nov 2026' },
    gnbus: { n: 'Gulf News: wajib berhenti untuk bus sekolah, denda AED 1.000', u: 'https://gulfnews.com/living-in-uae/safety-security/back-to-school-dh1000-fines-for-drivers-who-fail-to-stop-for-buses-1.500511934', d: '19 Apr 2026' },
    govuk: { n: 'GOV.UK: yang terjadi saat tes mengemudi (Inggris, sebagai prinsip umum)', u: 'https://www.gov.uk/driving-test/what-happens-during-test', d: 'dibaca 2 Jan 2027' }
  }
  var FAIL = 'gagal', MINUS = 'nilai'

  var LIST = [
    {
      id: 'vs-lajur', t: 'Lajur kiri, disuruh belok kanan', scene: 'rb', feat: { solid: [292, 350] }, dur: 16, rule: 'solid',
      q: 'Anda di lajur kiri. Garis lajur sudah utuh dan roundabout tinggal beberapa meter. Penguji berkata: "belok kanan di roundabout". Belok kanan hanya dari lajur kanan.',
      cost: { lv: FAIL, t: 'Memotong dua lajur di garis utuh tepat sebelum roundabout. Mobil lain harus mengerem: ini bahaya, jadi gagal walau nilai di atas 75% (Pasal 68).' },
      key: 'Terlambat untuk pindah dengan aman? Tetap di lajur Anda dan ambil arah yang sah dari lajur itu. Salah arah bukan kesalahan; penguji akan mengarahkan kembali.',
      src: ['gnov', 'dp', 'govuk', 'leg'],
      bad: {
        p: 'M211 420 L211 352 C211 328 239 326 239 302 L239 271 A81 81 0 0 0 271 239 L420 239',
        kf: [[0, 0], [1.6, 68], [3.4, 127], [5.6, 127], [7.6, 204], [10, -1]], hit: 2.6,
        others: [{ k: 'car', p: 'M225 470 L225 262.16 A67 67 0 0 0 225 137.84 L225 -20', kf: [[0, 30], [2.2, 110], [3.2, 124], [5.6, 158], [8.4, 166], [10, 250], [12.6, -1]], brk: [2.4, 4.6] }],
        steps: [
          { t: 0, a: 'Perintah: belok kanan', d: 'Anda di lajur kiri, garis sudah utuh.', l: 'front', s: '0', g: 'D', b: 0, hb: 0, v: 40 },
          { t: 0.6, a: 'Langsung sein kanan', d: 'Tanpa kaca tengah, tanpa spion, tanpa menoleh.', s: 'R' },
          { t: 1.6, a: 'Potong dua lajur sekaligus', d: 'Melintasi garis utuh ke lajur kanan.', v: 35 },
          { t: 2.6, a: 'Bahaya: mobil di lajur tengah mengerem', d: 'Mobil di lajur tengah harus mengerem mendadak karena Anda.' },
          { t: 3.4, a: 'Berhenti di garis beri jalan', d: 'Lihat kiri.', l: 'left', b: 1, v: 0 },
          { t: 5.6, a: 'Masuk dan belok kanan', d: 'Sampai tujuan, tapi dengan cara yang menggagalkan tes.', l: 'front', b: 0, v: 20 },
          { t: 7.8, a: 'Keluar, sein mati', d: 'Kerusakan sudah terjadi di lajur tadi.', s: '0', v: 30 }
        ]
      },
      good: {
        p: 'M211 420 L211 251.85 A53 53 0 1 0 148.15 189 L-20 189',
        kf: [[0, 0], [3.4, 110], [5.6, 110], [8.2, 170], [12.0, 396], [14.6, -1]],
        others: [{ k: 'car', p: 'M225 470 L225 262.16 A67 67 0 0 0 225 137.84 L225 -20', kf: [[0, 30], [2.2, 110], [4.0, 162], [5.6, 166], [7.6, 260], [10.6, -1]] }],
        steps: [
          { t: 0, a: 'Perintah: belok kanan', d: 'Anda di lajur kiri, garis sudah utuh.', l: 'front', s: '0', g: 'D', b: 0, hb: 0, v: 40 },
          { t: 0.8, a: 'Kaca tengah', d: 'Cek belakang dulu.', l: 'center' },
          { t: 1.4, a: 'Spion kanan: ada mobil', d: 'Mobil di lajur tengah, hampir sejajar.', l: 'mirR' },
          { t: 2.0, a: 'Menoleh bahu kanan', d: 'Mobil itu di titik buta. Garis utuh: pindah lajur dilarang di sini.', l: 'shR' },
          { t: 2.8, a: 'Putuskan: tetap di lajur kiri', d: 'Dari lajur kiri yang sah: belok kiri atau U-turn. Ambil belok kiri.', l: 'front' },
          { t: 3.0, a: 'Sein kiri, rem halus', d: 'Beri tanda untuk arah yang benar-benar Anda ambil.', s: 'L', b: 1, v: 20 },
          { t: 3.4, a: 'Lihat kiri: tiga lajur kosong', d: 'Untuk kiri dan U-turn, ketiga lajur dari kiri harus kosong.', l: 'left', v: 0 },
          { t: 5.6, a: 'Masuk, tetap di lajur dalam', d: 'Tidak pindah lajur di dalam roundabout.', l: 'front', b: 0, v: 20 },
          { t: 10.9, a: 'Lewat pintu keluar utara: sein kanan', d: 'Setelah pintu keluar sebelum pintu keluar Anda.', s: 'R' },
          { t: 11.4, a: 'Menoleh bahu kanan', d: 'Titik buta kanan kosong.', l: 'shR' },
          { t: 12.0, a: 'Keluar di lajur kiri, sein mati', d: 'Keluar di lajur yang sama.', l: 'front', s: '0', v: 30 },
          { t: 13.2, a: 'Dengarkan arahan baru', d: 'Penguji memberi arah baru. Sesudah itu kembali ke lajur kanan, satu lajur satu kali.', l: 'center' }
        ]
      }
    },
    {
      id: 'vs-penuh', t: 'Disuruh berhenti, tepi penuh', scene: 'road', feat: { bay: [0, 400], drive: [218, 276] }, curb: true, dur: 12, rule: 'stop',
      q: 'Penguji berkata: "berhenti di sini". Tepi jalan penuh mobil parkir. Satu-satunya celah dekat Anda ternyata pintu masuk gedung.',
      cost: { lv: MINUS, t: 'Berhenti di depan pintu masuk gedung: tempat itu tidak boleh dipakai berhenti. Ini kesalahan. Bila menghalangi mobil yang keluar-masuk, dianggap bahaya.' },
      key: 'Cari tempat sah yang pertama atau kedua. Jangan sein sebelum tempatnya jelas. Melewati tempat kosong kedua juga kesalahan.',
      src: ['dp', 'bilal', 'leg'],
      parked: [40, 162, 200, 302, 340, 378],
      bad: {
        p: 'M216 420 L216 290 C216 266 247 270 247 247',
        kf: [[0, 0], [2.4, 130], [4.2, -1]], hit: 4.2,
        steps: [
          { t: 0, a: 'Perintah: berhenti di sini', d: 'Tepi jalan penuh mobil parkir.', l: 'front', s: '0', g: 'D', b: 0, hb: 0, v: 30 },
          { t: 0.6, a: 'Langsung sein kanan', d: 'Tanpa cek kaca, tanpa melihat tempatnya dulu.', s: 'R' },
          { t: 1.2, a: 'Masuk ke celah pertama', d: 'Celah itu pintu masuk gedung.', b: 1, v: 15 },
          { t: 4.2, a: 'Berhenti di depan pintu gedung', d: 'Menutup jalan keluar-masuk gedung.', v: 0 },
          { t: 5.0, a: 'Gigi P', d: 'Pindah ke P.', g: 'P' },
          { t: 5.6, a: 'Rem tangan', d: 'Pasang rem tangan.', hb: 1 },
          { t: 6.2, a: 'Hazard', d: 'Urutannya benar, tempatnya salah.', s: 'H' }
        ]
      },
      good: {
        p: 'M216 420 L216 150 C216 124 247 126 247 100 L247 96',
        kf: [[0, 0], [5.0, 250], [8.6, -1]],
        steps: [
          { t: 0, a: 'Perintah: berhenti di sini', d: 'Tepi jalan penuh mobil parkir.', l: 'front', s: '0', g: 'D', b: 0, hb: 0, v: 30 },
          { t: 0.8, a: 'Pindai tepi kanan', d: 'Celah pertama adalah pintu masuk gedung: tidak boleh berhenti di situ.', l: 'right' },
          { t: 1.8, a: 'Kaca tengah', d: 'Cek belakang sebelum melambat.', l: 'center' },
          { t: 2.6, a: 'Jalan terus pelan, sein belum', d: 'Sein sekarang membuat orang mengira Anda masuk ke gedung.', l: 'front', v: 20 },
          { t: 4.0, a: 'Tempat kosong: spion kanan', d: 'Tempat sah pertama terlihat.', l: 'mirR' },
          { t: 4.5, a: 'Menoleh bahu kanan', d: 'Titik buta kanan kosong.', l: 'shR' },
          { t: 5.0, a: 'Sein kanan', d: 'Sekarang sein, karena tempatnya sudah jelas.', l: 'front', s: 'R' },
          { t: 5.4, a: 'Rem halus, menepi', d: 'Sejajar tepi, tidak menyentuh trotoar.', b: 1, v: 10 },
          { t: 8.6, a: 'Berhenti dekat tepi', d: 'Paling jauh sekitar 60 cm dari tepi.', v: 0 },
          { t: 9.2, a: 'Gigi P', d: 'Pindah ke P.', g: 'P' },
          { t: 9.8, a: 'Rem tangan', d: 'Pasang rem tangan.', hb: 1 },
          { t: 10.4, a: 'Hazard', d: 'Instruktur Dubai: P, rem tangan, lalu hazard.', s: 'H' }
        ]
      }
    },
    {
      id: 'vs-terlewat', t: 'Terlewat pintu keluar', scene: 'rb', feat: {}, dur: 18.4, rule: 'ring',
      q: 'Anda di lajur dalam roundabout untuk belok kiri. Saat pintu keluar Anda tiba, ada mobil di lajur luar tepat di samping kanan.',
      cost: { lv: FAIL, t: 'Pindah lajur di dalam roundabout dilarang (Pasal 20-21). Memotong mobil di lajur luar sampai ia mengerem: bahaya, gagal.' },
      key: 'Terlewat? Putar sekali lagi di lajur yang sama, lalu keluar. Salah atau terlambat keluar bukan kesalahan; memotong lajur adalah kesalahan.',
      src: ['gnov', 'gnrb', 'govuk', 'dp'],
      bad: {
        p: 'M211 420 L211 251.85 A53 53 0 1 0 148.15 189 L-20 189',
        kf: [[0, 0], [3.0, 110], [4.6, 110], [6.4, 170], [10.4, 396], [11.6, 440], [13.4, -1]], hit: 11.2,
        others: [{ k: 'car', p: 'M161 -20 L161 129 A81 81 0 0 0 161 271 L161 420', kf: [[7.0, 0], [9.4, 149], [10.8, 196], [11.8, 206], [13.6, 322], [15.4, -1]], brk: [10.9, 12.2] }],
        steps: [
          { t: 0, a: 'Lajur kiri, belok kiri', d: 'Sein kiri sudah menyala sejak papan 100 m.', l: 'front', s: 'L', g: 'D', b: 0, hb: 0, v: 30 },
          { t: 1.0, a: 'Kaca tengah', d: 'Cek belakang.', l: 'center' },
          { t: 3.0, a: 'Lihat kiri: kosong', d: 'Berhenti di garis beri jalan.', l: 'left', b: 1, v: 0 },
          { t: 4.6, a: 'Masuk, lajur dalam', d: 'Sein kiri tetap.', l: 'front', b: 0, v: 20 },
          { t: 9.2, a: 'Lewat pintu keluar utara: sein kanan', d: 'Siap keluar di pintu berikutnya.', s: 'R' },
          { t: 9.6, a: 'Spion kanan: ada mobil', d: 'Mobil di lajur luar mendekat.', l: 'mirR' },
          { t: 10.2, a: 'Tetap keluar, memotong', d: 'Takut terlewat, tetap keluar melintasi lajur luar.', l: 'front' },
          { t: 11.2, a: 'Bahaya: mobil di lajur luar mengerem', d: 'Mobil itu harus mengerem supaya tidak tertabrak.' },
          { t: 12.2, a: 'Keluar, sein mati', d: 'Keluar, tapi dengan memotong lajur.', s: '0', v: 30 }
        ]
      },
      good: {
        p: 'M211 420 L211 251.85 A53 53 0 1 0 148.15 189 A53 53 0 0 0 251.85 211 A53 53 0 0 0 148.15 189 L-20 189',
        kf: [[0, 0], [3.0, 110], [4.6, 110], [6.4, 170], [10.4, 396], [16.4, 729], [18.4, -1]],
        others: [{ k: 'car', p: 'M161 -20 L161 129 A81 81 0 0 0 161 271 L161 420', kf: [[7.0, 0], [9.4, 149], [11.2, 215], [12.6, 322], [14.4, -1]] }],
        steps: [
          { t: 0, a: 'Lajur kiri, belok kiri', d: 'Sein kiri sudah menyala sejak papan 100 m.', l: 'front', s: 'L', g: 'D', b: 0, hb: 0, v: 30 },
          { t: 1.0, a: 'Kaca tengah', d: 'Cek belakang.', l: 'center' },
          { t: 3.0, a: 'Lihat kiri: kosong', d: 'Berhenti di garis beri jalan.', l: 'left', b: 1, v: 0 },
          { t: 4.6, a: 'Masuk, lajur dalam', d: 'Sein kiri tetap.', l: 'front', b: 0, v: 20 },
          { t: 9.2, a: 'Lewat pintu keluar utara: sein kanan', d: 'Siap keluar di pintu berikutnya.', s: 'R' },
          { t: 9.6, a: 'Spion kanan: ada mobil', d: 'Mobil di lajur luar mendekat.', l: 'mirR' },
          { t: 10.0, a: 'Menoleh bahu kanan', d: 'Mobil itu di titik buta. Keluar sekarang berarti memotongnya.', l: 'shR' },
          { t: 10.4, a: 'Jangan keluar: sein kiri, putar lagi', d: 'Tetap di lajur dalam, satu putaran lagi.', l: 'front', s: 'L' },
          { t: 15.2, a: 'Lewat utara lagi: sein kanan', d: 'Sekarang lajur luar sudah kosong.', s: 'R' },
          { t: 15.7, a: 'Spion kanan', d: 'Kosong.', l: 'mirR' },
          { t: 16.0, a: 'Menoleh bahu kanan', d: 'Titik buta kosong.', l: 'shR' },
          { t: 16.4, a: 'Keluar di lajur kiri, sein mati', d: 'Keluar di lajur yang sama.', l: 'front', s: '0', v: 30 },
          { t: 17.4, a: 'Kaca tengah', d: 'Kembali memindai.', l: 'center' }
        ]
      }
    },
    {
      id: 'vs-sein', t: 'Sein mobil lain menipu', scene: 'rb', feat: { board: 350 }, dur: 11.6, rule: 'yield',
      q: 'Anda menunggu di garis beri jalan. Mobil dari kiri, yang sudah di dalam roundabout, menyalakan sein kanan seolah keluar sebelum Anda. Ternyata ia terus melaju.',
      cost: { lv: FAIL, t: 'Masuk di depan mobil yang sudah di roundabout termasuk kesalahan yang disebut instruktur. Bila mobil itu harus mengerem: bahaya, gagal.' },
      key: 'Sein saja bukan bukti. Tunggu sampai mobil itu benar-benar membelok keluar atau sudah lewat di depan Anda.',
      src: ['dp', 'gnrb', 'drd'],
      bad: {
        p: 'M239 400 L239 271 A81 81 0 0 0 271 239 L480 239',
        kf: [[0, 0], [3.0, 60], [4.2, 101], [4.8, 101], [6.4, 175], [8.6, -1]], hit: 5.6,
        others: [{ k: 'car', p: 'M-10 239 L129 239 A81 81 0 0 0 271 239 L410 239', kf: [[2.4, 0], [4.6, 139], [5.6, 200], [6.4, 209], [7.4, 222], [9.0, 312], [10.6, -1]], sig: 'R', brk: [5.6, 7.4] }],
        steps: [
          { t: 0, a: 'Lajur kanan, belok kanan', d: 'Sein kanan dari papan 100 m.', l: 'front', s: 'R', g: 'D', b: 0, hb: 0, v: 30 },
          { t: 1.2, a: 'Kaca tengah', d: 'Cek belakang.', l: 'center' },
          { t: 2.0, a: 'Spion kanan', d: 'Sisi kanan.', l: 'mirR' },
          { t: 3.0, a: 'Rem halus, lihat kiri', d: 'Ada mobil dari kiri di dalam roundabout.', l: 'left', b: 1, v: 10 },
          { t: 4.2, a: 'Berhenti sebentar', d: 'Mobil itu bersein kanan.', v: 0 },
          { t: 4.8, a: 'Mengira ia keluar: masuk', d: 'Menebak dari sein, bukan dari arah mobilnya.', l: 'front', b: 0, v: 20 },
          { t: 5.6, a: 'Bahaya: mobil dari kiri mengerem', d: 'Ia tidak keluar. Ia harus mengerem karena Anda.' },
          { t: 6.6, a: 'Keluar, sein mati', d: 'Keluar ke kanan.', s: '0', v: 30 }
        ]
      },
      good: {
        p: 'M239 400 L239 271 A81 81 0 0 0 271 239 L480 239',
        kf: [[0, 0], [3.0, 60], [4.2, 101], [7.8, 101], [9.4, 175], [11.6, -1]],
        others: [{ k: 'car', p: 'M-10 239 L129 239 A81 81 0 0 0 271 239 L410 239', kf: [[2.4, 0], [4.6, 139], [5.6, 205], [6.6, 270], [7.6, 312], [9.4, -1]], sig: 'R' }],
        steps: [
          { t: 0, a: 'Lajur kanan, belok kanan', d: 'Sein kanan dari papan 100 m.', l: 'front', s: 'R', g: 'D', b: 0, hb: 0, v: 30 },
          { t: 1.2, a: 'Kaca tengah', d: 'Cek belakang.', l: 'center' },
          { t: 2.0, a: 'Spion kanan', d: 'Sisi kanan.', l: 'mirR' },
          { t: 3.0, a: 'Rem halus, lihat kiri', d: 'Ada mobil dari kiri di dalam roundabout.', l: 'left', b: 1, v: 10 },
          { t: 4.2, a: 'Berhenti: mobil dari kiri bersein kanan', d: 'Bisa berarti ia keluar sebelum Anda, bisa juga lupa dimatikan. Jangan menebak.', v: 0 },
          { t: 5.0, a: 'Lihat arah mobilnya', d: 'Ia tidak membelok keluar; tetap di lingkaran.', l: 'left' },
          { t: 6.4, a: 'Ia lewat di depan Anda', d: 'Yang sudah di roundabout jalan lebih dulu.', l: 'front' },
          { t: 7.2, a: 'Kiri kosong', d: 'Tidak ada mobil lain dari kiri.', l: 'left' },
          { t: 7.8, a: 'Masuk, sein kanan tetap', d: 'Masuk tanpa ragu.', l: 'front', b: 0, v: 20 },
          { t: 9.0, a: 'Spion kanan', d: 'Cek kanan sebelum keluar.', l: 'mirR' },
          { t: 9.6, a: 'Keluar, sein mati', d: 'Keluar ke lajur kanan.', l: 'front', s: '0', v: 30 }
        ]
      }
    },
    {
      id: 'vs-ambulans', t: 'Ambulans dari belakang', scene: 'road', feat: {}, dur: 12, rule: 'amb',
      q: 'Sehabis menyalip Anda masih di lajur tengah. Di kaca tengah terlihat ambulans dengan sirene mendekat di lajur Anda.',
      cost: { lv: FAIL, t: 'Rem mendadak dan berhenti di lajur: ambulans tertahan dan mobil di belakang bisa menabrak. Penguji menilai ini bahaya.' },
      key: 'Sirene di belakang: cek kaca dan bahu, sein, minggir ke kanan dengan halus, lalu pelankan sampai ambulans lewat.',
      src: ['dp', 'leg'],
      bad: {
        p: 'M188 420 L188 -20',
        kf: [[0, 0], [1.8, 80], [4.0, 160], [12, 160]], hit: 5.6,
        others: [{ k: 'amb', p: 'M188 470 L188 -80', kf: [[1.0, 0], [4.0, 120], [5.0, 160], [5.8, 170], [12, 170]], brk: [4.6, 12] }],
        steps: [
          { t: 0, a: 'Lajur tengah, 50 km/j', d: 'Sehabis menyalip, belum kembali ke kanan.', l: 'front', s: '0', g: 'D', b: 0, hb: 0, v: 50 },
          { t: 1.0, a: 'Kaca tengah: sirene', d: 'Ambulans mendekat di lajur Anda.', l: 'center' },
          { t: 1.8, a: 'Panik: rem mendadak', d: 'Rem keras di tengah lajur.', l: 'front', b: 1, v: 20 },
          { t: 4.0, a: 'Berhenti di tengah lajur', d: 'Mobil berhenti total di lajur tengah.', v: 0 },
          { t: 4.4, a: 'Hazard', d: 'Hazard tidak membuka jalan untuk ambulans.', s: 'H' },
          { t: 5.6, a: 'Bahaya: ambulans tertahan', d: 'Ambulans terhalang di belakang Anda.' }
        ]
      },
      good: {
        p: 'M188 420 L188 300 C188 272 216 272 216 244 L216 -20',
        kf: [[0, 0], [2.6, 80], [4.6, 178], [7.0, 236], [9.5, 330], [12, -1]],
        others: [{ k: 'amb', p: 'M188 470 L188 -80', kf: [[1.0, 0], [4.0, 120], [5.8, 300], [7.4, 550]] }],
        steps: [
          { t: 0, a: 'Lajur tengah, 50 km/j', d: 'Sehabis menyalip, belum kembali ke kanan.', l: 'front', s: '0', g: 'D', b: 0, hb: 0, v: 50 },
          { t: 1.0, a: 'Kaca tengah: sirene', d: 'Ambulans mendekat di lajur Anda.', l: 'center' },
          { t: 1.8, a: 'Spion kanan', d: 'Lajur kanan kosong?', l: 'mirR' },
          { t: 2.2, a: 'Menoleh bahu kanan', d: 'Titik buta kanan kosong.', l: 'shR' },
          { t: 2.6, a: 'Sein kanan, pindah ke kanan', d: 'Pindah halus, tanpa mengerem saat pindah.', l: 'front', s: 'R', v: 45 },
          { t: 4.6, a: 'Sein mati, pelankan', d: 'Instruktur Dubai: minggir ke kanan dan pelankan.', s: '0', b: 1, v: 30 },
          { t: 6.4, a: 'Biarkan ambulans lewat', d: 'Ambulans lewat di lajur tengah.', l: 'mirL' },
          { t: 7.6, a: 'Kaca tengah', d: 'Pastikan tidak ada kendaraan darurat kedua.', l: 'center', b: 0 },
          { t: 8.4, a: 'Lanjut di lajur kanan', d: 'Kembali ke kecepatan jalan.', l: 'front', v: 50 }
        ]
      }
    },
    {
      id: 'vs-bus', t: 'Bus sekolah berhenti', scene: 'road', feat: {}, dur: 14, rule: 'bus',
      q: 'Bus sekolah kuning di depan Anda berhenti di lajur kanan dan membuka lengan STOP merah. Lajur tengah kosong; menyalip terasa mudah.',
      cost: { lv: FAIL, t: 'Melewati lengan STOP bus sekolah: gagal tes (instruktur Dubai). Di jalan biasa: denda AED 1.000 dan 10 poin hitam.' },
      key: 'Lengan STOP terbuka: berhenti penuh paling dekat 5 m di belakang bus, tunggu sampai lengan dilipat dan bus jalan.',
      src: ['dp', 'gnbus'],
      bus: { p: 'M216 200 L216 -120', kf: [[0, 10], [2.6, 60], [11.0, 60], [14, 190]], arm: [3.2, 10.6] },
      bad: {
        p: 'M216 420 L216 330 C216 302 188 302 188 274 L188 -20',
        kf: [[0, 0], [2.6, 100], [4.4, 170], [8.6, 380], [10.4, -1]], hit: 6.8,
        others: [{ k: 'ped', p: 'M252 86 L110 86', kf: [[5.0, 0], [6.4, 48], [8.0, 48], [10.8, 142]] }],
        steps: [
          { t: 0, a: 'Bus sekolah di depan', d: 'Bus melambat di lajur kanan.', l: 'front', s: '0', g: 'D', b: 0, hb: 0, v: 40 },
          { t: 1.0, a: 'Kaca tengah', d: 'Cek belakang.', l: 'center' },
          { t: 2.0, a: 'Sein kiri, menyalip', d: 'Lajur tengah kosong, rasanya aman.', l: 'front', s: 'L' },
          { t: 3.4, a: 'Lengan STOP terbuka, tetap jalan', d: 'Lengan merah di sisi kiri bus sudah keluar.', v: 40 },
          { t: 4.6, a: 'Sein mati', d: 'Di lajur tengah, melewati bus.', s: '0' },
          { t: 6.8, a: 'Bahaya: anak menyeberang dari depan bus', d: 'Anak tidak terlihat sampai muncul dari depan bus.' },
          { t: 7.8, a: 'Gagal', d: 'Melewati lengan STOP bus sekolah.' }
        ]
      },
      good: {
        p: 'M216 420 L216 -20',
        kf: [[0, 0], [2.6, 120], [4.4, 180], [11.6, 180], [14, 320]],
        others: [{ k: 'ped', p: 'M252 86 L110 86', kf: [[5.0, 0], [8.6, 142]] }],
        steps: [
          { t: 0, a: 'Bus sekolah di depan', d: 'Bus melambat di lajur kanan.', l: 'front', s: '0', g: 'D', b: 0, hb: 0, v: 40 },
          { t: 1.0, a: 'Kaca tengah', d: 'Cek belakang sebelum mengerem.', l: 'center' },
          { t: 2.0, a: 'Rem halus', d: 'Siap berhenti begitu bus mengerem.', l: 'front', b: 1, v: 20 },
          { t: 3.4, a: 'Lengan STOP terbuka', d: 'Lengan merah di sisi kiri bus keluar.' },
          { t: 4.4, a: 'Berhenti, paling dekat 5 m', d: 'Berhenti penuh di belakang bus, jangan menyalip.', v: 0 },
          { t: 5.4, a: 'Pantau depan bus', d: 'Anak bisa muncul dari depan bus.', l: 'left' },
          { t: 10.8, a: 'Lengan dilipat, bus jalan', d: 'Tunggu sampai bus benar-benar bergerak.', l: 'front' },
          { t: 11.6, a: 'Jalan lagi pelan', d: 'Jaga jarak dari bus.', b: 0, v: 20 },
          { t: 12.8, a: 'Kaca tengah', d: 'Kembali memindai.', l: 'center' }
        ]
      }
    },
    {
      id: 'vs-stop', t: 'Rambu STOP di jalan kosong', scene: 'road', feat: { cross: 160 }, dur: 11, rule: 'stopline',
      q: 'Ada rambu STOP dan garis berhenti. Jalan terlihat kosong, jadi rasanya cukup melambat saja.',
      cost: { lv: FAIL, t: 'Tidak berhenti penuh di rambu STOP sama dengan melanggar rambu: gagal otomatis (Pasal 68). Roda di atas garis sudah kesalahan.' },
      key: 'Di STOP: berhenti penuh sebelum garis, hitung tiga detik sambil melihat kiri dan kanan, walau jalan kosong.',
      src: ['dp', 'drd', 'drg', 'leg'],
      bad: {
        p: 'M216 420 L216 -20',
        kf: [[0, 0], [2.8, 170], [4.6, 205], [5.6, 240], [8, 440]], hit: 5.4,
        others: [{ k: 'car', p: 'M-20 180 L420 180', kf: [[3.0, 0], [5.2, 186], [6.0, 196], [6.8, 204], [9.6, 440]], brk: [5.0, 6.8] }],
        steps: [
          { t: 0, a: 'Rambu STOP di depan', d: 'Jalan terlihat kosong.', l: 'front', s: '0', g: 'D', b: 0, hb: 0, v: 40 },
          { t: 1.2, a: 'Kaca tengah', d: 'Cek belakang.', l: 'center' },
          { t: 2.0, a: 'Rem halus', d: 'Melambat.', l: 'front', b: 1, v: 20 },
          { t: 3.6, a: 'Hanya melambat', d: 'Roda tidak pernah benar-benar berhenti.', l: 'left', v: 8 },
          { t: 4.6, a: 'Roda melewati garis', d: 'Masuk persimpangan tanpa berhenti.', l: 'front', b: 0, v: 10 },
          { t: 5.4, a: 'Bahaya: mobil dari kiri mengerem', d: 'Mobil dari kiri muncul dan harus mengerem.' },
          { t: 6.4, a: 'Lanjut', d: 'Sudah melanggar rambu.', v: 30 }
        ]
      },
      good: {
        p: 'M216 420 L216 -20',
        kf: [[0, 0], [2.8, 180], [3.6, 194], [7.6, 194], [10, 440]],
        others: [{ k: 'car', p: 'M-20 180 L420 180', kf: [[3.0, 0], [8.0, 440]] }],
        steps: [
          { t: 0, a: 'Rambu STOP di depan', d: 'Jalan terlihat kosong.', l: 'front', s: '0', g: 'D', b: 0, hb: 0, v: 40 },
          { t: 1.2, a: 'Kaca tengah', d: 'Cek belakang.', l: 'center' },
          { t: 2.0, a: 'Rem halus', d: 'Berhenti halus, tidak mendadak.', l: 'front', b: 1, v: 20 },
          { t: 3.6, a: 'Berhenti penuh sebelum garis', d: 'Roda diam total, tidak di atas garis.', v: 0 },
          { t: 4.0, a: 'Hitung tiga detik: lihat kiri', d: 'Ternyata ada mobil dari kiri.', l: 'left' },
          { t: 5.0, a: 'Lihat kanan', d: 'Kanan kosong.', l: 'right' },
          { t: 5.8, a: 'Lihat kiri lagi', d: 'Mobil dari kiri sudah lewat.', l: 'left' },
          { t: 6.8, a: 'Lihat kanan lagi', d: 'Masih kosong.', l: 'right' },
          { t: 7.6, a: 'Jalan tanpa ragu', d: 'Menunggu terlalu lama saat sudah aman juga kesalahan.', l: 'front', b: 0, v: 20 },
          { t: 9.0, a: 'Kaca tengah', d: 'Kembali memindai.', l: 'center', v: 40 }
        ]
      }
    },
    {
      id: 'vs-zebra', t: 'Pejalan kaki menuju zebra', scene: 'road', feat: { zebra: 170 }, dur: 12, rule: 'zebra',
      q: 'Zebra cross di depan masih kosong. Di trotoar kanan ada orang berjalan menuju zebra.',
      cost: { lv: FAIL, t: 'Tidak memberi jalan pejalan kaki: bahaya, gagal walau nilai di atas 75%.' },
      key: 'Ada orang menyeberang atau sedang berjalan menuju zebra: berhenti sebelum garis zebra.',
      src: ['dp', 'drg', 'leg'],
      bad: {
        p: 'M216 420 L216 -20',
        kf: [[0, 0], [3.0, 190], [4.8, 300], [7, 440]], hit: 4.1,
        others: [{ k: 'ped', p: 'M320 250 L252 172 L124 170', kf: [[0, 0], [3.6, 103.5], [4.1, 123], [6.2, 123], [9.6, 231.5]] }],
        steps: [
          { t: 0, a: 'Zebra cross di depan', d: 'Zebra kosong.', l: 'front', s: '0', g: 'D', b: 0, hb: 0, v: 40 },
          { t: 1.0, a: 'Kaca tengah', d: 'Cek belakang.', l: 'center' },
          { t: 1.8, a: 'Zebra kosong: jalan terus', d: 'Hanya melihat zebra, tidak melihat trotoar.', l: 'front' },
          { t: 4.1, a: 'Bahaya: pejalan kaki turun ke jalan', d: 'Ia sudah melangkah ke zebra saat Anda lewat.' },
          { t: 5.0, a: 'Lewat tanpa berhenti', d: 'Penguji menilai tidak memberi jalan.' }
        ]
      },
      good: {
        p: 'M216 420 L216 -20',
        kf: [[0, 0], [3.0, 190], [4.2, 220], [9.4, 220], [12, 440]],
        others: [{ k: 'ped', p: 'M320 250 L252 172 L124 170', kf: [[0, 0], [3.6, 103.5], [8.2, 231.5]] }],
        steps: [
          { t: 0, a: 'Zebra cross di depan', d: 'Zebra kosong.', l: 'front', s: '0', g: 'D', b: 0, hb: 0, v: 40 },
          { t: 1.0, a: 'Kaca tengah', d: 'Cek belakang sebelum melambat.', l: 'center' },
          { t: 1.8, a: 'Pindai trotoar kanan', d: 'Ada orang berjalan menuju zebra.', l: 'right' },
          { t: 2.4, a: 'Rem halus', d: 'Siap berhenti.', l: 'front', b: 1, v: 20 },
          { t: 3.4, a: 'Pindai trotoar kiri', d: 'Sisi kiri kosong.', l: 'left' },
          { t: 4.2, a: 'Berhenti sebelum zebra', d: 'Instruktur Dubai: ada yang menyeberang atau menuju zebra, berhenti.', l: 'right', v: 0 },
          { t: 5.0, a: 'Hazard', d: 'Kebiasaan penguji menurut instruktur, tidak tertulis di peraturan.', s: 'H' },
          { t: 8.4, a: 'Pastikan sampai seberang', d: 'Ia sudah di trotoar kiri.', l: 'left' },
          { t: 9.0, a: 'Hazard mati', d: 'Matikan sebelum jalan lagi.', s: '0' },
          { t: 9.4, a: 'Jalan lagi pelan', d: 'Lepas rem, gas perlahan.', l: 'front', b: 0, v: 20 },
          { t: 10.8, a: 'Kaca tengah', d: 'Kembali memindai.', l: 'center' }
        ]
      }
    }
  ]

  root.UAERoadVS = { src: SRC, list: LIST, lv: { gagal: 'Gagal tes', nilai: 'Mengurangi nilai' } }
})(window)
