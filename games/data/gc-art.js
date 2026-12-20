/* ============================================================================
 * gc-art.js — window.GCArt. PRD-100: the pictures of the 13 new tactic cards of Duel Kartu.
 * One source for each card's picture (64x64 SVG, hand-drawn here, no sprite sheet, no download), its colour, its ribbon word
 * and the light of its effect. gym-card.js merges these into its own SUP_SVG / SUP_COLOR / SUP_RIB maps and into
 * GCTableFX.KIND when it loads; nothing else reads this file.
 * Drawing rules: viewBox 0 0 64 64, flat fills with a dark outline of 2.5-3, at least 6 shapes, no <text>, no <image>, no emoji,
 * every colour outside the violet / navy band (hue 235-300). No build step, ES5.
 * ==========================================================================*/
(function () {
  'use strict'
  var W = (typeof window !== 'undefined' ? window : globalThis)
  var S = function () { return Array.prototype.join.call(arguments, '') }

  var svg = {
    // Dinding Pantul: a seven-facet crystal shield, an arrow hits it from the left and leaves the other way with three sparks
    pantul: S(
      '<rect x="16" y="53" width="11" height="8" rx="2" fill="#8C8466" stroke="#3E3A2A" stroke-width="2.5"/>',
      '<rect x="37" y="53" width="11" height="8" rx="2" fill="#8C8466" stroke="#3E3A2A" stroke-width="2.5"/>',
      '<path d="M32 4 54 16.500v25L32 54 10 41.500v-25z" fill="#1F8A9A" stroke="#0E4A55" stroke-width="3" stroke-linejoin="round"/>',
      '<path d="M32 4 54 16.500 41 24 32 19z" fill="#4FB6C4"/><path d="M54 16.500v25L41 34V24z" fill="#1F8A9A"/>',
      '<path d="M54 41.500 32 54 32 39 41 34z" fill="#4FB6C4"/><path d="M32 54 10 41.500 23 34 32 39z" fill="#1F8A9A"/>',
      '<path d="M10 41.500v-25L23 24v10z" fill="#4FB6C4"/><path d="M10 16.500 32 4v15L23 24z" fill="#1F8A9A"/>',
      '<path d="M32 19 41 24v10l-9 5-9-5V24z" fill="#7FD3DE" stroke="#0E4A55" stroke-width="2" stroke-linejoin="round"/>',
      '<path d="M27 7 33 6 22 21 18 19z" fill="#fff" opacity=".75"/>',
      '<path d="M1 36 17 32" stroke="#E8801C" stroke-width="3.500" stroke-linecap="round"/><path d="M13 26 22 31 14 38z" fill="#E8801C" stroke="#7A3A0A" stroke-width="2" stroke-linejoin="round"/>',
      '<path d="M23 31 8 14" stroke="#E8801C" stroke-width="3" stroke-linecap="round" stroke-dasharray="1 5"/><path d="M5 8 14 10 9 18z" fill="#E8801C" stroke="#7A3A0A" stroke-width="2" stroke-linejoin="round"/>',
      '<circle cx="26" cy="22" r="1.800" fill="#fff"/><circle cx="19" cy="28" r="1.500" fill="#fff"/><circle cx="29" cy="30" r="1.500" fill="#fff"/>'),

    // Sikap Bertahan: a round studded shield, two gold brackets press from the sides, a red arrow broken in two above
    bertahan: S(
      '<path d="M7 18C3 28 3 44 7 54" stroke="#6A4A08" stroke-width="8" fill="none" stroke-linecap="round"/>',
      '<path d="M57 18C61 28 61 44 57 54" stroke="#6A4A08" stroke-width="8" fill="none" stroke-linecap="round"/>',
      '<path d="M7 18C3 28 3 44 7 54" stroke="#E8B84A" stroke-width="4" fill="none" stroke-linecap="round"/>',
      '<path d="M57 18C61 28 61 44 57 54" stroke="#E8B84A" stroke-width="4" fill="none" stroke-linecap="round"/>',
      '<ellipse cx="32" cy="37" rx="19" ry="21" fill="#C2571A" stroke="#6A2C08" stroke-width="3"/>',
      '<ellipse cx="32" cy="37" rx="14" ry="16" fill="#E07A32" stroke="#6A2C08" stroke-width="2"/>',
      '<circle cx="32" cy="19" r="2.800" fill="#F5D27A" stroke="#6A2C08" stroke-width="1.500"/><circle cx="17" cy="38" r="2.800" fill="#F5D27A" stroke="#6A2C08" stroke-width="1.500"/><circle cx="47" cy="38" r="2.800" fill="#F5D27A" stroke="#6A2C08" stroke-width="1.500"/>',
      '<path d="M32 28l8 3v8c0 5-3 9-8 11-5-2-8-6-8-11v-8z" fill="#fff" stroke="#6A2C08" stroke-width="2.500" stroke-linejoin="round"/>',
      '<path d="M10 6 25 14M36 11 52 4" stroke="#C23B2E" stroke-width="4" stroke-linecap="round"/><path d="M24 12l-2 5 6-1zM38 9l3 4-6 1z" fill="#C23B2E"/>'),

    // Jubah Redam: a padded cloak with diamond stitching, a big impact star shrinks to a small one, a half-full circle
    jubah: S(
      '<path d="M32 5c-9 0-14 5-15 12-3 8-8 15-9 26 0 7 5 13 12 15h24c7-2 12-8 12-15-1-11-6-18-9-26-1-7-6-12-15-12z" fill="#7A8F2A" stroke="#3A4414" stroke-width="3" stroke-linejoin="round"/>',
      '<path d="M20 15c4-8 20-8 24 0-5 5-19 5-24 0z" fill="#A8BC4A" stroke="#3A4414" stroke-width="2.500" stroke-linejoin="round"/>',
      '<path d="M23 24l4 4-4 4-4-4zM32 24l4 4-4 4-4-4zM41 24l4 4-4 4-4-4z" fill="#C9D86A" stroke="#3A4414" stroke-width="1.500"/>',
      '<path d="M23 34l4 4-4 4-4-4zM32 34l4 4-4 4-4-4zM41 34l4 4-4 4-4-4z" fill="#C9D86A" stroke="#3A4414" stroke-width="1.500"/>',
      '<path d="M23 44l4 4-4 4-4-4zM32 44l4 4-4 4-4-4zM41 44l4 4-4 4-4-4z" fill="#C9D86A" stroke="#3A4414" stroke-width="1.500"/>',
      '<path d="M9 5l3 6 7 1-5 5 1 7-6-3-6 3 1-7-5-5 7-1z" fill="#F5D27A" stroke="#7A5A08" stroke-width="2" stroke-linejoin="round"/>',
      '<path d="M57 44l1.800 3.500 4 .6-2.900 2.800.7 4-3.600-1.900-3.600 1.900.7-4-2.900-2.800 4-.6z" fill="#F5D27A" stroke="#7A5A08" stroke-width="1.500" stroke-linejoin="round"/>',
      '<circle cx="53" cy="12" r="7" fill="#fff" stroke="#3A4414" stroke-width="2.500"/><path d="M53 5a7 7 0 0 1 0 14z" fill="#7A8F2A"/>'),

    // Jerat Tumbuh: a net of three green vines around a sprout with two leaves and a gold bud, thorns at the knots
    tumbuh: S(
      '<ellipse cx="32" cy="56" rx="22" ry="5" fill="#8A6A3A" stroke="#4A3010" stroke-width="2.500"/>',
      '<path d="M9 52C7 32 23 22 32 9" stroke="#234A0A" stroke-width="6.500" fill="none" stroke-linecap="round"/><path d="M55 52C57 32 41 22 32 9" stroke="#234A0A" stroke-width="6.500" fill="none" stroke-linecap="round"/>',
      '<path d="M12 59C26 44 40 44 52 59" stroke="#234A0A" stroke-width="6.500" fill="none" stroke-linecap="round"/><path d="M9 30C24 36 40 36 55 30" stroke="#234A0A" stroke-width="6.500" fill="none" stroke-linecap="round"/>',
      '<path d="M9 52C7 32 23 22 32 9" stroke="#4E8A1F" stroke-width="3.500" fill="none" stroke-linecap="round"/><path d="M55 52C57 32 41 22 32 9" stroke="#4E8A1F" stroke-width="3.500" fill="none" stroke-linecap="round"/>',
      '<path d="M12 59C26 44 40 44 52 59" stroke="#4E8A1F" stroke-width="3.500" fill="none" stroke-linecap="round"/><path d="M9 30C24 36 40 36 55 30" stroke="#4E8A1F" stroke-width="3.500" fill="none" stroke-linecap="round"/>',
      '<path d="M32 54V32" stroke="#2F6A12" stroke-width="4" stroke-linecap="round"/>',
      '<path d="M32 42c-9 0-13-5-13-11 8 0 13 4 13 11z" fill="#6DB33A" stroke="#234A0A" stroke-width="2.500" stroke-linejoin="round"/><path d="M32 38c8 0 12-4 12-10-8 0-12 4-12 10z" fill="#8CCB5A" stroke="#234A0A" stroke-width="2.500" stroke-linejoin="round"/>',
      '<circle cx="32" cy="28" r="5.500" fill="#F5C84A" stroke="#8A6A08" stroke-width="2.500"/>',
      '<path d="M14 31l-4-3 5-1zM50 31l4-3-5-1zM32 11l-3-5 6 0zM20 48l-5 1 3-4zM44 48l5 1-3-4z" fill="#234A0A"/>'),

    // Peluit Larangan: a red whistle with a gold ring and three sound arcs, a small card crossed out by a bar behind
    peluit: S(
      '<rect x="31" y="4" width="23" height="31" rx="3" transform="rotate(14 42 20)" fill="#F2E7D6" stroke="#5A130C" stroke-width="2.500"/>',
      '<path d="M33 8 54 32M53 6 31 34" transform="rotate(0)" stroke="#C23B2E" stroke-width="5" stroke-linecap="round" opacity=".9"/>',
      '<path d="M26 31h26v11H34z" fill="#E0554A" stroke="#5A130C" stroke-width="3" stroke-linejoin="round"/>',
      '<circle cx="22" cy="44" r="14" fill="#C23B2E" stroke="#5A130C" stroke-width="3"/>',
      '<circle cx="22" cy="44" r="6" fill="#5A130C"/><circle cx="19.500" cy="41.500" r="2" fill="#fff" opacity=".8"/>',
      '<circle cx="9" cy="33" r="5.500" fill="none" stroke="#E8B84A" stroke-width="3"/><path d="M13 37l5 4" stroke="#E8B84A" stroke-width="2.500"/>',
      '<path d="M40 52c4-2 5-6 3-9M46 55c7-3 8-11 4-17M52 59c10-5 11-16 5-25" stroke="#fff" stroke-width="3" fill="none" stroke-linecap="round"/>',
      '<path d="M26 31h8" stroke="#F5C0B8" stroke-width="2" stroke-linecap="round"/>'),

    // Tameng Terakhir: a gold heart with a jagged crack, a dark gold band with two rivets, a big white 1 drawn as a path, a dome below
    tameng: S(
      '<path d="M6 59a26 24 0 0 1 52 0z" fill="#F5D27A" stroke="#5A3E00" stroke-width="3" stroke-linejoin="round"/>',
      '<path d="M32 52C15 42 9 31 9 22a11.500 11.500 0 0 1 23-3 11.500 11.500 0 0 1 23 3c0 9-6 20-23 30z" fill="#E8B84A" stroke="#5A3E00" stroke-width="3" stroke-linejoin="round"/>',
      '<path d="M15 12c-3 2-5 5-5 9" stroke="#fff" stroke-width="3" fill="none" stroke-linecap="round" opacity=".8"/>',
      '<path d="M31 9l-6 10 8 5-7 9 5 7" stroke="#5A3E00" stroke-width="2.500" fill="none" stroke-linejoin="round" stroke-linecap="round"/>',
      '<path d="M11 27h42l-2 9H13z" fill="#8A6408" stroke="#5A3E00" stroke-width="2.500" stroke-linejoin="round"/>',
      '<circle cx="17" cy="31.500" r="2.200" fill="#F5D27A"/><circle cx="47" cy="31.500" r="2.200" fill="#F5D27A"/>',
      '<path d="M29 24l5-3.500V37" stroke="#fff" stroke-width="4.500" fill="none" stroke-linecap="round" stroke-linejoin="round"/>'),

    // Lubang Licin: soil with an oval dark hole rimmed with green slime, two drips, skid marks of two feet
    licin: S(
      '<path d="M2 30h60v31H2z" fill="#8A6A3A" stroke="#4A3010" stroke-width="2.500"/>',
      '<path d="M2 30h60" stroke="#6A4A22" stroke-width="3"/>',
      '<ellipse cx="32" cy="46" rx="21" ry="10" fill="#2A1C0E" stroke="#2E8F6B" stroke-width="4"/>',
      '<path d="M11 46c1-7 9-11 21-11s20 4 21 11" fill="none" stroke="#6ED0A0" stroke-width="3" stroke-linecap="round"/>',
      '<path d="M20 36c0 6 3 8 3 11a3 3 0 0 1-6 0c0-3 3-5 3-11z" fill="#4FBF8A" stroke="#12432F" stroke-width="2"/><path d="M44 36c0 5 3 7 3 10a3 3 0 0 1-6 0c0-3 3-5 3-10z" fill="#4FBF8A" stroke="#12432F" stroke-width="2"/>',
      '<path d="M7 20l13 7M13 11l16 9" stroke="#6B4A22" stroke-width="5" stroke-linecap="round"/>',
      '<circle cx="22" cy="28" r="2" fill="#6B4A22"/><circle cx="31" cy="21" r="2" fill="#6B4A22"/>',
      '<circle cx="50" cy="16" r="6" fill="#6ED0A0" stroke="#12432F" stroke-width="2.500"/><circle cx="48" cy="14" r="1.800" fill="#fff"/>'),

    // Sapu Bersih: a straw broom seen from the side (two gold stripes on the handle, red tie, five straws), dust puffs, a small star
    sapu: S(
      '<path d="M6 7 36 37" stroke="#5A3406" stroke-width="8" stroke-linecap="round"/><path d="M6 7 36 37" stroke="#E8B84A" stroke-width="4.500" stroke-linecap="round"/>',
      '<path d="M13 14l-4 4M21 22l-4 4" stroke="#8A5A0A" stroke-width="3" stroke-linecap="round"/>',
      '<path d="M32 33 59 40 54 59 27 51z" fill="#C77D14" stroke="#5A3406" stroke-width="3" stroke-linejoin="round"/>',
      '<path d="M40 44l5 11M45 45l5 11M50 46l3 9M35 42l4 10M31 41l3 8" stroke="#7A4A08" stroke-width="2.200" stroke-linecap="round"/>',
      '<rect x="29" y="31" width="10" height="7" rx="1.500" transform="rotate(32 34 34.500)" fill="#C23B2E" stroke="#5A130C" stroke-width="2"/>',
      '<circle cx="13" cy="54" r="5.500" fill="#fff" stroke="#9A8A6A" stroke-width="2"/><circle cx="22" cy="59" r="4" fill="#fff" stroke="#9A8A6A" stroke-width="2"/><circle cx="7" cy="45" r="3.800" fill="#fff" stroke="#9A8A6A" stroke-width="2"/>',
      '<path d="M52 6l2.200 4.500 5 .7-3.600 3.500.9 5-4.500-2.400-4.500 2.400.9-5-3.600-3.500 5-.7z" fill="#F5D27A" stroke="#7A5A08" stroke-width="1.500" stroke-linejoin="round"/>'),

    // Kejar Poin: three gold steps climbing, a big star on top, an LP bar half full with an arrow up
    kejar: S(
      '<path d="M3 52h16V43H3z" fill="#D8B24A" stroke="#4E3704" stroke-width="2.500" stroke-linejoin="round"/>',
      '<path d="M19 52h16V33H19z" fill="#E8C25A" stroke="#4E3704" stroke-width="2.500" stroke-linejoin="round"/>',
      '<path d="M35 52h17V23H35z" fill="#F5D27A" stroke="#4E3704" stroke-width="2.500" stroke-linejoin="round"/>',
      '<path d="M44 2l4.800 9.800 10.700 1.500-7.800 7.600 1.900 10.700L44 26.500l-9.600 5.100 1.900-10.700-7.800-7.600 10.700-1.500z" fill="#FFE27A" stroke="#7A5A08" stroke-width="2.500" stroke-linejoin="round"/>',
      '<path d="M11 40V28M6 33l5-6 5 6" stroke="#8A6408" stroke-width="3.500" fill="none" stroke-linecap="round" stroke-linejoin="round"/>',
      '<rect x="3" y="56" width="56" height="6" rx="3" fill="#fff" stroke="#4E3704" stroke-width="2"/>',
      '<rect x="3" y="56" width="28" height="6" rx="3" fill="#B8861B" stroke="#4E3704" stroke-width="2"/>',
      '<path d="M26 9l1.200 2.400 2.600.4-1.900 1.800.5 2.600L26 15l-2.400 1.200.5-2.600-1.900-1.800 2.600-.4z" fill="#fff" opacity=".8"/>'),

    // Taman Pemulih: a round garden bed, a plant with four leaves and a white plus on the middle leaf, low fences, two butterflies
    taman: S(
      '<ellipse cx="32" cy="51" rx="27" ry="9" fill="#8CCB6A" stroke="#1B4A18" stroke-width="3"/>',
      '<path d="M3 47V37M8 49V39M3 41h5" stroke="#8A5A2B" stroke-width="3" stroke-linecap="round"/><path d="M61 47V37M56 49V39M56 41h5" stroke="#8A5A2B" stroke-width="3" stroke-linecap="round"/>',
      '<path d="M32 50V30" stroke="#2F6A12" stroke-width="4" stroke-linecap="round"/>',
      '<ellipse cx="21" cy="40" rx="10" ry="5.500" transform="rotate(-28 21 40)" fill="#4FB94A" stroke="#1B4A18" stroke-width="2.500"/>',
      '<ellipse cx="43" cy="40" rx="10" ry="5.500" transform="rotate(28 43 40)" fill="#4FB94A" stroke="#1B4A18" stroke-width="2.500"/>',
      '<ellipse cx="22" cy="27" rx="8" ry="4.500" transform="rotate(-50 22 27)" fill="#6DCB5A" stroke="#1B4A18" stroke-width="2.500"/><ellipse cx="42" cy="27" rx="8" ry="4.500" transform="rotate(50 42 27)" fill="#6DCB5A" stroke="#1B4A18" stroke-width="2.500"/>',
      '<circle cx="32" cy="23" r="9" fill="#3E9B3A" stroke="#1B4A18" stroke-width="2.500"/><path d="M32 17v12M26 23h12" stroke="#fff" stroke-width="3.500" stroke-linecap="round"/>',
      '<path d="M52 9l5-3 1 6zM52 9l-3-5-2 6z" fill="#E8B84A" stroke="#7A5A08" stroke-width="1.500" stroke-linejoin="round"/><path d="M8 14l4-2 1 5zM8 14l-3-4-1 6z" fill="#E8B84A" stroke="#7A5A08" stroke-width="1.500" stroke-linejoin="round"/>'),

    // Gelanggang Sunyi: a steel bell crossed out by a thick bar, three ripples below, a half-seen stone circle as the stage
    sunyi: S(
      '<ellipse cx="32" cy="55" rx="28" ry="7" fill="#8C9AA4" stroke="#26394A" stroke-width="2.500"/>',
      '<path d="M4 55c0-3 3-5 6-5M60 55c0-3-3-5-6-5" stroke="#26394A" stroke-width="2" fill="none"/>',
      '<path d="M32 7c-9 0-14 7-14 16 0 10-5 14-7 19h42c-2-5-7-9-7-19 0-9-5-16-14-16z" fill="#8FA9BA" stroke="#26394A" stroke-width="3" stroke-linejoin="round"/>',
      '<circle cx="32" cy="6" r="3.200" fill="#5E7F94" stroke="#26394A" stroke-width="2.200"/>',
      '<path d="M24 15c-3 4-4 9-4 14" stroke="#fff" stroke-width="3" fill="none" stroke-linecap="round" opacity=".85"/>',
      '<circle cx="32" cy="47" r="4.500" fill="#5E7F94" stroke="#26394A" stroke-width="2.500"/>',
      '<path d="M9 8 55 52" stroke="#26394A" stroke-width="8" stroke-linecap="round"/><path d="M9 8 55 52" stroke="#C23B2E" stroke-width="4.500" stroke-linecap="round"/>',
      '<path d="M13 61c8 3 30 3 38 0M19 58c6 2 20 2 26 0" stroke="#5E7F94" stroke-width="2.500" fill="none" stroke-linecap="round"/>'),

    // Sabuk Tekad: a stitched belt ring (6 stitches) with a big round gold buckle carrying a red lightning zig-zag, a small highlight
    sabuk: S(
      '<ellipse cx="32" cy="32" rx="26" ry="23" fill="none" stroke="#6A1A0A" stroke-width="13"/>',
      '<ellipse cx="32" cy="32" rx="26" ry="23" fill="none" stroke="#D2452B" stroke-width="9"/>',
      '<circle cx="58" cy="32" r="1.800" fill="#F5D27A"/><circle cx="45" cy="12" r="1.800" fill="#F5D27A"/><circle cx="19" cy="12" r="1.800" fill="#F5D27A"/><circle cx="6" cy="32" r="1.800" fill="#F5D27A"/><circle cx="19" cy="52" r="1.800" fill="#F5D27A"/><circle cx="45" cy="52" r="1.800" fill="#F5D27A"/>',
      '<circle cx="32" cy="32" r="14" fill="#E8B84A" stroke="#6A1A0A" stroke-width="3"/>',
      '<circle cx="32" cy="32" r="10" fill="#F5D27A" stroke="#8A6408" stroke-width="2"/>',
      '<path d="M35 23 27 34h5l-3 9 9-12h-5l3-8z" fill="#D2452B" stroke="#6A1A0A" stroke-width="1.800" stroke-linejoin="round"/>',
      '<path d="M24 26l4-4" stroke="#fff" stroke-width="2.500" stroke-linecap="round" opacity=".85"/>'),

    // Gelang Penangkal: a teal bracelet with three beads and a white shield gem, three small crossed-out condition marks behind
    gelang: S(
      '<path d="M5 4l-3 8h5l-3 8" stroke="#5A6F6A" stroke-width="2.500" fill="none" stroke-linecap="round" stroke-linejoin="round"/><path d="M1 21 11 3" stroke="#C23B2E" stroke-width="2.500" stroke-linecap="round"/>',
      '<circle cx="27" cy="9" r="3.500" fill="none" stroke="#5A6F6A" stroke-width="2.500"/><circle cx="35" cy="9" r="3.500" fill="none" stroke="#5A6F6A" stroke-width="2.500"/><path d="M23 21 39 3" stroke="#C23B2E" stroke-width="2.500" stroke-linecap="round"/>',
      '<path d="M52 4h8L52 14h8" stroke="#5A6F6A" stroke-width="2.500" fill="none" stroke-linecap="round" stroke-linejoin="round"/><path d="M48 21 62 3" stroke="#C23B2E" stroke-width="2.500" stroke-linecap="round"/>',
      '<ellipse cx="32" cy="41" rx="24" ry="16" fill="none" stroke="#0F4A42" stroke-width="14"/>',
      '<ellipse cx="32" cy="41" rx="24" ry="16" fill="none" stroke="#2A9D8F" stroke-width="9"/>',
      '<circle cx="10" cy="45" r="4.500" fill="#7FD6C8" stroke="#0F4A42" stroke-width="2"/><circle cx="54" cy="45" r="4.500" fill="#7FD6C8" stroke="#0F4A42" stroke-width="2"/><circle cx="32" cy="57" r="4.500" fill="#7FD6C8" stroke="#0F4A42" stroke-width="2"/>',
      '<path d="M32 18l10 3.500v9c0 6.500-4.500 11-10 13.500-5.500-2.500-10-7-10-13.500v-9z" fill="#fff" stroke="#0F4A42" stroke-width="2.800" stroke-linejoin="round"/>',
      '<path d="M32 22v18" stroke="#BFE6E0" stroke-width="3"/><path d="M26 25l-1 5" stroke="#7FD6C8" stroke-width="2.500" stroke-linecap="round"/>')
  }

  var color = { pantul: '#1F8A9A', bertahan: '#C2571A', jubah: '#7A8F2A', tumbuh: '#4E8A1F', peluit: '#C23B2E', tameng: '#D49A00', licin: '#2E8F6B',
    sapu: '#C77D14', kejar: '#B8861B', taman: '#3E9B3A', sunyi: '#5E7F94', sabuk: '#D2452B', gelang: '#2A9D8F' }
  var ribbon = { pantul: 'PANTUL', bertahan: 'BERTAHAN', jubah: 'REDAM', tumbuh: 'JERAT', peluit: 'LARANG', tameng: 'TAHAN', licin: 'LICIN',
    sapu: 'SAPU', kejar: 'KEJAR', taman: 'TAMAN', sunyi: 'SUNYI', sabuk: 'SABUK', gelang: 'KEBAL' }
  var kind = { pantul: 'guard', bertahan: 'guard', jubah: 'guard', tumbuh: 'guard', peluit: 'guard', tameng: 'guard', licin: 'guard',
    sapu: 'quick', kejar: 'quick', taman: 'arena', sunyi: 'arena', sabuk: 'tool', gelang: 'tool' }
  // the light of the card while it is shown (GCTableFX.KIND: { col, label })
  var fx = { pantul: { col: '#7FD3DE', label: 'Pantul' }, bertahan: { col: '#E8B84A', label: 'Bertahan' }, jubah: { col: '#A8BC4A', label: 'Redam' },
    tumbuh: { col: '#6DB33A', label: 'Jerat' }, peluit: { col: '#E0554A', label: 'Larangan' }, tameng: { col: '#F5D27A', label: 'Tahan' },
    licin: { col: '#6ED0A0', label: 'Licin' }, sapu: { col: '#E8B84A', label: 'Sapu' }, kejar: { col: '#F5D27A', label: 'Kejar' },
    taman: { col: '#8CCB6A', label: 'Taman' }, sunyi: { col: '#8FA9BA', label: 'Sunyi' }, sabuk: { col: '#E0654A', label: 'Sabuk' }, gelang: { col: '#7FD6C8', label: 'Kebal' } }
  // one line of the rule, for the sheet that opens when a child taps a guard, the arena or the card
  var rule = {
    pantul: 'Jurus kuat lawan yang dijawab benar memantul. Kamu tidak kena apa-apa, dia kena separuhnya.',
    bertahan: 'Saat lawan memilih serangan, serangan itu batal dan jagoannya jadi bertahan satu giliran.',
    jubah: 'Serangan lawan di giliran depan hanya separuh. Dipakai sekali.',
    tumbuh: 'Jawaban benar lawan tidak membuat jagoannya berevolusi. Dipakai sekali.',
    peluit: 'Kamu bayar 2 LP: kartu taktik, arena, atau alat lawan jadi batal.',
    tameng: 'Pukulan yang akan mengalahkan jagoanmu menyisakan 1 HP.',
    licin: 'Jagoan lawan yang sengaja masuk arena kena 3 kerusakan.',
    sapu: 'Bayar 2 LP: buang kartu jaga lawan, arena, atau alat lawan. Tidak memakai jatah kartu.',
    kejar: 'Hanya bila LP-mu kalah 8 atau lebih: jagoanmu pulih 3 HP dan Bintang +1.',
    taman: 'Di awal giliran tiap pemain, jagoan yang terluka pulih 1 HP. Bertahan sampai diganti.',
    sunyi: 'Kartu jaga tidak bisa dipasang dan tidak menyala. Kartu jaga yang ada dibuang.',
    sabuk: 'Semua jurus jagoan ini +1. Hilang bila jagoannya keluar.',
    gelang: 'Jagoan ini tidak kena lumpuh, segel, tidur, atau bertahan. Hilang bila jagoannya keluar.' }
  var KIND_WORD = { guard: 'JAGA', quick: 'KILAT', arena: 'ARENA', tool: 'ALAT' }

  W.GCArt = { svg: svg, color: color, ribbon: ribbon, kind: kind, fx: fx, rule: rule, KIND_WORD: KIND_WORD }
  if (typeof module !== 'undefined' && module.exports) module.exports = W.GCArt
})()
