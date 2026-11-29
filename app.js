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
    model: { gender: 'f', age: '30', space: 'kitchen', pose: 'hold', style: 'real', camIdx: 0, demoId: null },
    voice: { key: 'host', sys: '' },
    studio: {
      subs: ['', '', '', ''],
      badge: '오늘의 꿀템',
      logo: SSAMDUNG.brand,
      showLogo: true, showBadge: true, audio: true, zoom: true,
      vignette: true, anim: true,
      playing: false, exporting: false, time: 0, micMode: false
    },
    audio: {
      narr: true, bgmOn: true, sfxOn: true, bgm: 'pop',
      demoId: null,       // 9:16에 얹은 데모 연출(성우 MP3가 준비된 것)
      voiceTrack: null    // 내 목소리 녹음·올린 음성 { name, url, el, dur }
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
      ...techLines(),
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
          <button class="icon-btn stage-voice" type="button" title="이 단계를 고른 목소리로 듣기" aria-label="${st.label} 듣기">🔊</button>
          <button class="icon-btn stage-copy" type="button" title="이 단계 복사">⧉</button>
        </div>
        <p class="stage-say">${escapeHtml(st.say)}</p>
        <p class="stage-on"><b>자막</b><span>${escapeHtml(st.on)}</span></p>`;
      d.querySelector('.stage-copy').addEventListener('click', () => {
        copyText(`${st.label} (${st.time})\n말할 대사: ${st.say}\n화면 자막: ${st.on}`, `${st.label} 복사`);
      });
      d.querySelector('.stage-voice').addEventListener('click', () => speakStage(i));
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
    syncModelProduct();
    syncVoiceUI();
    updateModelPrompt();
    updateOrderPreview();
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

  /* 시네마틱 줌 · 패닝 (사진 순서마다 다른 무빙) */
  const MOVES = [
    { z: [1.05, 1.17], x: [-16, 16], y: [8, -8] },
    { z: [1.17, 1.06], x: [18, -14], y: [-10, 10] },
    { z: [1.06, 1.16], x: [-8, 8], y: [22, -22] },
    { z: [1.16, 1.05], x: [10, -18], y: [-6, 14] }
  ];

  function drawPhoto(p, local, idx, alpha) {
    const img = p.el;
    if (!img.complete || !img.naturalWidth) return;
    const zoomOn = state.studio.zoom;
    let zoom = 1, panX = 0, panY = 0;
    if (zoomOn) {
      const mv = MOVES[idx % MOVES.length];
      const e = local * local * (3 - 2 * local);
      zoom = mv.z[0] + (mv.z[1] - mv.z[0]) * e;
      panX = mv.x[0] + (mv.x[1] - mv.x[0]) * e;
      panY = mv.y[0] + (mv.y[1] - mv.y[0]) * e;
    }
    const r = coverRect(img.naturalWidth, img.naturalHeight, zoom, panX, panY);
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

    // 비네팅 — 가장자리를 눌러 시선을 가운데로
    if (st.vignette) {
      const vg = ctx.createRadialGradient(W / 2, H * 0.46, H * 0.16, W / 2, H * 0.5, H * 0.8);
      vg.addColorStop(0, 'rgba(0,0,0,0)');
      vg.addColorStop(0.62, 'rgba(0,0,0,.06)');
      vg.addColorStop(1, 'rgba(0,0,0,.38)');
      ctx.fillStyle = vg;
      ctx.fillRect(0, 0, W, H);
    }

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

    // 단계가 바뀐 뒤 흠러가는 시간 (애니메이션 기준)
    const sLocal = Math.max(0, t - cur.start);
    const easeOut = (x) => 1 - Math.pow(1 - Math.max(0, Math.min(1, x)), 3);
    const animOn = st.anim;

    // 4단계 진척 배지 (단계마다 그 색)
    ctx.save();
    let pipX = 96;
    const pipIn = animOn ? easeOut(sLocal / 0.3) : 1;
    STAGE_META.forEach((m, i) => {
      const isOn = i === cur.i;
      const w = isOn ? 52 : 20;
      ctx.globalAlpha = (0.34 + 0.66 * pipIn) * (isOn ? 1 : 0.5);
      ctx.fillStyle = STAGE_COLOR[m.key];
      roundRect(ctx, pipX, ty - 156, w, 9, 4.5);
      ctx.fill();
      pipX += w + 8;
    });
    ctx.globalAlpha = 1;
    ctx.restore();

    // 단계 라벨 배지 — 왼쪽에서 살짝 들어오며 등장
    ctx.save();
    ctx.globalAlpha = animOn ? easeOut(sLocal / 0.34) : 1;
    const lx = 96 - (animOn ? (1 - easeOut(sLocal / 0.34)) * 24 : 0);
    ctx.font = '850 34px "Pretendard Variable",Pretendard,sans-serif';
    const lw = ctx.measureText(meta.label).width + 46;
    ctx.fillStyle = color;
    ctx.shadowColor = color;
    ctx.shadowBlur = 26;
    roundRect(ctx, lx, ty - 118, lw, 54, 15);
    ctx.fill();
    ctx.shadowBlur = 0;
    ctx.fillStyle = '#04121a';
    ctx.textBaseline = 'middle';
    ctx.fillText(meta.label, lx + 23, ty - 90);
    ctx.restore();

    // 고대비 자막 — 줄마다 시간차를 두고 아래에서 올라오며 등장
    ctx.save();
    ctx.font = font;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.lineJoin = 'round';
    lines.forEach((ln, i) => {
      const ap = animOn ? easeOut((sLocal - i * 0.07) / 0.4) : 1;
      if (ap <= 0.01) return;
      const y = ty + i * lineH + (animOn ? (1 - ap) * 34 : 0);
      ctx.globalAlpha = Math.min(1, ap * 1.2);
      ctx.strokeStyle = 'rgba(2,5,12,.9)';
      ctx.lineWidth = 22;
      ctx.strokeText(ln, 96, y);
      ctx.strokeStyle = 'rgba(2,5,12,.55)';
      ctx.lineWidth = 30;
      ctx.strokeText(ln, 96, y);
      ctx.fillStyle = '#ffffff';
      ctx.shadowColor = 'rgba(0,0,0,.65)';
      ctx.shadowBlur = 24;
      ctx.shadowOffsetY = 5;
      ctx.fillText(ln, 96, y);
      ctx.shadowBlur = 0;
      ctx.shadowOffsetY = 0;
    });
    ctx.globalAlpha = 1;
    ctx.restore();

    // CTA 스트립 — 자막과 같은 문구면 한 번만 보여 준다
    const norm = (s) => String(s || '').replace(/\s+/g, '');
    const ctaTextNow = state.ctaText || `프로필 링크 → ${state.brand}`;
    const ctaDup = meta.key === 'cta' && norm(line) === norm(ctaTextNow);
    if (meta.key === 'cta' && !ctaDup) {
      const txt = ctaTextNow.slice(0, 26);
      ctx.save();
      const cfit = fitText(txt, W - 150, 1, [38, 34, 30, 26, 22], '800');
      ctx.font = cfit.font;
      const tw = ctx.measureText(cfit.lines[0]).width;
      const cPop = animOn ? easeOut((sLocal - 0.08) / 0.42) : 1;
      const bw = tw + 66, bx = (W - bw) / 2, by = H - 306 + (animOn ? (1 - cPop) * 26 : 0);
      ctx.globalAlpha = Math.min(1, cPop * 1.2);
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
    state.audio.demoId = null;
    updateAudioUI();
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
    // 말소리 + BGM (데모 성우 MP3 / 내 목소리 / 브라우저 음성)
    spokenStage = -1;
    const started = SND.start(0, { noNarr: !state.audio.narr || st.micMode, bgm: !st.micMode });
    if (!started) syncStageSpeech(0);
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
    syncStageSpeech(st.time);
    rafId = requestAnimationFrame(loop);
  }

  function finishPlay() {
    const st = state.studio;
    st.playing = false;
    cancelAnimationFrame(rafId);
    if (state.video) { try { state.video.el.pause(); } catch (e) {} }
    SND.stop();
    stopStageSpeech();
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
    SND.stop();
    stopStageSpeech();
    $('#playBtn').textContent = '▶ 이어서';
  }

  function updateSeek(t) {
    const fill = $('#seekFill');
    const label = $('#timeLabel');
    if (fill) fill.style.width = `${Math.min(100, (t / TOTAL) * 100)}%`;
    if (label) label.textContent = `${t.toFixed(1)} / ${TOTAL.toFixed(1)}초`;
  }

  /* ---------- export ---------- */
  let recorder = null, chunks = [];

  function pickMime() {
    const list = ['video/webm;codecs=vp9,opus', 'video/webm;codecs=vp8,opus', 'video/webm;codecs=vp9', 'video/webm', 'video/mp4'];
    for (const m of list) {
      if (window.MediaRecorder && MediaRecorder.isTypeSupported && MediaRecorder.isTypeSupported(m)) return m;
    }
    return '';
  }

  function buildAudioTracks(stream) {
    // ① 말소리(성우 MP3·내 목소리) + BGM + 효과음을 한 줄기로
    SND.attach(stream);
    // ② 넣은 영상의 원본 소리도 같은 믹서로
    const st = state.studio;
    if (state.video && state.video.el && st.audio) SND.attachElement(state.video.el);
  }

  async function startExport() {
    const st = state.studio;
    if (st.exporting) return;
    if (mediaType() === 'none') { toast('사진이나 영상을 먼저 넣어 주세요'); return; }
    if (!window.MediaRecorder) { toast('이 브라우저는 영상 저장을 지원하지 않아요. 크롬에서 열어 주세요'); return; }

    // 성우 MP3·BGM을 먼저 받아 둔다 (녹화 도중에 받으면 소리가 빠짐)
    $('#exportBtn').disabled = true;
    $('#exportBtn').textContent = '● 말소리 준비 중…';
    const mode = narrationMode();
    $('#exportNote').textContent = mode === 'demo'
      ? '데모 성우 말소리와 BGM을 불러오는 중이에요.'
      : 'BGM과 말소리를 준비하는 중이에요.';
    try { await SND.prepare(); } catch (e) { /* 소리 없이도 저장은 된다 */ }

    const mime = pickMime();
    const stream = cvs.captureStream(30);
    buildAudioTracks(stream);

    try {
      recorder = new MediaRecorder(stream, mime ? { mimeType: mime, videoBitsPerSecond: 9000000, audioBitsPerSecond: 128000 } : undefined);
    } catch (e) {
      $('#exportBtn').disabled = false;
      $('#exportBtn').textContent = '🎬 15초 영상 저장 (.webm)';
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
      $('#exportNote').textContent = narrationMode() === 'speech'
        ? '저장 완료! 다만 이번 파일에는 말소리가 담기지 않았어요 — 🎤 내 목소리 녹음·음성 파일을 넣고 다시 저장하면 BGM과 함께 들어갑니다.'
        : '저장 완료! 말소리·BGM까지 함께 담겼어요. 아래에서 파일을 다시 받을 수 있어요.';
      toast(narrationMode() === 'speech' ? '영상 저장 완료 (말소리는 없음)' : '영상 저장 완료 · 말소리+BGM 포함');
    };

    st.exporting = true;
    $('#exportProgress').hidden = false;
    $('#exportBtn').disabled = true;
    $('#exportBtn').textContent = '● 녹화 중…';
    $('#exportNote').textContent = narrationMode() === 'speech'
      ? '지금은 말소리 없이 BGM만 담깁니다 — 내 목소리 녹음·음성 파일을 넣으면 함께 들어가요.'
      : '말소리 + BGM까지 함께 담는 중이에요. 창을 닫지 마세요.';
    if (st.playing) pause();
    if (state.video) {
      try { state.video.el.currentTime = 0; state.video.el.muted = false; state.video.el.volume = 1; } catch (e) {}
    }
    recorder.start(250);
    startedAt = performance.now();
    st.playing = true;
    SND.start(0, { noNarr: !state.audio.narr || st.micMode, bgm: !st.micMode });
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
     오디오 — 실제 한국어 성우 말소리 + BGM을 영상에 함께 녹음
     ------------------------------------------------------------
     브라우저 음성(speechSynthesis)은 captureStream으로 담기지 않는다.
     그래서  · 데모 연출 6종 = 미리 만든 한국어 성우 MP3 4단계
            · 내 대본       = 내 목소리 녹음 / 올린 음성 파일(없으면 미리보기만 브라우저 음성)
     을 AudioContext 한 줄기로 섞어 스피커와 MediaRecorder에 동시에 보낸다.
     ============================================================ */
  const AUDIO_DIR = 'assets/audio/';
  const DEMO_NARRATION = {
    d1: { product: '비타민C 세럼 30ml', voice: '밝은 여성 성우', clips: { hook: 'demo-d1-hook.mp3', empathy: 'demo-d1-empathy.mp3', solve: 'demo-d1-solve.mp3', cta: 'demo-d1-cta.mp3' } },
    d2: { product: '주누하우스 아동 넥워머', voice: '밝은 여성 성우', clips: { hook: 'demo-d2-hook.mp3', empathy: 'demo-d2-empathy.mp3', solve: 'demo-d2-solve.mp3', cta: 'demo-d2-cta.mp3' } },
    d3: { product: '스테인리스 텀블러 500ml', voice: '차분한 남성 성우', clips: { hook: 'demo-d3-hook.mp3', empathy: 'demo-d3-empathy.mp3', solve: 'demo-d3-solve.mp3', cta: 'demo-d3-cta.mp3' } },
    d4: { product: '수분 크림 50ml', voice: '밝은 여성 성우', clips: { hook: 'demo-d4-hook.mp3', empathy: 'demo-d4-empathy.mp3', solve: 'demo-d4-solve.mp3', cta: 'demo-d4-cta.mp3' } },
    d5: { product: '국산 참기름 180ml', voice: '밝은 여성 성우', clips: { hook: 'demo-d5-hook.mp3', empathy: 'demo-d5-empathy.mp3', solve: 'demo-d5-solve.mp3', cta: 'demo-d5-cta.mp3' } },
    d6: { product: '세럼 30ml', voice: '밝은 여성 성우', clips: { hook: 'demo-d6-hook.mp3', empathy: 'demo-d6-empathy.mp3', solve: 'demo-d6-solve.mp3', cta: 'demo-d6-cta.mp3' } }
  };
  const BGM_TRACKS = [
    { key: 'pop', name: '경쾌한 팝', url: AUDIO_DIR + 'bgm-pop.mp3', gain: 0.34 },
    { key: 'soft', name: '잔잔한 감성', url: AUDIO_DIR + 'bgm-soft.mp3', gain: 0.20 },
    { key: 'none', name: 'BGM 없음', url: null, gain: 0 }
  ];
  const SFX_FILES = { ding: 'sfx-ding.mp3', whoosh: 'sfx-whoosh.mp3', pop: 'sfx-pop.mp3' };

  const bgmTrack = () => BGM_TRACKS.find(t => t.key === state.audio.bgm) || BGM_TRACKS[0];
  const demoAudioId = () => (state.audio.demoId && DEMO_NARRATION[state.audio.demoId] ? state.audio.demoId : null);
  function narrationMode() {
    if (state.audio.voiceTrack) return 'user';
    if (demoAudioId()) return 'demo';
    return ttsOk() ? 'speech' : 'none';
  }

  const SND = (() => {
    let ac = null, master = null, voiceBus = null, musicBus = null, sfxBus = null, dest = null, analyser = null;
    const cache = new Map();       // url -> AudioBuffer
    let live = [];                 // 재생 중인 소스 노드
    let meterRaf = 0;

    function ctx() {
      if (ac) return ac;
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      try {
        ac = new AC();
        master = ac.createGain(); master.gain.value = 1;
        voiceBus = ac.createGain(); voiceBus.gain.value = 1;
        musicBus = ac.createGain(); musicBus.gain.value = 1;
        sfxBus = ac.createGain(); sfxBus.gain.value = 0.55;
        dest = ac.createMediaStreamDestination();
        analyser = ac.createAnalyser(); analyser.fftSize = 512;
        voiceBus.connect(master);
        musicBus.connect(master);
        sfxBus.connect(master);
        master.connect(ac.destination);
        master.connect(dest);
        master.connect(analyser);
      } catch (e) {
        ac = null;
      }
      return ac;
    }

    async function load(url) {
      if (cache.has(url)) return cache.get(url);
      const res = await fetch(url, { cache: 'force-cache' });
      if (!res.ok) throw new Error(`${url} ${res.status}`);
      const ab = await res.arrayBuffer();
      const c = ctx();
      if (!c) throw new Error('AudioContext 없음');
      const buf = await c.decodeAudioData(ab);
      cache.set(url, buf);
      return buf;
    }

    /* 데모 성우 MP3·BGM·효과음을 미리 받아 둔다(저장 버튼 누른 뒤 기다리지 않도록) */
    async function prepare() {
      if (!ctx()) return 0;
      const jobs = [];
      const id = demoAudioId();
      if (id && state.audio.narr) {
        Object.values(DEMO_NARRATION[id].clips).forEach(f => jobs.push(load(AUDIO_DIR + f).catch(() => null)));
      }
      const tr = bgmTrack();
      if (tr && tr.url) jobs.push(load(tr.url).catch(() => null));
      Object.values(SFX_FILES).forEach(f => jobs.push(load(AUDIO_DIR + f).catch(() => null)));
      const done = await Promise.all(jobs);
      return done.filter(Boolean).length;
    }

    /* 내 목소리(녹음·올린 파일) — <audio> 요소를 그대로 그래프에 연결(형식 문제를 피함) */
    function attachVoice(vt) {
      const c = ctx();
      if (!c || !vt) return null;
      if (vt.srcNode) return vt.srcNode;
      const el = new Audio();
      el.src = vt.url;
      el.preload = 'auto';
      vt.el = el;
      try {
        /* 이미 다른 곳에 연결된 요소면 그대로 재생만 되게(녹화는 안 됨) — 예외를 삼키지 않고 표시 */
        vt.srcNode = c.createMediaElementSource(el);
        vt.srcNode.connect(voiceBus);
      } catch (e) {
        vt.srcNode = null;
      }
      return vt.srcNode;
    }

    function pushSrc(node) { live.push(node); }

    function playBuffer(buf, when, offset, gain, bus, loop) {
      const c = ctx();
      if (!c || !buf) return null;
      const src = c.createBufferSource();
      src.buffer = buf;
      src.loop = !!loop;
      const g = c.createGain();
      g.gain.value = gain == null ? 1 : gain;
      src.connect(g);
      g.connect(bus);
      try { src.start(when, offset || 0); } catch (e) { return null; }
      pushSrc(src);
      return src;
    }

    /* 영상 시간 t(초)부터 말소리·BGM·효과음을 재생한다 */
    function start(t, opts) {
      const c = ctx();
      if (!c) return false;
      if (c.state === 'suspended') { try { c.resume(); } catch (e) {} }
      stop();
      const o = opts || {};
      const now = c.currentTime + 0.03;
      const at = (sec) => now + Math.max(0, sec - t);

      // ① BGM — 15초 루프
      const tr = bgmTrack();
      if (o.bgm !== false && state.audio.bgmOn && tr && tr.url) {
        const buf = cache.get(tr.url);
        if (buf) {
          const src = c.createBufferSource();
          src.buffer = buf; src.loop = true;
          const g = c.createGain();
          g.gain.setValueAtTime(0.0001, now);
          g.gain.exponentialRampToValueAtTime(tr.gain, now + 0.9);
          src.connect(g); g.connect(musicBus);
          try { src.start(now, t % buf.duration); } catch (e) {}
          pushSrc(src);
        }
      }

      // ② 말소리
      if (state.audio.narr && !o.noNarr) {
        const vt = state.audio.voiceTrack;
        if (vt && attachVoice(vt)) {
          const el = vt.el;
          try {
            el.currentTime = Math.min(t, Math.max(0, (el.duration || TOTAL) - 0.05));
            el.play().catch(() => {});
          } catch (e) { /* 재생 실패 시 BGM만 */ }
        } else {
          const id = demoAudioId();
          if (id) {
            let stageStart = 0;
            STAGE_META.forEach((m) => {
              const buf = cache.get(AUDIO_DIR + DEMO_NARRATION[id].clips[m.key]);
              const s0 = stageStart;
              stageStart += m.sec;
              if (!buf) return;
              const offset = Math.max(0, t - s0);
              if (offset >= buf.duration) return;      // 이미 지난 구간
              playBuffer(buf, at(s0), offset, 1, voiceBus);
            });
          }
        }
      }

      // ③ 효과음 — 후킹 딩 / 단계 전환 휙 / CTA 팝
      if (state.audio.sfxOn) {
        const cue = [[0, 'ding', 0.9], [2, 'whoosh', 0.8], [6, 'whoosh', 0.8], [12, 'pop', 1]];
        cue.forEach(([sec, key, g]) => {
          const buf = cache.get(AUDIO_DIR + SFX_FILES[key]);
          if (!buf || sec < t - 0.05) return;
          playBuffer(buf, at(sec), 0, g, sfxBus);
        });
      }

      startMeter();
      return true;
    }

    function stop() {
      live.forEach((n) => { try { n.stop(); } catch (e) { /* noop */ } });
      live = [];
      const vt = state.audio.voiceTrack;
      if (vt && vt.el) { try { vt.el.pause(); } catch (e) { /* noop */ } }
      stopMeter();
    }

    /* 넣은 영상의 원본 소리도 같은 믹서로(녹화 스트림에 함께 담기게) */
    let videoEl = null, videoNode = null;
    function attachElement(el) {
      const c = ctx();
      if (!c || !el) return false;
      if (videoEl === el && videoNode) return true;
      try {
        const node = c.createMediaElementSource(el);
        node.connect(master);
        videoEl = el; videoNode = node;
        return true;
      } catch (e) {
        return false;
      }
    }

    /* 녹화 스트림에 오디오(말소리+BGM) 트랙을 붙인다 */
    function attach(stream) {
      const c = ctx();
      if (!c) return false;
      if (c.state === 'suspended') { try { c.resume(); } catch (e) {} }
      dest.stream.getAudioTracks().forEach(tr => stream.addTrack(tr));
      return true;
    }

    function startMeter() {
      if (!analyser) return;
      const el = $('#audioMeter');
      const fill = $('#audioMeterFill');
      const lab = $('#audioMeterLabel');
      if (!el) return;
      el.classList.add('on');
      const arr = new Uint8Array(analyser.fftSize);
      cancelAnimationFrame(meterRaf);
      const tick = () => {
        let peak = 0;
        try {
          analyser.getByteTimeDomainData(arr);
          for (let i = 0; i < arr.length; i++) peak = Math.max(peak, Math.abs(arr[i] - 128) / 128);
        } catch (e) { /* noop */ }
        if (fill) fill.style.width = `${Math.min(100, peak * 140).toFixed(1)}%`;
        if (lab) lab.textContent = peak > 0.02 ? '말소리 · BGM 나오는 중' : '무음';
        meterRaf = requestAnimationFrame(tick);
      };
      tick();
    }

    function stopMeter() {
      cancelAnimationFrame(meterRaf);
      const el = $('#audioMeter');
      const fill = $('#audioMeterFill');
      const lab = $('#audioMeterLabel');
      if (el) el.classList.remove('on');
      if (fill) fill.style.width = '0%';
      if (lab) lab.textContent = '대기';
    }

    return { ctx, load, prepare, attach, attachElement, attachVoice, start, stop, startMeter, stopMeter };
  })();

  /* ---------- 말소리 상태 · UI ---------- */
  function audioSourceText() {
    const mode = narrationMode();
    if (mode === 'user') return `내 목소리 · ${state.audio.voiceTrack.name}`;
    if (mode === 'demo') {
      const d = DEMO_NARRATION[demoAudioId()];
      return `데모 성우(내장) · ${d.voice}`;
    }
    if (mode === 'speech') return '브라우저 음성 (미리보기만) · 파일에는 안 담김';
    return '말소리 없음';
  }

  function updateAudioUI() {
    const mode = narrationMode();
    const name = $('#voiceTrackName');
    if (name) name.textContent = audioSourceText();
    const sub = $('#audioSrcNote');
    if (sub) {
      sub.textContent = mode === 'speech'
        ? '내 대본은 브라우저 음성이라 저장 파일에 안 담깁니다'
        : '말소리·BGM이 영상에 함께 녹음됩니다';
    }
    const clear = $('#voiceClearBtn');
    if (clear) clear.disabled = !state.audio.voiceTrack;
    const note = $('#audioNote');
    if (note) {
      note.innerHTML = mode === 'speech'
        ? '지금은 <b>말소리가 저장 파일에 담기지 않습니다.</b> 브라우저 음성(speechSynthesis)은 화면 녹화로 담을 수 없어요. <b>🎤 내 목소리 녹음</b>이나 <b>⬆︎ 음성 파일</b>을 넣으면 BGM과 함께 영상에 들어갑니다.'
        : 'DEMO 카드(비타민C 세럼 등)는 <b>실제 한국어 성우 MP3</b>가 후킹·공감·해결·CTA 자막에 맞춰 들어가고, 저장한 .webm에도 그대로 담깁니다.';
    }
    const mic = $('#micBtn');
    if (mic && !mic.dataset.rec) mic.textContent = state.audio.voiceTrack ? '🎤 다시 녹음 (15초)' : '🎤 내 목소리 녹음 (15초)';
  }

  /* ---------- 말소리 설정 저장 ---------- */
  const AUDIO_KEY = 'shorts-studio-audio-v1';
  function saveAudioPrefs() {
    try {
      localStorage.setItem(AUDIO_KEY, JSON.stringify({
        narr: state.audio.narr, bgmOn: state.audio.bgmOn, sfxOn: state.audio.sfxOn, bgm: state.audio.bgm
      }));
    } catch (e) { /* 저장 못 해도 그대로 동작 */ }
  }
  function loadAudioPrefs() {
    try {
      const s = JSON.parse(localStorage.getItem(AUDIO_KEY) || 'null');
      if (!s) return;
      ['narr', 'bgmOn', 'sfxOn'].forEach(k => { if (typeof s[k] === 'boolean') state.audio[k] = s[k]; });
      if (BGM_TRACKS.some(t => t.key === s.bgm)) state.audio.bgm = s.bgm;
    } catch (e) { /* 기본값 */ }
  }

  /* 대본 미리보기용 브라우저 음성 — 4단계 경계에서 한 번씩 */
  let spokenStage = -1;
  function syncStageSpeech(t) {
    if (state.studio.exporting) return;
    if (!state.audio.narr || narrationMode() !== 'speech') return;
    const cur = stageAt(t);
    if (cur.i === spokenStage) return;
    spokenStage = cur.i;
    const s = state.script && state.script.stages && state.script.stages[cur.i];
    if (!s) return;
    const v = currentVoice();
    const tone = STAGE_TONE[s.key] || { rate: 1, pitch: 0 };
    speakText(s.say, { rate: v.rate * tone.rate, pitch: v.pitch + tone.pitch });
  }

  function stopStageSpeech() {
    spokenStage = -1;
    if (ttsOk()) { try { window.speechSynthesis.cancel(); } catch (e) { /* noop */ } }
  }

  /* ---------- 내 목소리 녹음 · 음성 파일 ---------- */
  const mic = { rec: null, stream: null, chunks: [], timer: /** @type {any} */ (null) };

  function setVoiceTrack(blob, name) {
    const prev = state.audio.voiceTrack;
    if (prev && prev.url) URL.revokeObjectURL(prev.url);
    const url = URL.createObjectURL(blob);
    state.audio.voiceTrack = { url, name, el: null, srcNode: null, dur: TOTAL };
    SND.attachVoice(state.audio.voiceTrack);
    updateAudioUI();
    saveAudioPrefs();
  }

  function clearVoiceTrack(silent) {
    const prev = state.audio.voiceTrack;
    if (prev && prev.url) URL.revokeObjectURL(prev.url);
    if (prev && prev.el) { try { prev.el.pause(); } catch (e) { /* noop */ } }
    state.audio.voiceTrack = null;
    updateAudioUI();
    saveAudioPrefs();
    if (!silent) toast('내 목소리를 지웠어요');
  }

  async function toggleMic() {
    if (mic.rec) { stopMic(); return; }
    if (!window.MediaRecorder) { toast('이 브라우저는 녹음을 지원하지 않아요 (크롬 권장)'); return; }
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      toast('마이크를 쓸 수 없어요. https 주소인지 확인해 주세요'); return;
    }
    let stream;
    try {
      stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true } });
    } catch (e) {
      toast('마이크 권한이 필요해요 — 주소창의 마이크 허용을 눌러 주세요');
      return;
    }
    const mime = ['audio/webm;codecs=opus', 'audio/webm', 'audio/mp4'].find(m => MediaRecorder.isTypeSupported && MediaRecorder.isTypeSupported(m)) || '';
    let rec;
    try { rec = new MediaRecorder(stream, mime ? { mimeType: mime } : undefined); }
    catch (e) { stream.getTracks().forEach(t => t.stop()); toast('녹음을 시작하지 못했어요: ' + e.message); return; }
    mic.stream = stream;
    mic.rec = rec;
    mic.chunks = [];
    rec.ondataavailable = (e) => { if (e.data && e.data.size) mic.chunks.push(e.data); };
    rec.onstop = () => {
      const type = (rec && rec.mimeType) || mime || 'audio/webm';
      try { stream.getTracks().forEach(t => t.stop()); } catch (e) { /* noop */ }
      const blob = new Blob(mic.chunks, { type });
      mic.rec = null; mic.stream = null; mic.chunks = [];
      clearTimeout(mic.timer);
      state.studio.micMode = false;
      const btn = $('#micBtn');
      if (btn) { delete btn.dataset.rec; btn.textContent = '🎤 다시 녹음 (15초)'; }
      if (!blob.size) { toast('녹음된 소리가 없어요. 마이크를 확인해 주세요'); return; }
      setVoiceTrack(blob, '내 목소리 녹음');
      toast('녹음 완료! ▶ 미리보기로 확인하고 저장하세요');
    };
    rec.start(200);
    state.studio.micMode = true;
    const btn = $('#micBtn');
    if (btn) { btn.dataset.rec = '1'; btn.textContent = '⏹ 녹음 중지'; }
    toast('자막을 보며 15초 동안 읽어 주세요. 이어폰을 끼면 더 깔끔해요');
    if (state.studio.playing) pause();
    play();
    mic.timer = setTimeout(() => stopMic(), TOTAL * 1000 + 200);
  }

  function stopMic() {
    if (mic.timer) clearTimeout(mic.timer);
    mic.timer = null;
    try { if (mic.rec && mic.rec.state !== 'inactive') mic.rec.stop(); } catch (e) { /* noop */ }
    state.studio.micMode = false;
  }

  function pickVoiceFile(file) {
    if (!file) return;
    if (!/^audio\//.test(file.type || '') && !/\.(mp3|m4a|wav|webm|ogg|aac)$/i.test(file.name || '')) {
      toast('음성 파일(mp3·m4a·wav)을 골라 주세요');
      return;
    }
    setVoiceTrack(file, file.name.replace(/\.[^.]+$/, '').slice(0, 28) || '올린 음성');
    toast('음성을 넣었어요 · 저장하면 영상에 함께 담깁니다');
  }

  function voiceOrderText() {
    const stages = state.script
      ? state.script.stages
      : STAGE_META.map(x => ({ ...x, say: '', on: '' }));
    return [
      '[쇼핑쇼츠 — 성우 말소리 포함 영상 제작 요청]',
      '',
      `■ 상품: ${state.name || modelProductName()}`,
      `■ 브랜드: ${state.brand} · ${state.link}`,
      `■ 목소리: ${currentVoice().name} (${currentVoice().desc}) · 4단계 어투 연동`,
      '',
      '■ 4단계 대본 (15초 = 2·4·6·3초)',
      ...stages.map((x, i) => `${i + 1}. ${x.label} (${x.time}) ${x.say || '(대본 생성 필요)'}`),
      '',
      '■ 요청',
      '- 위 대본을 실제 한국어 성우 음성(또는 고품질 TTS)으로 읽어 주세요.',
      '- BGM(경쾌한 팝)을 말소리보다 12~18dB 낮게 깔고, 후킹·단계 전환에 효과음 1~2개만 넣어 주세요.',
      '- 9:16 1080×1920 / 15초 / mp4(H.264+AAC)로 만들어 주세요. 자막은 스튜디오 .webm과 같은 4단계 문구로.',
      '- 완성 파일을 downloads 폴더에 넣어 주시면 스튜디오에서 바로 확인할 수 있어요.'
    ].join('\n');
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
    request: () => state.script ? state.script.request : '',
    order: () => buildAiOrder(),
    promptEn: () => buildModelPrompt().en,
    promptKo: () => buildModelPrompt().ko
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

    // 말소리 · BGM
    const narrOn = $('#narrOn');
    if (narrOn) {
      narrOn.checked = state.audio.narr;
      narrOn.addEventListener('change', (e) => {
        state.audio.narr = e.target.checked;
        saveAudioPrefs();
        updateAudioUI();
        if (state.studio.playing) { SND.stop(); SND.start(state.studio.time || 0); }
      });
    }
    const bgmOn = $('#bgmOn');
    if (bgmOn) {
      bgmOn.checked = state.audio.bgmOn;
      bgmOn.addEventListener('change', (e) => {
        state.audio.bgmOn = e.target.checked;
        saveAudioPrefs();
        SND.prepare();
        if (state.studio.playing) { SND.stop(); SND.start(state.studio.time || 0); }
      });
    }
    const sfxOn = $('#sfxOn');
    if (sfxOn) {
      sfxOn.checked = state.audio.sfxOn;
      sfxOn.addEventListener('change', (e) => { state.audio.sfxOn = e.target.checked; saveAudioPrefs(); });
    }
    const bgmSel = $('#bgmSel');
    if (bgmSel) {
      bgmSel.value = state.audio.bgm;
      bgmSel.addEventListener('change', (e) => {
        state.audio.bgm = e.target.value;
        state.audio.bgmOn = e.target.value !== 'none';
        if (bgmOn) bgmOn.checked = state.audio.bgmOn;
        saveAudioPrefs();
        SND.prepare();
        if (state.studio.playing) { SND.stop(); SND.start(state.studio.time || 0); }
      });
    }
    const micBtn = $('#micBtn');
    if (micBtn) micBtn.addEventListener('click', toggleMic);
    const vfBtn = $('#voiceFileBtn');
    const vfInput = $('#voiceFileInput');
    if (vfBtn && vfInput) {
      vfBtn.addEventListener('click', () => vfInput.click());
      vfInput.addEventListener('change', (e) => {
        const f = e.target.files && e.target.files[0];
        if (f) pickVoiceFile(f);
        e.target.value = '';
      });
    }
    const vcBtn = $('#voiceClearBtn');
    if (vcBtn) vcBtn.addEventListener('click', () => clearVoiceTrack(false));
    const voBtn = $('#voiceOrderBtn');
    if (voBtn) voBtn.addEventListener('click', () => copyText(voiceOrderText(), '초록이 주문서'));
    $('#logoOn').addEventListener('change', (e) => { state.studio.showLogo = e.target.checked; if (!state.studio.playing) draw(state.studio.time || 0); });
    $('#badgeOn').addEventListener('change', (e) => { state.studio.showBadge = e.target.checked; if (!state.studio.playing) draw(state.studio.time || 0); });
    $('#badgeText').addEventListener('input', (e) => { state.studio.badge = e.target.value; if (!state.studio.playing) draw(state.studio.time || 0); });
    $('#logoText').addEventListener('input', (e) => { state.studio.logo = e.target.value; if (!state.studio.playing) draw(state.studio.time || 0); });

    $('#exportBtn').addEventListener('click', () => { startExport(); });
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
     v2 · 모델 만들기 스튜디오 (가상 쇼호스트 · 제품 연출)
     ============================================================ */
  const MODEL_GENDER = [
    { key: 'f', label: '여성', em: '👩', en: 'woman', pron: 'her', look: 'soft natural makeup, cream knit top or blouse' },
    { key: 'm', label: '남성', em: '👨', en: 'man', pron: 'his', look: 'clean grooming, charcoal merino knit or a crisp shirt' }
  ];
  const MODEL_AGE = [
    { key: '20', label: '20대', en: 'mid-20s', hair: 'long dark hair' },
    { key: '30', label: '30대', en: 'early 30s', hair: 'shoulder-length dark hair' },
    { key: '40', label: '40대', en: 'early 40s', hair: 'hair tied back neatly' },
    { key: '50', label: '50대', en: 'early 50s', hair: 'short natural dark hair' }
  ];
  const MODEL_SPACE = [
    { key: 'kitchen', label: '모던 주방', em: '🍳', en: 'a bright modern Korean kitchen with matte beige cabinets, a stone countertop and a window with soft daylight', kr: '밝은 모던 주방(베이지 수납장·돌 상판)' },
    { key: 'living', label: '거실', em: '🛋️', en: 'a warm minimal Korean living room with a linen sofa, light oak floor and soft afternoon light', kr: '따뜻한 거실(린넨 소파·오크 바닥)' },
    { key: 'bath', label: '욕실', em: '🛁', en: 'a clean modern bathroom with white matte tiles, a glass shelf and soft diffused light', kr: '깨끗한 욕실(흰 타일·유리 선반)' },
    { key: 'cafe', label: '카페', em: '☕', en: 'a cozy specialty cafe with wooden tables, warm pendant lights and blurred shelves behind', kr: '아늑한 카페(원목 테이블·펜던트 조명)' },
    { key: 'studio', label: '스튜디오', em: '🎬', en: 'a seamless warm-grey studio backdrop with a soft gradient and a gentle floor shadow', kr: '단색 스튜디오 배경(따뜻한 회색)' }
  ];
  const MODEL_POSE = [
    { key: 'hold', label: '제품 들고 정면', en: 'holding the product up at chest height toward the camera, looking into the lens with a friendly expression', kr: '제품을 가슴 높이로 들고 카메라를 보며 미소' },
    { key: 'use', label: '사용 장면', en: 'actively using the product with both hands in frame, focused on the action', kr: '제품을 실제로 쓰는 장면(두 손이 화면에)' },
    { key: 'table', label: '테이블 위 연출', en: 'presenting the product with both hands on a table, product in sharp focus in the foreground', kr: '테이블 위에 두 손으로 제품을 보여 주는 연출' },
    { key: 'closeup', label: '손·제품 클로즈업', en: 'tight close-up of the hands holding the product, product shape and texture in razor-sharp focus', kr: '손과 제품만 크게 잡은 클로즈업' }
  ];
  const MODEL_STYLE = [
    { key: 'real', label: '한국 실사', en: 'ultra-photorealistic Korean commercial photography, natural skin texture with visible pores and fine hair, no beauty filter, no plastic skin', kr: '한국 실사 사진 톤(피부 결·모공 그대로, 보정 최소)' },
    { key: 'ad', label: '광고 커머셜', en: 'high-end Korean TV commercial look, glossy controlled highlights, crisp product lighting, premium brand feel', kr: '고급 광고 커머셜 톤(윤기·제품 조명 강조)' },
    { key: 'daily', label: '내추럴 데일리', en: 'candid lifestyle photography, natural daylight, documentary honesty, slightly soft contrast', kr: '자연스러운 일상 다큐 톤(부드러운 대비)' }
  ];
  const CAMERA_MOVES = [
    { en: 'slow dolly-in push toward the subject', kr: '천천히 다가가는 돌리인' },
    { en: 'gentle 15-degree arc orbit around the subject', kr: '15도 아크 궤도 회전' },
    { en: 'slow vertical tilt from the product up to the face', kr: '제품에서 얼굴로 천천히 틸트업' },
    { en: 'subtle handheld push-in with natural micro-movement', kr: '미세한 핸드헬드 푸시인' }
  ];
  /* 앱에 내장한 AI 생성 데모 연출 (실존 인물 아님) */
  const DEMO_MODELS = [
    { id: 'd1', img: 'assets/models/demo1.jpg', title: '30대 여성 · 세럼', meta: '모던 주방 · 정면', product: '비타민C 세럼 30ml', gender: 'f', age: '30', space: 'kitchen', pose: 'hold', style: 'real' },
    { id: 'd2', img: 'assets/models/demo2.jpg', title: '40대 여성 · 니트', meta: '거실 · 사용 장면', product: '주누하우스 아동 넥워머', gender: 'f', age: '40', space: 'living', pose: 'use', style: 'daily' },
    { id: 'd3', img: 'assets/models/demo3.jpg', title: '30대 남성 · 텀블러', meta: '카페 · 정면', product: '스테인리스 텀블러 500ml', gender: 'm', age: '30', space: 'cafe', pose: 'hold', style: 'ad' },
    { id: 'd4', img: 'assets/models/demo4.jpg', title: '20대 여성 · 크림', meta: '욕실 · 정면', product: '수분 크림 50ml', gender: 'f', age: '20', space: 'bath', pose: 'hold', style: 'real' },
    { id: 'd5', img: 'assets/models/demo5.jpg', title: '50대 여성 · 참기름', meta: '주방 · 두 손', product: '국산 참기름 180ml', gender: 'f', age: '50', space: 'kitchen', pose: 'table', style: 'real' },
    { id: 'd6', img: 'assets/models/demo6.jpg', title: '손·제품 클로즈업', meta: '거실 · 클로즈업', product: '세럼 30ml', gender: 'f', age: '30', space: 'living', pose: 'closeup', style: 'ad' }
  ];

  const pickByKey = (list, key) => list.find(x => x.key === key) || list[0];

  /* 헤어는 성별·연령에 맞게 (남성에게 '어깨 길이 흑발'이 붙지 않도록) */
  function hairFor(gender, age) {
    if (gender.key === 'm') {
      return age.key === '50'
        ? { en: 'short neat dark hair with a little grey at the sides', kr: '짧고 단정한 흑발(옆머리에 약간의 흰머리)' }
        : { en: 'clean short dark hair', kr: '짧고 단정한 흑발' };
    }
    const map = {
      '20': { en: 'long dark hair', kr: '긴 흑발' },
      '30': { en: 'shoulder-length dark hair', kr: '어깨 길이 흑발' },
      '40': { en: 'hair tied back neatly', kr: '깔끔하게 묶은 머리' },
      '50': { en: 'short natural dark hair', kr: '짧은 자연스러운 흑발' }
    };
    return map[age.key] || map['30'];
  }

  function currentModel() {
    const gender = pickByKey(MODEL_GENDER, state.model.gender);
    const age = pickByKey(MODEL_AGE, state.model.age);
    return {
      gender, age,
      hair: hairFor(gender, age),
      space: pickByKey(MODEL_SPACE, state.model.space),
      pose: pickByKey(MODEL_POSE, state.model.pose),
      style: pickByKey(MODEL_STYLE, state.model.style),
      cam: CAMERA_MOVES[state.model.camIdx % CAMERA_MOVES.length]
    };
  }

  function modelProductName() {
    const el = $('#modelProduct');
    const v = el ? el.value.trim() : '';
    return v || state.name.trim() || '상품';
  }

  /* STEP 1 상품명이 바뀌면 모델 스튜디오 상품칸도 따라간다 (직접 고친 값은 유지) */
  let lastModelProduct = '';
  function syncModelProduct() {
    const el = $('#modelProduct');
    if (!el) return;
    const cur = el.value.trim();
    if (!cur || cur === lastModelProduct) el.value = state.name || '';
    lastModelProduct = el.value.trim();
  }

  function buildModelPrompt() {
    const m = currentModel();
    const product = modelProductName();
    const en = [
      'Vertical 9:16 ultra-photorealistic short-form commercial video, 5 seconds, loop-friendly ending.',
      `Subject: a Korean ${m.gender.en} in ${m.gender.pron} ${m.age.en}, ${m.hair.en}, ${m.gender.look}, ${m.pose.en}.`,
      `Product: ${product} — rendered as a clean unbranded pack of the same shape and colour (the real label is composited later in editing).`,
      `Setting: ${m.space.en}.`,
      `Style: ${m.style.en}.`,
      'Lighting: soft large window key light from the left, gentle rim light, warm practical background bokeh, no harsh shadows, no on-camera flash.',
      `Camera: ${m.cam.en}, 35mm lens at f/2.0, shallow depth of field, slow and steady movement.`,
      'Colour: cinematic teal-and-amber grade, natural skin tones, subtle film grain, never oversaturated.',
      'Quality: 4K, 8K detail, HDR, tack-sharp eyes and product, clean natural hands.',
      'Motion: minimal — only gentle breath, blink and micro camera move so the face never warps.'
    ].join('\n');

    const ko = [
      '9:16 세로 · 초실사 쇼츠용 영상, 5초, 끝이 자연스럽게 이어지는 구성.',
      `인물: 한국인 ${m.age.label} ${m.gender.label}. ${m.hair.kr}, ${m.gender.label === '여성' ? '자연스러운 메이크업, 크림색 니트 또는 블라우스' : '단정한 인상, 차콜 니트 또는 셔츠'}, ${m.pose.kr}.`,
      `제품: ${product} — 같은 모양·색의 무지(라벨 없는) 패키지로 표현. 실제 라벨은 편집에서 합성.`,
      `배경: ${m.space.kr}.`,
      `스타일: ${m.style.kr}.`,
      '조명: 왼쪽 큰 창에서 들어오는 부드러운 키 라이트, 은은한 림 라이트, 배경 보케(따뜻한 실내등), 강한 그림자·직광 금지.',
      `카메라: ${m.cam.kr}, 35mm 렌즈 f/2.0, 얕은 심도, 느리고 안정된 움직임.`,
      '색감: 시네마틱 틸-앤-앰버 그레이딩, 자연스러운 피부톤, 미세한 필름 그레인, 과채도 금지.',
      '품질: 4K, 8K 디테일, HDR, 눈과 제품에 정확한 초점, 손가락 자연스럽게.',
      '움직임: 최소 — 가벼운 호흡·눈깜빡임·미세한 카메라 무빙만. 얼굴 왜곡 금지.'
    ].join('\n');

    const extra = [
      '[카메라 무빙 후보]',
      ...CAMERA_MOVES.map((c, i) => `${i + 1}. ${c.en}  /  ${c.kr}`),
      '',
      '[조명 키워드]',
      'soft window key light, gentle rim light, warm practical bokeh, no harsh shadows, no on-camera flash',
      '',
      '[실사 강조 키워드]',
      'natural skin texture, visible pores, fine hair, 35mm, f/2.0, ARRI Alexa look, cinematic grade, 4K HDR',
      '',
      '[네거티브 프롬프트]',
      'text, subtitles, watermark, logo, extra fingers, deformed hands, plastic skin, waxy face, cartoon, illustration, low resolution, oversaturated, duplicated limbs, mirror reflection'
    ].join('\n');

    return { en, ko, extra, cam: m.cam, product };
  }

  function modelSummaryText() {
    const m = currentModel();
    return `${m.age.label} ${m.gender.label} · ${m.style.label} · ${m.space.label} · ${m.pose.label}`;
  }

  function updateModelPrompt() {
    const p = buildModelPrompt();
    const set = (sel, val) => { const el = $(sel); if (el) el.textContent = val; };
    set('#promptEn', p.en);
    set('#promptKo', p.ko);
    set('#promptExtra', p.extra);
    const sum = $('#modelSummary');
    if (sum) {
      sum.innerHTML = `${escapeHtml(modelSummaryText())}<small>${escapeHtml(p.product)} · 카메라 ${escapeHtml(p.cam.kr)}</small>`;
    }
    const lab = $('#camLabel');
    if (lab) lab.textContent = p.cam.kr;
  }

  function renderModelChips() {
    const groups = [
      ['#modelGender', MODEL_GENDER, 'gender'],
      ['#modelAge', MODEL_AGE, 'age'],
      ['#modelSpace', MODEL_SPACE, 'space'],
      ['#modelPose', MODEL_POSE, 'pose'],
      ['#modelStyle', MODEL_STYLE, 'style']
    ];
    groups.forEach(([sel, list, group]) => {
      const box = $(sel);
      if (!box) return;
      box.innerHTML = '';
      list.forEach(it => {
        const b = document.createElement('button');
        b.type = 'button';
        b.className = 'seg-btn';
        b.dataset.group = group;
        b.dataset.key = it.key;
        b.setAttribute('role', 'radio');
        b.setAttribute('aria-checked', String(it.key === state.model[group]));
        b.innerHTML = (it.em ? `<span class="sg-em" aria-hidden="true">${it.em}</span>` : '') + escapeHtml(it.label);
        box.appendChild(b);
      });
    });
  }

  function renderDemoCards() {
    const box = $('#demoCards');
    if (!box) return;
    box.innerHTML = '';
    DEMO_MODELS.forEach(d => {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'demo-card';
      b.dataset.demo = d.id;
      b.setAttribute('aria-pressed', String(state.model.demoId === d.id));
      b.innerHTML = `
        <img class="dc-img" src="${d.img}" alt="${escapeHtml(d.title)} 데모 연출" loading="lazy" />
        <span class="dc-cap">
          <span class="dc-title">${escapeHtml(d.title)}</span>
          <span class="dc-meta">${escapeHtml(d.meta)}</span>
        </span>
        <span class="dc-go">적용</span>`;
      b.addEventListener('click', () => applyDemo(d.id));
      box.appendChild(b);
    });
  }

  function showModelPreview(d) {
    const img = $('#modelPreviewImg');
    const empty = $('#modelPreviewEmpty');
    const badge = $('#modelPreviewBadge');
    if (!img) return;
    if (!d) {
      img.hidden = true;
      img.removeAttribute('src');
      if (empty) empty.hidden = false;
      if (badge) badge.hidden = true;
      return;
    }
    img.src = d.img;
    img.alt = `${d.title} 데모 연출`;
    img.hidden = false;
    if (empty) empty.hidden = true;
    if (badge) { badge.hidden = false; badge.textContent = 'DEMO · AI'; }
  }

  function applyDemo(id) {
    const d = DEMO_MODELS.find(x => x.id === id);
    if (!d) return;
    state.model.gender = d.gender;
    state.model.age = d.age;
    state.model.space = d.space;
    state.model.pose = d.pose;
    state.model.style = d.style;
    state.model.demoId = d.id;
    const el = $('#modelProduct');
    if (el) {
      const cur = el.value.trim();
      const auto = cur === '' || cur === lastModelProduct || cur === state.name.trim();
      if (auto) el.value = d.product;
      lastModelProduct = el.value.trim();
    }
    renderModelChips();
    $$('.demo-card').forEach(c => c.setAttribute('aria-pressed', String(c.dataset.demo === d.id)));
    showModelPreview(d);
    updateModelPrompt();
    updateOrderPreview();
    saveV2();
    toast(`'${d.title}' 연출을 적용했어요`);
  }

  function demoToStudio() {
    const d = DEMO_MODELS.find(x => x.id === state.model.demoId);
    if (!d) { toast('먼저 아래 데모 연출 카드를 하나 골라 주세요'); return; }
    const img = new Image();
    img.onload = () => {
      // 내 사진·영상이 있으면 지우지 않고 옆에 붙인다 (자리가 없을 때만 확인 후 교체)
      const hasOther = !!state.video || state.photos.some(p => !p.demo);
      const room = MAX_PHOTOS - state.photos.length;
      const replace = hasOther && (!!state.video || room <= 0);
      if (replace && !window.confirm('지금 넣어 둔 사진·영상을 데모 연출로 바꿀까요?')) return;
      if (replace) {
        state.photos.forEach(p => { if (p.demo !== true) URL.revokeObjectURL(p.url); });
        if (state.video) {
          try { state.video.el.pause(); } catch (e) { /* noop */ }
          URL.revokeObjectURL(state.video.url);
          state.video = null;
        }
        state.photos = [];
      }
      state.photos.push({ el: img, url: d.img, name: d.title, demo: true });
      state.audio.demoId = d.id;
      updateAudioUI();
      $('#dropVeil').classList.add('hide');
      updatePhotoStrip();
      if (!state.studio.playing) draw(0);
      $('#step4').scrollIntoView({ behavior: 'smooth', block: 'start' });
      toast(`데모 연출을 ${state.photos.length}번째 사진으로 넣었어요 · ▶ 미리보기`);
    };
    img.onerror = () => toast('데모 이미지를 불러오지 못했어요');
    img.src = d.img;
    img.alt = d.title;
  }

  /* ============================================================
     v2 · 목소리 선택 & 미리듣기 (Web Speech API)
     ============================================================ */
  const VOICES = [
    { key: 'host', name: '청명한 여성 쇼호스트', em: '🎙️', desc: '맑고 또렷한 광고 톤', pitch: 1.12, rate: 1.02, sample: '오늘 소개할 템, 딱 하나만 고르라면 이겁니다.' },
    { key: 'narrator', name: '밝은 남성 내레이터', em: '🎧', desc: '신뢰감 있는 정보 전달', pitch: 0.9, rate: 0.98, sample: '같은 값이면 뭘 사야 할지, 기준만 정리해 드릴게요.' },
    { key: 'mom', name: '차분한 30대 주부', em: '🍲', desc: '공감 가는 살림 톤', pitch: 0.98, rate: 0.92, sample: '주부로 살면서 산 물건 중에, 진짜 손이 가는 것만 모았어요.' },
    { key: 'shortform', name: '경쾌한 20대 숏폼톤', em: '⚡', desc: '빠르고 통통 튀는 톤', pitch: 1.22, rate: 1.16, sample: '이거 하나 알고 나면, 예전으로 못 돌아갑니다!' }
  ];
  const STAGE_TONE = {
    hook: { label: '빠르게 · 높게', rate: 1.08, pitch: 0.07, color: '#ff4d8d' },
    empathy: { label: '느리게 · 낮게', rate: 0.94, pitch: -0.03, color: '#ff9f43' },
    solve: { label: '또박또박', rate: 0.98, pitch: 0, color: '#4ea8ff' },
    cta: { label: '밝게 마무리', rate: 1.04, pitch: 0.05, color: '#3ff0cf' }
  };

  const currentVoice = () => pickByKey(VOICES, state.voice.key);

  let koVoices = [];
  let speakSeq = 0;

  function ttsOk() {
    return typeof window.speechSynthesis !== 'undefined' && typeof window.SpeechSynthesisUtterance === 'function';
  }

  function setVoiceNow(text) {
    const el = $('#voiceNow');
    if (el) el.textContent = text;
  }

  function refreshVoices() {
    const sel = $('#voiceSys');
    const hint = $('#voiceHint');
    if (!ttsOk()) {
      if (hint) hint.textContent = '이 브라우저는 음성 읽기를 지원하지 않아요. 크롬·엣지·삼성 인터넷에서 열어 주세요.';
      if (sel) sel.innerHTML = '<option value="">지원 안 함</option>';
      return;
    }
    let all = [];
    try { all = window.speechSynthesis.getVoices() || []; } catch (e) { all = []; }
    koVoices = all.filter(v => /^ko/i.test(v.lang || ''));
    if (sel) {
      sel.innerHTML = '';
      if (!koVoices.length) {
        const o = document.createElement('option');
        o.value = '';
        o.textContent = '한국어 음성 없음 · 기본 음성으로 재생';
        sel.appendChild(o);
      } else {
        koVoices.forEach(v => {
          const o = document.createElement('option');
          o.value = v.voiceURI;
          o.textContent = `${v.name} (${v.lang})`;
          sel.appendChild(o);
        });
        const cur = koVoices.find(v => v.voiceURI === state.voice.sys)
          || koVoices.find(v => /google/i.test(v.name))
          || koVoices[0];
        state.voice.sys = cur.voiceURI;
        sel.value = cur.voiceURI;
      }
    }
    if (hint) {
      hint.textContent = koVoices.length
        ? `${koVoices.length}개의 한국어 음성을 찾았어요. 기기·브라우저마다 이름이 다릅니다.`
        : '이 기기에서 한국어 음성을 찾지 못했어요. 기본 음성으로 읽습니다. (아이폰: 설정 → 손쉬운 사용 → 콘텐츠 말하기)';
    }
  }

  function speakText(text, opts) {
    if (!ttsOk() || !text) return null;
    const o = opts || {};
    try { window.speechSynthesis.cancel(); } catch (e) { /* noop */ }
    let u;
    try { u = new SpeechSynthesisUtterance(String(text)); } catch (e) { return null; }
    u.lang = 'ko-KR';
    u.rate = Math.min(2, Math.max(0.5, Number(o.rate) || 1));
    u.pitch = Math.min(2, Math.max(0, o.pitch == null ? 1 : Number(o.pitch)));
    u.volume = 1;
    const v = koVoices.find(x => x.voiceURI === state.voice.sys);
    if (v) u.voice = v;
    if (o.onstart) u.onstart = o.onstart;
    if (o.onend) u.onend = o.onend;
    if (o.onerror) u.onerror = o.onerror;
    try { window.speechSynthesis.speak(u); } catch (e) { return null; }
    return u;
  }

  function voiceSampleText() {
    if (state.script && state.script.stages && state.script.stages[0]) return state.script.stages[0].say;
    return currentVoice().sample;
  }

  function playVoiceSample() {
    const v = currentVoice();
    setVoiceNow('듣는 중 · 미리듣기');
    const u = speakText(voiceSampleText(), {
      rate: v.rate, pitch: v.pitch,
      onend: () => setVoiceNow('대기 중'),
      onerror: () => setVoiceNow('재생 실패')
    });
    if (!u) toast('이 브라우저에서는 음성 미리듣기를 쓸 수 없어요');
  }

  function speakStage(i) {
    const s = state.script;
    if (!s || !s.stages[i]) { toast('먼저 대본을 만들어 주세요'); return; }
    const st = s.stages[i];
    const v = currentVoice();
    const tone = STAGE_TONE[st.key] || { rate: 1, pitch: 0 };
    speakSeq++;
    $$('.stage').forEach((el, idx) => el.classList.toggle('speaking', idx === i));
    setVoiceNow(`듣는 중 · ${st.label}`);
    const u = speakText(st.say, {
      rate: v.rate * tone.rate,
      pitch: v.pitch + tone.pitch,
      onend: () => { $$('.stage').forEach(el => el.classList.remove('speaking')); setVoiceNow('대기 중'); },
      onerror: () => { $$('.stage').forEach(el => el.classList.remove('speaking')); setVoiceNow('재생 실패'); }
    });
    if (!u) toast('이 브라우저에서는 음성 읽기를 쓸 수 없어요');
  }

  function playScriptVoice() {
    if (!state.script) { toast('먼저 위에서 4단계 대본을 만들어 주세요'); return; }
    if (!ttsOk()) { toast('이 브라우저에서는 음성 읽기를 쓸 수 없어요'); return; }
    const token = ++speakSeq;
    const v = currentVoice();
    const stages = state.script.stages;
    let i = 0;
    const next = () => {
      if (token !== speakSeq) return;
      if (i >= stages.length) {
        $$('.stage').forEach(el => el.classList.remove('speaking'));
        setVoiceNow('재생 끝');
        return;
      }
      const st = stages[i];
      const tone = STAGE_TONE[st.key] || { rate: 1, pitch: 0 };
      $$('.stage').forEach((el, idx) => el.classList.toggle('speaking', idx === i));
      setVoiceNow(`듣는 중 · ${st.label} (${i + 1}/${stages.length})`);
      const u = speakText(st.say, {
        rate: v.rate * tone.rate,
        pitch: v.pitch + tone.pitch,
        onend: () => { i++; setTimeout(next, 260); },
        onerror: () => { i++; setTimeout(next, 160); }
      });
      if (!u) {
        setVoiceNow('이 브라우저는 음성 읽기 미지원');
      }
    };
    next();
  }

  function stopVoice() {
    speakSeq++;
    if (ttsOk()) { try { window.speechSynthesis.cancel(); } catch (e) { /* noop */ } }
    $$('.stage').forEach(el => el.classList.remove('speaking'));
    setVoiceNow('정지');
  }

  function renderVoices() {
    const box = $('#voiceList');
    if (!box) return;
    box.innerHTML = '';
    VOICES.forEach(v => {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'voice';
      b.dataset.voice = v.key;
      b.setAttribute('role', 'radio');
      b.setAttribute('aria-checked', String(v.key === state.voice.key));
      b.innerHTML = `
        <span class="v-top"><span class="v-emoji" aria-hidden="true">${v.em}</span><span class="v-name">${v.name}</span></span>
        <span class="v-desc">${v.desc} · 피치 ${v.pitch} · 속도 ${v.rate}</span>
        <span class="v-play" role="button" tabindex="0" title="이 목소리로 미리듣기" aria-label="${v.name} 미리듣기">▶</span>`;
      b.addEventListener('click', (e) => {
        state.voice.key = v.key;
        syncVoiceUI();
        if (e.target.closest('.v-play')) { playVoiceSample(); return; }
        saveV2();
      });
      box.appendChild(b);
    });
  }

  function renderProsody() {
    const box = $('#prosodyRow');
    if (!box) return;
    box.innerHTML = '';
    STAGE_META.forEach(m => {
      const t = STAGE_TONE[m.key];
      const d = document.createElement('div');
      d.className = 'pr';
      d.style.setProperty('--pc', t.color);
      d.innerHTML = `<b>${m.label}</b><span>${t.label}</span><i>속도 ×${t.rate.toFixed(2)} · 피치 ${t.pitch > 0 ? '+' : ''}${t.pitch.toFixed(2)}</i>`;
      box.appendChild(d);
    });
  }

  function syncVoiceUI() {
    const v = currentVoice();
    $$('#voiceList .voice').forEach(el => el.setAttribute('aria-checked', String(el.dataset.voice === v.key)));
    const sample = $('#voiceSample');
    if (sample) sample.textContent = voiceSampleText();
    setVoiceNow('대기 중');
    updateOrderPreview();
    saveV2();
  }

  /* ============================================================
     v2 · AI 영상 엔진 연결
     ============================================================ */
  const ENGINES = [
    {
      key: 'kling', name: 'Kling AI', em: '🎥', url: 'https://kling.ai/app/',
      tag: '사람·손 움직임이 자연스러운 실사 영상',
      guide: ['화면비 9:16 · 길이 5초', '모드 Professional (품질 우선)', '카메라: Dolly-in 또는 Pan', '모션 강도 낮게 — 얼굴 왜곡 방지'],
      add: 'Shot on ARRI Alexa, 35mm, natural skin texture, cinematic lighting, 4K, no text on screen.'
    },
    {
      key: 'higgsfield', name: 'Higgsfield', em: '🎬', url: 'https://higgsfield.ai/',
      tag: '카메라 무빙 프리셋이 강한 시네마틱 엔진',
      guide: ['프리셋: Cinematic / Dolly In', '화면비 9:16 · 5초', '모션 강도 0.3~0.5', '얼굴 클로즈업은 모션 최소로'],
      add: 'Cinematic camera move preset, dolly-in, shallow depth of field, 4K film grain, natural skin.'
    },
    {
      key: 'runway', name: 'Runway', em: '🛫', url: 'https://runway.com/',
      tag: 'Gen-4 계열 · 이미지에서 영상으로 확장이 쉬움',
      guide: ['Image-to-Video (Gen-4 계열) · 9:16 · 5초', 'Camera Control: Dolly In / Pan', '씨드 고정 후 2~3개 변형 비교', '마지막 프레임을 썸네일로 저장'],
      add: 'Photoreal, vertical 9:16, slow camera move, 4K detail, natural skin, no text.'
    }
  ];

  function renderEngines() {
    const box = $('#engineGrid');
    if (!box) return;
    box.innerHTML = '';
    ENGINES.forEach(en => {
      const d = document.createElement('div');
      d.className = 'engine';
      d.innerHTML = `
        <div class="engine-top"><span class="engine-emoji" aria-hidden="true">${en.em}</span><span class="engine-name">${en.name}</span></div>
        <p class="engine-tag">${en.tag}</p>
        <ul class="engine-guide">${en.guide.map(g => `<li>${g}</li>`).join('')}</ul>
        <div class="engine-btns">
          <a class="btn small" href="${en.url}" target="_blank" rel="noopener noreferrer">↗ 열기</a>
          <button class="btn small primary" type="button" data-copy-engine="${en.key}">⧉ 프롬프트</button>
        </div>`;
      box.appendChild(d);
    });
  }

  function enginePrompt(key) {
    const en = ENGINES.find(x => x.key === key);
    if (!en) return '';
    return `${buildModelPrompt().en}\n${en.add}`;
  }

  function techLines() {
    const m = currentModel();
    const v = currentVoice();
    return [
      `모델 연출: ${m.age.label} ${m.gender.label} · ${m.style.label} · ${m.space.label} · ${m.pose.label} (카메라 ${m.cam.kr})`,
      `목소리: ${v.name} · 피치 ${v.pitch} · 속도 ${v.rate} · 4단계 어투 연동`
    ];
  }

  function buildAiOrder() {
    const m = currentModel();
    const v = currentVoice();
    const product = modelProductName();
    const stages = state.script
      ? state.script.stages
      : STAGE_META.map(x => ({ ...x, say: '(4단계 대본을 먼저 만들어 주세요)', on: '' }));
    return [
      '[AI 쇼핑쇼츠 영상 제작 주문서 — 초록이에게]',
      '',
      `■ 상품: ${product}`,
      `■ 브랜드: ${state.brand} · ${state.link}`,
      '',
      '■ 모델(가상 쇼호스트) 설정',
      `- 인물: ${m.age.label} ${m.gender.label} · ${m.style.label}`,
      `- 공간: ${m.space.label}`,
      `- 포즈: ${m.pose.label}`,
      `- 카메라: ${m.cam.kr}`,
      '',
      '■ 목소리',
      `- ${v.name} (${v.desc}) · 피치 ${v.pitch} · 속도 ${v.rate}`,
      '- 4단계 어투: 후킹 빠르고 높게 / 공감 차분히 낮게 / 해결 또박또박 / CTA 밝게',
      '',
      '■ 4단계 대본 (15초 = 2·4·6·3초)',
      ...stages.map((x, i) => `${i + 1}. ${x.label} (${x.time}) ${x.say}`),
      '',
      `■ 화면 자막: ${stages.map(x => x.on).filter(Boolean).join(' / ') || '-'}`,
      `■ CTA: ${state.ctaText || `프로필 링크 → ${state.brand}`}`,
      '',
      '■ 요청',
      '- 사진 업로드 없이 AI 인물·제품 연출로 9:16(1080×1920) 5초 클립 2~4개를 뽑아 주세요.',
      '- 상품 라벨은 실제 상품 사진에서 합성, 가격·효능·후기 수치는 실제 페이지 확인 값만 사용.',
      '- 완성본은 쇼츠스튜디오 9:16에 넣어 자막·CTA를 입힌 뒤 승인 요청.',
      '',
      '■ 영문 프롬프트 (엔진에 그대로 붙여넣기)',
      buildModelPrompt().en
    ].join('\n');
  }

  function updateOrderPreview() {
    const el = $('#orderPreview');
    if (el) el.textContent = buildAiOrder();
  }

  /* v2 설정 저장 */
  const V2_KEY = 'shorts-studio-v2';
  function saveV2() {
    try {
      localStorage.setItem(V2_KEY, JSON.stringify({
        model: state.model,
        voice: state.voice,
        studio: { vignette: state.studio.vignette, anim: state.studio.anim, zoom: state.studio.zoom }
      }));
    } catch (e) { /* 사생활 보호 모드 등 */ }
  }
  function loadV2() {
    try {
      const raw = localStorage.getItem(V2_KEY);
      if (!raw) return;
      const s = JSON.parse(raw);
      if (s.model) Object.keys(state.model).forEach(k => { if (s.model[k] != null) state.model[k] = s.model[k]; });
      if (s.voice) {
        if (s.voice.key && VOICES.some(v => v.key === s.voice.key)) state.voice.key = s.voice.key;
        if (typeof s.voice.sys === 'string') state.voice.sys = s.voice.sys;
      }
      if (s.studio) ['vignette', 'anim', 'zoom'].forEach(k => {
        if (typeof s.studio[k] === 'boolean') state.studio[k] = s.studio[k];
      });
    } catch (e) { /* 저장값 없으면 기본값 */ }
  }

  /* ============================================================
     INIT
     ============================================================ */
  function wireV2() {
    // 모델 선택 칩 (성별·연령·공간·포즈·스타일)
    document.addEventListener('click', (e) => {
      const b = e.target.closest('.seg-btn');
      if (!b) return;
      state.model[b.dataset.group] = b.dataset.key;
      state.model.demoId = null;
      $$(`.seg-btn[data-group="${b.dataset.group}"]`).forEach(x => x.setAttribute('aria-checked', String(x === b)));
      $$('.demo-card').forEach(c => c.setAttribute('aria-pressed', 'false'));
      showModelPreview(null);
      updateModelPrompt();
      updateOrderPreview();
      saveV2();
    });

    const mp = $('#modelProduct');
    if (mp) mp.addEventListener('input', () => { updateModelPrompt(); updateOrderPreview(); });

    const camBtn = $('#camNext');
    if (camBtn) camBtn.addEventListener('click', () => {
      state.model.camIdx = (state.model.camIdx + 1) % CAMERA_MOVES.length;
      updateModelPrompt();
      updateOrderPreview();
      saveV2();
      toast(`카메라 무빙: ${currentModel().cam.kr}`);
    });

    const dts = $('#demoToStage');
    if (dts) dts.addEventListener('click', demoToStudio);
    const mto = $('#modelToOrder');
    if (mto) mto.addEventListener('click', () => $('#stepEngine').scrollIntoView({ behavior: 'smooth', block: 'start' }));

    // 프롬프트 · 엔진 프롬프트 · 주문서 복사
    document.addEventListener('click', (e) => {
      const pb = e.target.closest('[data-copy-prompt]');
      if (pb) {
        const p = buildModelPrompt();
        const ko = pb.dataset.copyPrompt === 'ko';
        copyText(ko ? p.ko : p.en, ko ? '한국어 프롬프트' : '영문 프롬프트');
        return;
      }
      const eb = e.target.closest('[data-copy-engine]');
      if (eb) { copyText(enginePrompt(eb.dataset.copyEngine), '엔진 프롬프트'); return; }
      if (e.target.closest('#copyOrder')) { copyText(buildAiOrder(), 'AI 영상 주문서'); }
    });

    const oe = $('#openEngines');
    if (oe) oe.addEventListener('click', () => {
      ENGINES.forEach((en, i) => setTimeout(() => window.open(en.url, '_blank', 'noopener'), i * 220));
      toast('엔진 3곳을 새 탭으로 엽니다 (팝업 차단 시 한 개씩)');
    });

    // 목소리
    const vs = $('#voicePlaySample'); if (vs) vs.addEventListener('click', playVoiceSample);
    const vp = $('#voicePlayScript'); if (vp) vp.addEventListener('click', playScriptVoice);
    const vst = $('#voiceStop'); if (vst) vst.addEventListener('click', stopVoice);
    const vr = $('#voiceRefresh');
    if (vr) vr.addEventListener('click', () => { refreshVoices(); toast('목소리 목록을 새로고침했어요'); });
    const vsel = $('#voiceSys');
    if (vsel) vsel.addEventListener('change', () => {
      state.voice.sys = vsel.value;
      saveV2();
      toast('이 기기의 목소리를 바꿨어요');
    });

    // 스튜디오 무빙·비네팅·자막 애니메이션
    const vg = $('#vignetteOn');
    if (vg) vg.addEventListener('change', (e) => {
      state.studio.vignette = e.target.checked; saveV2();
      if (!state.studio.playing) draw(state.studio.time || 0);
    });
    const an = $('#animOn');
    if (an) an.addEventListener('change', (e) => {
      state.studio.anim = e.target.checked; saveV2();
      if (!state.studio.playing) draw(state.studio.time || 0);
    });
  }

  function init() {
    loadSettings();
    loadV2();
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
    wireV2();

    loadAudioPrefs();
    updateAudioUI();

    renderModelChips();
    renderDemoCards();
    if (state.model.demoId) {
      const d = DEMO_MODELS.find(x => x.id === state.model.demoId);
      if (d) { showModelPreview(d); $$('.demo-card').forEach(c => c.setAttribute('aria-pressed', String(c.dataset.demo === d.id))); }
    }
    renderVoices();
    renderProsody();
    renderEngines();
    if (state.studio.vignette === false) { const v = $('#vignetteOn'); if (v) v.checked = false; }
    if (state.studio.anim === false) { const a = $('#animOn'); if (a) a.checked = false; }
    if (state.studio.zoom === false) { const z = $('#zoomOn'); if (z) z.checked = false; }
    const prod = $('#modelProduct');
    if (prod && state.name) prod.value = state.name;
    updateModelPrompt();
    refreshVoices();
    if (ttsOk()) {
      try { window.speechSynthesis.onvoiceschanged = () => refreshVoices(); } catch (e) { /* noop */ }
    }

    updateKeywords();
    updatePhotoStrip();
    updateOrderPreview();
    draw(0);
    updateSeek(0);
    if (document.fonts && document.fonts.ready) {
      document.fonts.ready.then(() => { if (!state.studio.playing) draw(state.studio.time || 0); });
    }
  }

  /* 검수·자동화용 훅 — 화면을 조작하지 않고 특정 시점을 그려 보거나 값을 읽을 때 */
  window.ShortsStudio = {
    draw: (t) => draw(typeof t === 'number' ? t : 0),
    stageTime: (t) => { state.studio.time = t; draw(t); updateSeek(t); },
    buildOrder: () => buildAiOrder(),
    /* 말소리 검수용 — 오디오가 실제로 준비·재생·녹음되는지 확인 */
    audio: {
      mode: () => narrationMode(),
      prepare: () => SND.prepare(),
      start: (t) => SND.start(t || 0),
      stop: () => SND.stop(),
      source: () => audioSourceText(),
      hasTrack: () => !!state.audio.voiceTrack
    },
    exportNow: () => startExport(),
    get state() { return state; }
  };

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
