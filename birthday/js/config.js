/* ==========================================================================
   ⚙️ 여기만 고치면 됩니다! (이름 / 시간 / 편지 / 메뉴)
   ========================================================================== */
const CONFIG = {
  // 주인공(생일자) 이름 · 보내는 사람 이름
  playerName: '호민',
  fromName: '나',

  // 생일 날짜 (엔딩 문구에만 사용)
  birthdayLabel: '2026년 생일',

  // 지각해도 게임은 진행됩니다 (선물은 그대로 줌 + 귀여운 지각 도장만 찍힘)
  allowLate: true,

  // 5스테이지 배달 메뉴 후보
  dinnerMenus: [
    { name: '치킨', icon: '🍗' },
    { name: '피자', icon: '🍕' },
    { name: '족발/보쌈', icon: '🥩' },
    { name: '마라탕', icon: '🍜' },
    { name: '초밥', icon: '🍣' },
    { name: '떡볶이', icon: '🌶️' }
  ],

  // 4스테이지 하나고 탐험에서 찾을 포인트 (원하는 추억으로 바꾸세요)
  hanaSpots: [
    { icon: '🏫', label: '본관',     line: '여기서 3년을 보냈구나. 어떤 하루들이었을지 궁금해.' },
    { icon: '🌳', label: '운동장',   line: '체육대회 때 제일 신났을 것 같은 사람 1위.' },
    { icon: '📚', label: '도서관',   line: '공부하던 자리, 오늘은 같이 앉아보자.' },
    { icon: '🍞', label: '매점',     line: '그때 제일 자주 먹던 거 하나만 알려줘!' }
  ],

  // 4스테이지 보상: 편지 내용 (줄바꿈은 배열 한 줄 = 한 문단)
  letter: [
    '생일 축하해!',
    '오늘 하루는 온전히 너를 위한 날이야.',
    '아침부터 여기까지 따라와줘서 고마워.',
    '앞으로도 이렇게 같이 걸어가자.',
    '사랑해 ❤️'
  ],

  // 마지막 스페셜 스테이지에서 입력해야 하는 말
  magicWord: '사랑해',

  // 스테이지 정의 (순서/시간/선물)
  stages: [
    {
      id: 'hapjeong', type: 'move', icon: '🚇',
      title: '합정 도착', place: '합정',
      deadline: '11:00',
      brief: '11:00까지 합정으로 이동하라!',
      gift: { icon: '💐', name: '꽃다발', desc: '오늘의 첫 선물. 손에 꽃 들고 다니기 챌린지 시작!' }
    },
    {
      id: 'surin', type: 'move', icon: '🍽️',
      title: '수린 한남', place: '수린 한남',
      deadline: '12:00',
      brief: '12:00까지 수린 한남으로 이동하라!',
      gift: { icon: '🍲', name: '점심 식사', desc: '배고픈 용사에게 밥을 먹인다. HP가 가득 찼다!' }
    },
    {
      id: 'eungjeongheon', type: 'move', icon: '🍵',
      title: '응정헌', place: '응정헌',
      deadline: '15:00',
      brief: '15:00까지 응정헌으로 이동하라!',
      gift: { icon: '🍡', name: '한정선 찹쌀떡', desc: '달달한 보급품 획득. 아껴 먹기 없기!' }
    },
    {
      id: 'hana', type: 'explore', icon: '🏫',
      title: '하나고 구경',
      brief: '학교를 돌아다니며 추억 4개를 찾아라!',
      gift: { icon: '💌', name: '편지', desc: '꾹꾹 눌러 쓴 손편지가 도착했다.' }
    },
    {
      id: 'dinner', type: 'delivery', icon: '🛵',
      title: '저녁 배달',
      brief: '오늘 먹고 싶은 걸 골라 배달을 시켜라!',
      gift: { icon: '🎂', name: '케이크', desc: '초에 불을 붙이고 소원을 빌 시간!' }
    },
    {
      id: 'rhythm', type: 'rhythm', icon: '🎵',
      title: '리듬 게임',
      brief: 'Happy Birthday를 연주하라! 정확도 70% 이상이면 클리어.',
      gift: { icon: '👕', name: '폴로', desc: '리듬 마스터에게 주어지는 전설의 방어구.' }
    },
    {
      id: 'nonogram', type: 'nonogram', icon: '💖',
      title: 'SPECIAL: 네모로직',
      brief: '네모로직 3판을 풀어 숨겨진 말을 찾아라!',
      gift: { icon: '❤️', name: '"사랑해" 듣기', desc: '똑같이 돌려받는 마지막 선물.' }
    }
  ]
};
