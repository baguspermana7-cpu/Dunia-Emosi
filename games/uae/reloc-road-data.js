/* PRD-107: data for "Latihan tes jalan" on the Jalan SIM page. Hand-written from the research read 2027-01-02
   (docs/prd/PRD-107-latihan-tes-jalan.md §2): Cabinet Resolution 174/2026 (official), Khaleej Times on the Abu Dhabi
   smart test car, YDA and drivinginstructor.ae guides, Gulf News on UAE roundabouts, and transcripts of Abu Dhabi
   instructors' videos. Every scenario names its sources; habits that come only from instructors say so in the text.

   Geometry (SVG viewBox 0 0 400 400, north up, traffic on the right, roundabouts anticlockwise):
   - scene 'rb' / 'rbf': roundabout centre (200,200); lanes 14 px. Northbound x 211/225/239 (left/middle/right),
     southbound x 189/175/161, eastbound y 211/225/239, westbound y 189/175/161. Ring lanes r 53/67/81, edge r 88.
     'rbf' adds the right filter (slip) lane at x 253 that joins the east road.
   - scene 'road': one-way view of a northbound road, lanes 28 px at x 160/188/216 (left/middle/right), kerb x 230,
     parking bay x 230-258. 1 px = 0.13 m (28 px lane = 3.6 m).
   Path motion: kf = [[seconds, distance along the path in px]], distance -1 = end of the path; others with more than
   one kf are drawn only between their first and last kf.
   Step keys (state carries over from the step before): t seconds, a short action, d explanation, l look
   (front|center|mirL|mirR|shL|shR|left|right), s signal (0|L|R|H), g gear (P|R|N|D), b foot brake 0/1,
   hb parking brake 0/1, v speed km/h shown on the dashboard. */
(function (root) {
  'use strict'
  var AS = '2027-01-02'
  var SRC = {
    leg: { n: 'Keputusan Kabinet 174/2026, Pasal 66 dan 68 (resmi)', u: 'https://uaelegislation.gov.ae/en/legislations/4658', d: 'berlaku 1 Jan 2027' },
    gn27: { n: 'Gulf News: nilai 75% belum tentu lulus', u: 'https://gulfnews.com/uae/transport/uae-driving-test-rules-2027-75-percent-passing-score-1.500726193', d: '28 Okt 2026' },
    kt23: { n: 'Khaleej Times: mobil tes pintar Abu Dhabi (9 kamera, pantau arah mata)', u: 'https://www.khaleejtimes.com/uae/transport/uae-how-smart-driving-test-system-uses-ai-sensors-to-evaluate-drivers', d: '7 Mar 2023' },
    yda: { n: 'Yas Driving Academy: tes mengemudi Abu Dhabi', u: 'https://yda.ae/blog/driving-test-abu-dhabi', d: 'Nov 2026' },
    di: { n: 'drivinginstructor.ae: tips tes jalan Abu Dhabi', u: 'https://www.drivinginstructor.ae/blog/abu-dhabi-road-test-tips', d: '2026' },
    gnrb: { n: 'Gulf News: aturan roundabout di UAE', u: 'https://gulfnews.com/living-in-uae/transport/confused-about-how-to-navigate-a-roundabout-these-are-the-rules-to-follow-1.1618152612730', d: 'Apr 2021' },
    bilal: { n: 'Instruktur Abu Dhabi: tes jalan pintar (video)', u: 'https://www.youtube.com/watch?v=Mw-bwHe8lK0', d: 'Okt 2022' },
    riaz: { n: 'Instruktur Abu Dhabi: aturan roundabout dan berhenti terbaru (video, Urdu)', u: 'https://www.youtube.com/watch?v=y6wXSrZEkYw', d: 'Jan 2024' },
    mohib: { n: 'Instruktur Mussafah: kesalahan pindah lajur (video, Urdu)', u: 'https://www.youtube.com/watch?v=8bpVu5hZ0NI', d: 'Des 2023' },
    heryat: { n: 'Instruktur Abu Dhabi: 7 kesalahan tes jalan (video, Hindi)', u: 'https://www.youtube.com/watch?v=6D15i-cN3_Q', d: 'Des 2022' },
    kiran: { n: 'Pemohon Golden Chance di EDC: pengalaman lulus (video)', u: 'https://www.youtube.com/watch?v=JFN6Q2KVSXo', d: 'Apr 2025' },
    tiktok: { n: 'Video TikTok tes roundabout di Sharjah (@asmazehra_12)', u: 'https://www.tiktok.com/@asmazehra_12', d: 'dikirim pemilik' }
  }

  var RB_IN = 'M239 400 L239 385 C239 372 225 372 225 359 L225 345 C225 332 211 332 211 319 L211 251.85 '
  var FROM_W_OUTER = { k: 'car', p: 'M-10 239 L129 239 A81 81 0 0 0 271 239 L410 239', kf: [[8.24, 0], [15.8, 451]] }
  var BEFORE_RB_LEFT = function (what) {
    return [
      { t: 0, a: 'Lajur kanan', d: 'Penguji: "' + what + ' di roundabout". Belok kiri dan U-turn hanya dari lajur paling kiri.', l: 'front', s: '0', g: 'D', b: 0, hb: 0, v: 40 },
      { t: 0.8, a: 'Kaca tengah', d: 'Lirik kaca tengah, gerakkan kepala sedikit supaya kamera melihat.', l: 'center' },
      { t: 1.6, a: 'Spion kiri', d: 'Lihat lajur tengah di spion kiri.', l: 'mirL' },
      { t: 2.4, a: 'Menoleh bahu kiri', d: 'Putar kepala ke kiri sampai melewati bahu: titik buta tidak terlihat di kaca mana pun.', l: 'shL' },
      { t: 3.0, a: 'Sein kiri', d: 'Sein dinyalakan terakhir, setelah kaca dan bahu.', s: 'L' },
      { t: 3.6, a: 'Pindah satu lajur', d: 'Pindah halus tanpa melambat.', l: 'front', v: 45 },
      { t: 5.0, a: 'Sein mati', d: 'Sudah di lajur tengah.', s: '0' },
      { t: 5.8, a: 'Kaca tengah', d: 'Ulangi semua pemeriksaan untuk lajur kedua.', l: 'center' },
      { t: 6.4, a: 'Spion kiri', d: 'Lajur kiri kosong di spion?', l: 'mirL' },
      { t: 7.0, a: 'Menoleh bahu kiri', d: 'Titik buta kiri kosong.', l: 'shL' },
      { t: 7.6, a: 'Sein kiri', d: 'Satu lajur satu kali. Sein kiri ini dibiarkan menyala untuk roundabout.', s: 'L' },
      { t: 8.0, a: 'Pindah ke lajur kiri', d: 'Sekarang di lajur paling kiri.', l: 'front' },
      { t: 9.6, a: 'Papan 100 m: kurangi kecepatan', d: 'Papan biru 100 m sebelum roundabout. Rem halus.', b: 1, v: 20 },
      { t: 11.0, a: 'Lihat kiri: tiga lajur kosong', d: 'Untuk kiri dan U-turn, ketiga lajur dari kiri harus kosong. Ada mobil dari kiri: tunggu.', l: 'left', v: 0 },
      { t: 13.0, a: 'Masuk, sein kiri tetap', d: 'Masuk ke lajur dalam dan tetap di sana. Jangan pindah lajur di dalam roundabout.', l: 'front', b: 0, v: 20 }
    ]
  }

  var SCN = [
    {
      id: 'siap', t: 'Sebelum jalan', scene: 'road', feat: { bay: [250, 350] },
      p: 'M246 300 L246 290', kf: [[0, 0]], dur: 15, src: ['kt23', 'bilal', 'yda'],
      steps: [
        { t: 0, a: 'Sesuaikan kursi', d: 'Kamera mobil tes mulai merekam sejak pintu dibuka. Setel tinggi dan sandaran; lutut 4-5 jari dari dasbor.', l: 'front', s: '0', g: 'P', b: 0, hb: 1, v: 0 },
        { t: 2.5, a: 'Setel kaca tengah', d: 'Kaca tengah (spion dalam) menampilkan keempat sudut kaca belakang.', l: 'center' },
        { t: 5.0, a: 'Setel spion kiri', d: 'Sekitar 20% badan mobil, sisanya jalan di belakang.', l: 'mirL' },
        { t: 7.0, a: 'Setel spion kanan', d: 'Sama: sedikit badan mobil, selebihnya jalan.', l: 'mirR' },
        { t: 9.0, a: 'Pasang sabuk pengaman', d: 'Lupa sabuk atau kaca belum disetel termasuk kesalahan yang sering menggagalkan.', l: 'front' },
        { t: 11.0, a: 'Injak rem, nyalakan mesin', d: 'Kaki kanan di rem sebelum menyalakan mesin.', b: 1 },
        { t: 13.0, a: 'Tunggu perintah penguji', d: 'Gigi masih P dan rem tangan masih terpasang sampai akan berangkat.' }
      ]
    },
    {
      id: 'keluar', t: 'Keluar dari parkir', scene: 'road', feat: { bay: [240, 360] },
      others: [{ k: 'car', p: 'M244 268 L244 260', kf: [[0, 0]] }],
      p: 'M244 330 C244 300 216 300 216 270 L216 -20', kf: [[0, 0], [5.6, 0], [8.2, 75], [12, -1]], dur: 12, src: ['bilal', 'yda', 'leg'],
      steps: [
        { t: 0, a: 'Kaki di rem, gigi D', d: 'Injak rem, pindah ke D. Mobil bergerak tanpa kendali saat mulai jalan = gagal otomatis (Pasal 68).', l: 'front', s: '0', g: 'D', b: 1, hb: 1, v: 0 },
        { t: 1.2, a: 'Turunkan rem tangan', d: 'Kaki tetap menahan rem.', hb: 0 },
        { t: 2.2, a: 'Sein kiri', d: 'Anda akan keluar ke kiri, ke lajur jalan.', s: 'L' },
        { t: 3.0, a: 'Kaca tengah', d: 'Ada mobil datang dari belakang?', l: 'center' },
        { t: 3.8, a: 'Spion kiri', d: 'Lajur kanan jalan kosong?', l: 'mirL' },
        { t: 4.6, a: 'Menoleh bahu kiri', d: 'Putar kepala ke kiri-belakang untuk titik buta (shoulder check).', l: 'shL' },
        { t: 5.6, a: 'Lepas rem, keluar pelan', d: 'Setir setengah putaran ke kiri, gas perlahan. Jangan menyentuh mobil di depan.', l: 'front', b: 0, v: 10 },
        { t: 8.2, a: 'Luruskan, sein mati', d: 'Masuk ke lajur paling kanan: lajur latihan Anda.', s: '0', v: 30 },
        { t: 9.4, a: 'Kaca tengah', d: 'Sambil jalan, cek kaca setiap 5-8 detik dengan gerak kepala yang terlihat.', l: 'center' },
        { t: 10.4, a: 'Pindai jauh ke depan', d: 'Lihat papan rambu sejauh mungkin, bukan hanya jalan di depan kap.', l: 'front' }
      ]
    },
    {
      id: 'lajur', t: 'Pindah lajur', scene: 'road', feat: {},
      others: [{ k: 'car', p: 'M188 470 L188 -60', kf: [[0, 0], [10, 530]] }],
      p: 'M216 400 L216 250 C216 222 188 222 188 194 L188 -20', kf: [[0, 0], [8.2, 150], [9.8, 213], [13, -1]], dur: 13, src: ['mohib', 'bilal', 'yda', 'kt23'],
      steps: [
        { t: 0, a: 'Lajur kanan, 50 km/j', d: 'Penguji: "pindah ke lajur tengah".', l: 'front', s: '0', g: 'D', b: 0, hb: 0, v: 50 },
        { t: 0.8, a: 'Kaca tengah', d: 'Ada mobil di lajur tengah di belakang.', l: 'center' },
        { t: 1.6, a: 'Spion kiri', d: 'Mobil itu mendekat di lajur tengah.', l: 'mirL' },
        { t: 2.4, a: 'Menoleh bahu kiri', d: 'Mobil itu ada di titik buta. Jangan pindah.', l: 'shL' },
        { t: 3.4, a: 'Tunggu, jangan sejajar', d: 'Biarkan lewat dulu; jangan berjalan sejajar di sampingnya.', l: 'front' },
        { t: 4.8, a: 'Kaca tengah', d: 'Periksa lagi dari awal.', l: 'center' },
        { t: 5.4, a: 'Spion kiri', d: 'Lajur tengah kosong.', l: 'mirL' },
        { t: 6.0, a: 'Menoleh bahu kiri', d: 'Titik buta kosong.', l: 'shL' },
        { t: 6.6, a: 'Sein kiri', d: 'Sein setelah kaca dan bahu, 3-4 detik sebelum pindah.', s: 'L' },
        { t: 8.2, a: 'Pindah halus, sedikit tambah gas', d: 'Jangan melambat dan jangan memotong tajam.', l: 'front', v: 55 },
        { t: 9.8, a: 'Sein mati', d: 'Sudah di tengah lajur.', s: '0' },
        { t: 10.6, a: 'Kaca tengah', d: 'Kembali memindai setiap 5-8 detik.', l: 'center' }
      ]
    },
    {
      id: 'polisi', t: 'Polisi tidur dan zebra cross', scene: 'road', feat: { sign: 330, hump: 250, zebra: 170 },
      others: [{ k: 'ped', p: 'M252 170 L124 170', kf: [[6, 0], [11.2, 128]] }],
      p: 'M216 400 L216 -20', kf: [[0, 0], [3.6, 140], [5.2, 160], [7.6, 200], [12.6, 200], [16, -1]], dur: 16, src: ['bilal', 'tiktok', 'leg'],
      steps: [
        { t: 0, a: 'Lihat papan polisi tidur', d: 'Pindai papan rambu jauh di depan supaya tahu apa yang akan datang.', l: 'front', s: '0', g: 'D', b: 0, hb: 0, v: 40 },
        { t: 1.0, a: 'Rem halus', d: 'Kurangi kecepatan sebelum polisi tidur, bukan di atasnya.', b: 1, v: 20 },
        { t: 3.4, a: 'Sekitar 10 km/j di polisi tidur', d: 'Kebiasaan penguji menurut instruktur Abu Dhabi: paling cepat 10 km/j. Video Sharjah menyebut 20 atau 10 tergantung polisi tidurnya.', v: 10 },
        { t: 4.6, a: 'Pindai zebra: kanan', d: 'Ada zebra cross. Lihat sisi kanan...', l: 'right', b: 0 },
        { t: 5.4, a: 'Pindai zebra: kiri', d: '...dan sisi kiri.', l: 'left' },
        { t: 6.2, a: 'Ada penyeberang: rem', d: 'Pejalan kaki mulai menyeberang dari kanan. Berhenti sebelum garis zebra.', l: 'right', b: 1, v: 5 },
        { t: 7.6, a: 'Berhenti, nyalakan hazard', d: 'Lampu hazard (double sign) memberi tahu mobil di belakang. Kebiasaan penguji menurut instruktur, tidak tertulis di peraturan.', s: 'H', v: 0 },
        { t: 9.0, a: 'Tunggu sampai selesai', d: 'Tunggu sampai pejalan kaki benar-benar sampai di seberang.', l: 'front' },
        { t: 11.4, a: 'Pastikan sudah di seberang', d: 'Lihat kiri: sudah sampai trotoar.', l: 'left' },
        { t: 12.0, a: 'Hazard mati', d: 'Matikan hazard sebelum jalan lagi.', s: '0' },
        { t: 12.6, a: 'Jalan lagi pelan', d: 'Lepas rem, gas perlahan.', l: 'front', b: 0, v: 20 },
        { t: 14.2, a: 'Kaca tengah', d: 'Kembali memindai.', l: 'center' }
      ]
    },
    {
      id: 'salip', t: 'Menyalip truk lambat', scene: 'road', feat: {},
      others: [{ k: 'truck', p: 'M216 290 L216 -80', kf: [[0, 0], [37, 370]] }],
      p: 'M216 400 L216 330 C216 302 188 302 188 274 L188 120 C188 92 216 92 216 64 L216 -20', kf: [[0, 0], [4.0, 70], [5.8, 133], [10.4, 287], [12.0, 350], [14, -1]], dur: 14, src: ['bilal', 'mohib', 'heryat', 'leg'],
      steps: [
        { t: 0, a: 'Truk lambat di lajur kanan', d: 'Jaga jarak aman. Penguji tidak akan menyuruh menyalip; Anda yang memutuskan.', l: 'front', s: '0', g: 'D', b: 0, hb: 0, v: 40 },
        { t: 1.0, a: 'Kaca tengah', d: 'Periksa belakang.', l: 'center' },
        { t: 1.6, a: 'Spion kiri', d: 'Lajur tengah kosong?', l: 'mirL' },
        { t: 2.2, a: 'Menoleh bahu kiri', d: 'Titik buta kiri kosong.', l: 'shL' },
        { t: 2.8, a: 'Sein kiri', d: 'Sein terakhir, setelah kaca dan bahu.', s: 'L' },
        { t: 4.0, a: 'Pindah ke tengah, tambah gas', d: 'Pindah halus sambil sedikit menambah kecepatan.', l: 'front', v: 55 },
        { t: 5.8, a: 'Sein mati', d: 'Sudah di lajur tengah.', s: '0' },
        { t: 6.6, a: 'Lewati truk', d: 'Jangan berlama-lama sejajar dengan truk.', v: 60 },
        { t: 8.4, a: 'Tunggu truk tampak di kaca tengah', d: 'Kembali ke kanan hanya setelah truk terlihat utuh di kaca tengah.', l: 'center' },
        { t: 9.0, a: 'Spion kanan', d: 'Truk juga tampak di spion kanan, dengan jarak.', l: 'mirR' },
        { t: 9.6, a: 'Menoleh bahu kanan', d: 'Titik buta kanan kosong.', l: 'shR' },
        { t: 10.0, a: 'Sein kanan', d: 'Sein setelah semua pemeriksaan.', s: 'R' },
        { t: 10.4, a: 'Kembali ke lajur kanan', d: 'Tidak kembali ke lajur kanan setelah menyalip adalah kesalahan umum.', l: 'front' },
        { t: 12.0, a: 'Sein mati', d: 'Kembali di lajur latihan.', s: '0', v: 50 },
        { t: 12.8, a: 'Kaca tengah', d: 'Kembali memindai.', l: 'center' }
      ]
    },
    {
      id: 'rb-kanan', t: 'Roundabout: belok kanan', scene: 'rb', feat: { board: 350 },
      others: [{ k: 'car', p: 'M-10 225 L137.84 225 A67 67 0 0 0 262.16 225 L410 225', kf: [[4.0, 0], [11.6, 455]] }],
      p: 'M239 400 L239 271 A81 81 0 0 0 271 239 L420 239', kf: [[0, 0], [3, 50], [6.2, 100], [9.4, 100], [12.4, 183], [15, -1]], dur: 15, src: ['bilal', 'gnrb', 'yda'],
      steps: [
        { t: 0, a: 'Lajur kanan', d: 'Penguji: "belok kanan di roundabout". Belok kanan dari lajur paling kanan.', l: 'front', s: '0', g: 'D', b: 0, hb: 0, v: 40 },
        { t: 1.2, a: 'Kaca tengah', d: 'Periksa belakang sebelum memberi tanda.', l: 'center' },
        { t: 2.2, a: 'Papan 100 m: sein kanan', d: 'Nyalakan sein kanan di papan biru 100 m.', s: 'R' },
        { t: 3.0, a: 'Spion kanan', d: 'Periksa sisi kanan.', l: 'mirR' },
        { t: 4.0, a: 'Kurangi kecepatan', d: 'Rem halus mendekati garis beri jalan.', l: 'front', b: 1, v: 20 },
        { t: 6.2, a: 'Lihat kiri, beri jalan', d: 'Untuk belok kanan: dua lajur dari kiri (luar dan tengah) harus kosong, dan tidak ada kendaraan besar di lajur dalam.', l: 'left', v: 0 },
        { t: 8.6, a: 'Kiri sudah kosong', d: 'Mobil dari kiri sudah lewat.', l: 'left' },
        { t: 9.4, a: 'Masuk, sein kanan tetap', d: 'Masuk tanpa ragu; sein kanan tetap menyala sampai keluar.', l: 'front', b: 0, v: 20 },
        { t: 11.2, a: 'Spion kanan', d: 'Periksa kanan sebelum keluar.', l: 'mirR' },
        { t: 12.6, a: 'Keluar di lajur kanan, sein mati', d: 'Keluar ke lajur kanan jalan yang baru, lalu matikan sein.', l: 'front', s: '0', v: 30 },
        { t: 13.6, a: 'Kaca tengah', d: 'Kembali memindai.', l: 'center' }
      ]
    },
    {
      id: 'rb-lurus', t: 'Roundabout: lurus', scene: 'rb', feat: { board: 350 },
      others: [{ k: 'car', p: 'M-10 211 L148.15 211 A53 53 0 0 0 251.85 211 L410 211', kf: [[2.4, 0], [10.1, 460]] }],
      p: 'M239 400 L239 271 A81 81 0 0 0 239 129 L239 -20', kf: [[0, 0], [3, 50], [6, 100], [7.6, 100], [10, 225], [12, 310], [14.5, -1]], dur: 14.5, src: ['riaz', 'bilal', 'gnrb'],
      warn: 'Sein saat masuk untuk lurus: instruktur Abu Dhabi (Jan 2024) menyebut aturan tes baru, yaitu sein kiri dari papan biru lalu sein kanan sebelum keluar. Video instruktur tahun 2022 masih mengajarkan tanpa sein saat masuk. Ini tidak tertulis di peraturan; tanyakan ke instruktur Anda aturan yang dipakai saat tes.',
      steps: [
        { t: 0, a: 'Lajur kanan', d: 'Penguji: "lurus di roundabout". Lurus boleh dari ketiga lajur; contoh ini dari lajur kanan.', l: 'front', s: '0', g: 'D', b: 0, hb: 0, v: 40 },
        { t: 1.0, a: 'Kaca tengah', d: 'Periksa belakang.', l: 'center' },
        { t: 2.2, a: 'Papan 100 m: sein kiri', d: 'Aturan tes terbaru menurut instruktur: lurus memakai sein kiri dari papan biru (lihat catatan).', s: 'L' },
        { t: 3.0, a: 'Spion kiri', d: 'Periksa sisi kiri.', l: 'mirL' },
        { t: 4.0, a: 'Kurangi kecepatan', d: 'Rem halus mendekati garis beri jalan.', l: 'front', b: 1, v: 20 },
        { t: 6.0, a: 'Lihat kiri: tiga lajur kosong', d: 'Untuk lurus, kiri, dan U-turn: ketiga lajur dari kiri harus kosong.', l: 'left', v: 0 },
        { t: 7.6, a: 'Masuk, tetap di lajur yang sama', d: 'Masuk di lajur luar dan tetap di situ. Sein kiri masih menyala.', l: 'front', b: 0, v: 20 },
        { t: 9.0, a: 'Lewati pintu keluar kanan', d: 'Pintu keluar pertama bukan milik Anda.' },
        { t: 10.2, a: 'Ganti ke sein kanan', d: 'Setelah melewati pintu keluar sebelum pintu keluar Anda, sein kanan.', s: 'R' },
        { t: 10.8, a: 'Spion kanan', d: 'Periksa kanan.', l: 'mirR' },
        { t: 11.4, a: 'Menoleh bahu kanan', d: 'Titik buta kanan kosong sebelum keluar.', l: 'shR' },
        { t: 12.4, a: 'Keluar di lajur yang sama, sein mati', d: 'Masuk dari lajur kanan, keluar ke lajur kanan.', l: 'front', s: '0', v: 30 },
        { t: 13.4, a: 'Kaca tengah', d: 'Kembali memindai.', l: 'center' }
      ]
    },
    {
      id: 'rb-kiri', t: 'Roundabout: belok kiri', scene: 'rb', feat: { board: 300 },
      others: [FROM_W_OUTER],
      p: RB_IN + 'A53 53 0 1 0 148.15 189 L70 189 C57 189 57 175 44 175 L40 175 C27 175 27 161 14 161 L-20 161',
      kf: [[0, 0], [3.6, 15], [5.0, 45], [8.0, 59], [9.4, 89], [11, 107], [13, 107], [17.5, 322], [19.6, 419], [22.8, 462], [24, 492], [27, 496], [28.2, 526], [30, -1]], dur: 30,
      src: ['bilal', 'mohib', 'gnrb', 'tiktok'],
      steps: BEFORE_RB_LEFT('belok kiri').concat([
        { t: 15.0, a: 'Tetap di lajur dalam', d: 'Lewati pintu keluar kanan dan lurus; sein kiri tetap.' },
        { t: 17.6, a: 'Lewat pintu keluar utara: sein kanan', d: 'Setelah melewati pintu keluar sebelum pintu keluar Anda, ganti ke sein kanan.', s: 'R' },
        { t: 18.2, a: 'Spion kanan', d: 'Periksa kanan.', l: 'mirR' },
        { t: 18.8, a: 'Menoleh bahu kanan', d: 'Titik buta kanan kosong.', l: 'shR' },
        { t: 20.0, a: 'Keluar di lajur kiri, sein mati', d: 'Keluar di lajur yang sama (kiri). Luruskan setir dulu.', l: 'front', s: '0', v: 30 },
        { t: 20.8, a: 'Kaca tengah', d: 'Sekarang kembali ke lajur latihan, satu lajur satu kali.', l: 'center' },
        { t: 21.4, a: 'Spion kanan', d: 'Lajur tengah kosong?', l: 'mirR' },
        { t: 22.0, a: 'Menoleh bahu kanan', d: 'Titik buta kanan kosong.', l: 'shR' },
        { t: 22.4, a: 'Sein kanan', d: 'Sein terakhir.', s: 'R' },
        { t: 22.8, a: 'Pindah satu lajur ke kanan', d: 'Pindah halus.', l: 'front' },
        { t: 24.2, a: 'Sein mati', d: 'Di lajur tengah.', s: '0' },
        { t: 24.8, a: 'Kaca tengah', d: 'Ulangi untuk lajur berikutnya.', l: 'center' },
        { t: 25.4, a: 'Spion kanan', d: 'Lajur kanan kosong?', l: 'mirR' },
        { t: 26.0, a: 'Menoleh bahu kanan', d: 'Titik buta kanan kosong.', l: 'shR' },
        { t: 26.6, a: 'Sein kanan', d: 'Sein terakhir.', s: 'R' },
        { t: 27.0, a: 'Pindah ke lajur kanan', d: 'Pindah halus.', l: 'front' },
        { t: 28.4, a: 'Sein mati, lajur latihan', d: 'Kembali di lajur paling kanan, tunggu perintah berikutnya.', s: '0' }
      ])
    },
    {
      id: 'rb-uturn', t: 'Roundabout: U-turn', scene: 'rb', feat: { board: 300 },
      others: [FROM_W_OUTER],
      p: RB_IN + 'A53 53 0 1 0 189 251.85 L189 310 C189 323 175 323 175 336 L175 342 C175 355 161 355 161 368 L161 420',
      kf: [[0, 0], [3.6, 15], [5.0, 45], [8.0, 59], [9.4, 89], [11, 107], [13, 107], [18.4, 404], [20.2, 502], [22.6, 525], [23.8, 555], [26.6, 561], [27.8, 591], [29.5, -1]], dur: 29.5,
      src: ['bilal', 'mohib', 'gnrb', 'tiktok'],
      steps: BEFORE_RB_LEFT('U-turn').concat([
        { t: 15.0, a: 'Tetap di lajur dalam', d: 'Lewati pintu keluar kanan, lurus, dan kiri; sein kiri tetap.' },
        { t: 18.6, a: 'Lewat pintu keluar barat: sein kanan', d: 'Setelah melewati pintu keluar terakhir sebelum putar balik, ganti ke sein kanan.', s: 'R' },
        { t: 19.2, a: 'Spion kanan', d: 'Periksa kanan.', l: 'mirR' },
        { t: 19.8, a: 'Menoleh bahu kanan', d: 'Titik buta kanan kosong.', l: 'shR' },
        { t: 20.6, a: 'Keluar di lajur kiri, sein mati', d: 'Keluar di lajur yang sama (kiri), luruskan setir.', l: 'front', s: '0', v: 30 },
        { t: 21.2, a: 'Kaca tengah', d: 'Kembali ke lajur latihan, satu lajur satu kali.', l: 'center' },
        { t: 21.7, a: 'Spion kanan', d: 'Lajur tengah kosong?', l: 'mirR' },
        { t: 22.1, a: 'Menoleh bahu kanan', d: 'Titik buta kanan kosong.', l: 'shR' },
        { t: 22.4, a: 'Sein kanan', d: 'Sein terakhir.', s: 'R' },
        { t: 22.6, a: 'Pindah satu lajur ke kanan', d: 'Pindah halus.', l: 'front' },
        { t: 24.0, a: 'Sein mati', d: 'Di lajur tengah.', s: '0' },
        { t: 24.6, a: 'Kaca tengah', d: 'Ulangi untuk lajur berikutnya.', l: 'center' },
        { t: 25.2, a: 'Spion kanan', d: 'Lajur kanan kosong?', l: 'mirR' },
        { t: 25.8, a: 'Menoleh bahu kanan', d: 'Titik buta kanan kosong.', l: 'shR' },
        { t: 26.4, a: 'Sein kanan', d: 'Sein terakhir.', s: 'R' },
        { t: 26.6, a: 'Pindah ke lajur kanan', d: 'Pindah halus.', l: 'front' },
        { t: 28.0, a: 'Sein mati, lajur latihan', d: 'Kembali di lajur paling kanan.', s: '0' },
        { t: 28.6, a: 'Kaca tengah', d: 'Kembali memindai.', l: 'center' }
      ])
    },
    {
      id: 'filter', t: 'Filter kanan', scene: 'rbf', feat: { board: 360 },
      others: [{ k: 'car', p: 'M200 281 A81 81 0 0 0 271 239 L420 239', kf: [[7.0, 0], [10.9, 236]] }],
      p: 'M239 400 L239 370 C239 357 253 357 253 344 L253 300 C253 272 266 253 300 253 L330 253 C343 253 343 239 356 239 L420 239',
      kf: [[0, 0], [3, 30], [4.2, 60], [6.6, 160], [8.2, 200], [10.8, 200], [12.4, 255], [14.5, -1]], dur: 14.5, src: ['tiktok', 'gnrb', 'yda'],
      steps: [
        { t: 0, a: 'Lajur kanan', d: 'Penguji: "ambil filter kanan". Filter adalah lajur belok kanan yang memotong sebelum roundabout.', l: 'front', s: '0', g: 'D', b: 0, hb: 0, v: 40 },
        { t: 0.8, a: 'Kaca tengah', d: 'Periksa belakang.', l: 'center' },
        { t: 1.4, a: 'Spion kanan', d: 'Periksa sisi kanan.', l: 'mirR' },
        { t: 2.0, a: 'Menoleh bahu kanan', d: 'Titik buta kanan kosong.', l: 'shR' },
        { t: 2.6, a: 'Sein kanan dulu', d: 'Sein kanan dulu, baru masuk filter (video tes di Sharjah; aturannya sama).', s: 'R' },
        { t: 3.0, a: 'Masuk filter', d: 'Pindah halus ke lajur filter.', l: 'front' },
        { t: 4.4, a: 'Sein mati', d: 'Sudah di filter.', s: '0' },
        { t: 5.0, a: 'Kurangi kecepatan di tikungan', d: 'Rem halus sebelum tikungan.', b: 1, v: 20 },
        { t: 8.2, a: 'Beri jalan: lihat kiri', d: 'Di ujung filter ada rambu beri jalan. Lalu lintas yang keluar dari roundabout, di kiri Anda, didahulukan.', l: 'left', v: 0 },
        { t: 9.4, a: 'Kaca tengah', d: 'Mobil dari kiri sudah lewat. Siap bergabung.', l: 'center' },
        { t: 10.0, a: 'Spion kiri', d: 'Lajur tujuan kosong?', l: 'mirL' },
        { t: 10.3, a: 'Menoleh bahu kiri', d: 'Titik buta kiri kosong.', l: 'shL' },
        { t: 10.6, a: 'Sein kiri', d: 'Sein terakhir.', s: 'L' },
        { t: 10.8, a: 'Bergabung', d: 'Lepas rem dan bergabung ke lajur kanan jalan.', l: 'front', b: 0, v: 30 },
        { t: 12.6, a: 'Sein mati', d: 'Sudah bergabung.', s: '0' },
        { t: 13.4, a: 'Kaca tengah', d: 'Kembali memindai.', l: 'center' }
      ]
    },
    {
      id: 'berhenti', t: 'Berhenti saat diminta', scene: 'road', feat: {}, curb: true,
      p: 'M216 400 L216 250 C216 226 220 218 220 194 L220 170', kf: [[0, 0], [2.6, 100], [5.8, -1]], dur: 8.5, src: ['riaz', 'bilal', 'leg'],
      steps: [
        { t: 0, a: 'Perintah: berhenti di sini', d: 'Penguji: "berhenti di sini".', l: 'front', s: '0', g: 'D', b: 0, hb: 0, v: 40 },
        { t: 0.8, a: 'Kaca tengah', d: 'Periksa belakang sebelum melambat.', l: 'center' },
        { t: 1.4, a: 'Spion kanan', d: 'Sisi kanan kosong?', l: 'mirR' },
        { t: 2.0, a: 'Sein kanan', d: 'Instruktur Abu Dhabi (2024): sein kanan dulu saat menepi.', s: 'R' },
        { t: 2.6, a: 'Rem halus, menepi', d: 'Pelan-pelan ke tepi kanan sambil memantau kaca tengah.', l: 'front', b: 1, v: 20 },
        { t: 4.6, a: 'Ganti ke hazard', d: 'Setelah menepi, nyalakan lampu hazard (double sign).', s: 'H' },
        { t: 5.8, a: 'Berhenti dekat tepi', d: 'Jangan menyentuh trotoar: menyentuh batas = gagal otomatis (Pasal 68).', v: 0 },
        { t: 6.6, a: 'Gigi P', d: 'Pindah ke P.', g: 'P' },
        { t: 7.2, a: 'Rem tangan', d: 'Pasang rem tangan.', hb: 1 }
      ]
    },
    {
      id: 'parkir', t: 'Parkir di pinggir', scene: 'road', feat: { bay: [110, 330] }, curb: true,
      others: [{ k: 'car', p: 'M244 300 L244 290', kf: [[0, 0]] }],
      p: 'M216 400 L216 270 C216 236 246 236 246 204 L246 150', kf: [[0, 0], [3.0, 110], [7.4, 196], [9.4, -1]], dur: 12, src: ['bilal', 'di', 'leg'],
      steps: [
        { t: 0, a: 'Perintah: parkir', d: 'Penguji: "parkir di depan". Setiap tes memuat minimal satu parkir.', l: 'front', s: '0', g: 'D', b: 0, hb: 0, v: 30 },
        { t: 0.8, a: 'Kaca tengah', d: 'Periksa belakang.', l: 'center' },
        { t: 1.4, a: 'Spion kanan', d: 'Sisi kanan kosong?', l: 'mirR' },
        { t: 2.0, a: 'Sein kanan', d: 'Beri tanda akan parkir di kanan.', s: 'R' },
        { t: 2.6, a: 'Pelan', d: 'Kecepatan jalan kaki.', b: 1, v: 10 },
        { t: 3.0, a: 'Setir seperempat ke kanan', d: 'Lepas rem sedikit, arahkan masuk.', l: 'front', b: 0 },
        { t: 5.2, a: 'Setir seperempat kembali', d: 'Kembalikan setir supaya mobil sejajar.' },
        { t: 7.4, a: 'Luruskan setir', d: 'Mobil sejajar dengan tepi.' },
        { t: 9.4, a: 'Berhenti: paling jauh 2 kaki dari tepi', d: 'Sekitar 60 cm dari tepi. Tidak bisa parkir di tempat yang diminta = gagal otomatis (Pasal 68).', b: 1, v: 0 },
        { t: 10.0, a: 'Gigi P', d: 'Pindah ke P.', g: 'P' },
        { t: 10.6, a: 'Rem tangan', d: 'Pasang rem tangan.', hb: 1 },
        { t: 11.2, a: 'Sein mati', d: 'Selesai.', s: '0' }
      ]
    }
  ]

  root.UAERoad = {
    asOf: AS,
    src: SRC,
    scenarios: SCN,
    mix: { id: 'campuran', t: 'Rute campuran', parts: ['siap', 'keluar', 'polisi', 'rb-uturn', 'rb-kanan', 'salip', 'berhenti'] },
    look: { front: 'Depan', center: 'Kaca tengah', mirL: 'Spion kiri', mirR: 'Spion kanan', shL: 'Bahu kiri (titik buta)', shR: 'Bahu kanan (titik buta)', left: 'Ke kiri', right: 'Ke kanan' },
    sig: { '0': 'Mati', L: 'Kiri', R: 'Kanan', H: 'Hazard' },
    // quiz distractors: mistakes instructors name (heryat, mohib, bilal)
    wrong: [
      'Sein dulu, baru lihat kaca',
      'Pindah lajur tanpa menoleh bahu',
      'Sein sambil mengerem',
      'Masuk saat ada mobil dari kiri',
      'Pindah lajur di dalam roundabout',
      'Tetap di lajur kiri setelah keluar',
      'Berhenti di atas garis',
      'Pindah lajur sambil melambat',
      'Pindah lajur di depan persimpangan',
      'Langsung jalan tanpa cek kaca'
    ],
    terms: [
      { t: 'Kaca tengah', d: 'Spion dalam di atas kaca depan; melihat belakang lewat kaca belakang. Ini bukan shoulder check.' },
      { t: 'Spion kiri dan kanan', d: 'Kaca di pintu. Keduanya punya titik buta di samping-belakang mobil.' },
      { t: 'Shoulder check (menoleh bahu)', d: 'Memutar kepala ke arah bahu kiri atau kanan untuk melihat titik buta. Kamera depan mobil tes membaca gerak kepala dan mata, jadi gerakannya harus terlihat.' },
      { t: 'Double sign', d: 'Lampu hazard: tombol segitiga merah di dasbor, kedua sein berkedip bersama.' },
      { t: 'Lajur latihan', d: 'Lajur paling kanan. Setelah setiap manuver, kembali ke lajur ini.' },
      { t: 'Papan 100 m', d: 'Papan biru sebelum roundabout. Sein dimulai di sini.' },
      { t: 'Filter', d: 'Lajur belok kanan khusus yang memotong sebelum roundabout, diakhiri rambu beri jalan.' }
    ],
    rules: {
      src: 'leg',
      pass: 'Nilai minimal 75% dari total nilai. Walau di atas 75%, tetap gagal bila membahayakan diri atau orang lain, atau bila penguji harus menegur atau memegang kemudi untuk mencegah bahaya.',
      danger: [
        'Badan atau roda mobil menyentuh batas atau pembatas',
        'Mobil bergerak tanpa kendali saat mulai jalan',
        'Salah memindahkan gigi',
        'Tidak bisa berhenti atau parkir di tempat yang diminta',
        'Melanggar lampu lalu lintas atau rambu'
      ],
      criteria: [
        'Menyalakan mesin',
        'Maju dan mundur dalam keadaan biasa, darurat, dan di tanjakan',
        'Memakai gigi saat mulai jalan dan selama berkendara',
        'Berhenti biasa, berhenti mendadak, dan berhenti di tanjakan',
        'Parkir di tepi jalan, di antara mobil lain, di tanjakan, dan di antara marka',
        'Pindah lajur, belok kanan dan kiri',
        'Memberi tanda pada waktu yang tepat saat berpindah posisi',
        'Mematuhi lampu, rambu, marka, isyarat pengemudi lain, dan perintah penguji',
        'Melewati persimpangan, bundaran, dan roundabout',
        'Memutar balik di ruas jalan yang sempit',
        'Menyalip dan berpapasan dengan kendaraan dari arah berlawanan',
        'Meninggalkan dan memarkir mobil di tanjakan',
        'Memakai rem tangan',
        'Memakai spion samping dan kaca tengah',
        'Menjaga jarak aman dengan kendaraan di depan'
      ]
    },
    mistakes: {
      src: ['heryat', 'mohib', 'bilal', 'yda'],
      list: [
        'Sein terlambat, atau dinyalakan sambil mengerem',
        'Menoleh hanya dengan mata atau kepala setengah, tidak sampai bahu',
        'Pindah lajur sambil melambat, atau memotong terlalu tajam',
        'Pindah dua lajur sekaligus tanpa pemeriksaan ulang',
        'Tidak kembali ke lajur kanan setelah menyalip atau keluar roundabout',
        'Pindah lajur di garis utuh, dekat polisi tidur, atau di depan persimpangan, pintu parkir, halte, dan zebra cross',
        'Berhenti dua kali atau maju lagi, atau berhenti di atas garis',
        'Terlalu pelan di jalan kosong, atau terlalu cepat saat ramai',
        'Terlalu dekat garis lajur',
        'Hanya sekali melihat kaca sepanjang tes: cek setiap 5-8 detik'
      ]
    },
    facts: [
      { t: 'Di Abu Dhabi, tes jalan dinilai mobil tes pintar: 9 kamera dan sensor. Kamera depan memantau arah mata dan gerak kepala saat pindah lajur dan masuk roundabout, lalu hasilnya diverifikasi penguji.', src: ['kt23'] },
      { t: 'Tes berlangsung sekitar 15-20 menit di jalan umum dengan rute penguji, dan selalu ada minimal satu parkir. Seorang pemohon Golden Chance di EDC (2025) menulis tesnya hanya 5-6 menit.', src: ['di', 'kiran'] },
      { t: 'Pemohon yang sama menulis bahwa Golden Chance di EDC mewajibkan minimal 6 kelas praktik sebelum tes jalan (AED 60-75 per kelas). Ini pengalaman satu orang, bukan aturan tertulis; tanyakan ke sekolah Anda.', src: ['kiran'] }
    ]
  }
})(window)
