/*
 * 메뉴 목록.
 *
 * 음식 하나를 더하려면 foods 배열에 한 줄을 넣고,
 * js/recipes/<카테고리 id>.js 에 같은 id 로 레시피를 넣으면 됩니다.
 * 고친 뒤에는 `node scripts/check-data.mjs` 로 빠진 것이 없는지 확인하세요.
 *
 *   id    주소(#/menu/<id>)와 레시피를 잇는 이름. 영문 소문자와 - 만 씁니다.
 *   name  화면에 보이는 이름.
 *   cat   카테고리 id.
 *   emoji 접시에 올라갈 그림 글자.
 *   line  결과 화면에 나오는 한마디.
 *   kw    (선택) 주변 가게를 찾을 때 쓰는 검색어. 없으면 name 을 씁니다.
 *   code  (선택) 카카오 장소 분류 코드. 없으면 음식점(FD6)만 찾습니다. '' 이면 분류를 가리지 않습니다.
 */
(function (M) {
  'use strict';

  M.categories = [
    { id: 'bap', name: '한식 밥상', emoji: '🍚', c1: '#F4B400', c2: '#FFD766' },
    { id: 'guk', name: '찌개·국밥', emoji: '🍲', c1: '#FF7043', c2: '#FFAB91' },
    { id: 'myeon', name: '면·국수', emoji: '🍜', c1: '#2EC4B6', c2: '#8EE3DA' },
    { id: 'gogi', name: '고기구이', emoji: '🥩', c1: '#D4634A', c2: '#EDA491' },
    { id: 'jung', name: '중식', emoji: '🥡', c1: '#E5484D', c2: '#F59A9D' },
    { id: 'il', name: '일식', emoji: '🍣', c1: '#5B7CFA', c2: '#A9BBFF' },
    { id: 'yang', name: '양식', emoji: '🍝', c1: '#9B6BFF', c2: '#CDB6FF' },
    { id: 'bunsik', name: '분식', emoji: '🍢', c1: '#FF6B81', c2: '#FFB0BC' },
    { id: 'chicken', name: '치킨', emoji: '🍗', c1: '#F28C28', c2: '#FBC078' },
    { id: 'world', name: '세계 음식', emoji: '🌮', c1: '#00B894', c2: '#7FE0C9' },
    { id: 'light', name: '가볍게', emoji: '🥗', c1: '#6CC551', c2: '#B8E6A5' },
    { id: 'sea', name: '해산물', emoji: '🦐', c1: '#2D9CDB', c2: '#93CDF2' },
  ];

  M.foods = [
    // 한식 밥상
    { id: 'bibimbap', name: '비빔밥', cat: 'bap', emoji: '🍚', line: '쓱쓱 비비면 고민도 같이 비벼져요' },
    { id: 'jeyuk', name: '제육볶음', cat: 'bap', emoji: '🥘', line: '매콤달콤, 밥도둑 등장!' },
    { id: 'bulgogi', name: '불고기', cat: 'bap', emoji: '🥩', line: '달짝지근, 모두가 좋아하는 맛' },
    { id: 'kimchi-bokkeumbap', name: '김치볶음밥', cat: 'bap', emoji: '🍳', line: '반숙 계란 톡! 은 필수' },
    { id: 'dakgalbi', name: '닭갈비', cat: 'bap', emoji: '🥘', line: '마무리 볶음밥까지가 닭갈비' },
    { id: 'jjimdak', name: '찜닭', cat: 'bap', emoji: '🍗', line: '당면 먼저 건지는 사람이 승자' },
    { id: 'bossam', name: '보쌈', cat: 'bap', emoji: '🥬', line: '쌈 하나에 행복 한가득' },
    { id: 'jokbal', name: '족발', cat: 'bap', emoji: '🍖', line: '쫀득쫀득, 오늘은 콜라겐 충전' },
    { id: 'ojingeo-bokkeum', name: '오징어볶음', cat: 'bap', emoji: '🦑', line: '불맛 한 숟갈에 밥 한 공기 순삭' },
    { id: 'jjukkumi', name: '쭈꾸미볶음', cat: 'bap', emoji: '🐙', line: '매운맛이 스트레스를 날려요' },
    { id: 'godeungeo-gui', name: '고등어구이', cat: 'bap', emoji: '🐟', line: '노릇노릇, 집밥의 정석', kw: '생선구이' },
    { id: 'galbijjim', name: '갈비찜', cat: 'bap', emoji: '🍖', line: '오늘은 좀 특별하게!' },

    // 찌개·국밥
    { id: 'kimchi-jjigae', name: '김치찌개', cat: 'guk', emoji: '🍲', line: '보글보글, 밥 두 공기 각' },
    { id: 'doenjang-jjigae', name: '된장찌개', cat: 'guk', emoji: '🍲', line: '구수함이 필요한 날' },
    { id: 'sundubu-jjigae', name: '순두부찌개', cat: 'guk', emoji: '🍲', line: '몽글몽글 얼큰하게' },
    { id: 'budae-jjigae', name: '부대찌개', cat: 'guk', emoji: '🍲', line: '라면 사리는 못 참지' },
    { id: 'yukgaejang', name: '육개장', cat: 'guk', emoji: '🌶️', line: '얼큰하게 땀 쭉!' },
    { id: 'samgyetang', name: '삼계탕', cat: 'guk', emoji: '🐔', line: '기운 없을 땐 역시 이것' },
    { id: 'galbitang', name: '갈비탕', cat: 'guk', emoji: '🍖', line: '맑고 진한 국물 한 그릇' },
    { id: 'seolleongtang', name: '설렁탕', cat: 'guk', emoji: '🥣', line: '뽀얀 국물에 깍두기 하나' },
    { id: 'sundaeguk', name: '순대국', cat: 'guk', emoji: '🥣', line: '든든함의 끝판왕' },
    { id: 'gamjatang', name: '감자탕', cat: 'guk', emoji: '🥔', line: '뼈 발라 먹는 재미' },
    { id: 'kongnamul-gukbap', name: '콩나물국밥', cat: 'guk', emoji: '🥣', line: '속이 확 풀리는 시원함' },
    { id: 'dakbokkeumtang', name: '닭볶음탕', cat: 'guk', emoji: '🐔', line: '칼칼한 국물에 포슬포슬 감자' },

    // 면·국수
    { id: 'kalguksu', name: '칼국수', cat: 'myeon', emoji: '🍜', line: '후루룩, 따끈한 위로' },
    { id: 'sujebi', name: '수제비', cat: 'myeon', emoji: '🥣', line: '쫄깃쫄깃, 비 오는 날의 친구' },
    { id: 'mul-naengmyeon', name: '물냉면', cat: 'myeon', emoji: '🧊', line: '살얼음 동동, 머리가 띵!', kw: '냉면' },
    { id: 'bibim-naengmyeon', name: '비빔냉면', cat: 'myeon', emoji: '🌶️', line: '새콤매콤 입맛 깨우기', kw: '냉면' },
    { id: 'makguksu', name: '막국수', cat: 'myeon', emoji: '🍜', line: '메밀 향 솔솔, 시원하게' },
    { id: 'janchi-guksu', name: '잔치국수', cat: 'myeon', emoji: '🍜', line: '한 그릇이면 오늘이 잔칫날', kw: '국수' },
    { id: 'bibim-guksu', name: '비빔국수', cat: 'myeon', emoji: '🍜', line: '새콤달콤, 금방 뚝딱', kw: '국수' },
    { id: 'kongguksu', name: '콩국수', cat: 'myeon', emoji: '🥛', line: '고소함에 풍덩' },

    // 고기구이
    { id: 'samgyeopsal', name: '삼겹살', cat: 'gogi', emoji: '🥓', line: '지글지글, 오늘은 고기다' },
    { id: 'dwaeji-galbi', name: '돼지갈비', cat: 'gogi', emoji: '🍖', line: '달콤한 양념에 숯불 향' },
    { id: 'sogogi-gui', name: '소고기구이', cat: 'gogi', emoji: '🥩', line: '나에게 주는 작은 사치' },
    { id: 'gopchang', name: '곱창구이', cat: 'gogi', emoji: '🔥', line: '고소함 폭발, 볶음밥은 필수', kw: '곱창' },
    { id: 'yangkkochi', name: '양꼬치', cat: 'gogi', emoji: '🍢', line: '쯔란 콕 찍어 한 꼬치' },
    { id: 'ori-gui', name: '오리구이', cat: 'gogi', emoji: '🦆', line: '담백하고 든든하게' },

    // 중식
    { id: 'jjajangmyeon', name: '짜장면', cat: 'jung', emoji: '🍜', line: '입가에 묻어도 괜찮아' },
    { id: 'jjamppong', name: '짬뽕', cat: 'jung', emoji: '🍜', line: '얼큰한 국물이 필요해' },
    { id: 'tangsuyuk', name: '탕수육', cat: 'jung', emoji: '🥡', line: '부먹? 찍먹? 일단 먹자' },
    { id: 'bokkeumbap', name: '볶음밥', cat: 'jung', emoji: '🍚', line: '고슬고슬, 불맛 가득', kw: '중국집' },
    { id: 'maratang', name: '마라탕', cat: 'jung', emoji: '🌶️', line: '얼얼한 게 당기는 날' },
    { id: 'malaxiangguo', name: '마라샹궈', cat: 'jung', emoji: '🥘', line: '마라는 볶아야 제맛' },
    { id: 'guobaorou', name: '꿔바로우', cat: 'jung', emoji: '🥡', line: '쫀득 바삭 새콤달콤' },
    { id: 'kkanpunggi', name: '깐풍기', cat: 'jung', emoji: '🍗', line: '매콤짭짤 바삭함' },
    { id: 'mapa-dubu', name: '마파두부', cat: 'jung', emoji: '🥘', line: '밥에 쓱쓱 비벼 한 입' },

    // 일식
    { id: 'sushi', name: '초밥', cat: 'il', emoji: '🍣', line: '한 점 한 점이 행복' },
    { id: 'donkatsu', name: '돈가스', cat: 'il', emoji: '🍱', line: '바삭! 소리부터 맛있다' },
    { id: 'ramen', name: '라멘', cat: 'il', emoji: '🍜', line: '진한 국물에 면 추가요' },
    { id: 'udon', name: '우동', cat: 'il', emoji: '🍜', line: '통통한 면발 호로록' },
    { id: 'soba', name: '메밀소바', cat: 'il', emoji: '🥢', line: '시원하게 후루룩', kw: '소바' },
    { id: 'gyudon', name: '규동', cat: 'il', emoji: '🍚', line: '달콤 짭짤 소고기 덮밥' },
    { id: 'katsudon', name: '가츠동', cat: 'il', emoji: '🍚', line: '돈가스에 계란 이불 덮기' },
    { id: 'salmon-don', name: '연어덮밥', cat: 'il', emoji: '🍣', line: '입에서 사르르 녹아요' },
    { id: 'tendon', name: '텐동', cat: 'il', emoji: '🍤', line: '바삭한 튀김 탑 쌓기' },
    { id: 'curry-rice', name: '카레라이스', cat: 'il', emoji: '🍛', line: '숟가락 가득, 든든한 한 접시', kw: '카레' },
    { id: 'okonomiyaki', name: '오코노미야키', cat: 'il', emoji: '🥞', line: '가쓰오부시가 춤춰요' },

    // 양식
    { id: 'cream-pasta', name: '크림파스타', cat: 'yang', emoji: '🍝', line: '꾸덕꾸덕 고소하게', kw: '파스타' },
    { id: 'tomato-pasta', name: '토마토파스타', cat: 'yang', emoji: '🍝', line: '새콤한 토마토의 정석', kw: '파스타' },
    { id: 'aglio-olio', name: '알리오올리오', cat: 'yang', emoji: '🧄', line: '마늘 향 솔솔, 단순해서 더 맛있다', kw: '파스타' },
    { id: 'pizza', name: '피자', cat: 'yang', emoji: '🍕', line: '치즈가 쭈욱 늘어나는 순간' },
    { id: 'steak', name: '스테이크', cat: 'yang', emoji: '🥩', line: '오늘은 칼질 좀 해 볼까' },
    { id: 'risotto', name: '리조또', cat: 'yang', emoji: '🧀', line: '숟가락이 멈추질 않아요' },
    { id: 'burger', name: '햄버거', cat: 'yang', emoji: '🍔', line: '한 입 크게 앙!' },
    { id: 'omurice', name: '오므라이스', cat: 'yang', emoji: '🍳', line: '케첩으로 하트 그리기' },
    { id: 'hamburg-steak', name: '함박스테이크', cat: 'yang', emoji: '🍽️', line: '육즙 팡팡, 추억의 맛' },
    { id: 'sandwich', name: '샌드위치', cat: 'yang', emoji: '🥪', line: '가볍고 든든하게 한 끼' },

    // 분식
    { id: 'tteokbokki', name: '떡볶이', cat: 'bunsik', emoji: '🌶️', line: '떡볶이는 언제나 옳다' },
    { id: 'gimbap', name: '김밥', cat: 'bunsik', emoji: '🍙', line: '꼬다리는 내 거!' },
    { id: 'ramyeon', name: '라면', cat: 'bunsik', emoji: '🍜', line: '꼬들? 푹? 계란은요?' },
    { id: 'sundae-bokkeum', name: '순대볶음', cat: 'bunsik', emoji: '🥘', line: '들깨 듬뿍, 깻잎 팍팍' },
    { id: 'twigim', name: '모둠튀김', cat: 'bunsik', emoji: '🍤', line: '떡볶이 국물에 콕 찍어서', kw: '튀김' },
    { id: 'jjolmyeon', name: '쫄면', cat: 'bunsik', emoji: '🍜', line: '쫄깃 새콤 매콤' },
    { id: 'rabokki', name: '라볶이', cat: 'bunsik', emoji: '🍜', line: '라면과 떡볶이의 만남' },
    { id: 'eomuktang', name: '어묵탕', cat: 'bunsik', emoji: '🍢', line: '국물 한 컵의 따뜻함', kw: '오뎅' },
    { id: 'mandu', name: '만두', cat: 'bunsik', emoji: '🥟', line: '찐만두? 군만두? 둘 다!' },
    { id: 'toast', name: '길거리 토스트', cat: 'bunsik', emoji: '🍞', line: '설탕 솔솔, 케첩 쭉', kw: '토스트' },

    // 치킨
    { id: 'fried-chicken', name: '후라이드치킨', cat: 'chicken', emoji: '🍗', line: '바삭바삭, 치킨은 진리', kw: '치킨' },
    { id: 'yangnyeom-chicken', name: '양념치킨', cat: 'chicken', emoji: '🍗', line: '손에 묻혀야 제맛', kw: '치킨' },
    { id: 'ganjang-chicken', name: '간장치킨', cat: 'chicken', emoji: '🍗', line: '단짠단짠의 정석', kw: '치킨' },
    { id: 'dakgangjeong', name: '닭강정', cat: 'chicken', emoji: '🍗', line: '식어도 맛있는 달콤 바삭' },
    { id: 'padak', name: '파닭', cat: 'chicken', emoji: '🍗', line: '파채 듬뿍, 느끼함 제로', kw: '치킨' },

    // 세계 음식
    { id: 'pho', name: '쌀국수', cat: 'world', emoji: '🍜', line: '뜨끈한 국물, 고수는 취향껏' },
    { id: 'bun-cha', name: '분짜', cat: 'world', emoji: '🥢', line: '새콤달콤 소스에 푹 담가서' },
    { id: 'banh-mi', name: '반미', cat: 'world', emoji: '🥖', line: '바삭한 바게트 속 동남아' },
    { id: 'pad-thai', name: '팟타이', cat: 'world', emoji: '🍜', line: '땅콩 솔솔, 라임 쭉' },
    { id: 'tom-yum', name: '똠얌꿍', cat: 'world', emoji: '🍤', line: '시큼 매콤, 자꾸 생각나는 맛', kw: '태국음식' },
    { id: 'nasi-goreng', name: '나시고렝', cat: 'world', emoji: '🍳', line: '반숙 계란 올린 달콤 짭짤 볶음밥' },
    { id: 'indian-curry', name: '인도 커리', cat: 'world', emoji: '🍛', line: '난에 듬뿍 찍어서', kw: '인도커리' },
    { id: 'taco', name: '타코', cat: 'world', emoji: '🌮', line: '한 손에 쏙, 살사 듬뿍' },
    { id: 'burrito', name: '부리또', cat: 'world', emoji: '🌯', line: '돌돌 말아 든든하게' },
    { id: 'kebab', name: '케밥', cat: 'world', emoji: '🥙', line: '빙글빙글 구운 고기 한가득' },

    // 가볍게
    { id: 'chicken-salad', name: '닭가슴살 샐러드', cat: 'light', emoji: '🥗', line: '가볍지만 든든하게', kw: '샐러드' },
    { id: 'caesar-salad', name: '시저 샐러드', cat: 'light', emoji: '🥗', line: '바삭한 크루통이 포인트', kw: '샐러드' },
    { id: 'poke', name: '포케', cat: 'light', emoji: '🥑', line: '한 그릇에 다 담았다' },
    { id: 'ricotta-salad', name: '리코타 치즈 샐러드', cat: 'light', emoji: '🧀', line: '몽글몽글 치즈가 주인공', kw: '샐러드' },
    { id: 'salmon-salad', name: '연어 샐러드', cat: 'light', emoji: '🐟', line: '상큼하게 기분 전환', kw: '샐러드' },
    { id: 'cobb-salad', name: '콥 샐러드', cat: 'light', emoji: '🥚', line: '줄 맞춰 담은 알록달록 한 접시', kw: '샐러드' },
    { id: 'wolnamssam', name: '월남쌈', cat: 'light', emoji: '🥬', line: '돌돌 말아 한 입에 쏙' },
    { id: 'shabu-shabu', name: '샤브샤브', cat: 'light', emoji: '🫕', line: '살랑살랑 담갔다 건져요' },
    { id: 'jeonbokjuk', name: '전복죽', cat: 'light', emoji: '🥣', line: '속 편한 따뜻한 한 그릇', kw: '죽' },
    { id: 'yogurt-bowl', name: '그릭요거트볼', cat: 'light', emoji: '🫐', line: '꾸덕한 요거트에 과일 듬뿍', kw: '그릭요거트', code: '' },

    // 해산물
    { id: 'hoe', name: '모둠회', cat: 'sea', emoji: '🐟', line: '쫄깃쫄깃, 오늘은 바다다', kw: '횟집' },
    { id: 'mulhoe', name: '물회', cat: 'sea', emoji: '🧊', line: '새콤 시원, 더위 싹' },
    { id: 'hoedeopbap', name: '회덮밥', cat: 'sea', emoji: '🍚', line: '초장 쓱쓱, 상큼한 한 그릇' },
    { id: 'haemuljjim', name: '해물찜', cat: 'sea', emoji: '🦐', line: '매콤한 바다 한 접시' },
    { id: 'agujjim', name: '아귀찜', cat: 'sea', emoji: '🐡', line: '아삭한 콩나물이 반' },
    { id: 'jogae-gui', name: '조개구이', cat: 'sea', emoji: '🐚', line: '치즈 올려 지글지글' },
    { id: 'ganjang-gejang', name: '간장게장', cat: 'sea', emoji: '🦀', line: '게딱지에 밥 비비기' },
    { id: 'kkotgetang', name: '꽃게탕', cat: 'sea', emoji: '🦀', line: '시원 칼칼, 국물이 끝내줘요' },
    { id: 'jangeo-gui', name: '장어구이', cat: 'sea', emoji: '🔥', line: '기력 충전 완료', kw: '장어' },
    { id: 'haemul-pajeon', name: '해물파전', cat: 'sea', emoji: '🥞', line: '비 오는 날엔 지글지글', kw: '파전' },
  ];
})((window.MENU = window.MENU || {}));
