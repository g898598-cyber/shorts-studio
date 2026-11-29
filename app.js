/* ============================================================
   쇼핑쇼츠 스튜디오 — app.js
   상품 → 4단계 대본 → 다국어 바이럴 검색 → 사진만으로 9:16 쇼츠
   ============================================================ */
(() => {
  'use strict';

  /* ---------- utils ---------- */
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => Array.prototype.slice.call(r.querySelectorAll(s));
  const enc = (s) => encodeURIComponent(s);

  let toastTimer = null;
  function toast(msg) {
    const el = $('#toast');
    if (!el) return;
    el.textContent = msg;
    el.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.classList.remove('show'), 2200);
  }

  async function copyText(text, label) {
    if (!text) { toast('복사할 내용이 아직 없어요'); return; }
    try {
      if (navigator.clipboard && window.isSecureContext) {
        await navigator.clipboard.writeText(text);
      } else {
        const ta = document.createElement('textarea');
        ta.value = text;
        ta.setAttribute('readonly', '');
        ta.style.position = 'fixed';
        ta.style.top = '-1000px';
        document.body.appendChild(ta);
        ta.select();
        document.execCommand('copy');
        document.body.removeChild(ta);
      }
      toast((label || '복사') + ' 완료!');
    } catch (e) {
      toast('복사가 막혔어요. 길게 눌러 직접 복사해 주세요.');
    }
  }

  function triggerDownload(url, name) {
    const a = document.createElement('a');
    a.href = url;
    a.download = name;
    document.body.appendChild(a);
    a.click();
    a.remove();
  }

  /* ============================================================
     DATA
     ============================================================ */
  const SSAMDUNG = {
    brand: '쌈둥하우스',
    link: 'https://link.inpock.co.kr/pstk3',
    ctaText: '프로필 링크 → 쌈둥하우스',
    disclosure: '이 포스팅은 네이버 쇼핑 커넥트 활동의 일환으로, 판매 발생 시 수수료를 제공받습니다.'
  };
  const STORE_KEY = 'shorts-studio-settings-v1';

  const PRESETS = [
    { emoji: '🚪', name: '온데 끼우는 문풍지', cat: '겨울' },
    { emoji: '🪟', name: '겨울 방풍비닐', cat: '겨울' },
    { emoji: '🧣', name: '주누하우스 아동 넥워머', cat: '겨울' },
    { emoji: '🧩', name: '따사룸 층간소음 퍼즐매트', cat: '겨울' },
    { emoji: '🛋️', name: '나가다 4단 접이식 소파베드', cat: '겨울' },
    { emoji: '🧺', name: '코튼클라우드 호텔 수건 200g', cat: '살림' },
    { emoji: '💆', name: '풀리오 목어깨 마사지기 V3', cat: '살림' },
    { emoji: '🧼', name: '에코버 제로 식기세척기세제 25개입', cat: '살림' },
    { emoji: '🔋', name: '에너자이저 건전지 AA20+AAA20', cat: '살림' },
    { emoji: '🧻', name: '미엘 물티슈 100매 20팩', cat: '살림' },
    { emoji: '😷', name: '메디케이알 KF94 마스크 100매', cat: '살림' },
    { emoji: '🍳', name: '해찬들 간장 2종 4개', cat: '주방' },
    { emoji: '🫙', name: '농부창고 국산참기름 180ml', cat: '주방' },
    { emoji: '🌶️', name: '국산 햇고춧가루 500g', cat: '주방' },
    { emoji: '🫒', name: '루글리오 엑스트라버진 올리브오일 1L', cat: '주방' },
    { emoji: '📄', name: '이놀 무표백 에어프라이어 종이호일', cat: '주방' },
    { emoji: '🫘', name: '하루한콩 구운 병아리콩 330g', cat: '주방' },
    { emoji: '🍙', name: '한나네김 조미김 8봉', cat: '주방' },
    { emoji: '💧', name: '메디힐 네모 세럼 마데카소사이드 100ml', cat: '뷰티' },
    { emoji: '✨', name: '톤28 펩타시카 세럼 30ml', cat: '뷰티' },
    { emoji: '🍊', name: '벤튼 비타민C 세럼 30ml', cat: '뷰티' },
    { emoji: '🌿', name: '아누아 나이아신아마이드 세럼 30ml', cat: '뷰티' },
    { emoji: '💄', name: '오휘 얼티밋 커버 쿠션', cat: '뷰티' },
    { emoji: '🧴', name: '라로제 수분스틱 멀티밤', cat: '뷰티' }
  ];

  const TONES = [
    { key: 'reversal', emoji: '🌀', name: '반전 꿀템', desc: '알고 나면 못 돌아가는 반전' },
    { key: 'housewife', emoji: '🏠', name: '주부 공감', desc: '주부의 진짜 속마음으로 공감' },
    { key: 'value', emoji: '💰', name: '가성비 비교', desc: '같은 값이면 이걸로, 기준 제시' },
    { key: 'urgent', emoji: '🔥', name: '긴급 특가', desc: '지나가면 후회, 지금 확인' }
  ];

  const CATS = [
    {
      key: 'winter',
      words: ['문풍지', '방풍', '넥워머', '소파베드', '매트', '담요', '전기요', '난로', '온풍기', '핫팩', '장갑', '목도리', '귀마개', '양말', '슬리퍼', '가습', '이불', '침구', '베개', '패딩', '내복', '보온', '따뜻', '겨울', '방한', '온수'],
      pain: '바깥은 추운데 집 안도 발끝이 시려서, 결국 담요만 찾게 되더라고요.',
      benefit: '겨울철 불편은 결국 찬 바람에서 시작합니다. 이번 겨울엔 그 부분부터 막아 보세요.',
      checks: ['바람 막는 구조', '설치 난이도', '보관 크기'],
      short: '찬 바람부터',
      tags: ['#겨울필수템', '#보온템', '#살림템']
    },
    {
      key: 'kitchen',
      words: ['간장', '참기름', '고춧가루', '올리브', '호일', '병아리콩', '김', '다시다', '마늘', '스팸', '닭가슴', '샐러드', '라면', '식재료', '양념', '주방', '프라이팬', '냄비', '밀폐', '도마', '식기', '세제'],
      pain: '장 볼 때마다 오르는 물가에, 좋은 재료는 비싸서 망설이게 됩니다.',
      benefit: '집밥은 재료에서 갈립니다. 자주 쓰는 기본 재료부터 제대로 바꿔 보세요.',
      checks: ['원산지', '용량과 가격', '개봉 후 보관'],
      short: '집밥 기본템',
      tags: ['#집밥', '#주방템', '#장보기']
    },
    {
      key: 'beauty',
      words: ['세럼', '앰플', '쿠션', '밤', '크림', '로션', '토너', '마스크팩', '클렌징', '선크림', '샴푸', '향수', '립', '마스카라', '뷰티', '스킨', '수분', '보습'],
      pain: '비싼 것만 바꿔도 다음 날 아침은 똑같아서, 결국 다시 검색하게 됩니다.',
      benefit: '매일 바르는 것부터 정리하면 루틴이 단순해집니다.',
      checks: ['성분', '용량 대비 가격', '자극 테스트'],
      short: '매일 쓰는 세럼',
      tags: ['#뷰티', '#스킨케어', '#데일리템']
    },
    {
      key: 'baby',
      words: ['아기', '유아', '아동', '유모차', '안전문', '실내복', '드로즈', '기저귀', '수유', '이유식', '어린이', '키즈'],
      pain: '아이 물건은 하나하나 다 검색하게 되고, 결국 안전한 것부터 챙기게 됩니다.',
      benefit: '아이 물건은 매일 쓰는 것부터 고르면 실패가 줄어요.',
      checks: ['KC 인증', '소재와 촉감', '세탁 편의'],
      short: '아이 물건',
      tags: ['#육아템', '#아이템', '#엄마추천']
    },
    {
      key: 'home',
      words: ['물티슈', '건전지', '수건', '청소', '걸레', '수납', '정리', '행거', '마사지', '공기청정', '제습', '정수', '충전', '거치', '이어폰', '조명', '무드', '보호대', '세정', '섬유유연'],
      pain: '매일 쓰는 살림템일수록, 막상 사면 실패하는 경우가 많더라고요.',
      benefit: '하루에 몇 번씩 쓰는 물건이라, 한 번 제대로 고르면 몇 달이 편합니다.',
      checks: ['소모품 호환', '세척 편의', '수납 크기'],
      short: '매일 쓰는 살림',
      tags: ['#살림템', '#생활꿀템', '#꿀템추천']
    }
  ];
  const CAT_DEFAULT = {
    key: 'general',
    pain: '필요할 때마다 검색만 하다가 결국 안 사고 마는 물건, 많으시죠.',
    benefit: '필요할 때 검색하지 않으려면, 미리 하나 정해 두는 게 편합니다.',
    checks: ['실사용 후기', '가격 변동', '교환·반품 조건'],
    short: '이거 하나로',
    tags: ['#꿀템추천', '#쇼핑템', '#생활꿀템']
  };

  const DICT = [
    ['마데카소사이드', '积雪草苷', 'madecassoside', 'マデカッソシド'],
    ['나이아신아마이드', '烟酰胺', 'niacinamide', 'ナイアシンアミド'],
    ['식기세척기세제', '洗碗机洗涤块', 'dishwasher tablets', '食洗機タブレット'],
    ['에어프라이어', '空气炸锅', 'air fryer', 'エアフライヤー'],
    ['섬유유연제', '柔顺剂', 'fabric softener', '柔軟剤'],
    ['임신테스트기', '验孕棒', 'pregnancy test', '妊娠検査薬'],
    ['모서리보호대', '防撞角', 'corner guard', 'コーナーガード'],
    ['유모차방풍커버', '婴儿车防风罩', 'stroller weather shield', 'ベビーカー防寒カバー'],
    ['층간소음', '楼板噪音', 'floor noise', '階下騒音'],
    ['방풍비닐', '防风窗膜', 'window insulation film', '防寒シート'],
    ['전기장판', '电热毯', 'electric heating mat', '電気カーペット'],
    ['공기청정기', '空气净化器', 'air purifier', '空気清浄機'],
    ['보조배터리', '充电宝', 'power bank', 'モバイルバッテリー'],
    ['마사지기', '按摩仪', 'massager', 'マッサージ器'],
    ['목어깨', '颈肩', 'neck and shoulder', '首肩'],
    ['문풍지', '门窗密封条', 'draft strip', '隙間テープ'],
    ['넥워머', '脖套', 'neck warmer', 'ネックウォーマー'],
    ['소파베드', '沙发床', 'sofa bed', 'ソファベッド'],
    ['종이호일', '烘焙纸', 'baking paper', 'クッキングシート'],
    ['올리브오일', '橄榄油', 'olive oil', 'オリーブオイル'],
    ['고춧가루', '辣椒粉', 'chili powder', '唐辛子粉'],
    ['병아리콩', '鹰嘴豆', 'chickpeas', 'ひよこ豆'],
    ['닭가슴살', '鸡胸肉', 'chicken breast', '鶏むね肉'],
    ['야채큐브', '蔬菜块', 'veggie cubes', '野菜キューブ'],
    ['조미김', '调味海苔', 'seasoned seaweed', '味付け海苔'],
    ['김치', '泡菜', 'kimchi', 'キムチ'],
    ['참기름', '香油', 'sesame oil', 'ごま油'],
    ['다시다', '牛肉调味粉', 'beef stock powder', '味付け調味料'],
    ['프라이팬', '平底锅', 'frying pan', 'フライパン'],
    ['물티슈', '湿巾', 'wet wipes', 'ウェットティッシュ'],
    ['건전지', '电池', 'batteries', '電池'],
    ['마스크', '口罩', 'face mask', 'マスク'],
    ['수건', '毛巾', 'towel', 'タオル'],
    ['안전문', '安全门', 'safety gate', 'ベビーゲート'],
    ['실내복', '家居服', 'loungewear', '部屋着'],
    ['드로즈', '平角内裤', 'boxer briefs', 'ボクサーパンツ'],
    ['멀티밤', '多用膏', 'multi balm', 'マルチバーム'],
    ['립밤', '润唇膏', 'lip balm', 'リップクリーム'],
    ['선크림', '防晒霜', 'sunscreen', '日焼け止め'],
    ['클렌징', '卸妆', 'cleansing', 'クレンジング'],
    ['마스카라', '睫毛膏', 'mascara', 'マスカラ'],
    ['샴푸', '洗发水', 'shampoo', 'シャンプー'],
    ['바디워시', '沐浴露', 'body wash', 'ボディソープ'],
    ['향수', '香水', 'perfume', '香水'],
    ['세럼', '精华', 'serum', '美容液'],
    ['앰플', '安瓶', 'ampoule', 'アンプル'],
    ['쿠션', '气垫', 'cushion', 'クッション'],
    ['크림', '面霜', 'cream', 'クリーム'],
    ['로션', '乳液', 'lotion', '乳液'],
    ['토너', '爽肤水', 'toner', '化粧水'],
    ['마사지', '按摩', 'massage', 'マッサージ'],
    ['찜질', '热敷', 'hot compress', '温め'],
    ['가습기', '加湿器', 'humidifier', '加湿器'],
    ['제습기', '除湿机', 'dehumidifier', '除湿機'],
    ['정수기', '净水器', 'water purifier', '浄水器'],
    ['선풍기', '风扇', 'fan', '扇風機'],
    ['건조기', '烘干机', 'dryer', '乾燥機'],
    ['전기요', '电热毯', 'electric blanket', '電気毛布'],
    ['온수매트', '水暖垫', 'water heating mat', '温水マット'],
    ['발난로', '暖脚器', 'foot warmer', '足元ヒーター'],
    ['온풍기', '暖风机', 'fan heater', '暖房機'],
    ['핫팩', '暖宝宝', 'hand warmer', 'カイロ'],
    ['무릎담요', '膝盖毯', 'knee blanket', '膝掛け'],
    ['담요', '毯子', 'blanket', 'ブランケット'],
    ['이불', '被子', 'duvet', '布団'],
    ['베개', '枕头', 'pillow', '枕'],
    ['침구', '床上用品', 'bedding', '寝具'],
    ['방석', '坐垫', 'seat cushion', '座布団'],
    ['매트', '垫子', 'mat', 'マット'],
    ['행거', '挂衣架', 'clothes rack', 'ハンガーラック'],
    ['수납', '收纳', 'storage', '収納'],
    ['장갑', '手套', 'gloves', '手袋'],
    ['목도리', '围巾', 'scarf', 'マフラー'],
    ['귀마개', '耳罩', 'ear muffs', 'イヤーマフ'],
    ['양말', '袜子', 'socks', '靴下'],
    ['슬리퍼', '拖鞋', 'slippers', 'スリッパ'],
    ['텀블러', '保温杯', 'tumbler', 'タンブラー'],
    ['컵', '杯子', 'cup', 'カップ'],
    ['냄비', '锅', 'pot', '鍋'],
    ['도마', '砧板', 'cutting board', 'まな板'],
    ['밀폐', '密封', 'airtight', '密閉'],
    ['세제', '洗涤剂', 'detergent', '洗剤'],
    ['주방세제', '洗洁精', 'dish soap', '食器用洗剤'],
    ['걸레', '抹布', 'mop cloth', 'モップ'],
    ['청소', '清洁', 'cleaning', '掃除'],
    ['보호대', '保护套', 'guard', 'ガード'],
    ['거치대', '支架', 'stand', 'スタンド'],
    ['충전기', '充电器', 'charger', '充電器'],
    ['이어폰', '耳机', 'earbuds', 'イヤホン'],
    ['스피커', '音箱', 'speaker', 'スピーカー'],
    ['무드등', '氛围灯', 'mood lamp', 'ムードライト'],
    ['조명', '照明', 'lighting', '照明'],
    ['핸드폰', '手机', 'phone', 'スマホ'],
    ['간장', '酱油', 'soy sauce', '醤油'],
    ['고추장', '辣椒酱', 'gochujang', 'コチュジャン'],
    ['된장', '大酱', 'soybean paste', '味噌'],
    ['마늘', '蒜', 'garlic', 'にんにく'],
    ['두부', '豆腐', 'tofu', '豆腐'],
    ['국수', '面条', 'noodles', '麺'],
    ['과자', '饼干', 'snacks', 'お菓子'],
    ['초콜릿', '巧克力', 'chocolate', 'チョコレート'],
    ['감귤', '柑橘', 'tangerine', 'みかん'],
    ['한우', '韩牛', 'beef', '韓牛'],
    ['갈비', '排骨', 'ribs', 'カルビ'],
    ['스팸', '午餐肉', 'spam', 'スパム'],
    ['샐러드', '沙拉', 'salad', 'サラダ'],
    ['단백질', '蛋白质', 'protein', 'タンパク質'],
    ['유기농', '有机', 'organic', 'オーガニック'],
    ['무표백', '无漂白', 'unbleached', '漂白なし'],
    ['저온압착', '低温压榨', 'cold-pressed', '低温圧搾'],
    ['국산', '韩国产', 'Korean', '韓国産'],
    ['국내산', '韩国产', 'Korean', '韓国産'],
    ['대용량', '大容量', 'large capacity', '大容量'],
    ['접이식', '折叠', 'folding', '折りたたみ'],
    ['무선', '无线', 'wireless', 'ワイヤレス'],
    ['휴대용', '便携', 'portable', '携帯用'],
    ['미끄럼방지', '防滑', 'non-slip', '滑り止め'],
    ['저소음', '低噪音', 'low noise', '低騒音'],
    ['무소음', '静音', 'quiet', '静音'],
    ['방수', '防水', 'waterproof', '防水'],
    ['보온', '保温', 'insulated', '保温'],
    ['보습', '保湿', 'moisturizing', '保湿'],
    ['수분', '补水', 'hydrating', '保湿'],
    ['미백', '美白', 'whitening', '美白'],
    ['주름', '皱纹', 'wrinkles', 'しわ'],
    ['모공', '毛孔', 'pores', '毛穴'],
    ['트러블', '痘痘', 'acne', '肌荒れ'],
    ['각질', '角质', 'dead skin', '角質'],
    ['겨울', '冬季', 'winter', '冬'],
    ['방한', '防寒', 'winter-proof', '防寒'],
    ['따뜻한', '温暖', 'warm', '暖かい'],
    ['아기', '婴儿', 'baby', '赤ちゃん'],
    ['유아', '幼儿', 'toddler', '幼児'],
    ['아동', '儿童', 'kids', '子供'],
    ['유모차', '婴儿车', 'stroller', 'ベビーカー'],
    ['캠핑', '露营', 'camping', 'キャンプ'],
    ['차량용', '车载', 'for car', '車載'],
    ['주방', '厨房', 'kitchen', 'キッチン'],
    ['욕실', '浴室', 'bathroom', '浴室'],
    ['현관', '玄关', 'entryway', '玄関'],
    ['베란다', '阳台', 'balcony', 'ベランダ'],
    ['거실', '客厅', 'living room', 'リビング'],
    ['창문', '窗户', 'window', '窓'],
    ['틈새', '缝隙', 'gap', 'すき間'],
    ['정리', '整理', 'organizing', '整理'],
    ['건강', '健康', 'health', '健康'],
    ['숙면', '熟睡', 'deep sleep', '熟睡'],
    ['세트', '套装', 'set', 'セット'],
    ['미니', '迷你', 'mini', 'ミニ'],
    ['대형', '大号', 'large', '大判'],
    ['소형', '小号', 'compact', 'コンパクト'],
    ['신상', '新款', 'new', '新作'],
    ['인기', '人气', 'popular', '人気'],
    ['가성비', '性价比', 'value for money', 'コスパ']
  ].map(d => ({ ko: d[0], zh: d[1], en: d[2], ja: d[3] }))
    .sort((a, b) => b.ko.length - a.ko.length);

  const TIPS = [
    ['开箱', '언박싱/개봉'],
    ['好物分享', '꿀템 공유'],
    ['测评', '리뷰·평가'],
    ['冬天必备', '겨울 필수템'],
    ['居家好物', '집안 꿀템'],
    ['收纳', '수납·정리'],
    ['平价好物', '가성비 꿀템'],
    ['母婴好物', '육아 꿀템'],
    ['生活小妙招', '생활 팁'],
    ['提高幸福感', '삶의 질']
  ];

  const PLATFORMS = [
    {
      key: 'instagram', name: 'Instagram', emoji: '📸', cls: 'instagram', lang: 'ko',
      build: q => /^[\w가-힣]+$/.test(q)
        ? `https://www.instagram.com/explore/tags/${enc(q.replace(/[#\s]/g, ''))}/`
        : `https://www.instagram.com/explore/search/keyword/?q=${enc(q)}`
    },
    { key: 'tiktok', name: 'TikTok', emoji: '🎵', cls: 'tiktok', lang: 'ko', build: q => `https://www.tiktok.com/search?q=${enc(q)}` },
    { key: 'youtube', name: 'YouTube', emoji: '▶️', cls: 'youtube', lang: 'ko', build: q => `https://www.youtube.com/results?search_query=${enc(q)}` },
    { key: 'naver', name: 'Naver Clip', emoji: '🟢', cls: 'naver', lang: 'ko', build: q => `https://search.naver.com/search.naver?ssc=tab.clip.all&where=clip&query=${enc(q)}` },
    { key: 'threads', name: 'Threads', emoji: '@', cls: 'threads', lang: 'ko', build: q => `https://www.threads.net/search?q=${enc(q)}` },
    { key: 'rednote', name: 'RedNote', emoji: '📕', cls: 'rednote', lang: 'zh', build: q => `https://www.xiaohongshu.com/search_result?keyword=${enc(q)}&source=web_explore_feed` },
    { key: 'douyin', name: 'Douyin', emoji: '🎶', cls: 'douyin', lang: 'zh', build: q => `https://www.douyin.com/search/${enc(q)}?type=general` }
  ];

  const STAGE_META = [
    { key: 'hook', label: '후킹', sec: 2, time: '0–2초' },
    { key: 'empathy', label: '공감', sec: 4, time: '2–6초' },
    { key: 'solve', label: '해결', sec: 6, time: '6–12초' },
    { key: 'cta', label: 'CTA', sec: 3, time: '12–15초' }
  ];
  const DUR = STAGE_META.map(s => s.sec);
  const TOTAL = DUR.reduce((a, b) => a + b, 0);
  const MAX_PHOTOS = 5;

  /* ============================================================
     STATE
     ============================================================ */
  const state = {
    raw: '', name: '', sourceLink: '', review: '',
    tone: 'reversal', cat: CAT_DEFAULT,
    brand: SSAMDUNG.brand,
    link: SSAMDUNG.link,
    ctaText: SSAMDUNG.ctaText,
    disclosure: SSAMDUNG.disclosure,
    keywords: { ko: '', zh: '', en: '', ja: '', zhAlts: [] },
    tips: new Set(['开箱', '好物分享']),
    script: null,
    photos: [],
    video: null,
    studio: {
      subs: ['', '', '', ''],
      badge: '오늘의 꿀템',
      logo: SSAMDUNG.brand,
      showLogo: true, showBadge: true, audio: true, zoom: true,
      playing: false, exporting: false, time: 0
    }
  };

  /* ---------- settings persistence ---------- */
  function loadSettings() {
    try {
      const raw = localStorage.getItem(STORE_KEY);
      if (!raw) return;
      const s = JSON.parse(raw);
      if (s.brand) state.brand = s.brand;
      if (s.link) state.link = s.link;
      if (s.ctaText) state.ctaText = s.ctaText;
      if (s.disclosure) state.disclosure = s.disclosure;
    } catch (e) { /* 저장값 없으면 기본값 */ }
  }
  function saveSettings() {
    try {
      localStorage.setItem(STORE_KEY, JSON.stringify({
        brand: state.brand, link: state.link, ctaText: state.ctaText, disclosure: state.disclosure
      }));
    } catch (e) { /* 사생활 보호 모드 등 */ }
  }

  /* ============================================================
     TRANSLATE
     ============================================================ */
  function tokenizeKo(text) {
    const s = String(text).replace(/\s+/g, ' ').trim();
    const tokens = [];
    let buf = '';
    let i = 0;
    const flush = () => {
      if (!buf) return;
      if (/[A-Za-z0-9]/.test(buf)) tokens.push({ raw: buf, zh: buf, en: buf, ja: buf });
      buf = '';
    };
    while (i < s.length) {
      const ch = s[i];
      if (/[\s·,\/|()[\]{}~!@#$%^&*_+=:;"'<>?]/.test(ch)) { flush(); i++; continue; }
      let hit = null;
      for (let k = 0; k < DICT.length; k++) {
        if (s.startsWith(DICT[k].ko, i)) { hit = DICT[k]; break; }
      }
      if (hit) { flush(); tokens.push(hit); i += hit.ko.length; continue; }
      const rest = s.slice(i);
      const m = rest.match(/^(\d+(?:[.,]\d+)?(?:ml|l|g|kg|매|개|팩|입|cm|mm|m|호|단|종|겹|세트|봉|장|병|박스)?)/i);
      if (m && m[0]) {
        flush();
        tokens.push({ raw: m[0], zh: m[0], en: m[0], ja: m[0] });
        i += m[0].length;
        continue;
      }
      buf += ch;
      i++;
    }
    flush();
    // 'V' + '3' 처럼 라틴 문자와 숫자가 갈라진 토큰을 다시 붙인다
    const merged = [];
    tokens.forEach(tk => {
      const prev = merged[merged.length - 1];
      if (prev && prev.raw && /^[A-Za-z]+$/.test(prev.raw) && !prev.zh0 && tk.raw && /^\d/.test(tk.raw) && tk.zh === tk.raw) {
        const joined = prev.raw + tk.raw;
        merged[merged.length - 1] = { raw: joined, zh: joined, en: joined, ja: joined };
        return;
      }
      merged.push(tk);
    });
    return merged;
  }

  function joinLangs(tokens, key) {
    const out = [];
    tokens.forEach(t => {
      const v = (t[key] || '').trim();
      if (!v) return;
      if (out.length && out[out.length - 1] === v) return;
      out.push(v);
    });
    return out.join(' ');
  }

  function updateKeywords() {
    const src = state.name || '';
    let zh = '', en = '', ja = '', zhAlts = [];
    if (src) {
      const tokens = tokenizeKo(src);
      zh = joinLangs(tokens, 'zh');
      en = joinLangs(tokens, 'en');
      ja = joinLangs(tokens, 'ja');
      const zhTips = Array.from(state.tips).filter(t => /[\u4e00-\u9fff]/.test(t));
      zhAlts = zhTips.slice(0, 3).map(t => `${t} ${zh}`.trim());
    }
    state.keywords = { ko: src, zh, en, ja, zhAlts };

    const zhPick = Array.from(state.tips).find(t => /[\u4e00-\u9fff]/.test(t)) || '';
    const set = (sel, val) => { const el = $(sel); if (el) el.textContent = val; };
    set('#kwKo', src || '상품명을 넣으면 여기에 표시됩니다');
    set('#kwZh', zh ? (zhPick ? `${zhPick} ${zh}` : zh) : '—');
    set('#kwEn', en || '—');
    set('#kwJa', ja || '—');

    const alt = $('#kwZhAlt');
    if (alt) {
      alt.innerHTML = '';
      zhAlts.forEach(t => {
        const sp = document.createElement('span');
        sp.textContent = t;
        sp.title = '눌러서 복사';
        sp.addEventListener('click', () => copyText(t, '중국어 검색어'));
        alt.appendChild(sp);
      });
    }

    $$('.pf').forEach(a => {
      const pf = PLATFORMS.find(p => p.key === a.dataset.pf);
      if (!pf) return;
      let base = src || '쇼핑 꿀템';
      if (pf.lang === 'zh') base = zh || '好物';
      if (pf.key === 'instagram') base = (src || '쇼핑꿀템').replace(/\s+/g, '');
      if (pf.key === 'youtube') base = (src || '쇼핑 꿀템') + ' 쇼츠';
      let query = base;
      if (pf.lang === 'zh' && zhPick) query = `${zhPick} ${base}`.trim();
      a.href = pf.build(query);
      const small = a.querySelector('small');
      if (small) small.textContent = query;
    });
  }

  /* ============================================================
     SCRIPT
     ============================================================ */
  function detectCat(name) {
    for (const c of CATS) if (c.words.some(w => name.includes(w))) return c;
    return CAT_DEFAULT;
  }
  function shorten(name, n) {
    const clean = name.replace(/\s+/g, ' ').trim();
    return clean.length > n ? clean.slice(0, n - 1) + '…' : clean;
  }

  function syncBrand() {
    const b = $('#brandName'), l = $('#ctaLink'), c = $('#ctaText'), d = $('#disclosure');
    if (b) state.brand = b.value.trim() || '내 스토어';
    if (l) state.link = l.value.trim() || SSAMDUNG.link;
    if (c) state.ctaText = c.value.trim();
    if (d) state.disclosure = d.value.trim() || SSAMDUNG.disclosure;
    if (state.ctaText === '' && state.brand) state.ctaText = `프로필 링크 → ${state.brand}`;
    saveSettings();
  }

  function buildScript() {
    syncBrand();
    const name = state.name.trim();
    const cat = state.cat;
    const short = shorten(name, 12);
    const check1 = cat.checks[0];
    const check = cat.checks.map((c, i) => `${'①②③'[i] || '·'} ${c}`).join(' ');
    const review = state.review.trim();
    const reviewLine = review ? ` 실제 후기에서도 “${review}” 같은 말이 나와요.` : '';
    const brand = state.brand.trim() || '내 스토어';
    const cta = (state.ctaText.trim() || `프로필 링크 → ${brand}`).slice(0, 26);

    const T = {
      reversal: {
        hook: { on: '이거, 알고 나면 못 돌아감', say: `이거 하나 알고 나면, 예전으로 못 돌아갑니다. ${short} 이야기예요.` },
        empathy: { on: '저만 불편했던 거 아니죠?', say: cat.pain },
        solve: { on: `${check1}만 보세요`, say: `${cat.benefit} 고를 때는 ${check}만 확인하세요.${reviewLine}` },
        cta: { on: cta, say: `가격과 후기는 ${brand} 링크에서 확인하세요. 오늘 가격 그대로일 때 담아 두세요.` },
        thumb: ['왜 이제 샀지', shorten(name, 11)],
        title: `${name}, 왜 이제 알았지 싶은 이유 #shorts`,
        tags: ['#반전꿀템']
      },
      housewife: {
        hook: { on: '주부가 진짜 쓰는 것만', say: '주부로 살면서 산 물건 중에, 진짜 손이 자주 가는 것만 모았어요.' },
        empathy: { on: '사놓고 안 쓰는 템, 이제 그만', say: cat.pain },
        solve: { on: `${check1}, 이건 기본`, say: `${cat.benefit} 고를 때는 ${check}만 보면 됩니다.${reviewLine}` },
        cta: { on: cta, say: `프로필 링크 ${brand}에 정리해 뒀어요. 필요한 것만 골라 담으세요.` },
        thumb: ['주부가 진짜 쓰는', shorten(name, 11)],
        title: `주부가 진짜 쓰는 ${name} #shorts`,
        tags: ['#주부일상', '#살림고수']
      },
      value: {
        hook: { on: '같은 값이면 이걸로', say: '같은 값이면 뭘 사야 할지, 기준만 정리해 드릴게요.' },
        empathy: { on: '싼 게 다 좋은 건 아니죠', say: cat.pain },
        solve: { on: '가성비 체크 3가지', say: `${cat.benefit} 고를 때는 ${check}만 보세요.${reviewLine}` },
        cta: { on: cta, say: `링크에서 오늘 가격과 쿠폰 확인해 보세요. ${brand}에 정리해 뒀습니다.` },
        thumb: ['같은 값이면', shorten(name, 11)],
        title: `${name} 가성비, 남는 결론 #shorts`,
        tags: ['#가성비템', '#가격비교']
      },
      urgent: {
        hook: { on: '지나가면 후회하는 템', say: '이건 지나가면 후회하는 템이에요. 이유는 딱 하나입니다.' },
        empathy: { on: '필요할 때 없으면 제일 비싸요', say: cat.pain },
        solve: { on: '이번에 담아두세요', say: `${cat.benefit} 고를 때는 ${check}만 보세요.${reviewLine}` },
        cta: { on: cta, say: '오늘 가격은 링크에서 확인하세요. 재고와 쿠폰은 바뀔 수 있어요.' },
        thumb: ['지나가면 후회', shorten(name, 11)],
        title: `${name} 지금 가격 확인하세요 #shorts`,
        tags: ['#특가정보', '#오늘의특가']
      }
    };

    const t = T[state.tone] || T.reversal;
    const stages = STAGE_META.map(m => ({ ...m, on: t[m.key].on, say: t[m.key].say }));

    const tags = ['#쇼핑쇼츠', '#꿀템추천', '#네이버쇼핑커넥트']
      .concat(state.brand ? [`#${state.brand.replace(/\s+/g, '')}`] : [])
      .concat(cat.tags).concat(t.tags)
      .concat(['#shorts', '#릴스', '#틱톡']);

    const caption = [
      `${name} 하나로 정리해 봤어요.`,
      '',
      `후킹 · ${t.hook.on}`,
      `공감 · ${cat.pain}`,
      `해결 · ${t.solve.on}`,
      '',
      state.sourceLink ? `👉 상품 링크: ${state.sourceLink}` : null,
      `👉 ${brand} 전체 보기: ${state.link}`,
      '',
      tags.join(' '),
      '',
      state.disclosure
    ].filter(v => v !== null).join('\n');

    const request = [
      '[쇼핑쇼츠 업로드 요청]',
      `상품: ${name}`,
      `톤: ${TONES.find(x => x.key === state.tone).name}`,
      `브랜드: ${brand}`,
      `영상: 9:16 · 15초 · 브랜드 로고 포함`,
      `제목: ${t.title}`,
      '',
      '설명문:',
      caption,
      '',
      '업로드 대상: 유튜브 @쌈둥하우스 + 인스타 @economic_bonus, 틱톡, 스레드, X, 페이스북 쌈둥홈, 네이버 블로그 pstk3, 핀터레스트, 구글 블로거, 워드프레스',
      '승인: 최종 승인 후 업로드'
    ].join('\n');

    return { name, cat, stages, thumb: t.thumb, title: t.title, tags: tags.join(' '), caption, request };
  }

  /* ============================================================
     RENDER — lists
     ============================================================ */
  function renderPresets() {
    const box = $('#presets');
    if (!box) return;
    box.innerHTML = '';
    PRESETS.forEach(p => {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'preset';
      b.setAttribute('role', 'listitem');
      b.dataset.name = p.name;
      b.innerHTML = `<span class="p-emoji">${p.emoji}</span><span>${p.name}</span><span class="p-cat">${p.cat}</span>`;
      b.addEventListener('click', () => {
        $$('.preset').forEach(x => x.classList.remove('active'));
        b.classList.add('active');
        $('#productName').value = p.name;
        $('#clearProduct').hidden = false;
        generate(true);
      });
      box.appendChild(b);
    });
  }

  function renderTones() {
    const box = $('#tones');
    if (!box) return;
    box.innerHTML = '';
    TONES.forEach(t => {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'tone' + (t.key === state.tone ? ' active' : '');
      b.dataset.tone = t.key;
      b.setAttribute('role', 'radio');
      b.setAttribute('aria-checked', String(t.key === state.tone));
      b.innerHTML = `<span class="t-emoji">${t.emoji}</span><span class="t-name">${t.name}</span><span class="t-desc">${t.desc}</span>`;
      b.addEventListener('click', () => {
        state.tone = t.key;
        $$('.tone').forEach(x => {
          x.classList.toggle('active', x.dataset.tone === t.key);
          x.setAttribute('aria-checked', String(x.dataset.tone === t.key));
        });
        if (state.script) generate(true);
      });
      box.appendChild(b);
    });
  }

  function renderTips() {
    const box = $('#tips');
    if (!box) return;
    box.innerHTML = '';
    TIPS.forEach(([cn, ko]) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'tip' + (state.tips.has(cn) ? ' on' : '');
      b.dataset.tip = cn;
      b.innerHTML = `<b>${cn}</b><i>${ko}</i>`;
      b.setAttribute('aria-pressed', String(state.tips.has(cn)));
      b.addEventListener('click', () => {
        if (state.tips.has(cn)) state.tips.delete(cn); else state.tips.add(cn);
        b.classList.toggle('on', state.tips.has(cn));
        b.setAttribute('aria-pressed', String(state.tips.has(cn)));
        updateKeywords();
      });
      box.appendChild(b);
    });
  }

  function renderPlatforms() {
    const box = $('#platforms');
    if (!box) return;
    box.innerHTML = '';
    PLATFORMS.forEach(p => {
      const a = document.createElement('a');
      a.className = 'pf ' + p.cls;
      a.dataset.pf = p.key;
      a.target = '_blank';
      a.rel = 'noopener noreferrer';
      a.href = '#';
      a.innerHTML = `<span class="pf-emoji">${p.emoji}</span><span>${p.name}</span><small>—</small>`;
      box.appendChild(a);
    });
  }

  /* ============================================================
     RENDER — script
     ============================================================ */
  function escapeHtml(s) {
    return String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  }

  function renderScript() {
    const s = state.script;
    if (!s) return;
    $('#scriptEmpty').hidden = true;
    $('#scriptBody').hidden = false;

    const box = $('#scriptStages');
    box.innerHTML = '';
    s.stages.forEach((st, i) => {
      const d = document.createElement('div');
      d.className = 'stage ' + st.key;
      d.innerHTML = `
        <div class="stage-top">
          <span class="stage-no">${i + 1}</span>
          <span class="stage-label">${st.label}</span>
          <span class="stage-time">${st.time} · ${st.sec}초</span>
          <button class="icon-btn stage-copy" type="button" title="이 단계 복사">⧉</button>
        </div>
        <p class="stage-say">${escapeHtml(st.say)}</p>
        <p class="stage-on"><b>자막</b><span>${escapeHtml(st.on)}</span></p>`;
      d.querySelector('.stage-copy').addEventListener('click', () => {
        copyText(`${st.label} (${st.time})\n말할 대사: ${st.say}\n화면 자막: ${st.on}`, `${st.label} 복사`);
      });
      box.appendChild(d);
    });

    $('#thumbL1').textContent = s.thumb[0];
    $('#thumbL2').textContent = s.thumb[1];
    $('#thumbBrand').textContent = state.brand;
    $('#outTitle').textContent = s.title;
    $('#outTags').textContent = s.tags;
    $('#outCaption').textContent = s.caption;

    syncStudioTexts(s);
  }

  /* ============================================================
     GENERATE
     ============================================================ */
  function readProductInput() {
    const raw = $('#productName').value.trim();
    if (!raw) {
      toast('상품명을 먼저 넣어 주세요');
      $('#productName').focus();
      return false;
    }
    state.raw = raw;
    if (/^https?:\/\//i.test(raw)) {
      state.sourceLink = raw;
      const guess = decodeURIComponent(raw.split('?')[0]).split('/').filter(Boolean).pop() || '';
      state.name = /[가-힣]{2,}/.test(guess) ? guess.replace(/[-_]/g, ' ') : '';
      if (!state.name) {
        toast('링크를 저장했어요. 상품명도 함께 적어 주세요');
        $('#productName').focus();
        return false;
      }
    } else {
      state.name = raw;
      state.sourceLink = '';
    }
    state.brand = ($('#brandName').value || '').trim() || '내 스토어';
    state.link = ($('#ctaLink').value || '').trim() || SSAMDUNG.link;
    state.ctaText = ($('#ctaText').value || '').trim();
    state.disclosure = ($('#disclosure').value || '').trim() || SSAMDUNG.disclosure;
    saveSettings();
    state.cat = detectCat(state.name);
    return true;
  }

  function generate(fromPreset) {
    if (!readProductInput()) return;
    state.script = buildScript();
    updateKeywords();
    renderScript();
    if (!fromPreset) {
      toast('4단계 대본이 나왔어요! 아래에서 확인하세요');
      if (window.innerWidth < 900) $('#step3').scrollIntoView({ behavior: 'smooth', block: 'start' });
    } else {
      toast(`'${shorten(state.name, 12)}' 대본 완성`);
    }
  }

  /* ============================================================
     9:16 STUDIO
     ============================================================ */
  const cvs = $('#stage');
  const ctx = cvs ? cvs.getContext('2d') : null;
  const W = 1080, H = 1920;
  const STAGE_COLOR = { hook: '#ff4d8d', empathy: '#ff9f43', solve: '#4ea8ff', cta: '#3ff0cf' };

  function roundRect(c, x, y, w, h, r) {
    c.beginPath();
    c.moveTo(x + r, y);
    c.arcTo(x + w, y, x + w, y + h, r);
    c.arcTo(x + w, y + h, x, y + h, r);
    c.arcTo(x, y + h, x, y, r);
    c.arcTo(x, y, x + w, y, r);
    c.closePath();
  }

  function wrapLines(text, font, maxWidth, maxLines) {
    ctx.font = font;
    const chars = Array.from(String(text).replace(/\s+/g, ' ').trim());
    const lines = [];
    let line = '';
    for (let i = 0; i < chars.length; i++) {
      const ch = chars[i];
      const test = line + ch;
      if (ctx.measureText(test).width > maxWidth && line) {
        lines.push(line.trim());
        line = ch === ' ' ? '' : ch;
        if (lines.length === maxLines - 1) {
          const rest = chars.slice(i).join('').trim();
          let last = rest;
          while (last.length > 1 && ctx.measureText(last + '…').width > maxWidth) last = last.slice(0, -1);
          lines.push(last.length < rest.length ? last + '…' : last);
          return lines;
        }
      } else {
        line = test;
      }
    }
    if (line.trim()) lines.push(line.trim());
    return lines;
  }

  function fitText(text, maxWidth, maxLines, sizes, weight) {
    const w = weight || '900';
    let out = null;
    for (const size of sizes) {
      const font = `${w} ${size}px "Pretendard Variable",Pretendard,sans-serif`;
      const lines = wrapLines(text, font, maxWidth, maxLines);
      ctx.font = font;
      const widest = lines.reduce((m, l) => Math.max(m, ctx.measureText(l).width), 0);
      out = { font, size, lines };
      if (lines.length <= maxLines && widest <= maxWidth) break;
    }
    return out;
  }

  function stageAt(t) {
    let acc = 0;
    for (let i = 0; i < DUR.length; i++) {
      acc += DUR[i];
      if (t < acc || i === DUR.length - 1) return { i, start: acc - DUR[i] };
    }
    return { i: 0, start: 0 };
  }

  function coverRect(iw, ih, zoom, panX, panY) {
    const s = Math.max(W / iw, H / ih) * zoom;
    const w = iw * s, h = ih * s;
    return { x: (W - w) / 2 + (panX || 0), y: (H - h) / 2 + (panY || 0), w, h };
  }

  function drawPhoto(p, local, idx, alpha) {
    const img = p.el;
    if (!img.complete || !img.naturalWidth) return;
    const zoomOn = state.studio.zoom;
    let zoom = 1;
    let panX = 0;
    if (zoomOn) {
      const dir = idx % 2 === 0 ? 1 : -1;
      const eased = local * local * (3 - 2 * local);
      zoom = 1.05 + 0.11 * (dir > 0 ? eased : 1 - eased + 0.0);
      panX = dir * (eased - 0.5) * 46;
    }
    const r = coverRect(img.naturalWidth, img.naturalHeight, zoom, panX, 0);
    ctx.save();
    if (alpha != null) ctx.globalAlpha = alpha;
    try { ctx.drawImage(img, r.x, r.y, r.w, r.h); } catch (e) { /* 아직 준비 안 됨 */ }
    ctx.restore();
  }

  function drawMedia(t) {
    const st = state.studio;
    if (state.video && state.video.el) {
      const v = state.video.el;
      if (v.readyState >= 2 && v.videoWidth) {
        const r = coverRect(v.videoWidth, v.videoHeight, 1, 0, 0);
        try { ctx.drawImage(v, r.x, r.y, r.w, r.h); } catch (e) {}
      }
      return;
    }
    if (state.photos.length) {
      const n = state.photos.length;
      const seg = TOTAL / n;
      const idx = Math.min(n - 1, Math.floor(t / seg));
      const local = Math.min(1, Math.max(0, (t - idx * seg) / seg));
      drawPhoto(state.photos[idx], local, idx, 1);
      if (idx < n - 1 && local > 0.82) {
        const a = (local - 0.82) / 0.18;
        drawPhoto(state.photos[idx + 1], 0, idx + 1, a);
      }
      return;
    }
    // 빈 무대
    ctx.save();
    ctx.strokeStyle = 'rgba(120,170,255,.16)';
    ctx.lineWidth = 3;
    ctx.setLineDash([18, 22]);
    roundRect(ctx, 60, 60, W - 120, H - 120, 42);
    ctx.stroke();
    ctx.restore();
    ctx.textAlign = 'center';
    ctx.fillStyle = 'rgba(147,162,198,.85)';
    ctx.font = '800 54px "Pretendard Variable",Pretendard,sans-serif';
    ctx.fillText('사진을 넣어 주세요', W / 2, H / 2 - 20);
    ctx.font = '500 38px "Pretendard Variable",Pretendard,sans-serif';
    ctx.fillStyle = 'rgba(109,124,158,.95)';
    ctx.fillText('사진 1~5장 · 영상 1개', W / 2, H / 2 + 54);
    ctx.textAlign = 'left';
  }

  function draw(t) {
    if (!ctx) return;
    const st = state.studio;
    ctx.clearRect(0, 0, W, H);
    const bg = ctx.createLinearGradient(0, 0, 0, H);
    bg.addColorStop(0, '#0b1226');
    bg.addColorStop(1, '#05070f');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, W, H);

    drawMedia(t);

    // 스크림
    const top = ctx.createLinearGradient(0, 0, 0, 430);
    top.addColorStop(0, 'rgba(3,6,14,.8)');
    top.addColorStop(1, 'rgba(3,6,14,0)');
    ctx.fillStyle = top;
    ctx.fillRect(0, 0, W, 430);

    const bot = ctx.createLinearGradient(0, H - 860, 0, H);
    bot.addColorStop(0, 'rgba(3,6,14,0)');
    bot.addColorStop(.5, 'rgba(3,6,14,.72)');
    bot.addColorStop(1, 'rgba(3,6,14,.95)');
    ctx.fillStyle = bot;
    ctx.fillRect(0, H - 860, W, 860);

    // 로고
    if (st.showLogo && (st.logo || '').trim()) {
      const label = st.logo.trim();
      ctx.save();
      const lfit = fitText(label, W * 0.34, 1, [40, 36, 32, 28, 24], '850');
      ctx.font = lfit.font;
      const tw = ctx.measureText(lfit.lines[0]).width;
      const padX = 28, boxH = 78, boxW = tw + padX * 2 + 26;
      ctx.fillStyle = 'rgba(5,10,20,.6)';
      roundRect(ctx, 48, 52, boxW, boxH, 20);
      ctx.fill();
      ctx.strokeStyle = 'rgba(63,240,207,.45)';
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.fillStyle = '#3ff0cf';
      ctx.beginPath();
      ctx.arc(48 + padX, 52 + boxH / 2, 8, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#eaf4ff';
      ctx.textBaseline = 'middle';
      ctx.fillText(lfit.lines[0], 48 + padX + 20, 52 + boxH / 2 + 2);
      ctx.restore();
    }

    // 후킹 배지
    if (st.showBadge && (st.badge || '').trim()) {
      const label = st.badge.trim();
      ctx.save();
      const fit = fitText(label, W * 0.5, 1, [44, 40, 36, 32, 28], '850');
      ctx.font = fit.font;
      const tw = ctx.measureText(fit.lines[0]).width;
      const bw = tw + 68, bh = 88;
      const bx = W - bw - 48, by = 52;
      const g = ctx.createLinearGradient(bx, by, bx + bw, by + bh);
      g.addColorStop(0, '#ff4d8d');
      g.addColorStop(1, '#8b5cff');
      ctx.shadowColor = 'rgba(255,77,141,.55)';
      ctx.shadowBlur = 32;
      ctx.fillStyle = g;
      roundRect(ctx, bx, by, bw, bh, 44);
      ctx.fill();
      ctx.shadowBlur = 0;
      ctx.fillStyle = '#fff';
      ctx.textBaseline = 'middle';
      ctx.fillText(fit.lines[0], bx + 34, by + bh / 2 + 2);
      ctx.restore();
    }

    // 4단계 자막
    const cur = stageAt(t);
    const meta = STAGE_META[cur.i];
    const line = (st.subs && st.subs[cur.i]) || meta.label;
    const color = STAGE_COLOR[meta.key];
    const fit = fitText(line, W - 210, 2, [84, 78, 72, 66, 60, 54, 48], '900');
    const font = fit.font;
    const lines = fit.lines;
    const lineH = Math.round(fit.size * 1.21);
    const ty = H - 500 - ((lines.length - 1) * lineH) / 2;

    ctx.save();
    ctx.font = '850 34px "Pretendard Variable",Pretendard,sans-serif';
    const lw = ctx.measureText(meta.label).width + 46;
    ctx.fillStyle = color;
    roundRect(ctx, 96, ty - 118, lw, 54, 15);
    ctx.fill();
    ctx.fillStyle = '#04121a';
    ctx.textBaseline = 'middle';
    ctx.fillText(meta.label, 96 + 23, ty - 90);
    ctx.restore();

    ctx.save();
    ctx.font = font;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.lineJoin = 'round';
    lines.forEach((ln, i) => {
      const y = ty + i * lineH;
      ctx.strokeStyle = 'rgba(2,5,12,.84)';
      ctx.lineWidth = 18;
      ctx.strokeText(ln, 96, y);
      ctx.fillStyle = '#ffffff';
      ctx.shadowColor = 'rgba(0,0,0,.6)';
      ctx.shadowBlur = 22;
      ctx.shadowOffsetY = 4;
      ctx.fillText(ln, 96, y);
      ctx.shadowBlur = 0;
      ctx.shadowOffsetY = 0;
    });
    ctx.restore();

    // CTA 스트립
    if (meta.key === 'cta') {
      const txt = (state.ctaText || `프로필 링크 → ${state.brand}`).slice(0, 26);
      ctx.save();
      const cfit = fitText(txt, W - 150, 1, [38, 34, 30, 26, 22], '800');
      ctx.font = cfit.font;
      const tw = ctx.measureText(cfit.lines[0]).width;
      const bw = tw + 66, bx = (W - bw) / 2, by = H - 306;
      const g = ctx.createLinearGradient(bx, by, bx + bw, by + 94);
      g.addColorStop(0, '#3ff0cf');
      g.addColorStop(1, '#4ea8ff');
      ctx.shadowColor = 'rgba(63,240,207,.5)';
      ctx.shadowBlur = 38;
      ctx.fillStyle = g;
      roundRect(ctx, bx, by, bw, 94, 47);
      ctx.fill();
      ctx.shadowBlur = 0;
      ctx.fillStyle = '#03121a';
      ctx.textBaseline = 'middle';
      ctx.fillText(cfit.lines[0], bx + 33, by + 49);
      ctx.restore();
    }

    // 진행 바
    const p = Math.max(0, Math.min(1, t / TOTAL));
    ctx.fillStyle = 'rgba(255,255,255,.14)';
    ctx.fillRect(0, H - 14, W, 14);
    const pg = ctx.createLinearGradient(0, 0, W, 0);
    pg.addColorStop(0, '#ff4d8d');
    pg.addColorStop(.4, '#ff9f43');
    pg.addColorStop(.7, '#4ea8ff');
    pg.addColorStop(1, '#3ff0cf');
    ctx.fillStyle = pg;
    ctx.fillRect(0, H - 14, W * p, 14);
  }

  /* ---------- studio text ---------- */
  function buildSubInputs() {
    const box = $('#subInputs');
    if (!box) return;
    box.innerHTML = '';
    STAGE_META.forEach((m, i) => {
      const row = document.createElement('div');
      row.className = 'sub-row';
      row.innerHTML = `<span class="sub-tag ${m.key}">${m.label}</span>`;
      const inp = document.createElement('input');
      inp.type = 'text';
      inp.maxLength = 48;
      inp.placeholder = `${m.label} 자막 (${m.time})`;
      inp.setAttribute('aria-label', `${m.label} 자막`);
      inp.dataset.stage = String(i);
      inp.value = state.studio.subs[i] || '';
      inp.addEventListener('input', () => {
        state.studio.subs[i] = inp.value;
        if (!state.studio.playing) draw(state.studio.time || 0);
      });
      row.appendChild(inp);
      box.appendChild(row);
    });
  }

  function syncStudioTexts(s) {
    state.studio.subs = s.stages.map(x => x.on);
    state.studio.badge = s.thumb[0];
    const badge = $('#badgeText');
    if (badge) badge.value = s.thumb[0];
    $$('#subInputs input').forEach((inp, i) => { inp.value = state.studio.subs[i] || ''; });
    if (!state.studio.playing) draw(state.studio.time || 0);
  }

  /* ---------- media ---------- */
  function mediaType() {
    if (state.video) return 'video';
    if (state.photos.length) return 'photos';
    return 'none';
  }

  function updatePhotoStrip() {
    const strip = $('#photoStrip');
    const count = $('#photoCount');
    if (count) count.textContent = `${state.photos.length} / ${MAX_PHOTOS}장` + (state.video ? ' · 영상 1개' : '');
    if (!strip) return;
    strip.innerHTML = '';
    if (state.video) {
      const chip = document.createElement('div');
      chip.className = 'ph-chip video';
      chip.innerHTML = `<span class="ph-video-icon">🎞</span><span class="ph-name">${escapeHtml(state.video.name || '영상')}</span><button class="ph-x" type="button" title="비우기">✕</button>`;
      chip.querySelector('.ph-x').addEventListener('click', () => { clearMedia(); });
      strip.appendChild(chip);
      return;
    }
    state.photos.forEach((p, i) => {
      const chip = document.createElement('div');
      chip.className = 'ph-chip';
      chip.innerHTML = `
        <img src="${p.url}" alt="${escapeHtml(p.name || '사진')}" />
        <span class="ph-no">${i + 1}</span>
        <div class="ph-tools">
          <button type="button" data-move="-1" title="앞으로">‹</button>
          <button type="button" data-move="1" title="뒤로">›</button>
          <button type="button" data-del="1" title="빼기">✕</button>
        </div>`;
      chip.querySelectorAll('[data-move]').forEach(btn => btn.addEventListener('click', (e) => {
        e.stopPropagation();
        const d = Number(btn.dataset.move);
        const j = i + d;
        if (j < 0 || j >= state.photos.length) return;
        const arr = state.photos;
        [arr[i], arr[j]] = [arr[j], arr[i]];
        updatePhotoStrip();
        if (!state.studio.playing) draw(0);
      }));
      chip.querySelector('[data-del]').addEventListener('click', (e) => {
        e.stopPropagation();
        removePhoto(i);
      });
      strip.appendChild(chip);
    });
    if (state.photos.length && state.photos.length < MAX_PHOTOS) {
      const add = document.createElement('button');
      add.type = 'button';
      add.className = 'ph-add';
      add.innerHTML = '＋<small>사진</small>';
      add.addEventListener('click', () => $('#fileInput').click());
      strip.appendChild(add);
    }
  }

  function removePhoto(i) {
    const p = state.photos[i];
    if (!p) return;
    URL.revokeObjectURL(p.url);
    state.photos.splice(i, 1);
    updatePhotoStrip();
    if (!state.photos.length) {
      $('#dropVeil').classList.remove('hide');
    }
    draw(0);
    toast('사진을 뺐어요');
  }

  function clearMedia() {
    state.photos.forEach(p => URL.revokeObjectURL(p.url));
    state.photos = [];
    if (state.video) {
      try { state.video.el.pause(); } catch (e) {}
      URL.revokeObjectURL(state.video.url);
    }
    state.video = null;
    $('#dropVeil').classList.remove('hide');
    updatePhotoStrip();
    draw(0);
    updateSeek(0);
    if (document.fonts && document.fonts.ready) {
      document.fonts.ready.then(() => { if (!state.studio.playing) draw(state.studio.time || 0); });
    }
  }

  function addFiles(fileList) {
    const files = Array.prototype.slice.call(fileList);
    if (!files.length) return;
    const videos = files.filter(f => /^video\//.test(f.type));
    const images = files.filter(f => /^image\//.test(f.type));
    const others = files.length - videos.length - images.length;
    if (others > 0) toast('영상·사진 파일만 넣을 수 있어요');

    if (videos.length) {
      if (images.length || state.photos.length) {
        toast('영상과 사진은 함께 넣을 수 없어요. 영상으로 바꿉니다');
        state.photos.forEach(p => URL.revokeObjectURL(p.url));
        state.photos = [];
      }
      const f = videos[0];
      const url = URL.createObjectURL(f);
      const v = document.createElement('video');
      v.src = url;
      v.playsInline = true;
      v.muted = true;
      v.loop = true;
      v.preload = 'auto';
      v.addEventListener('loadeddata', () => {
        state.video = { el: v, url, name: f.name, type: 'video' };
        $('#dropVeil').classList.add('hide');
        updatePhotoStrip();
        if (!state.studio.playing) draw(0);
        toast('영상을 넣었어요. ▶ 미리보기로 확인하세요');
      }, { once: true });
      v.addEventListener('error', () => toast('이 영상 형식은 브라우저가 못 읽어요 (mp4·webm 권장)'));
      v.load();
      return;
    }

    if (state.video) {
      try { state.video.el.pause(); } catch (e) {}
      URL.revokeObjectURL(state.video.url);
      state.video = null;
      toast('영상을 빼고 사진으로 바꿉니다');
    }
    const room = MAX_PHOTOS - state.photos.length;
    if (room <= 0) { toast(`사진은 ${MAX_PHOTOS}장까지 넣을 수 있어요`); return; }
    const take = images.slice(0, room);
    if (images.length > room) toast(`사진은 ${MAX_PHOTOS}장까지 — ${take.length}장만 넣었어요`);
    take.forEach(f => {
      const url = URL.createObjectURL(f);
      const img = new Image();
      img.onload = () => {
        state.photos.push({ el: img, url, name: f.name });
        $('#dropVeil').classList.add('hide');
        updatePhotoStrip();
        if (!state.studio.playing) draw(0);
      };
      img.onerror = () => URL.revokeObjectURL(url);
      img.src = url;
    });
    if (take.length) toast(`사진 ${take.length}장 넣었어요 · 움직이는 쇼츠로 만들어 드릴게요`);
  }

  /* ---------- playback ---------- */
  let rafId = null, startedAt = 0;

  function play() {
    const st = state.studio;
    if (st.playing) return;
    if (mediaType() === 'none') { toast('사진이나 영상을 먼저 넣어 주세요'); return; }
    st.playing = true;
    st.time = 0;
    startedAt = performance.now();
    if (state.video) {
      const v = state.video.el;
      try {
        v.currentTime = 0;
        v.playbackRate = Math.min(4, Math.max(0.5, (v.duration || TOTAL) / TOTAL));
        v.muted = !st.audio;
        v.play().catch(() => {});
      } catch (e) {}
    }
    $('#playBtn').textContent = '❚❚ 일시정지';
    loop();
  }

  function loop() {
    const st = state.studio;
    const t = (performance.now() - startedAt) / 1000;
    st.time = Math.min(t, TOTAL);
    draw(st.time);
    updateSeek(st.time);
    if (t >= TOTAL) { finishPlay(); return; }
    rafId = requestAnimationFrame(loop);
  }

  function finishPlay() {
    const st = state.studio;
    st.playing = false;
    cancelAnimationFrame(rafId);
    if (state.video) { try { state.video.el.pause(); } catch (e) {} }
    $('#playBtn').textContent = '▶ 다시 재생';
    if (st.exporting) stopRecording();
    draw(TOTAL - 0.05);
    updateSeek(TOTAL);
  }

  function pause() {
    const st = state.studio;
    st.playing = false;
    cancelAnimationFrame(rafId);
    if (state.video) { try { state.video.el.pause(); } catch (e) {} }
    $('#playBtn').textContent = '▶ 이어서';
  }

  function updateSeek(t) {
    const fill = $('#seekFill');
    const label = $('#timeLabel');
    if (fill) fill.style.width = `${Math.min(100, (t / TOTAL) * 100)}%`;
    if (label) label.textContent = `${t.toFixed(1)} / ${TOTAL.toFixed(1)}초`;
  }

  /* ---------- export ---------- */
  let recorder = null, chunks = [], audioGraph = null;

  function pickMime() {
    const list = ['video/webm;codecs=vp9,opus', 'video/webm;codecs=vp8,opus', 'video/webm;codecs=vp9', 'video/webm', 'video/mp4'];
    for (const m of list) {
      if (window.MediaRecorder && MediaRecorder.isTypeSupported && MediaRecorder.isTypeSupported(m)) return m;
    }
    return '';
  }

  function buildAudioTracks(stream) {
    const st = state.studio;
    if (!state.video || !st.audio) return;
    try {
      if (!audioGraph || audioGraph.el !== state.video.el) {
        const AC = window.AudioContext || window.webkitAudioContext;
        if (!AC) return;
        const ac = new AC();
        const src = ac.createMediaElementSource(state.video.el);
        const dest = ac.createMediaStreamDestination();
        src.connect(dest);
        src.connect(ac.destination);
        audioGraph = { el: state.video.el, ac, src, dest };
      }
      if (audioGraph.ac.state === 'suspended') audioGraph.ac.resume();
      audioGraph.dest.stream.getAudioTracks().forEach(t => stream.addTrack(t));
    } catch (e) { /* 오디오 없이 진행 */ }
  }

  function startExport() {
    const st = state.studio;
    if (st.exporting) return;
    if (mediaType() === 'none') { toast('사진이나 영상을 먼저 넣어 주세요'); return; }
    if (!window.MediaRecorder) { toast('이 브라우저는 영상 저장을 지원하지 않아요. 크롬에서 열어 주세요'); return; }
    const mime = pickMime();
    const stream = cvs.captureStream(30);
    buildAudioTracks(stream);

    try {
      recorder = new MediaRecorder(stream, mime ? { mimeType: mime, videoBitsPerSecond: 9000000 } : undefined);
    } catch (e) {
      toast('녹화를 시작하지 못했어요: ' + e.message);
      return;
    }
    chunks = [];
    recorder.ondataavailable = (e) => { if (e.data && e.data.size) chunks.push(e.data); };
    recorder.onerror = () => {
      st.exporting = false;
      $('#exportProgress').hidden = true;
      $('#exportBtn').disabled = false;
      $('#exportBtn').textContent = '🎬 15초 영상 저장 (.webm)';
      $('#exportNote').textContent = '녹화가 중단됐어요. 다시 시도해 주세요.';
      toast('녹화가 중단됐어요. 다시 시도해 주세요');
    };
    recorder.onstop = () => {
      const type = (recorder && recorder.mimeType) || mime || 'video/webm';
      const ext = type.includes('mp4') ? 'mp4' : 'webm';
      const blob = new Blob(chunks, { type });
      const base = `${state.brand || '쇼핑쇼츠'}_${(state.name || '쇼핑쇼츠').replace(/[\\/:*?"<>|]/g, ' ').trim().slice(0, 24)}_15초`;
      addDownload(blob, `${base}.${ext}`, '🎬');
      st.exporting = false;
      $('#exportProgress').hidden = true;
      $('#exportBtn').disabled = false;
      $('#exportBtn').textContent = '🎬 15초 영상 저장 (.webm)';
      $('#exportNote').textContent = '저장 완료! 아래에서 파일을 다시 받을 수 있어요.';
      toast('영상 저장 완료 (.webm)');
    };

    st.exporting = true;
    $('#exportProgress').hidden = false;
    $('#exportBtn').disabled = true;
    $('#exportBtn').textContent = '● 녹화 중…';
    $('#exportNote').textContent = '15초 동안 화면을 그대로 담고 있어요. 창을 닫지 마세요.';
    if (st.playing) pause();
    if (state.video) {
      try { state.video.el.currentTime = 0; state.video.el.muted = false; state.video.el.volume = 1; } catch (e) {}
    }
    recorder.start(250);
    startedAt = performance.now();
    st.playing = true;
    if (state.video) {
      try {
        state.video.el.playbackRate = Math.min(4, Math.max(0.5, (state.video.el.duration || TOTAL) / TOTAL));
        state.video.el.play().catch(() => {});
      } catch (e) {}
    }
    $('#playBtn').textContent = '❚❚ 일시정지';
    const tick = () => {
      const t = (performance.now() - startedAt) / 1000;
      $('#progressFill').style.width = `${Math.min(100, (t / TOTAL) * 100)}%`;
      if (t < TOTAL && st.exporting) requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
    loop();
  }

  function stopRecording() {
    try { if (recorder && recorder.state !== 'inactive') recorder.stop(); } catch (e) {}
  }

  function addDownload(blob, fileName, emoji) {
    const box = $('#downloads');
    if (!box) return;
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.className = 'dl';
    a.href = url;
    a.download = fileName;
    a.innerHTML = `<span class="dl-emoji">${emoji}</span><b>${escapeHtml(fileName)}</b><span class="dl-go">받기 ↓</span>`;
    box.prepend(a);
    triggerDownload(url, fileName);
  }

  function saveThumb() {
    if (mediaType() === 'none') { toast('사진이나 영상을 먼저 넣어 주세요'); return; }
    if (state.studio.playing) pause();
    draw(0.9);
    cvs.toBlob((blob) => {
      if (!blob) { toast('썸네일을 만들지 못했어요'); return; }
      const base = `${state.brand || '쇼핑쇼츠'}_${(state.name || '쇼핑쇼츠').replace(/[\\/:*?"<>|]/g, ' ').trim().slice(0, 20)}_썸네일.png`;
      addDownload(blob, base, '🖼');
      toast('썸네일 PNG 저장 완료 (1080×1920)');
    }, 'image/png');
  }

  /* ============================================================
     COPY
     ============================================================ */
  const COPY_SOURCES = {
    thumb: () => state.script ? `${state.script.thumb[0]}\n${state.script.thumb[1]}` : '',
    title: () => state.script ? state.script.title : '',
    tags: () => state.script ? state.script.tags : '',
    caption: () => state.script ? state.script.caption : '',
    script: () => state.script ? state.script.stages.map((s, i) => `${i + 1}. ${s.label} (${s.time})\n말할 대사: ${s.say}\n화면 자막: ${s.on}`).join('\n\n') : '',
    request: () => state.script ? state.script.request : ''
  };

  function wireCopy() {
    document.addEventListener('click', (e) => {
      const t = e.target.closest('[data-copy-text]');
      if (t) { copyText(COPY_SOURCES[t.dataset.copyText] ? COPY_SOURCES[t.dataset.copyText]() : '', '복사'); return; }
      const a = e.target.closest('[data-copy-all]');
      if (a) {
        const key = a.dataset.copyAll;
        copyText(COPY_SOURCES[key] ? COPY_SOURCES[key]() : '', key === 'request' ? '요청서' : key === 'caption' ? '설명문' : '대본');
        return;
      }
      const tg = e.target.closest('[data-copy-target]');
      if (tg) {
        const el = document.getElementById(tg.dataset.copyTarget);
        copyText(el ? el.value : '', '링크');
        return;
      }
      const kw = e.target.closest('[data-copy-kw]');
      if (kw) {
        const k = kw.dataset.copyKw;
        copyText(state.keywords[k] || '', '검색어');
      }
    });
  }

  /* ============================================================
     UI EVENTS
     ============================================================ */
  function wireUI() {
    $('#generateBtn').addEventListener('click', () => generate(false));
    $('#mGenerate').addEventListener('click', () => generate(false));
    $('#regenBtn').addEventListener('click', () => {
      if (!state.script) { toast('먼저 상품을 넣어 주세요'); return; }
      state.script = buildScript();
      renderScript();
      toast('다시 만들었어요');
    });

    const pn = $('#productName');
    pn.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); generate(false); } });
    pn.addEventListener('input', () => { $('#clearProduct').hidden = !pn.value; });
    $('#clearProduct').addEventListener('click', () => {
      pn.value = '';
      $('#clearProduct').hidden = true;
      pn.focus();
    });

    $('#reviewLine') && $('#reviewLine').addEventListener('input', (e) => { state.review = e.target.value; });
    $('#reviewLine') && $('#reviewLine').addEventListener('change', () => {
      if (state.script) { state.script = buildScript(); renderScript(); }
    });

    // 브랜드 설정
    const brandInput = $('#brandName');
    brandInput.addEventListener('change', () => {
      const old = state.brand;
      state.brand = brandInput.value.trim() || '내 스토어';
      if (($('#logoText').value || '') === old) {
        $('#logoText').value = state.brand;
        state.studio.logo = state.brand;
      }
      const cta = $('#ctaText');
      if (!cta.value.trim() || cta.value.includes(old)) cta.value = `프로필 링크 → ${state.brand}`;
      if ($('#thumbBrand')) $('#thumbBrand').textContent = state.brand;
      saveSettings();
      if (!state.studio.playing) draw(state.studio.time || 0);
      if (state.script) { state.script = buildScript(); renderScript(); }
    });
    ['#ctaLink', '#ctaText', '#disclosure'].forEach(sel => {
      const el = $(sel);
      if (el) el.addEventListener('change', () => saveSettings());
    });

    const moreBtn = $('#presetMore');
    if (moreBtn) moreBtn.addEventListener('click', () => {
      const box = $('#presets');
      const open = box.classList.toggle('expanded');
      moreBtn.textContent = open ? '접기 ▴' : '상품 전체 보기 ▾';
    });

    $('#loadSsamdung').addEventListener('click', () => {
      state.brand = SSAMDUNG.brand;
      state.link = SSAMDUNG.link;
      state.ctaText = SSAMDUNG.ctaText;
      state.disclosure = SSAMDUNG.disclosure;
      $('#brandName').value = SSAMDUNG.brand;
      $('#ctaLink').value = SSAMDUNG.link;
      $('#ctaText').value = SSAMDUNG.ctaText;
      $('#disclosure').value = SSAMDUNG.disclosure;
      $('#logoText').value = SSAMDUNG.brand;
      state.studio.logo = SSAMDUNG.brand;
      $('#thumbBrand').textContent = SSAMDUNG.brand;
      saveSettings();
      if (state.script) { state.script = buildScript(); renderScript(); }
      if (!state.studio.playing) draw(state.studio.time || 0);
      toast('쌈둥하우스 설정을 불러왔어요');
    });

    $$('.chip').forEach(c => c.addEventListener('click', () => {
      const el = document.getElementById(c.dataset.scroll);
      if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }));

    $('#openAll').addEventListener('click', () => {
      $$('.pf').forEach((a, i) => setTimeout(() => window.open(a.href, '_blank', 'noopener'), i * 220));
      toast('7개 플랫폼을 새 탭으로 엽니다 (팝업 차단 시 한 개씩)');
    });

    // studio
    const fileInput = $('#fileInput');
    $('#pickBtn').addEventListener('click', () => fileInput.click());
    $('#addPhotoBtn').addEventListener('click', () => fileInput.click());
    $('#changeBtn').addEventListener('click', () => fileInput.click());
    fileInput.addEventListener('change', (e) => {
      if (e.target.files && e.target.files.length) addFiles(e.target.files);
      e.target.value = '';
    });
    $('#clearMedia').addEventListener('click', clearMedia);

    const dz = $('#dropzone');
    ['dragenter', 'dragover'].forEach(ev => dz.addEventListener(ev, (e) => { e.preventDefault(); dz.classList.add('dragover'); }));
    ['dragleave', 'drop'].forEach(ev => dz.addEventListener(ev, (e) => {
      e.preventDefault();
      if (ev === 'dragleave' && e.relatedTarget && dz.contains(e.relatedTarget)) return;
      dz.classList.remove('dragover');
    }));
    dz.addEventListener('drop', (e) => {
      if (e.dataTransfer && e.dataTransfer.files && e.dataTransfer.files.length) addFiles(e.dataTransfer.files);
    });

    $('#playBtn').addEventListener('click', () => { if (state.studio.playing) pause(); else play(); });
    $('#mPlay').addEventListener('click', () => {
      $('#step4').scrollIntoView({ behavior: 'smooth' });
      setTimeout(() => { if (!state.studio.playing) play(); }, 420);
    });
    $('#muteBtn').addEventListener('click', (e) => {
      state.studio.audio = !state.studio.audio;
      $('#audioOn').checked = state.studio.audio;
      e.currentTarget.textContent = state.studio.audio ? '🔊' : '🔇';
      e.currentTarget.setAttribute('aria-pressed', String(!state.studio.audio));
      if (state.video) state.video.el.muted = !state.studio.audio;
      toast(state.studio.audio ? '소리를 켰어요' : '소리를 껐어요');
    });
    $('#audioOn').addEventListener('change', (e) => {
      state.studio.audio = e.target.checked;
      $('#muteBtn').textContent = state.studio.audio ? '🔊' : '🔇';
      if (state.video) state.video.el.muted = !state.studio.audio;
    });
    $('#zoomOn').addEventListener('change', (e) => {
      state.studio.zoom = e.target.checked;
      if (!state.studio.playing) draw(state.studio.time || 0);
    });
    $('#logoOn').addEventListener('change', (e) => { state.studio.showLogo = e.target.checked; if (!state.studio.playing) draw(state.studio.time || 0); });
    $('#badgeOn').addEventListener('change', (e) => { state.studio.showBadge = e.target.checked; if (!state.studio.playing) draw(state.studio.time || 0); });
    $('#badgeText').addEventListener('input', (e) => { state.studio.badge = e.target.value; if (!state.studio.playing) draw(state.studio.time || 0); });
    $('#logoText').addEventListener('input', (e) => { state.studio.logo = e.target.value; if (!state.studio.playing) draw(state.studio.time || 0); });

    $('#exportBtn').addEventListener('click', startExport);
    $('#mSave').addEventListener('click', () => {
      $('#step4').scrollIntoView({ behavior: 'smooth' });
      setTimeout(startExport, 420);
    });
    $('#thumbBtn').addEventListener('click', saveThumb);

    $('#scriptToStudio').addEventListener('click', () => {
      if (!state.script) { toast('먼저 대본을 만들어 주세요'); return; }
      syncStudioTexts(state.script);
      $('#step4').scrollIntoView({ behavior: 'smooth' });
      toast('자막 4줄을 9:16에 넣었어요');
    });

    window.addEventListener('resize', () => { if (!state.studio.playing) draw(state.studio.time || 0); });
  }

  /* ============================================================
     INIT
     ============================================================ */
  function init() {
    loadSettings();
    $('#brandName').value = state.brand;
    $('#ctaLink').value = state.link;
    $('#ctaText').value = state.ctaText;
    $('#disclosure').value = state.disclosure;
    $('#logoText').value = state.brand;
    state.studio.logo = state.brand;

    renderPresets();
    renderTones();
    renderTips();
    renderPlatforms();

    state.studio.subs = ['이거, 알고 나면 못 돌아감', '저만 불편했던 거 아니죠?', '바람 막는 구조만 보세요', '프로필 링크 → ' + state.brand];
    buildSubInputs();
    $('#badgeText').value = state.studio.badge;

    const tl = $('#timeline');
    if (tl) tl.innerHTML = STAGE_META.map(m => `<div class="tl ${m.key}" title="${m.label} ${m.time}"></div>`).join('');

    wireUI();
    wireCopy();
    updateKeywords();
    updatePhotoStrip();
    draw(0);
    updateSeek(0);
    if (document.fonts && document.fonts.ready) {
      document.fonts.ready.then(() => { if (!state.studio.playing) draw(state.studio.time || 0); });
    }
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
