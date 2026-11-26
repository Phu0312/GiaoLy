export type CatechismSceneId =
  | 'church_reverence'
  | 'holy_name_glory'
  | 'baptism_patron'
  | 'holy_mass_eucharist'
  | 'open_bible_word'
  | 'praying_child'
  | 'good_shepherd'
  | 'creation_nature'
  | 'family_love'
  | 'mary_rosary'
  | 'holy_spirit_dove'
  | 'helping_friends';

export type ScenePaletteId = 'sky' | 'gold' | 'emerald' | 'rose' | 'lavender';
export type AccentSymbolId = 'cross' | 'dove' | 'star' | 'heart' | 'sparkle';

export const CATECHISM_SCENE_CATALOG: Record<CatechismSceneId, string> = {
  church_reverence:
    'Nhà thờ Công giáo có tháp chuông, Thánh Giá và em bé cúi đầu nghiêm trang trước cửa nhà thờ (dùng cho bài học về nhà thờ, tôn kính Chúa khi vào/đi ngang qua nhà thờ)',
  holy_name_glory:
    'Bia đá Mười Điều Răn tỏa ánh hào quang vàng trên bầu trời sáng (dùng cho bài học về Điều răn, Danh Thánh Thiên Chúa, luật Chúa)',
  baptism_patron:
    'Giếng Rửa Tội với dòng nước thánh, nến Phục Sinh cháy sáng và vầng hào quang thánh bổn mạng (dùng cho Bí tích Rửa Tội, tên thánh, thánh bổn mạng, gia nhập Hội Thánh)',
  holy_mass_eucharist:
    'Bàn thờ trang nghiêm với Chén Thánh vàng và Bánh Thánh tỏa sáng (dùng cho Thánh Lễ, Bí tích Thánh Thể, tôn thờ Thiên Chúa hoàn hảo nhất)',
  open_bible_word:
    'Cuốn Kinh Thánh mở rộng có dải lụa đỏ và ánh sáng ấm chiếu xuống (dùng cho Lời Chúa, trích dẫn Kinh Thánh, học hỏi giáo lý)',
  praying_child:
    'Em bé thiếu nhi chắp tay cầu nguyện hướng lên Thánh Giá ánh sáng (dùng cho cầu nguyện, kêu cầu, chúc tụng, ca ngợi Danh Chúa)',
  good_shepherd:
    'Cây gậy mục tử, đàn chiên nhỏ trên đồng cỏ xanh dưới nắng ấm (dùng cho Chúa Giêsu Mục Tử nhân lành, tình yêu thương của Chúa)',
  creation_nature:
    'Mặt trời, mây trắng, núi xanh, cây cối và hoa cỏ tươi đẹp (dùng cho Thiên Chúa tạo dựng trời đất muôn vật)',
  family_love:
    'Ngôi nhà ấm áp với trái tim yêu thương và ánh nắng dịu (dùng cho gia đình, thảo kính cha mẹ, yêu thương nhau)',
  mary_rosary:
    'Hoa huệ trắng, tràng hạt và ánh sao dịu nhẹ (dùng cho Đức Mẹ Maria, kinh Kính Mừng, Mân Côi)',
  holy_spirit_dove:
    'Chim bồ câu trắng tung cánh giữa 7 tia ánh sáng vàng ấm (dùng cho Chúa Thánh Thần, Bí tích Thêm Sức, ơn Chúa)',
  helping_friends:
    'Hai bạn nhỏ vui tươi chia sẻ cùng nhau bên trái tim ấm áp (dùng cho thực hành bác ái, sống tốt, giúp đỡ bạn bè)',
};

const PALETTES: Record<
  ScenePaletteId,
  { bgTop: string; bgBottom: string; ground: string; primary: string; secondary: string; accent: string }
> = {
  sky: {
    bgTop: '#DBEAFE',
    bgBottom: '#EFF6FF',
    ground: '#BBF7D0',
    primary: '#2563EB',
    secondary: '#60A5FA',
    accent: '#F59E0B',
  },
  gold: {
    bgTop: '#FEF3C7',
    bgBottom: '#FFFBEB',
    ground: '#D1FAE5',
    primary: '#D97706',
    secondary: '#FBBF24',
    accent: '#2563EB',
  },
  emerald: {
    bgTop: '#D1FAE5',
    bgBottom: '#ECFDF5',
    ground: '#A7F3D0',
    primary: '#059669',
    secondary: '#34D399',
    accent: '#F59E0B',
  },
  rose: {
    bgTop: '#FFE4E6',
    bgBottom: '#FFF1F2',
    ground: '#DCFCE7',
    primary: '#E11D48',
    secondary: '#FB7185',
    accent: '#F59E0B',
  },
  lavender: {
    bgTop: '#EDE9FE',
    bgBottom: '#F5F3FF',
    ground: '#D1FAE5',
    primary: '#7C3AED',
    secondary: '#A78BFA',
    accent: '#F59E0B',
  },
};

function renderAccent(symbol: AccentSymbolId, color: string): string {
  switch (symbol) {
    case 'cross':
      return `<g transform="translate(545 55)" fill="${color}"><rect x="11" y="0" width="8" height="34" rx="4"/><rect x="0" y="10" width="30" height="8" rx="4"/></g>`;
    case 'dove':
      return `<g transform="translate(515 58)" fill="#FFFFFF" stroke="${color}" stroke-width="2.5"><path d="M10 26 C18 6, 40 4, 52 16 C40 20, 32 28, 18 32 Z"/><path d="M24 14 C30 2, 46 2, 56 8 C46 14, 36 16, 24 14 Z"/><circle cx="14" cy="24" r="2" fill="${color}"/></g>`;
    case 'heart':
      return `<path d="M560 85 C560 72, 540 65, 535 78 C530 65, 510 72, 510 85 C510 100, 535 112, 535 112 C535 112, 560 100, 560 85 Z" fill="${color}" opacity="0.9"/>`;
    case 'star':
      return `<polygon points="555,48 561,65 579,65 565,75 570,92 555,82 540,92 545,75 531,65 549,65" fill="${color}"/>`;
    default:
      return `<g fill="${color}" opacity="0.85"><circle cx="555" cy="68" r="7"/><circle cx="578" cy="86" r="4"/><circle cx="536" cy="88" r="5"/></g>`;
  }
}

export function renderCatechismSceneSvg(
  scene: CatechismSceneId,
  paletteId: ScenePaletteId = 'sky',
  accentSymbol: AccentSymbolId = 'sparkle'
): string {
  const p = PALETTES[paletteId] ?? PALETTES.sky;
  const clouds = `
    <g fill="#FFFFFF" opacity="0.85">
      <ellipse cx="110" cy="86" rx="44" ry="18"/>
      <ellipse cx="136" cy="78" rx="28" ry="16"/>
      <ellipse cx="480" cy="112" rx="38" ry="15"/>
      <ellipse cx="504" cy="106" rx="22" ry="13"/>
    </g>`;

  let artwork = '';
  switch (scene) {
    case 'church_reverence':
      artwork = `
        <path d="M0 375 Q320 335 640 375 L640 480 L0 480 Z" fill="${p.ground}"/>
        <path d="M235 480 L280 365 L360 365 L405 480 Z" fill="#FDE68A" opacity="0.7"/>
        <g>
          <rect x="200" y="195" width="240" height="175" rx="12" fill="#FFFFFF" stroke="${p.primary}" stroke-width="5"/>
          <polygon points="180,200 320,105 460,200" fill="${p.primary}"/>
          <rect x="292" y="65" width="56" height="58" rx="8" fill="#FFFFFF" stroke="${p.primary}" stroke-width="4"/>
          <rect x="315" y="24" width="10" height="44" rx="4" fill="${p.accent}"/>
          <rect x="301" y="37" width="38" height="10" rx="4" fill="${p.accent}"/>
          <circle cx="320" cy="160" r="22" fill="${p.bgTop}" stroke="${p.accent}" stroke-width="4"/>
          <path d="M288 370 L288 280 A32 32 0 0 1 352 280 L352 370 Z" fill="${p.accent}" opacity="0.85"/>
          <rect x="225" y="240" width="38" height="56" rx="19" fill="${p.bgTop}" stroke="${p.secondary}" stroke-width="3"/>
          <rect x="377" y="240" width="38" height="56" rx="19" fill="${p.bgTop}" stroke="${p.secondary}" stroke-width="3"/>
        </g>
        <g transform="translate(125 305)">
          <circle cx="36" cy="28" r="22" fill="#FDE68A" stroke="#92400E" stroke-width="3"/>
          <path d="M16 24 C18 8, 54 8, 56 24 C46 18, 26 18, 16 24 Z" fill="#78350F"/>
          <path d="M14 56 C14 48, 58 48, 58 56 L64 115 L8 115 Z" fill="${p.primary}"/>
          <path d="M24 72 L42 64 L52 78" fill="none" stroke="#FDE68A" stroke-width="7" stroke-linecap="round" stroke-linejoin="round"/>
        </g>`;
      break;

    case 'holy_name_glory':
      artwork = `
        <circle cx="320" cy="215" r="145" fill="${p.accent}" opacity="0.16"/>
        <circle cx="320" cy="215" r="102" fill="${p.accent}" opacity="0.25"/>
        <g stroke="${p.accent}" stroke-width="6" stroke-linecap="round" opacity="0.75">
          <line x1="320" y1="36" x2="320" y2="70"/>
          <line x1="162" y1="95" x2="188" y2="118"/>
          <line x1="478" y1="95" x2="452" y2="118"/>
          <line x1="126" y1="215" x2="162" y2="215"/>
          <line x1="478" y1="215" x2="514" y2="215"/>
        </g>
        <path d="M0 390 Q320 350 640 390 L640 480 L0 480 Z" fill="${p.ground}"/>
        <g>
          <path d="M210 150 A52 52 0 0 1 314 150 L314 365 L210 365 Z" fill="#FFFFFF" stroke="${p.primary}" stroke-width="6"/>
          <path d="M326 150 A52 52 0 0 1 430 150 L430 365 L326 365 Z" fill="#FFFFFF" stroke="${p.primary}" stroke-width="6"/>
          <rect x="234" y="185" width="56" height="10" rx="5" fill="${p.secondary}"/>
          <rect x="234" y="215" width="56" height="10" rx="5" fill="${p.accent}"/>
          <rect x="234" y="245" width="44" height="10" rx="5" fill="${p.secondary}"/>
          <rect x="350" y="185" width="56" height="10" rx="5" fill="${p.secondary}"/>
          <rect x="350" y="215" width="56" height="10" rx="5" fill="${p.secondary}"/>
          <rect x="350" y="245" width="56" height="10" rx="5" fill="${p.secondary}"/>
          <rect x="350" y="275" width="42" height="10" rx="5" fill="${p.secondary}"/>
          <rect x="314" y="78" width="12" height="54" rx="5" fill="${p.accent}"/>
          <rect x="296" y="96" width="48" height="12" rx="5" fill="${p.accent}"/>
        </g>`;
      break;

    case 'baptism_patron':
      artwork = `
        <path d="M0 395 Q320 365 640 395 L640 480 L0 480 Z" fill="${p.ground}"/>
        <circle cx="320" cy="145" r="78" fill="${p.accent}" opacity="0.22"/>
        <ellipse cx="320" cy="275" rx="120" ry="30" fill="#93C5FD" stroke="${p.primary}" stroke-width="5"/>
        <path d="M210 278 C218 355, 255 375, 290 385 L290 420 L350 420 L350 385 C385 375, 422 355, 430 278 Z" fill="#FFFFFF" stroke="${p.primary}" stroke-width="5"/>
        <rect x="260" y="418" width="120" height="22" rx="10" fill="${p.secondary}"/>
        <g fill="#3B82F6">
          <path d="M320 140 C338 175, 344 198, 320 212 C296 198, 302 175, 320 140 Z"/>
          <path d="M276 185 C288 208, 290 222, 276 232 C262 222, 264 208, 276 185 Z" opacity="0.8"/>
          <path d="M364 185 C376 208, 378 222, 364 232 C350 222, 352 208, 364 185 Z" opacity="0.8"/>
        </g>
        <g transform="translate(465 190)">
          <rect x="14" y="55" width="32" height="165" rx="8" fill="#FFFBEB" stroke="${p.accent}" stroke-width="4"/>
          <rect x="27" y="95" width="6" height="36" rx="3" fill="${p.accent}"/>
          <rect x="18" y="106" width="24" height="6" rx="3" fill="${p.accent}"/>
          <path d="M30 8 C44 26, 44 46, 30 54 C16 46, 16 26, 30 8 Z" fill="#F59E0B"/>
          <path d="M30 22 C37 32, 37 44, 30 49 C23 44, 23 32, 30 22 Z" fill="#FEF08A"/>
        </g>`;
      break;

    case 'holy_mass_eucharist':
      artwork = `
        <rect x="70" y="340" width="500" height="140" rx="16" fill="#FFFFFF" stroke="${p.secondary}" stroke-width="5"/>
        <rect x="70" y="340" width="500" height="30" rx="8" fill="${p.primary}" opacity="0.18"/>
        <circle cx="320" cy="145" r="88" fill="${p.accent}" opacity="0.2"/>
        <circle cx="320" cy="145" r="54" fill="#FFFFFF" stroke="${p.accent}" stroke-width="6"/>
        <rect x="315" y="114" width="10" height="62" rx="4" fill="${p.accent}"/>
        <rect x="295" y="136" width="50" height="10" rx="4" fill="${p.accent}"/>
        <path d="M248 215 L392 215 C390 278, 358 308, 320 310 C282 308, 250 278, 248 215 Z" fill="#F59E0B" stroke="#B45309" stroke-width="5"/>
        <rect x="308" y="308" width="24" height="44" rx="6" fill="#D97706"/>
        <ellipse cx="320" cy="356" rx="62" ry="14" fill="#F59E0B" stroke="#B45309" stroke-width="4"/>`;
      break;

    case 'open_bible_word':
      artwork = `
        <circle cx="320" cy="175" r="135" fill="${p.accent}" opacity="0.16"/>
        <path d="M0 390 Q320 355 640 390 L640 480 L0 480 Z" fill="${p.ground}"/>
        <g transform="translate(115 170)">
          <path d="M20 45 C95 25, 165 32, 205 62 L205 235 C165 208, 95 202, 20 220 Z" fill="#FFFFFF" stroke="${p.primary}" stroke-width="6"/>
          <path d="M390 45 C315 25, 245 32, 205 62 L205 235 C245 208, 315 202, 390 220 Z" fill="#FFFFFF" stroke="${p.primary}" stroke-width="6"/>
          <path d="M196 62 L214 62 L214 275 L205 258 L196 275 Z" fill="#E11D48"/>
          <g stroke="${p.secondary}" stroke-width="6" stroke-linecap="round">
            <line x1="55" y1="95" x2="170" y2="105"/>
            <line x1="55" y1="130" x2="170" y2="140"/>
            <line x1="55" y1="165" x2="150" y2="173"/>
            <line x1="240" y1="105" x2="355" y2="95"/>
            <line x1="240" y1="140" x2="355" y2="130"/>
            <line x1="240" y1="173" x2="335" y2="165"/>
          </g>
        </g>
        <rect x="314" y="62" width="12" height="58" rx="5" fill="${p.accent}"/>
        <rect x="294" y="80" width="52" height="12" rx="5" fill="${p.accent}"/>`;
      break;

    case 'praying_child':
      artwork = `
        <path d="M0 385 Q320 345 640 385 L640 480 L0 480 Z" fill="${p.ground}"/>
        <circle cx="430" cy="140" r="82" fill="${p.accent}" opacity="0.22"/>
        <rect x="424" y="88" width="12" height="96" rx="5" fill="${p.accent}"/>
        <rect x="394" y="116" width="72" height="12" rx="5" fill="${p.accent}"/>
        <g transform="translate(175 180)">
          <circle cx="95" cy="70" r="52" fill="#FDE68A" stroke="#92400E" stroke-width="4"/>
          <path d="M46 62 C52 14, 138 14, 144 62 C122 46, 68 46, 46 62 Z" fill="#78350F"/>
          <path d="M74 74 Q82 82 90 74" fill="none" stroke="#78350F" stroke-width="4" stroke-linecap="round"/>
          <path d="M104 74 Q112 82 120 74" fill="none" stroke="#78350F" stroke-width="4" stroke-linecap="round"/>
          <path d="M84 96 Q95 106 106 96" fill="none" stroke="#92400E" stroke-width="4" stroke-linecap="round"/>
          <path d="M35 135 C35 118, 155 118, 155 135 L168 250 L22 250 Z" fill="${p.primary}"/>
          <path d="M95 148 L124 192 L95 204 L66 192 Z" fill="#FDE68A" stroke="#92400E" stroke-width="4"/>
        </g>`;
      break;

    case 'good_shepherd':
      artwork = `
        <circle cx="520" cy="95" r="46" fill="#FDE047"/>
        <path d="M0 330 Q180 280 360 325 T640 315 L640 480 L0 480 Z" fill="${p.ground}"/>
        <path d="M180 140 L180 390 M180 140 C180 100, 232 100, 232 140" fill="none" stroke="#92400E" stroke-width="12" stroke-linecap="round"/>
        <g transform="translate(275 280)">
          <ellipse cx="75" cy="64" rx="58" ry="38" fill="#FFFFFF" stroke="${p.primary}" stroke-width="4"/>
          <circle cx="48" cy="44" r="22" fill="#FFFFFF"/>
          <circle cx="84" cy="36" r="24" fill="#FFFFFF"/>
          <circle cx="112" cy="52" r="20" fill="#FFFFFF"/>
          <circle cx="24" cy="56" r="20" fill="#FDE68A" stroke="#78350F" stroke-width="3"/>
          <rect x="46" y="96" width="10" height="32" rx="4" fill="#78350F"/>
          <rect x="96" y="96" width="10" height="32" rx="4" fill="#78350F"/>
        </g>`;
      break;

    case 'creation_nature':
      artwork = `
        <circle cx="130" cy="115" r="52" fill="#FDE047"/>
        <path d="M0 335 L170 205 L330 335 Z" fill="${p.secondary}" opacity="0.65"/>
        <path d="M220 345 L420 185 L640 345 Z" fill="${p.primary}" opacity="0.55"/>
        <path d="M0 340 Q320 295 640 340 L640 480 L0 480 Z" fill="${p.ground}"/>
        <g transform="translate(465 245)">
          <rect x="36" y="75" width="22" height="75" rx="6" fill="#92400E"/>
          <circle cx="47" cy="52" r="46" fill="#10B981"/>
          <circle cx="20" cy="66" r="28" fill="#34D399"/>
          <circle cx="74" cy="66" r="28" fill="#059669"/>
        </g>
        <g fill="#F43F5E"><circle cx="160" cy="395" r="10"/><circle cx="235" cy="415" r="9"/><circle cx="390" cy="405" r="10"/></g>`;
      break;

    case 'family_love':
      artwork = `
        <path d="M0 385 Q320 350 640 385 L640 480 L0 480 Z" fill="${p.ground}"/>
        <rect x="175" y="215" width="290" height="175" rx="14" fill="#FFFFFF" stroke="${p.primary}" stroke-width="6"/>
        <polygon points="150,220 320,105 490,220" fill="${p.primary}"/>
        <path d="M320 218 C320 198, 290 188, 282 208 C274 188, 244 198, 244 218 C244 242, 282 262, 282 262 C282 262, 320 242, 320 218 Z" transform="translate(38 40)" fill="#F43F5E"/>
        <rect x="205" y="260" width="48" height="48" rx="10" fill="${p.bgTop}" stroke="${p.secondary}" stroke-width="4"/>
        <rect x="387" y="260" width="48" height="48" rx="10" fill="${p.bgTop}" stroke="${p.secondary}" stroke-width="4"/>`;
      break;

    case 'mary_rosary':
      artwork = `
        <circle cx="320" cy="210" r="130" fill="${p.secondary}" opacity="0.2"/>
        <circle cx="320" cy="215" r="96" fill="none" stroke="${p.primary}" stroke-width="10" stroke-dasharray="1 24" stroke-linecap="round"/>
        <g transform="translate(275 155)">
          <ellipse cx="45" cy="40" rx="20" ry="40" fill="#FFFFFF" stroke="${p.primary}" stroke-width="4"/>
          <ellipse cx="22" cy="58" rx="18" ry="34" transform="rotate(-35 22 58)" fill="#FFFFFF" stroke="${p.primary}" stroke-width="4"/>
          <ellipse cx="68" cy="58" rx="18" ry="34" transform="rotate(35 68 58)" fill="#FFFFFF" stroke="${p.primary}" stroke-width="4"/>
          <circle cx="45" cy="60" r="12" fill="#FDE047"/>
        </g>
        <rect x="314" y="330" width="12" height="72" rx="5" fill="${p.accent}"/>
        <rect x="292" y="352" width="56" height="12" rx="5" fill="${p.accent}"/>`;
      break;

    case 'holy_spirit_dove':
      artwork = `
        <circle cx="320" cy="230" r="145" fill="${p.accent}" opacity="0.18"/>
        <g stroke="${p.accent}" stroke-width="7" stroke-linecap="round" opacity="0.8">
          <line x1="320" y1="45" x2="320" y2="95"/>
          <line x1="175" y1="95" x2="215" y2="135"/>
          <line x1="465" y1="95" x2="425" y2="135"/>
          <line x1="120" y1="230" x2="170" y2="230"/>
          <line x1="470" y1="230" x2="520" y2="230"/>
          <line x1="185" y1="365" x2="225" y2="325"/>
          <line x1="455" y1="365" x2="415" y2="325"/>
        </g>
        <g transform="translate(200 145)" fill="#FFFFFF" stroke="${p.primary}" stroke-width="5">
          <path d="M40 110 C75 40, 155 32, 200 72 C160 95, 130 132, 68 142 Z"/>
          <path d="M90 68 C118 12, 185 10, 222 40 C180 65, 136 74, 90 68 Z"/>
          <circle cx="56" cy="100" r="5" fill="${p.primary}"/>
          <polygon points="36,106 16,112 36,120" fill="${p.accent}" stroke="none"/>
        </g>`;
      break;

    case 'helping_friends':
    default:
      artwork = `
        <path d="M0 385 Q320 350 640 385 L640 480 L0 480 Z" fill="${p.ground}"/>
        <path d="M352 155 C352 132, 320 120, 312 142 C304 120, 272 132, 272 155 C272 182, 312 206, 312 206 C312 206, 352 182, 352 155 Z" fill="#F43F5E"/>
        <g transform="translate(155 215)">
          <circle cx="55" cy="48" r="36" fill="#FDE68A" stroke="#92400E" stroke-width="4"/>
          <path d="M18 100 C18 86, 92 86, 92 100 L102 185 L8 185 Z" fill="${p.primary}"/>
        </g>
        <g transform="translate(365 215)">
          <circle cx="55" cy="48" r="36" fill="#FDE68A" stroke="#92400E" stroke-width="4"/>
          <path d="M18 100 C18 86, 92 86, 92 100 L102 185 L8 185 Z" fill="${p.accent}"/>
        </g>`;
      break;
  }

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 640 480" width="640" height="480"><defs><linearGradient id="bg" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="${p.bgTop}"/><stop offset="100%" stop-color="${p.bgBottom}"/></linearGradient></defs><rect width="640" height="480" rx="24" fill="url(#bg)"/>${clouds}${renderAccent(accentSymbol, p.accent)}${artwork}</svg>`;
}
