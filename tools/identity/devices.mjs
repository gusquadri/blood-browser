// What devices that people really use look like to a page. Every entry goes together: a screen with the graphics,
// processors and memory it is sold with, a system with its own fonts and voices.

const angle = (maker, card) => ({ gpu_vendor: `Google Inc. (${maker})`, gpu_renderer: `ANGLE (${maker}, ${card} Direct3D11 vs_5_0 ps_5_0, D3D11)` });
const nvidia = (name, id) => angle('NVIDIA', `NVIDIA GeForce ${name} (0x0000${id})`);
const intel = (name, id) => angle('Intel', `Intel(R) ${name} (0x0000${id})`);
const amd = (name, id) => angle('AMD', `AMD Radeon${name} (0x0000${id})`);
const apple = chip => ({ gpu_vendor: 'Google Inc. (Apple)', gpu_renderer: `ANGLE (Apple, ANGLE Metal Renderer: Apple ${chip}, Unspecified Version)` });
const mesa = (maker, card) => ({ gpu_vendor: `Google Inc. (${maker})`, gpu_renderer: `ANGLE (${maker}, ${card})` });

/**
 * `share` is how often one is picked. `screen` is in CSS pixels at `scale`. Chrome tells at most 32 GB of memory, in powers of two.
 */
export const DEVICES = {
  Windows: [
    // Desktops with one screen.
    { share: 4, screen: [1920, 1080], scale: 1, cores: [12, 16], memory: [16, 32], gpus: [nvidia('RTX 3060', '2504'), nvidia('RTX 4060', '2882'), nvidia('GTX 1660 SUPER', '21C4'), nvidia('GTX 1650', '1F82')] },
    { share: 2, screen: [1920, 1080], scale: 1, cores: [6, 8, 12], memory: [8, 16], gpus: [intel('UHD Graphics 630', '3E92'), intel('UHD Graphics 770', '4680')] },
    { share: 3, screen: [2560, 1440], scale: 1, cores: [12, 16, 24], memory: [16, 32], gpus: [nvidia('RTX 4070', '2786'), nvidia('RTX 3070', '2484'), nvidia('RTX 3060', '2504'), amd(' RX 6600', '73FF')] },
    // Laptops, which Windows shows larger.
    { share: 5, screen: [1536, 864], scale: 1.25, cores: [8, 12], memory: [8, 16], gpus: [intel('Iris(R) Xe Graphics', '9A49'), intel('Iris(R) Xe Graphics', '46A6'), intel('Iris(R) Xe Graphics', 'A7A0'), intel('UHD Graphics', '46A3')] },
    { share: 2, screen: [1536, 864], scale: 1.25, cores: [12, 16], memory: [8, 16], gpus: [amd('(TM) Graphics', '1638'), amd('(TM) Graphics', '15E7'), amd('(TM) Graphics', '164C')] },
    { share: 2, screen: [1920, 1080], scale: 1, cores: [12, 16, 20], memory: [16], gpus: [nvidia('RTX 3060 Laptop GPU', '2520'), nvidia('RTX 4060 Laptop GPU', '28E0'), nvidia('RTX 3050 Laptop GPU', '25A2')] },
    { share: 1, screen: [1366, 768], scale: 1, cores: [8], memory: [8], gpus: [intel('UHD Graphics 620', '5917')] },
  ],
  macOS: [
    { share: 4, screen: [1470, 956], top: 37, scale: 2, cores: [8], memory: [8, 16], gpus: [apple('M2'), apple('M3')] },
    { share: 2, screen: [1470, 956], top: 37, scale: 2, cores: [10], memory: [16, 32], gpus: [apple('M4')] },
    { share: 2, screen: [1710, 1112], top: 38, scale: 2, cores: [10], memory: [16, 32], gpus: [apple('M4')] },
    { share: 2, screen: [1440, 900], top: 25, scale: 2, cores: [8], memory: [8, 16], gpus: [apple('M1')] },
    { share: 2, screen: [1512, 982], top: 38, scale: 2, cores: [10], memory: [16], gpus: [apple('M1 Pro'), apple('M2 Pro')] },
    { share: 1, screen: [1512, 982], top: 38, scale: 2, cores: [12], memory: [16, 32], gpus: [apple('M3 Pro'), apple('M4 Pro')] },
    { share: 1, screen: [1728, 1117], top: 38, scale: 2, cores: [10], memory: [16, 32], gpus: [apple('M1 Pro'), apple('M1 Max')] },
  ],
  Linux: [
    { share: 2, screen: [1920, 1080], top: 32, scale: 1, cores: [8, 12], memory: [16], gpus: [mesa('Intel', 'Mesa Intel(R) UHD Graphics 620 (KBL GT2), OpenGL 4.6'), mesa('Intel', 'Mesa Intel(R) Xe Graphics (TGL GT2), OpenGL 4.6')] },
    { share: 1, screen: [2560, 1440], top: 32, scale: 1, cores: [12, 16], memory: [32], gpus: [mesa('NVIDIA Corporation', 'NVIDIA GeForce RTX 3060/PCIe/SSE2, OpenGL 4.5.0')] },
  ],
};

/** `platformVersion` of client hints, the commonest several times. Windows 11 24H2 calls itself 19, 23H2 15. */
export const SYSTEM_VERSIONS = { Windows: ['19.0.0', '19.0.0', '19.0.0', '15.0.0'], macOS: ['27.3.1', '27.3.1', '27.2.0', '26.2.0'], Linux: [''] };

/** Families of Windows 11 (learn.microsoft.com/typography/fonts/windows_11_font_list), with the names some of their weights go by. */
export const WINDOWS_FONTS = [
  'Arial|Arial Black|Bahnschrift|Calibri|Calibri Light|Cambria|Cambria Math|Candara|Candara Light|Cascadia Code|Cascadia Mono|Comic Sans MS|',
  'Consolas|Constantia|Corbel|Corbel Light|Courier New|Ebrima|Franklin Gothic|Franklin Gothic Medium|Gabriola|Gadugi|Georgia|',
  'HoloLens MDL2 Assets|Impact|Ink Free|Javanese Text|Leelawadee UI|Leelawadee UI Semilight|Lucida Console|Lucida Sans Unicode|Malgun Gothic|',
  'Malgun Gothic Semilight|Marlett|Microsoft Himalaya|Microsoft JhengHei|Microsoft JhengHei Light|Microsoft JhengHei UI|Microsoft New Tai Lue|',
  'Microsoft PhagsPa|Microsoft Sans Serif|Microsoft Tai Le|Microsoft YaHei|Microsoft YaHei Light|Microsoft YaHei UI|Microsoft Yi Baiti|',
  'MingLiU-ExtB|MingLiU_HKSCS-ExtB|Mongolian Baiti|MS Gothic|MS PGothic|MS UI Gothic|MV Boli|Myanmar Text|Nirmala UI|Nirmala UI Semilight|',
  'NSimSun|Palatino Linotype|PMingLiU-ExtB|Segoe Fluent Icons|Segoe MDL2 Assets|Segoe Print|Segoe Script|Segoe UI|Segoe UI Black|Segoe UI Emoji|',
  'Segoe UI Historic|Segoe UI Light|Segoe UI Semibold|Segoe UI Semilight|Segoe UI Symbol|Segoe UI Variable|Segoe UI Variable Display|',
  'Segoe UI Variable Small|Segoe UI Variable Text|SimSun|SimSun-ExtB|Sitka|Sitka Banner|Sitka Display|Sitka Heading|Sitka Small|Sitka Subheading|',
  'Sitka Text|Sylfaen|Symbol|Tahoma|Times New Roman|Trebuchet MS|Verdana|Webdings|Wingdings|Yu Gothic|Yu Gothic Light|Yu Gothic Medium|Yu Gothic UI',
].join('').split('|');

/** What Windows adds for a language of its user. */
export const WINDOWS_LANGUAGE_FONTS = {
  ar: 'Aldhabi|Andalus|Arabic Typesetting|Sakkal Majalla|Simplified Arabic|Traditional Arabic', he: 'Aharoni|David|FrankRuehl|Gisha|Levenim MT|Miriam|Narkisim|Rod',
  hi: 'Aparajita|Kokila|Mangal|Sanskrit Text|Utsaah', ja: 'BIZ UDGothic|BIZ UDMincho|BIZ UDPGothic|BIZ UDPMincho|Meiryo|Meiryo UI|MS Mincho|MS PMincho|UD Digi Kyokasho|Yu Mincho',
  ko: 'Batang|BatangChe|Dotum|DotumChe|Gulim|GulimChe|Gungsuh|GungsuhChe', th: 'Angsana New|AngsanaUPC|Browallia New|BrowalliaUPC|Cordia New|CordiaUPC|Leelawadee',
  'zh-CN': 'DengXian|DengXian Light|FangSong|KaiTi|SimHei', 'zh-TW': 'DFKai-SB|MingLiU|PMingLiU|MingLiU_HKSCS',
};

/** What an installed Office adds. Not everybody has it, which tells one identity from another. */
export const OFFICE_FONTS = [
  'Agency FB|Algerian|Arial Narrow|Arial Rounded MT Bold|Baskerville Old Face|Bauhaus 93|Bell MT|Berlin Sans FB|Bernard MT Condensed|Bodoni MT|',
  'Book Antiqua|Bookman Old Style|Bookshelf Symbol 7|Britannic Bold|Broadway|Brush Script MT|Californian FB|Castellar|Centaur|Century|Century Gothic|',
  'Century Schoolbook|Colonna MT|Cooper Black|Copperplate Gothic Bold|Curlz MT|Elephant|Engravers MT|Eras Bold ITC|Footlight MT Light|Forte|',
  'Freestyle Script|French Script MT|Garamond|Gigi|Gill Sans MT|Goudy Old Style|Haettenschweiler|Harrington|High Tower Text|Imprint MT Shadow|',
  'Jokerman|Kristen ITC|Lucida Bright|Lucida Calligraphy|Lucida Fax|Lucida Handwriting|Lucida Sans|Lucida Sans Typewriter|Magneto|Maiandra GD|',
  'Mistral|Modern No. 20|Monotype Corsiva|MS Outlook|MS Reference Sans Serif|MS Reference Specialty|MT Extra|Niagara Solid|Old English Text MT|',
  'Onyx|Palace Script MT|Papyrus|Parchment|Perpetua|Playbill|Poor Richard|Pristina|Ravie|Rockwell|Script MT Bold|Showcard Gothic|Snap ITC|Stencil|',
  'Tempus Sans ITC|Tw Cen MT|Viner Hand ITC|Vivaldi|Vladimir Script|Wide Latin|Wingdings 2|Wingdings 3',
].join('').split('|');

/** Ubuntu 24.04. */
export const LINUX_FONTS = [
  'C059|D050000L|DejaVu Sans|DejaVu Sans Mono|DejaVu Serif|Droid Sans Fallback|Liberation Mono|Liberation Sans|Liberation Sans Narrow|Liberation Serif|',
  'Nimbus Mono PS|Nimbus Roman|Nimbus Sans|Nimbus Sans Narrow|Noto Color Emoji|Noto Mono|Noto Sans CJK HK|Noto Sans CJK JP|Noto Sans CJK KR|',
  'Noto Sans CJK SC|Noto Sans CJK TC|Noto Sans Mono|Noto Serif CJK JP|Noto Serif CJK SC|OpenSymbol|P052|Standard Symbols PS|Ubuntu|Ubuntu Mono|Ubuntu Sans|',
  'Ubuntu Sans Mono|URW Bookman|URW Gothic|Z003',
].join('').split('|');

/** The voices Windows installs with a language: `Microsoft Zira - English (United States)`. */
export const WINDOWS_VOICES = {
  'en-US': 'David|Mark|Zira', 'en-GB': 'George|Hazel|Susan', 'en-AU': 'Catherine|James', 'en-CA': 'Linda|Richard', 'en-IN': 'Heera|Ravi', 'en-IE': 'Sean',
  'pt-BR': 'Daniel|Maria', 'pt-PT': 'Helia', 'es-ES': 'Helena|Laura|Pablo', 'es-MX': 'Raul|Sabina', 'fr-FR': 'Hortense|Julie|Paul', 'fr-CA': 'Caroline|Claude|Nathalie',
  'de-DE': 'Hedda|Katja|Stefan', 'de-AT': 'Michael', 'de-CH': 'Karsten', 'it-IT': 'Cosimo|Elsa', 'nl-NL': 'Frank', 'nl-BE': 'Bart', 'pl-PL': 'Adam|Paulina',
  'ru-RU': 'Irina|Pavel', 'tr-TR': 'Tolga', 'sv-SE': 'Bengt', 'da-DK': 'Helle', 'nb-NO': 'Jon', 'fi-FI': 'Heidi', 'cs-CZ': 'Jakub', 'hu-HU': 'Szabolcs', 'el-GR': 'Stefanos',
  'ro-RO': 'Andrei', 'sk-SK': 'Filip', 'hr-HR': 'Matej', 'bg-BG': 'Ivan', 'he-IL': 'Asaf', 'ar-SA': 'Naayf', 'hi-IN': 'Hemant|Kalpana', 'id-ID': 'Andika', 'vi-VN': 'An', 'th-TH': 'Pattara',
  'ja-JP': 'Ayumi|Haruka|Ichiro|Sayaka', 'ko-KR': 'Heami', 'zh-CN': 'Huihui|Kangkang|Yaoyao', 'zh-TW': 'Hanhan|Yating|Zhiwei', 'zh-HK': 'Danny|Tracy',
};

/** Families in /System/Library/Fonts of macOS 27. */
export const MAC_FONTS = [
  'Academy Engraved LET|Al Bayan|Al Nile|Al Tarikh|American Typewriter|Andale Mono|Apple Braille|Apple Chancery|Apple Color Emoji|',
  'Apple SD Gothic Neo|Apple Symbols|AppleGothic|AppleMyungjo|Arial|Arial Black|Arial Hebrew|Arial Hebrew Scholar|Arial Narrow|',
  'Arial Rounded MT Bold|Arial Unicode MS|Avenir|Avenir Next|Avenir Next Condensed|Ayuthaya|Baghdad|Bangla MN|Bangla Sangam MN|Baskerville|',
  'Beirut|Big Caslon|Bodoni 72|Bodoni 72 Oldstyle|Bodoni 72 Smallcaps|Bodoni Ornaments|Bradley Hand|Brush Script MT|Chalkboard|Chalkboard SE|',
  'Chalkduster|Charter|Cochin|Comic Sans MS|Copperplate|Corsiva Hebrew|Courier New|Damascus|DecoType Naskh|Devanagari MT|Devanagari Sangam MN|',
  'Didot|DIN Alternate|DIN Condensed|Diwan Kufi|Diwan Thuluth|Euphemia UCAS|Farah|Farisi|Futura|Galvji|GB18030 Bitmap|Geeza Pro|Geneva|Georgia|',
  'Gill Sans|Grantha Sangam MN|Gujarati MT|Gujarati Sangam MN|Gurmukhi MN|Gurmukhi MT|Gurmukhi Sangam MN|Heiti SC|Heiti TC|Helvetica|',
  'Helvetica Neue|Herculanum|Hiragino Maru Gothic ProN|Hiragino Mincho ProN|Hiragino Sans|Hiragino Sans GB|Hoefler Text|Impact|InaiMathi|',
  'ITF Devanagari|ITF Devanagari Marathi|Kailasa|Kannada MN|Kannada Sangam MN|Kefa III|Khmer MN|Khmer Sangam MN|Kohinoor Bangla|',
  'Kohinoor Devanagari|Kohinoor Gujarati|Kohinoor Telugu|Kokonor|Krungthep|KufiStandardGK|Lao MN|Lao Sangam MN|Lucida Grande|Luminari|',
  'Malayalam MN|Malayalam Sangam MN|Marker Felt|Menlo|Microsoft Sans Serif|Mishafi|Mishafi Gold|Monaco|Mshtakan|Mukta Mahee|Muna|Myanmar MN|',
  'Myanmar Sangam MN|Nadeem|New Peninim MT|Noteworthy|Noto Nastaliq Urdu|Noto Sans Kannada|Noto Sans Oriya|Noto Sans Sunuwar|Noto Serif Myanmar|',
  'Optima|Oriya MN|Oriya Sangam MN|Palatino|Papyrus|Party LET|Phosphate|Plantagenet Cherokee|PT Mono|PT Sans|PT Sans Caption|PT Sans Narrow|',
  'PT Serif|PT Serif Caption|Raanana|Sana|Sathu|Savoye LET|Shree Devanagari 714|SignPainter|Silom|Sinhala MN|Sinhala Sangam MN|Skia|',
  'Snell Roundhand|Songti SC|Songti TC|STIX Two Math|STIX Two Text|STSong|Sukhumvit Set|Symbol|Tahoma|Tamil MN|Tamil Sangam MN|Telugu MN|',
  'Telugu Sangam MN|Thonburi|Times New Roman|Trattatello|Trebuchet MS|Verdana|Waseem|Webdings|Wingdings|Wingdings 2|Wingdings 3|Zapf Dingbats|',
  'Zapfino|Noto Sans Batak|Noto Sans NKo|Noto Sans Syriac|Noto Sans Tagalog',
].join('').split('|');

/** Voices of macOS that speak several languages each. */
export const MAC_VOICE_SET = ['Eddy', 'Flo', 'Grandma', 'Grandpa', 'Reed', 'Rocko', 'Sandy', 'Shelley'];
export const MAC_VOICE_SET_LANGUAGES = ['de-DE', 'en-GB', 'en-US', 'es-ES', 'es-MX', 'fi-FI', 'fr-CA', 'fr-FR', 'it-IT', 'ja-JP', 'ko-KR', 'pt-BR', 'zh-CN', 'zh-TW'];

/** Its other voices, by language. */
export const MAC_VOICES = {
  'ar-001': 'Majed', 'bg-BG': 'Daria', 'bn-IN': 'Piya', 'ca-ES': 'Montse', 'cs-CZ': 'Zuzana', 'da-DK': 'Sara', 'de-DE': 'Anna',
  'el-GR': 'Melina', 'en-AU': 'Karen', 'en-GB': 'Daniel', 'en-IE': 'Moira', 'en-IN': 'Aman|Rishi|Tara',
  'en-US': 'Albert|Bad News|Bahh|Bells|Boing|Bubbles|Cellos|Fred|Good News|Jester|Junior|Kathy|Organ|Ralph|Samantha|Superstar|Trinoids|Whisper|Wobble|Zarvox',
  'en-ZA': 'Tessa', 'es-ES': 'Mónica', 'es-MX': 'Paulina', 'fi-FI': 'Satu', 'fr-CA': 'Amélie', 'fr-FR': 'Thomas', 'he-IL': 'Carmit',
  'hi-IN': 'Lekha', 'hr-HR': 'Lana', 'hu-HU': 'Tünde', 'id-ID': 'Damayanti', 'it-IT': 'Alice', 'ja-JP': 'Kyoko', 'kk-KZ': 'Aru',
  'kn-IN': 'Soumya', 'ko-KR': 'Yuna', 'lt-LT': 'Ona', 'ms-MY': 'Amira', 'nb-NO': 'Nora', 'nl-BE': 'Ellen', 'nl-NL': 'Xander', 'pl-PL': 'Zosia',
  'pt-BR': 'Luciana', 'pt-PT': 'Joana', 'ro-RO': 'Ioana', 'ru-RU': 'Milena', 'sk-SK': 'Laura', 'sl-SI': 'Tina', 'sv-SE': 'Alva',
  'ta-IN': 'Vani', 'te-IN': 'Geeta', 'th-TH': 'Kanya', 'tr-TR': 'Yelda', 'uk-UA': 'Lesya', 'vi-VN': 'Linh', 'yue-HK': 'Sinji',
  'zh-CN': 'Tingting', 'zh-TW': 'Meijia',
};

/** Voices Chrome itself adds, spoken by a server (chrome/browser/resources/network_speech_synthesis). */
export const GOOGLE_VOICES = [
  ['Google Deutsch', 'de-DE'], ['Google US English', 'en-US'], ['Google UK English Female', 'en-GB'], ['Google UK English Male', 'en-GB'],
  ['Google español', 'es-ES'], ['Google español de Estados Unidos', 'es-US'], ['Google français', 'fr-FR'], ['Google हिन्दी', 'hi-IN'],
  ['Google Bahasa Indonesia', 'id-ID'], ['Google italiano', 'it-IT'], ['Google 日本語', 'ja-JP'], ['Google 한국의', 'ko-KR'],
  ['Google Nederlands', 'nl-NL'], ['Google polski', 'pl-PL'], ['Google português do Brasil', 'pt-BR'], ['Google русский', 'ru-RU'],
  ['Google\u00a0普通话（中国大陆）', 'zh-CN'], ['Google\u00a0粤語（香港）', 'zh-HK'], ['Google 國語（臺灣）', 'zh-TW'],
];

/** Accepted languages of a new profile, by the language of Chrome (components/strings/components_locale_settings_*.xtb). */
export const CHROME_LANGUAGES = {
  'am': 'am,en-GB,en', 'ar': 'ar,en-US,en', 'bg': 'bg-BG,bg', 'bn': 'bn-IN,bn,en-US,en', 'ca': 'ca-ES,ca', 'cs': 'cs-CZ,cs',
  'da': 'da-DK,da,en-US,en', 'de': 'de-DE,de,en-US,en', 'el': 'el-GR,el', 'en-GB': 'en-GB,en-US,en', 'es-419': 'es-419,es',
  'es': 'es-ES,es', 'et': 'et-EE,et,en-US,en', 'fa': 'fa,en-US,en', 'fi': 'fi-FI,fi,en-US,en', 'fil': 'fil,fil-PH,tl,en-US,en',
  'fr': 'fr-FR,fr,en-US,en', 'gu': 'gu-IN,gu,hi-IN,hi,en-US,en', 'he': 'he-IL,he,en-US,en', 'hi': 'hi-IN,hi,en-US,en',
  'hr': 'hr-HR,hr,en-US,en', 'hu': 'hu-HU,hu,en-US,en', 'id': 'id-ID,id,en-US,en', 'it': 'it-IT,it,en-US,en', 'ja': 'ja,en-US,en',
  'kn': 'kn-IN,kn,en-US,en', 'ko': 'ko-KR,ko,en-US,en', 'lt': 'lt,en-US,en,ru,pl', 'lv': 'lv-LV,lv,en-US,en', 'ml': 'ml-IN,ml,en-US,en',
  'mr': 'mr-IN,mr,hi-IN,hi,en-US,en', 'nb': 'nb-NO,nb,no,nn,en-US,en', 'nl': 'nl-NL,nl,en-US,en', 'pl': 'pl-PL,pl,en-US,en',
  'pt-BR': 'pt-BR,pt,en-US,en', 'pt-PT': 'pt-PT,pt,en-US,en', 'ro': 'ro-RO,ro,en-US,en', 'ru': 'ru-RU,ru,en-US,en',
  'sk': 'sk-SK,sk,cs,en-US,en', 'sl': 'sl-SI,sl,en-GB,en', 'sr': 'sr-RS,sr,en-US,en', 'sv': 'sv-SE,sv,en-US,en', 'sw': 'sw,en-GB,en',
  'ta': 'ta-IN,ta,en-US,en', 'te': 'te-IN,te,hi-IN,hi,en-US,en', 'th': 'th-TH,th', 'tr': 'tr-TR,tr,en-US,en', 'uk': 'uk-UA,uk,en-US,en',
  'vi': 'vi-VN,vi,fr-FR,fr,en-US,en', 'zh-CN': 'zh-CN,zh', 'zh-TW': 'zh-TW,zh,en-US,en',
};
