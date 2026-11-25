/**
 * Offline-ready cute pastel SVG illustrations encoded as Data URLs.
 * Ensures 100% offline reliability without external network requests or copyright issues.
 */

function svgToDataUrl(svg: string): string {
  return `data:image/svg+xml;utf8,${encodeURIComponent(svg.trim())}`;
}

export const CUTE_ILLUSTRATIONS = {
  jesusGoodShepherd: svgToDataUrl(`
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 240">
      <defs>
        <linearGradient id="bg1" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stop-color="#BDE7FF"/>
          <stop offset="100%" stop-color="#FFFDF7"/>
        </linearGradient>
      </defs>
      <rect width="400" height="240" rx="24" fill="url(#bg1)"/>
      <circle cx="330" cy="50" r="28" fill="#FFF1B8" stroke="#FCD34D" stroke-width="4"/>
      <path d="M0 190 Q100 150 200 185 T400 175 L400 240 L0 240 Z" fill="#CFF5D2"/>
      <g fill="#FFFFFF" opacity="0.9">
        <circle cx="70" cy="60" r="18"/><circle cx="90" cy="55" r="22"/><circle cx="110" cy="62" r="16"/>
        <circle cx="230" cy="45" r="14"/><circle cx="248" cy="42" r="18"/><circle cx="265" cy="47" r="13"/>
      </g>
      <circle cx="200" cy="108" r="46" fill="#FFF1B8" opacity="0.7"/>
      <rect x="193" y="68" width="14" height="80" rx="7" fill="#F59E0B"/>
      <rect x="170" y="88" width="60" height="14" rx="7" fill="#F59E0B"/>
      <g transform="translate(95, 145)">
        <ellipse cx="25" cy="25" rx="22" ry="16" fill="#FFFFFF" stroke="#94A3B8" stroke-width="2"/>
        <circle cx="12" cy="18" r="11" fill="#FFFFFF" stroke="#94A3B8" stroke-width="2"/>
        <circle cx="9" cy="16" r="2" fill="#1E293B"/>
        <ellipse cx="14" cy="21" rx="3" ry="2" fill="#FFD6E7"/>
      </g>
      <g transform="translate(260, 148)">
        <ellipse cx="25" cy="25" rx="22" ry="16" fill="#FFFFFF" stroke="#94A3B8" stroke-width="2"/>
        <circle cx="38" cy="18" r="11" fill="#FFFFFF" stroke="#94A3B8" stroke-width="2"/>
        <circle cx="41" cy="16" r="2" fill="#1E293B"/>
        <ellipse cx="36" cy="21" rx="3" ry="2" fill="#FFD6E7"/>
      </g>
    </svg>
  `),

  holyBible: svgToDataUrl(`
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 240">
      <defs>
        <linearGradient id="bg2" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stop-color="#E5D5FF"/>
          <stop offset="100%" stop-color="#FFD6E7"/>
        </linearGradient>
      </defs>
      <rect width="400" height="240" rx="24" fill="url(#bg2)"/>
      <circle cx="70" cy="60" r="6" fill="#FFF1B8"/>
      <circle cx="330" cy="70" r="8" fill="#FFF1B8"/>
      <circle cx="90" cy="180" r="5" fill="#FFFFFF"/>
      <circle cx="310" cy="175" r="7" fill="#BDE7FF"/>
      <g transform="translate(110, 55)">
        <rect x="0" y="15" width="90" height="115" rx="10" fill="#FFFFFF" stroke="#8B5CF6" stroke-width="4"/>
        <rect x="90" y="15" width="90" height="115" rx="10" fill="#FFFFFF" stroke="#8B5CF6" stroke-width="4"/>
        <path d="M90 15 L90 130" stroke="#C4B5FD" stroke-width="4"/>
        <rect x="40" y="42" width="10" height="45" rx="5" fill="#F59E0B"/>
        <rect x="28" y="54" width="34" height="10" rx="5" fill="#F59E0B"/>
        <rect x="110" y="45" width="50" height="6" rx="3" fill="#CBD5E1"/>
        <rect x="110" y="60" width="50" height="6" rx="3" fill="#CBD5E1"/>
        <rect x="110" y="75" width="38" height="6" rx="3" fill="#CBD5E1"/>
        <path d="M85 130 L85 152 L92 145 L99 152 L99 130 Z" fill="#EC4899"/>
      </g>
    </svg>
  `),

  holyMass: svgToDataUrl(`
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 240">
      <defs>
        <linearGradient id="bg3" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stop-color="#FFF1B8"/>
          <stop offset="100%" stop-color="#FFD6E7"/>
        </linearGradient>
      </defs>
      <rect width="400" height="240" rx="24" fill="url(#bg3)"/>
      <path d="M70 200 A130 130 0 0 1 330 200" fill="none" stroke="#BDE7FF" stroke-width="14" stroke-linecap="round" opacity="0.7"/>
      <path d="M86 200 A114 114 0 0 1 314 200" fill="none" stroke="#CFF5D2" stroke-width="12" stroke-linecap="round" opacity="0.7"/>
      <circle cx="200" cy="82" r="32" fill="#FFFFFF" stroke="#F59E0B" stroke-width="4"/>
      <rect x="196" y="66" width="8" height="32" rx="4" fill="#F59E0B"/>
      <rect x="184" y="76" width="32" height="8" rx="4" fill="#F59E0B"/>
      <path d="M168 125 Q200 175 232 125 Z" fill="#FCD34D" stroke="#D97706" stroke-width="4"/>
      <rect x="193" y="152" width="14" height="30" rx="4" fill="#FCD34D" stroke="#D97706" stroke-width="3"/>
      <rect x="172" y="180" width="56" height="12" rx="6" fill="#FCD34D" stroke="#D97706" stroke-width="3"/>
      <circle cx="135" cy="165" r="8" fill="#A855F7"/>
      <circle cx="147" cy="168" r="8" fill="#A855F7"/>
      <circle cx="141" cy="178" r="8" fill="#A855F7"/>
      <ellipse cx="260" cy="170" rx="14" ry="6" transform="rotate(-30 260 170)" fill="#10B981"/>
    </svg>
  `),

  creationWorld: svgToDataUrl(`
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 240">
      <rect width="400" height="240" rx="24" fill="#CFF5D2"/>
      <circle cx="200" cy="120" r="72" fill="#60A5FA" stroke="#FFFFFF" stroke-width="6"/>
      <path d="M160 80 Q190 95 180 130 Q165 155 145 140 Z" fill="#34D399"/>
      <path d="M215 90 Q245 85 255 120 Q235 160 210 145 Z" fill="#34D399"/>
      <circle cx="80" cy="60" r="22" fill="#FDE047"/>
      <path d="M320 55 C310 55 302 65 312 78 C320 82 332 75 320 55 Z" fill="#FEF08A"/>
    </svg>
  `),

  nativityStar: svgToDataUrl(`
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 240">
      <rect width="400" height="240" rx="24" fill="#1E293B"/>
      <circle cx="80" cy="50" r="3" fill="#FFF1B8"/>
      <circle cx="320" cy="60" r="4" fill="#FFF1B8"/>
      <circle cx="120" cy="140" r="2.5" fill="#FFFFFF"/>
      <circle cx="290" cy="130" r="3" fill="#FFFFFF"/>
      <polygon points="200,28 214,68 256,68 222,92 234,132 200,108 166,132 178,92 144,68 186,68" fill="#FDE047" stroke="#FEF9C3" stroke-width="3"/>
      <path d="M140 195 L200 145 L260 195 Z" fill="none" stroke="#FCD34D" stroke-width="5" stroke-linecap="round"/>
      <ellipse cx="200" cy="195" rx="24" ry="12" fill="#FEF08A"/>
      <path d="M0 200 Q200 165 400 200 L400 240 L0 240 Z" fill="#BDE7FF" opacity="0.3"/>
    </svg>
  `),

  doveHolySpirit: svgToDataUrl(`
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 240">
      <rect width="400" height="240" rx="24" fill="#BDE7FF"/>
      <circle cx="200" cy="120" r="76" fill="#FFF1B8" opacity="0.65"/>
      <path d="M150 130 Q180 90 225 110 Q255 85 270 105 Q250 145 200 150 Q165 152 150 130 Z" fill="#FFFFFF" stroke="#60A5FA" stroke-width="3"/>
      <path d="M185 112 Q165 65 215 80 Z" fill="#FFFFFF" stroke="#60A5FA" stroke-width="3"/>
      <circle cx="245" cy="108" r="3.5" fill="#1E293B"/>
      <polygon points="262,108 276,112 262,116" fill="#F59E0B"/>
      <path d="M270 113 Q290 120 300 110" stroke="#10B981" stroke-width="3" fill="none"/>
      <ellipse cx="290" cy="112" rx="6" ry="3" fill="#10B981"/>
    </svg>
  `),

  noahArk: svgToDataUrl(`
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 240">
      <rect width="400" height="240" rx="24" fill="#E6F6FF"/>
      <!-- Rainbow of Covenant -->
      <path d="M60 190 A140 140 0 0 1 340 190" fill="none" stroke="#FFD6E7" stroke-width="14"/>
      <path d="M74 190 A126 126 0 0 1 326 190" fill="none" stroke="#FFF1B8" stroke-width="14"/>
      <path d="M88 190 A112 112 0 0 1 312 190" fill="none" stroke="#CFF5D2" stroke-width="14"/>
      <!-- Ark cabin & hull -->
      <rect x="135" y="105" width="130" height="45" rx="8" fill="#FDE68A" stroke="#B45309" stroke-width="3.5"/>
      <polygon points="125,108 200,72 275,108" fill="#F59E0B" stroke="#B45309" stroke-width="3.5"/>
      <path d="M105 145 L295 145 L265 190 L135 190 Z" fill="#D97706" stroke="#92400E" stroke-width="3.5"/>
      <!-- Waves -->
      <path d="M0 185 Q50 170 100 185 T200 185 T300 185 T400 185 L400 240 L0 240 Z" fill="#60A5FA"/>
    </svg>
  `),

  motherMary: svgToDataUrl(`
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 240">
      <rect width="400" height="240" rx="24" fill="#FFEAF2"/>
      <!-- 12 Stars Crown Halo -->
      <circle cx="200" cy="95" r="54" fill="#FFF1B8" opacity="0.7" stroke="#FACC15" stroke-width="3" stroke-dasharray="6 8"/>
      <!-- Blue Veil & White Robe -->
      <path d="M145 195 C145 110 255 110 255 195 Z" fill="#38BDF8" stroke="#0284C7" stroke-width="3.5"/>
      <path d="M168 195 L200 125 L232 195 Z" fill="#FFFFFF"/>
      <circle cx="200" cy="95" r="24" fill="#FFE4D6" stroke="#FDBA74" stroke-width="2.5"/>
      <path d="M192 98 Q200 105 208 98" fill="none" stroke="#1E293B" stroke-width="2.5" stroke-linecap="round"/>
      <!-- Roses -->
      <circle cx="130" cy="195" r="12" fill="#F43F5E"/>
      <circle cx="270" cy="195" r="12" fill="#F43F5E"/>
    </svg>
  `),
};

export const PRESET_COVERS = [
  { id: 'jesus', label: 'Chúa Giêsu Mục Tử', url: CUTE_ILLUSTRATIONS.jesusGoodShepherd },
  { id: 'bible', label: 'Kinh Thánh Yêu Thương', url: CUTE_ILLUSTRATIONS.holyBible },
  { id: 'mass', label: 'Bàn Tiệc Thánh Lễ', url: CUTE_ILLUSTRATIONS.holyMass },
  { id: 'creation', label: 'Thiên Chúa Tạo Dựng', url: CUTE_ILLUSTRATIONS.creationWorld },
  { id: 'star', label: 'Ngôi Sao Bêlem', url: CUTE_ILLUSTRATIONS.nativityStar },
  { id: 'dove', label: 'Chúa Thánh Thần', url: CUTE_ILLUSTRATIONS.doveHolySpirit },
];

export const SECRET_PICTURES = [
  {
    id: 'nativity',
    title: 'Chúa Giêsu sinh ra tại Bêlem',
    hint: 'Ngôi sao sáng dẫn đường đến hang đá nhỏ nơi Đấng Cứu Thế giáng sinh',
    description: 'Ngôi sao sáng dẫn đường đến hang đá nhỏ nơi Đấng Cứu Thế giáng sinh.',
    url: CUTE_ILLUSTRATIONS.nativityStar,
  },
  {
    id: 'noah-ark',
    title: 'Con tàu ông Nôê và Cầu vồng giao ước',
    hint: 'Chiếc tàu lớn vượt qua cơn hồng thủy dưới cầu vồng bình an của Thiên Chúa',
    description: 'Chiếc tàu lớn vượt qua cơn hồng thủy dưới cầu vồng bình an của Thiên Chúa.',
    url: CUTE_ILLUSTRATIONS.noahArk,
  },
  {
    id: 'good-shepherd',
    title: 'Chúa Giêsu và các trẻ nhỏ / Chiên ngoan',
    hint: 'Người Mục Tử nhân lành luôn yêu thương và chăm sóc đàn chiên nhỏ',
    description: 'Người Mục Tử nhân lành luôn yêu thương và chăm sóc đàn chiên nhỏ.',
    url: CUTE_ILLUSTRATIONS.jesusGoodShepherd,
  },
  {
    id: 'mother-mary',
    title: 'Đức Mẹ Maria từ mẫu',
    hint: 'Người Mẹ hiền thưa tiếng Xin Vâng luôn cầu bầu cùng Chúa cho chúng ta',
    description: 'Người Mẹ hiền thưa tiếng Xin Vâng luôn cầu bầu cùng Chúa cho chúng ta.',
    url: CUTE_ILLUSTRATIONS.motherMary,
  },
  {
    id: 'last-supper',
    title: 'Bữa Tiệc Ly – Bí tích Thánh Thể',
    hint: 'Tấm bánh và chén rượu trở nên Mình và Máu Thánh Chúa Kitô',
    description: 'Tấm bánh và chén rượu trở nên Mình và Máu Thánh Chúa Kitô.',
    url: CUTE_ILLUSTRATIONS.holyMass,
  },
];
