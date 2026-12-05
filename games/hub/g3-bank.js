/**
 * G3Bank — more pictured words for Huruf Hutan (G3, PRD-63 63B B4). Appends [word, emoji, count, hint] rows to
 * ANIMAL_LETTERS (game.js), each from a WORDBANK word whose sprite is unique to it (no apel/rambutan style twins).
 * The emoji is only the lookup key: EmojiMap turns it into a sprite file, it is never shown as text.
 * Legacy rows whose emoji has no sprite, or shares one with another word, are dropped, but only when another row keeps
 * their first letter.
 * Loads after game.js (hub part); safe to load twice.
 */
(function () {
  'use strict'
  var W = window
  if (W.G3Bank || typeof ANIMAL_LETTERS === 'undefined') return
  var ROWS = [
    ['KUCING','🐱',1,'Hewan peliharaan berkumis yang mengeong dan suka mengejar tikus'],
    ['ANJING','🐶',2,'Hewan peliharaan setia yang menggonggong dan menjaga rumah'],
    ['SAPI','🐮',3,'Hewan ternak besar yang menghasilkan susu segar untuk kita minum'],
    ['BERUANG','🐻',4,'Hewan besar berbulu tebal yang suka madu dan tidur panjang di musim dingin'],
    ['KATAK','🐸',5,'Hewan hijau yang melompat jauh dan berkuak di tepi kolam saat hujan'],
    ['KUPU','🦋',6,'Serangga bersayap indah yang dulunya ulat'],
    ['LEBAH','🐝',7,'Serangga bersayap yang menyengat dan membuat madu manis di sarangnya'],
    ['KANGURU','🦘',8,'Hewan Australia berkantung di perut yang bergerak dengan melompat jauh'],
    ['PAUS','🐋',1,'Mamalia laut paling besar yang menyemburkan air dari lubang di kepalanya'],
    ['HIU','🦈',2,'Ikan laut buas bersirip tajam di punggung dengan gigi runcing'],
    ['SIPUT','🐌',3,'Hewan lambat bercangkang spiral yang meninggalkan jejak berlendir'],
    ['RUBAH','🦊',4,'Hewan hutan berbulu jingga dengan ekor lebat dan terkenal cerdik'],
    ['SERIGALA','🐺',5,'Hewan buas mirip anjing besar yang melolong ke arah bulan'],
    ['BABI','🐷',6,'Hewan ternak berhidung pipih yang suka berkubang di lumpur'],
    ['KERANG','🐚',7,'Hewan laut bercangkang dua keping yang kadang menyimpan mutiara'],
    ['PISANG','🍌',8,'Buah berkulit kuning yang kita kupas dan disukai monyet'],
    ['MANGGA','🥭',1,'Buah manis berdaging kuning yang tumbuh di pohon besar'],
    ['SEMANGKA','🍉',2,'Buah besar berkulit hijau dengan daging merah segar berbiji hitam'],
    ['NANAS','🍍',3,'Buah berkulit duri dan bermahkota daun, rasanya manis asam'],
    ['STROBERI','🍓',4,'Buah kecil merah berbiji di permukaan, rasanya manis asam'],
    ['CERI','🍒',5,'Buah mungil bulat merah tua bertangkai panjang yang menghiasi kue'],
    ['KELAPA','🥥',6,'Buah besar berkulit sabut yang berisi air segar di dalamnya'],
    ['ALPUKAT','🥑',7,'Buah hijau berdaging lembut yang sering dibuat jus'],
    ['TOMAT','🍅',8,'Buah bulat merah berair yang ada di salad dan saus'],
    ['ROTI','🍞',1,'Makanan empuk dari tepung yang dipanggang, enak diolesi selai'],
    ['TELUR','🥚',2,'Benda bulat bercangkang yang dihasilkan ayam, enak digoreng'],
    ['KEJU','🧀',3,'Makanan kuning dari susu yang gurih dan sering berlubang-lubang'],
    ['KUE','🍰',4,'Makanan manis yang dipanggang, biasanya ada lilin saat ulang tahun'],
    ['COKLAT','🍫',5,'Camilan manis dari biji kakao yang meleleh di mulut'],
    ['BISKUIT','🍪',6,'Kue kering renyah yang enak dicelup ke dalam susu'],
    ['DONAT','🍩',7,'Kue bulat bolong di tengah yang ditaburi gula'],
    ['PIZZA','🍕',8,'Makanan bundar bertabur keju dan tomat yang dipotong segitiga'],
    ['BURGER','🍔',1,'Roti bulat berisi daging dan sayur yang dimakan dengan tangan'],
    ['KENTANG','🥔',2,'Umbi kuning pucat yang digoreng menjadi keripik'],
    ['WORTEL','🥕',3,'Sayur akar berwarna jingga yang disukai kelinci'],
    ['BAYAM','🥬',4,'Sayur hijau berdaun lembut yang membuat tubuh kuat'],
    ['JAGUNG','🌽',5,'Tanaman bertongkol berbiji kuning yang bisa direbus atau dibakar'],
    ['CABAI','🌶',6,'Buah kecil berwarna merah yang rasanya sangat pedas'],
    ['BAWANG','🧅',7,'Umbi berlapis yang membuat mata berair saat diiris'],
    ['TERONG','🍆',8,'Sayuran lonjong berkulit ungu mengilap'],
    ['TIMUN','🥒',1,'Sayuran hijau panjang berair yang renyah, sering jadi lalapan'],
    ['BROKOLI','🥦',2,'Sayuran hijau mirip pohon kecil dengan kuntum bergerombol'],
    ['MATA','👁',3,'Bagian wajah yang dipakai untuk melihat dan berkedip'],
    ['HIDUNG','👃',4,'Bagian wajah di antara pipi untuk mencium bau'],
    ['TELINGA','👂',5,'Bagian kepala di kiri dan kanan yang dipakai untuk mendengar'],
    ['TANGAN','✋',6,'Anggota tubuh berjari lima untuk memegang dan melambai'],
    ['GIGI','🦷',7,'Bagian di mulut yang putih dan keras untuk mengunyah makanan'],
    ['JARI','👆',8,'Lima bagian kecil di ujung telapak untuk menunjuk dan menghitung'],
    ['LAMPU','💡',1,'Benda penerang berbentuk bohlam yang menyala saat gelap'],
    ['JAM','⏰',2,'Benda berjarum yang menunjukkan waktu dan bisa berbunyi membangunkan kita'],
    ['SENDOK','🥄',3,'Alat makan bercekung untuk menyuap nasi dan sup'],
    ['PAYUNG','☂',4,'Alat pelindung yang dibuka saat hujan atau panas terik'],
    ['TAS','👜',5,'Wadah berpegangan untuk membawa barang saat bepergian'],
    ['KOTAK','📦',6,'Benda bersisi empat tempat menyimpan barang atau paket kiriman'],
    ['BOLA','⚽',7,'Benda bundar yang ditendang atau dilempar saat bermain'],
    ['GITAR','🎸',8,'Alat musik berdawai yang dipetik sambil bernyanyi'],
    ['KAMERA','📷',1,'Alat untuk memotret kenangan menjadi gambar'],
    ['RUMAH','🏠',2,'Bangunan beratap tempat keluarga tinggal dan tidur'],
    ['SEPATU','👟',3,'Alas kaki berikat yang dipakai untuk berjalan di luar'],
    ['TOPI','🧢',4,'Penutup kepala yang melindungi dari terik matahari'],
    ['GUNUNG','⛰',5,'Daratan sangat tinggi yang puncaknya bisa berapi atau bersalju'],
    ['PANTAI','🏖',6,'Tepi laut berpasir tempat bermain ombak'],
    ['MOBIL','🚗',7,'Kendaraan roda empat yang melaju di jalan raya'],
    ['MOTOR','🏍',8,'Kendaraan beroda dua yang bermesin dan berbunyi brum'],
    ['SEPEDA','🚲',1,'Kendaraan roda dua yang digenjot dengan kaki'],
    ['BUS','🚌',2,'Kendaraan besar yang mengangkut banyak penumpang'],
    ['KERETA','🚂',3,'Kendaraan panjang yang berjalan di atas rel besi'],
    ['PESAWAT','✈',4,'Kendaraan bersayap yang terbang membawa penumpang antar kota'],
    ['KAPAL','🚢',5,'Kendaraan besar yang berlayar membawa muatan di laut'],
    ['PERAHU','⛵',6,'Kendaraan air kecil berlayar yang didorong angin'],
    ['TRUK','🚚',7,'Kendaraan besar berbak untuk mengangkut barang berat'],
    ['TAKSI','🚕',8,'Mobil sewaan berwarna kuning yang mengantar penumpang'],
    ['AMBULANS','🚑',1,'Kendaraan bersirene yang mengantar orang sakit ke rumah sakit'],
    ['TRAKTOR','🚜',2,'Kendaraan sawah beroda besar yang membajak tanah'],
    ['BECAK','🛺',3,'Kendaraan roda tiga yang dikayuh dengan penumpang duduk di depan'],
    ['ROKET','🚀',4,'Kendaraan lonjong yang melesat ke luar angkasa'],
    ['HELIKOPTER','🚁',5,'Kendaraan terbang dengan baling-baling berputar di atas'],
    ['GUNTING','✂',6,'Alat dua bilah tajam untuk memotong kertas'],
    ['SEKOLAH','🏫',7,'Tempat anak belajar bersama guru dan teman'],
    ['PETA','🗺',8,'Gambar datar untuk mencari arah dan melihat letak kota'],
    ['KALENDER','📅',1,'Lembar berisi tanggal dan hari dalam setahun'],
    ['KACAMATA','👓',2,'Alat berbingkai dan berlensa yang dipakai agar jelas melihat']
  ]
  var have = {}
  ANIMAL_LETTERS.forEach(function (x) { have[x.word] = 1 })
  var added = 0
  ROWS.forEach(function (r) {
    if (have[r[0]]) return
    have[r[0]] = 1; added++
    ANIMAL_LETTERS.push({ animal: r[1], word: r[0], letter: r[0].charAt(0), num: r[2], hint: r[3] })
  })
  var EM = W.EmojiMap, dropped = 0
  if (EM && EM.has) {
    for (var i = ANIMAL_LETTERS.length - 1; i >= 0; i--) {
      var it = ANIMAL_LETTERS[i]
      if (EM.has(it.animal)) continue
      var kept = ANIMAL_LETTERS.some(function (o) { return o !== it && o.letter === it.letter && EM.has(o.animal) })
      if (kept) { ANIMAL_LETTERS.splice(i, 1); dropped++ }
    }
  }
  if (EM && EM.get) {   // two words on one sprite is ambiguous (lumba/walrus): drop the one whose letter still has another row
    var twin = function (it) { return ANIMAL_LETTERS.filter(function (o) { return o !== it && EM.get(o.animal) && EM.get(o.animal) === EM.get(it.animal) }).length }
    for (var j = 0; j < ANIMAL_LETTERS.length; j++) {
      var t = ANIMAL_LETTERS[j]
      if (!twin(t)) continue
      if (ANIMAL_LETTERS.some(function (o) { return o !== t && o.letter === t.letter })) { ANIMAL_LETTERS.splice(j, 1); dropped++; j-- }
    }
  }
  W.G3Bank = { added: added, dropped: dropped }
})()
