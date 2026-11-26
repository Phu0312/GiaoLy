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
  | 'helping_friends'
  | 'guardian_angel'
  | 'advent_candles'
  | 'easter_sunrise';

export type ScenePaletteId = 'sky' | 'gold' | 'emerald' | 'rose' | 'lavender';
export type AccentSymbolId = 'cross' | 'dove' | 'star' | 'heart' | 'sparkle';

export const CATECHISM_SCENE_CATALOG: Record<CatechismSceneId, string> = {
  church_reverence:
    'Nhà thờ Công giáo có tháp chuông, Thánh Giá và em bé cúi đầu nghiêm trang trước cửa nhà thờ (nhà thờ, tôn kính Chúa khi vào/đi ngang qua nhà thờ)',
  holy_name_glory:
    'Bia đá Mười Điều Răn tỏa ánh hào quang vàng ấm (Điều răn, Danh Thánh Thiên Chúa, luật Chúa)',
  baptism_patron:
    'Giếng Rửa Tội với dòng nước thánh, nến Phục Sinh cháy sáng và vầng hào quang thánh bổn mạng (Bí tích Rửa Tội, tên thánh, thánh bổn mạng, Hội Thánh)',
  holy_mass_eucharist:
    'Bàn thờ trang nghiêm với Chén Thánh vàng và Bánh Thánh tỏa sáng (Thánh Lễ, Bí tích Thánh Thể, tôn thờ Thiên Chúa)',
  open_bible_word:
    'Cuốn Kinh Thánh cổ điển mở rộng có dải lụa đỏ và ánh sáng ấm chiếu xuống (Lời Chúa, trích dẫn Kinh Thánh, học giáo lý)',
  praying_child:
    'Em bé thiếu nhi chắp tay cầu nguyện hướng lên Thánh Giá ánh sáng (cầu nguyện, kêu cầu, chúc tụng, tâm tình cầu nguyện)',
  good_shepherd:
    'Cây gậy mục tử, đàn chiên bông trắng trên đồng cỏ xanh dưới nắng ấm (Chúa Giêsu Mục Tử nhân lành, tình thương của Chúa)',
  creation_nature:
    'Mặt trời ấm áp, mây bồng bềnh, đồi cỏ xanh, cây cối và hoa tươi (Thiên Chúa tạo dựng trời đất muôn vật)',
  family_love:
    'Ngôi nhà ấm áp với trái tim yêu thương và ánh nắng dịu (gia đình Công giáo, thảo kính cha mẹ, yêu thương nhau)',
  mary_rosary:
    'Hoa huệ trắng tinh khôi, tràng chuỗi Mân Côi và ánh sao dịu nhẹ (Đức Mẹ Maria, kinh Kính Mừng, Mân Côi)',
  holy_spirit_dove:
    'Chim bồ câu trắng tung cánh giữa 7 tia ánh sáng vàng ấm (Chúa Thánh Thần, Bí tích Thêm Sức, ơn Chúa)',
  helping_friends:
    'Hai bạn nhỏ vui tươi chia sẻ yêu thương bên trái tim ấm áp (thực hành bác ái, sống tốt, giúp đỡ bạn bè)',
  guardian_angel:
    'Thiên thần nhỏ dễ thương với đôi cánh trắng mềm mại, vòng hào quang vàng và ngôi sao dẫn lối (thiên thần bản mệnh, mở đầu bài học, niềm vui thiếu nhi)',
  advent_candles:
    'Vòng lá thông xanh với bốn ngọn nến Mùa Vọng lung linh dưới ngôi sao Bêlem (Mùa Vọng, tỉnh thức chờ đón Chúa Cứu Thế, Giáng Sinh)',
  easter_sunrise:
    'Bình minh Phục Sinh rạng rỡ với Thánh Giá vinh hiển, hoa huệ trắng và ánh nắng vàng (Chúa Phục Sinh, niềm vui cứu độ, đời sống mới)',
};

const PALETTES: Record<
  ScenePaletteId,
  {
    bgTop: string;
    bgBottom: string;
    groundTop: string;
    groundBottom: string;
    primary: string;
    primaryLight: string;
    secondary: string;
    accent: string;
    accentLight: string;
  }
> = {
  sky: {
    bgTop: '#DCEFF8',
    bgBottom: '#FFF9EE',
    groundTop: '#D4E8C5',
    groundBottom: '#B7D3A3',
    primary: '#4A7C96',
    primaryLight: '#B9DDEB',
    secondary: '#7EB0C9',
    accent: '#C79A4B',
    accentLight: '#F7E5AE',
  },
  gold: {
    bgTop: '#F9EBC8',
    bgBottom: '#FFF9EE',
    groundTop: '#D7E7C6',
    groundBottom: '#B8CFA4',
    primary: '#8C6239',
    primaryLight: '#EED9B7',
    secondary: '#C7A46A',
    accent: '#C98A2C',
    accentLight: '#FCE9B5',
  },
  emerald: {
    bgTop: '#E2F0DA',
    bgBottom: '#FFF9EE',
    groundTop: '#C7D9B7',
    groundBottom: '#9FBC8B',
    primary: '#436E4B',
    primaryLight: '#CFE3C3',
    secondary: '#76A17D',
    accent: '#C79A4B',
    accentLight: '#F7E5AE',
  },
  rose: {
    bgTop: '#F7DFE4',
    bgBottom: '#FFF9EE',
    groundTop: '#D6E7C8',
    groundBottom: '#B7CFA6',
    primary: '#9E5262',
    primaryLight: '#EFCBD1',
    secondary: '#CF8A97',
    accent: '#C79A4B',
    accentLight: '#F7E5AE',
  },
  lavender: {
    bgTop: '#EAE1F6',
    bgBottom: '#FFF9EE',
    groundTop: '#D5E5CA',
    groundBottom: '#B6CCA8',
    primary: '#644A87',
    primaryLight: '#DDD0F0',
    secondary: '#967BB8',
    accent: '#D1A047',
    accentLight: '#FCEAB8',
  },
};

function renderAccent(symbol: AccentSymbolId, color: string, light: string): string {
  switch (symbol) {
    case 'cross':
      return `<g transform="translate(542 46)" filter="url(#clayShadow)"><rect x="11" y="0" width="9" height="36" rx="4.5" fill="url(#goldClay)"/><rect x="0" y="10" width="31" height="9" rx="4.5" fill="url(#goldClay)"/></g>`;
    case 'dove':
      return `<g transform="translate(512 48)" filter="url(#clayShadow)"><path d="M10 26 C18 6, 40 4, 52 16 C40 20, 32 28, 18 32 Z" fill="url(#whiteClay)" stroke="${color}" stroke-width="1.8"/><path d="M24 14 C30 2, 46 2, 56 8 C46 14, 36 16, 24 14 Z" fill="url(#whiteClay)" stroke="${color}" stroke-width="1.8"/><circle cx="15" cy="23" r="2" fill="#3D2C1E"/></g>`;
    case 'heart':
      return `<g filter="url(#clayShadow)"><path d="M562 80 C562 66, 541 59, 536 72 C531 59, 510 66, 510 80 C510 96, 536 109, 536 109 C536 109, 562 96, 562 80 Z" fill="#D97282"/><ellipse cx="524" cy="74" rx="5" ry="3" fill="#FFFFFF" opacity="0.45"/></g>`;
    case 'star':
      return `<g filter="url(#clayShadow)"><polygon points="555,42 562,60 581,60 566,71 571,89 555,78 539,89 544,71 529,60 548,60" fill="url(#goldClay)"/><circle cx="552" cy="61" r="4" fill="${light}" opacity="0.65"/></g>`;
    default:
      return `<g fill="url(#goldClay)" filter="url(#clayShadow)"><circle cx="555" cy="62" r="7.5"/><circle cx="578" cy="82" r="4.5"/><circle cx="534" cy="84" r="5.5"/></g>`;
  }
}

/**
 * Renders a soft 3D clay-styled storybook SVG illustration (640x480) with
 * warm radial/linear shading, soft drop shadows, and specular highlights.
 * Pure SVG (zero WebGL, zero <text>, zero <script>).
 */
export function renderCatechismSceneSvg(
  scene: CatechismSceneId,
  paletteId: ScenePaletteId = 'sky',
  accentSymbol: AccentSymbolId = 'sparkle'
): string {
  const p = PALETTES[paletteId] ?? PALETTES.sky;

  const sharedDefs = `
    <defs>
      <linearGradient id="bg" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stop-color="${p.bgTop}"/>
        <stop offset="100%" stop-color="${p.bgBottom}"/>
      </linearGradient>
      <linearGradient id="groundGrad" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stop-color="${p.groundTop}"/>
        <stop offset="100%" stop-color="${p.groundBottom}"/>
      </linearGradient>
      <radialGradient id="whiteClay" cx="35%" cy="30%" r="70%">
        <stop offset="0%" stop-color="#FFFFFF"/>
        <stop offset="72%" stop-color="#FFF7EA"/>
        <stop offset="100%" stop-color="#E6D6C1"/>
      </radialGradient>
      <radialGradient id="goldClay" cx="35%" cy="28%" r="72%">
        <stop offset="0%" stop-color="#FFF5C0"/>
        <stop offset="55%" stop-color="#F2CE74"/>
        <stop offset="100%" stop-color="#C4933F"/>
      </radialGradient>
      <radialGradient id="skinClay" cx="36%" cy="30%" r="70%">
        <stop offset="0%" stop-color="#FFF2E6"/>
        <stop offset="65%" stop-color="#FADBC5"/>
        <stop offset="100%" stop-color="#E5B796"/>
      </radialGradient>
      <radialGradient id="hairClay" cx="35%" cy="28%" r="70%">
        <stop offset="0%" stop-color="#8A6548"/>
        <stop offset="70%" stop-color="#684932"/>
        <stop offset="100%" stop-color="#4A3221"/>
      </radialGradient>
      <linearGradient id="primaryClay" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stop-color="${p.secondary}"/>
        <stop offset="100%" stop-color="${p.primary}"/>
      </linearGradient>
      <filter id="clayShadow" x="-12%" y="-12%" width="124%" height="128%">
        <feDropShadow dx="0" dy="6" stdDeviation="6" flood-color="#5B4636" flood-opacity="0.16"/>
      </filter>
    </defs>`;

  const clouds = `
    <g filter="url(#clayShadow)" opacity="0.92">
      <ellipse cx="112" cy="84" rx="46" ry="19" fill="url(#whiteClay)"/>
      <ellipse cx="92" cy="72" rx="26" ry="16" fill="url(#whiteClay)"/>
      <ellipse cx="136" cy="73" rx="28" ry="17" fill="url(#whiteClay)"/>
      <ellipse cx="472" cy="108" rx="40" ry="16" fill="url(#whiteClay)"/>
      <ellipse cx="496" cy="99" rx="24" ry="14" fill="url(#whiteClay)"/>
    </g>`;

  let artwork = '';
  switch (scene) {
    case 'church_reverence':
      artwork = `
        <path d="M0 375 Q320 332 640 375 L640 480 L0 480 Z" fill="url(#groundGrad)"/>
        <path d="M242 480 L284 366 L356 366 L398 480 Z" fill="#F5E3BE" opacity="0.85"/>
        <g filter="url(#clayShadow)">
          <rect x="202" y="196" width="236" height="174" rx="18" fill="url(#whiteClay)" stroke="${p.primary}" stroke-width="3"/>
          <polygon points="180,202 320,104 460,202" fill="url(#primaryClay)"/>
          <rect x="292" y="66" width="56" height="58" rx="12" fill="url(#whiteClay)" stroke="${p.primary}" stroke-width="3"/>
          <rect x="315" y="22" width="10" height="46" rx="5" fill="url(#goldClay)"/>
          <rect x="300" y="36" width="40" height="10" rx="5" fill="url(#goldClay)"/>
          <circle cx="320" cy="160" r="22" fill="${p.primaryLight}" stroke="url(#goldClay)" stroke-width="4"/>
          <path d="M288 370 L288 282 A32 32 0 0 1 352 282 L352 370 Z" fill="url(#goldClay)"/>
          <rect x="226" y="242" width="38" height="56" rx="19" fill="${p.primaryLight}" stroke="${p.secondary}" stroke-width="2.5"/>
          <rect x="376" y="242" width="38" height="56" rx="19" fill="${p.primaryLight}" stroke="${p.secondary}" stroke-width="2.5"/>
        </g>
        <g transform="translate(118 298)" filter="url(#clayShadow)">
          <circle cx="38" cy="28" r="23" fill="url(#skinClay)"/>
          <path d="M16 24 C18 6, 58 6, 60 24 C48 16, 28 16, 16 24 Z" fill="url(#hairClay)"/>
          <path d="M14 56 C14 47, 62 47, 62 56 L68 118 L8 118 Z" fill="url(#primaryClay)"/>
          <ellipse cx="48" cy="76" rx="10" ry="7" fill="url(#skinClay)"/>
        </g>`;
      break;

    case 'holy_name_glory':
      artwork = `
        <circle cx="320" cy="212" r="148" fill="${p.accentLight}" opacity="0.5"/>
        <circle cx="320" cy="212" r="106" fill="${p.accentLight}" opacity="0.65"/>
        <path d="M0 392 Q320 350 640 392 L640 480 L0 480 Z" fill="url(#groundGrad)"/>
        <g filter="url(#clayShadow)">
          <path d="M206 152 A54 54 0 0 1 314 152 L314 366 L206 366 Z" fill="url(#whiteClay)" stroke="${p.primary}" stroke-width="3.5"/>
          <path d="M326 152 A54 54 0 0 1 434 152 L434 366 L326 366 Z" fill="url(#whiteClay)" stroke="${p.primary}" stroke-width="3.5"/>
          <rect x="232" y="188" width="58" height="11" rx="5.5" fill="url(#goldClay)"/>
          <rect x="232" y="218" width="58" height="11" rx="5.5" fill="${p.secondary}"/>
          <rect x="232" y="248" width="44" height="11" rx="5.5" fill="${p.secondary}"/>
          <rect x="350" y="188" width="58" height="11" rx="5.5" fill="${p.secondary}"/>
          <rect x="350" y="218" width="58" height="11" rx="5.5" fill="${p.secondary}"/>
          <rect x="350" y="248" width="58" height="11" rx="5.5" fill="${p.secondary}"/>
          <rect x="350" y="278" width="42" height="11" rx="5.5" fill="${p.secondary}"/>
          <rect x="314" y="72" width="12" height="58" rx="6" fill="url(#goldClay)"/>
          <rect x="294" y="91" width="52" height="12" rx="6" fill="url(#goldClay)"/>
        </g>`;
      break;

    case 'baptism_patron':
      artwork = `
        <path d="M0 396 Q320 362 640 396 L640 480 L0 480 Z" fill="url(#groundGrad)"/>
        <circle cx="320" cy="148" r="82" fill="${p.accentLight}" opacity="0.55"/>
        <g filter="url(#clayShadow)">
          <ellipse cx="320" cy="276" rx="122" ry="30" fill="#9ACBE3" stroke="${p.primary}" stroke-width="3.5"/>
          <path d="M208 278 C218 355, 255 376, 290 386 L290 420 L350 420 L350 386 C385 376, 422 355, 432 278 Z" fill="url(#whiteClay)" stroke="${p.primary}" stroke-width="3.5"/>
          <rect x="258" y="418" width="124" height="22" rx="11" fill="url(#primaryClay)"/>
          <path d="M320 138 C340 174, 346 198, 320 214 C294 198, 300 174, 320 138 Z" fill="#6BB3D9"/>
          <ellipse cx="313" cy="182" rx="5" ry="10" fill="#FFFFFF" opacity="0.55"/>
        </g>
        <g transform="translate(466 186)" filter="url(#clayShadow)">
          <rect x="14" y="56" width="34" height="166" rx="10" fill="url(#whiteClay)" stroke="url(#goldClay)" stroke-width="3"/>
          <rect x="28" y="96" width="6" height="38" rx="3" fill="url(#goldClay)"/>
          <rect x="18" y="108" width="26" height="6" rx="3" fill="url(#goldClay)"/>
          <path d="M31 8 C46 26, 46 46, 31 55 C16 46, 16 26, 31 8 Z" fill="url(#goldClay)"/>
          <path d="M31 22 C38 32, 38 44, 31 49 C24 44, 24 32, 31 22 Z" fill="#FFFBE0"/>
        </g>`;
      break;

    case 'holy_mass_eucharist':
      artwork = `
        <circle cx="320" cy="148" r="96" fill="${p.accentLight}" opacity="0.6"/>
        <g filter="url(#clayShadow)">
          <rect x="74" y="344" width="492" height="136" rx="20" fill="url(#whiteClay)" stroke="${p.secondary}" stroke-width="3"/>
          <rect x="74" y="344" width="492" height="28" rx="10" fill="url(#primaryClay)" opacity="0.35"/>
          <circle cx="320" cy="148" r="54" fill="url(#whiteClay)" stroke="url(#goldClay)" stroke-width="4.5"/>
          <rect x="315" y="118" width="10" height="60" rx="5" fill="url(#goldClay)"/>
          <rect x="296" y="138" width="48" height="10" rx="5" fill="url(#goldClay)"/>
          <path d="M248 216 L392 216 C390 278, 358 308, 320 312 C282 308, 250 278, 248 216 Z" fill="url(#goldClay)"/>
          <ellipse cx="294" cy="248" rx="12" ry="26" fill="#FFFFFF" opacity="0.35"/>
          <rect x="308" y="308" width="24" height="44" rx="8" fill="url(#goldClay)"/>
          <ellipse cx="320" cy="356" rx="62" ry="14" fill="url(#goldClay)"/>
        </g>`;
      break;

    case 'open_bible_word':
      artwork = `
        <circle cx="320" cy="175" r="138" fill="${p.accentLight}" opacity="0.55"/>
        <path d="M0 392 Q320 355 640 392 L640 480 L0 480 Z" fill="url(#groundGrad)"/>
        <g transform="translate(115 166)" filter="url(#clayShadow)">
          <path d="M14 52 C92 32, 165 38, 205 68 L205 244 C165 216, 92 210, 14 228 Z" fill="#8C6239"/>
          <path d="M396 52 C318 32, 245 38, 205 68 L205 244 C245 216, 318 210, 396 228 Z" fill="#8C6239"/>
          <path d="M22 44 C95 25, 165 32, 205 62 L205 234 C165 208, 95 202, 22 220 Z" fill="url(#whiteClay)" stroke="#C7A46A" stroke-width="3"/>
          <path d="M388 44 C315 25, 245 32, 205 62 L205 234 C245 208, 315 202, 388 220 Z" fill="url(#whiteClay)" stroke="#C7A46A" stroke-width="3"/>
          <path d="M196 62 L214 62 L214 276 L205 258 L196 276 Z" fill="#B84A58"/>
          <g stroke="${p.secondary}" stroke-width="6" stroke-linecap="round">
            <line x1="56" y1="96" x2="170" y2="106"/>
            <line x1="56" y1="130" x2="170" y2="140"/>
            <line x1="56" y1="164" x2="148" y2="172"/>
            <line x1="240" y1="106" x2="354" y2="96"/>
            <line x1="240" y1="140" x2="354" y2="130"/>
            <line x1="240" y1="172" x2="334" y2="164"/>
          </g>
        </g>
        <g filter="url(#clayShadow)">
          <rect x="314" y="58" width="12" height="58" rx="6" fill="url(#goldClay)"/>
          <rect x="294" y="76" width="52" height="12" rx="6" fill="url(#goldClay)"/>
        </g>`;
      break;

    case 'praying_child':
      artwork = `
        <path d="M0 386 Q320 346 640 386 L640 480 L0 480 Z" fill="url(#groundGrad)"/>
        <circle cx="436" cy="138" r="84" fill="${p.accentLight}" opacity="0.6"/>
        <g filter="url(#clayShadow)">
          <rect x="430" y="86" width="12" height="96" rx="6" fill="url(#goldClay)"/>
          <rect x="400" y="114" width="72" height="12" rx="6" fill="url(#goldClay)"/>
        </g>
        <g transform="translate(172 176)" filter="url(#clayShadow)">
          <circle cx="95" cy="70" r="52" fill="url(#skinClay)"/>
          <path d="M44 62 C50 12, 140 12, 146 62 C122 44, 68 44, 44 62 Z" fill="url(#hairClay)"/>
          <path d="M73 74 Q81 82 89 74" fill="none" stroke="#4A3221" stroke-width="4" stroke-linecap="round"/>
          <path d="M103 74 Q111 82 119 74" fill="none" stroke="#4A3221" stroke-width="4" stroke-linecap="round"/>
          <ellipse cx="64" cy="86" rx="8" ry="4.5" fill="#EFCBD1"/>
          <ellipse cx="126" cy="86" rx="8" ry="4.5" fill="#EFCBD1"/>
          <path d="M84 95 Q95 104 106 95" fill="none" stroke="#5B4636" stroke-width="3.8" stroke-linecap="round"/>
          <path d="M35 135 C35 118, 155 118, 155 135 L168 254 L22 254 Z" fill="url(#primaryClay)"/>
          <path d="M95 148 L122 192 L95 204 L68 192 Z" fill="url(#skinClay)"/>
        </g>`;
      break;

    case 'good_shepherd':
      artwork = `
        <circle cx="520" cy="92" r="48" fill="url(#goldClay)" filter="url(#clayShadow)"/>
        <path d="M0 332 Q180 282 360 326 T640 316 L640 480 L0 480 Z" fill="url(#groundGrad)"/>
        <path d="M182 142 L182 392 M182 142 C182 100, 234 100, 234 142" fill="none" stroke="#8C6239" stroke-width="13" stroke-linecap="round" filter="url(#clayShadow)"/>
        <g transform="translate(268 272)" filter="url(#clayShadow)">
          <rect x="48" y="96" width="11" height="34" rx="5" fill="#684932"/>
          <rect x="98" y="96" width="11" height="34" rx="5" fill="#684932"/>
          <ellipse cx="76" cy="64" rx="60" ry="40" fill="url(#whiteClay)"/>
          <circle cx="48" cy="42" r="24" fill="url(#whiteClay)"/>
          <circle cx="84" cy="34" r="26" fill="url(#whiteClay)"/>
          <circle cx="114" cy="52" r="22" fill="url(#whiteClay)"/>
          <circle cx="24" cy="56" r="21" fill="url(#skinClay)"/>
          <circle cx="19" cy="53" r="3" fill="#3D2C1E"/>
        </g>`;
      break;

    case 'creation_nature':
      artwork = `
        <circle cx="132" cy="112" r="52" fill="url(#goldClay)" filter="url(#clayShadow)"/>
        <path d="M0 338 L172 206 L334 338 Z" fill="${p.secondary}" opacity="0.55"/>
        <path d="M220 348 L422 186 L640 348 Z" fill="${p.primary}" opacity="0.45"/>
        <path d="M0 342 Q320 296 640 342 L640 480 L0 480 Z" fill="url(#groundGrad)"/>
        <g transform="translate(458 238)" filter="url(#clayShadow)">
          <rect x="36" y="76" width="22" height="78" rx="8" fill="#8C6239"/>
          <circle cx="47" cy="50" r="46" fill="#76A878"/>
          <circle cx="20" cy="66" r="28" fill="#95C196"/>
          <circle cx="74" cy="66" r="28" fill="#5B8F5E"/>
        </g>
        <g filter="url(#clayShadow)">
          <circle cx="160" cy="396" r="11" fill="#E38B98"/>
          <circle cx="236" cy="416" r="10" fill="#F2CE74"/>
          <circle cx="388" cy="406" r="11" fill="#E38B98"/>
        </g>`;
      break;

    case 'family_love':
      artwork = `
        <path d="M0 386 Q320 350 640 386 L640 480 L0 480 Z" fill="url(#groundGrad)"/>
        <g filter="url(#clayShadow)">
          <rect x="176" y="216" width="288" height="176" rx="18" fill="url(#whiteClay)" stroke="${p.primary}" stroke-width="3.5"/>
          <polygon points="150,222 320,104 490,222" fill="url(#primaryClay)"/>
          <path d="M320 218 C320 198, 290 188, 282 208 C274 188, 244 198, 244 218 C244 242, 282 262, 282 262 C282 262, 320 242, 320 218 Z" transform="translate(38 42)" fill="#D97282"/>
          <rect x="206" y="262" width="48" height="48" rx="12" fill="${p.primaryLight}" stroke="${p.secondary}" stroke-width="3"/>
          <rect x="386" y="262" width="48" height="48" rx="12" fill="${p.primaryLight}" stroke="${p.secondary}" stroke-width="3"/>
        </g>`;
      break;

    case 'mary_rosary':
      artwork = `
        <circle cx="320" cy="212" r="134" fill="${p.primaryLight}" opacity="0.5"/>
        <circle cx="320" cy="215" r="96" fill="none" stroke="url(#goldClay)" stroke-width="11" stroke-dasharray="2 24" stroke-linecap="round" filter="url(#clayShadow)"/>
        <g transform="translate(275 152)" filter="url(#clayShadow)">
          <ellipse cx="45" cy="40" rx="20" ry="40" fill="url(#whiteClay)"/>
          <ellipse cx="22" cy="58" rx="18" ry="34" transform="rotate(-35 22 58)" fill="url(#whiteClay)"/>
          <ellipse cx="68" cy="58" rx="18" ry="34" transform="rotate(35 68 58)" fill="url(#whiteClay)"/>
          <circle cx="45" cy="60" r="12" fill="url(#goldClay)"/>
        </g>
        <g filter="url(#clayShadow)">
          <rect x="314" y="330" width="12" height="72" rx="6" fill="url(#goldClay)"/>
          <rect x="292" y="352" width="56" height="12" rx="6" fill="url(#goldClay)"/>
        </g>`;
      break;

    case 'holy_spirit_dove':
      artwork = `
        <circle cx="320" cy="230" r="148" fill="${p.accentLight}" opacity="0.55"/>
        <g stroke="url(#goldClay)" stroke-width="7" stroke-linecap="round" opacity="0.85">
          <line x1="320" y1="45" x2="320" y2="95"/>
          <line x1="175" y1="95" x2="215" y2="135"/>
          <line x1="465" y1="95" x2="425" y2="135"/>
          <line x1="120" y1="230" x2="170" y2="230"/>
          <line x1="470" y1="230" x2="520" y2="230"/>
          <line x1="185" y1="365" x2="225" y2="325"/>
          <line x1="455" y1="365" x2="415" y2="325"/>
        </g>
        <g transform="translate(200 145)" filter="url(#clayShadow)">
          <path d="M40 110 C75 40, 155 32, 200 72 C160 95, 130 132, 68 142 Z" fill="url(#whiteClay)" stroke="${p.secondary}" stroke-width="2.5"/>
          <path d="M90 68 C118 12, 185 10, 222 40 C180 65, 136 74, 90 68 Z" fill="url(#whiteClay)" stroke="${p.secondary}" stroke-width="2.5"/>
          <circle cx="56" cy="100" r="4.5" fill="#3D2C1E"/>
          <polygon points="36,106 16,112 36,120" fill="url(#goldClay)"/>
        </g>`;
      break;

    case 'guardian_angel':
      artwork = `
        <path d="M0 392 Q320 352 640 392 L640 480 L0 480 Z" fill="url(#groundGrad)"/>
        <circle cx="320" cy="216" r="142" fill="${p.accentLight}" opacity="0.5"/>
        <g transform="translate(190 92)" filter="url(#clayShadow)">
          <ellipse cx="130" cy="26" rx="46" ry="13" fill="none" stroke="url(#goldClay)" stroke-width="10"/>
          <path d="M68 142 C18 110, 10 168, 48 184 C30 198, 56 216, 86 192 Z" fill="url(#whiteClay)"/>
          <path d="M192 142 C242 110, 250 168, 212 184 C230 198, 204 216, 174 192 Z" fill="url(#whiteClay)"/>
          <path d="M82 162 C82 148, 178 148, 178 162 L194 256 C194 266, 66 266, 66 256 Z" fill="url(#primaryClay)"/>
          <circle cx="130" cy="108" r="52" fill="url(#skinClay)"/>
          <path d="M78 102 C74 58, 106 46, 130 50 C154 46, 186 58, 182 102 C170 78, 150 74, 130 76 C110 74, 90 78, 78 102 Z" fill="url(#hairClay)"/>
          <circle cx="110" cy="108" r="6" fill="#3D2C1E"/>
          <circle cx="150" cy="108" r="6" fill="#3D2C1E"/>
          <circle cx="112" cy="106" r="2" fill="#FFFFFF"/>
          <circle cx="152" cy="106" r="2" fill="#FFFFFF"/>
          <ellipse cx="94" cy="122" rx="9" ry="5" fill="#EFCBD1"/>
          <ellipse cx="166" cy="122" rx="9" ry="5" fill="#EFCBD1"/>
          <path d="M115 126 Q130 139 145 126" fill="none" stroke="#5B4636" stroke-width="4.5" stroke-linecap="round"/>
          <ellipse cx="130" cy="204" rx="18" ry="11" fill="url(#skinClay)"/>
        </g>`;
      break;

    case 'advent_candles':
      artwork = `
        <circle cx="320" cy="110" r="68" fill="${p.accentLight}" opacity="0.65"/>
        <polygon points="320,56 330,86 362,86 336,104 346,134 320,116 294,134 304,104 278,86 310,86" fill="url(#goldClay)" filter="url(#clayShadow)"/>
        <g filter="url(#clayShadow)">
          <ellipse cx="320" cy="378" rx="188" ry="44" fill="#6F9A67" stroke="#4D7347" stroke-width="6"/>
          <rect x="182" y="226" width="42" height="142" rx="10" fill="#7D5BA6"/>
          <rect x="256" y="204" width="42" height="164" rx="10" fill="#7D5BA6"/>
          <rect x="342" y="212" width="42" height="156" rx="10" fill="#DFA2B0"/>
          <rect x="416" y="232" width="42" height="136" rx="10" fill="#7D5BA6"/>
          <path d="M203 182 C216 198, 216 216, 203 224 C190 216, 190 198, 203 182 Z" fill="url(#goldClay)"/>
          <path d="M277 160 C290 176, 290 194, 277 202 C264 194, 264 176, 277 160 Z" fill="url(#goldClay)"/>
          <path d="M363 168 C376 184, 376 202, 363 210 C350 202, 350 184, 363 168 Z" fill="url(#goldClay)"/>
          <path d="M437 188 C450 204, 450 222, 437 230 C424 222, 424 204, 437 188 Z" fill="url(#goldClay)"/>
        </g>`;
      break;

    case 'easter_sunrise':
      artwork = `
        <circle cx="320" cy="300" r="168" fill="${p.accentLight}" opacity="0.7"/>
        <circle cx="320" cy="300" r="118" fill="url(#goldClay)" opacity="0.55"/>
        <path d="M0 366 Q320 318 640 366 L640 480 L0 480 Z" fill="url(#groundGrad)"/>
        <g filter="url(#clayShadow)">
          <rect x="308" y="112" width="24" height="226" rx="10" fill="url(#goldClay)"/>
          <rect x="246" y="164" width="148" height="24" rx="10" fill="url(#goldClay)"/>
          <g transform="translate(168 308)">
            <ellipse cx="36" cy="36" rx="16" ry="32" fill="url(#whiteClay)"/>
            <ellipse cx="18" cy="48" rx="14" ry="26" transform="rotate(-32 18 48)" fill="url(#whiteClay)"/>
            <ellipse cx="54" cy="48" rx="14" ry="26" transform="rotate(32 54 48)" fill="url(#whiteClay)"/>
            <circle cx="36" cy="50" r="9" fill="url(#goldClay)"/>
          </g>
          <g transform="translate(402 308)">
            <ellipse cx="36" cy="36" rx="16" ry="32" fill="url(#whiteClay)"/>
            <ellipse cx="18" cy="48" rx="14" ry="26" transform="rotate(-32 18 48)" fill="url(#whiteClay)"/>
            <ellipse cx="54" cy="48" rx="14" ry="26" transform="rotate(32 54 48)" fill="url(#whiteClay)"/>
            <circle cx="36" cy="50" r="9" fill="url(#goldClay)"/>
          </g>
        </g>`;
      break;

    case 'helping_friends':
    default:
      artwork = `
        <path d="M0 385 Q320 350 640 385 L640 480 L0 480 Z" fill="url(#groundGrad)"/>
        <g filter="url(#clayShadow)">
          <path d="M356 155 C356 130, 322 118, 314 140 C306 118, 272 130, 272 155 C272 184, 314 208, 314 208 C314 208, 356 184, 356 155 Z" fill="#D97282"/>
          <g transform="translate(152 212)">
            <circle cx="55" cy="48" r="36" fill="url(#skinClay)"/>
            <path d="M22 42 C24 14, 86 14, 88 42 C72 30, 38 30, 22 42 Z" fill="url(#hairClay)"/>
            <path d="M18 100 C18 86, 92 86, 92 100 L102 185 L8 185 Z" fill="url(#primaryClay)"/>
          </g>
          <g transform="translate(366 212)">
            <circle cx="55" cy="48" r="36" fill="url(#skinClay)"/>
            <path d="M22 42 C24 14, 86 14, 88 42 C72 30, 38 30, 22 42 Z" fill="url(#hairClay)"/>
            <path d="M18 100 C18 86, 92 86, 92 100 L102 185 L8 185 Z" fill="url(#goldClay)"/>
          </g>
        </g>`;
      break;
  }

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 640 480" width="640" height="480">${sharedDefs}<rect width="640" height="480" rx="28" fill="url(#bg)"/>${clouds}${renderAccent(accentSymbol, p.primary, p.accentLight)}${artwork}</svg>`;
}
