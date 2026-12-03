import type { User } from "../types.js";

const adjectives = [
  "용감한",
  "고독한",
  "위대한",
  "은밀한",
  "비장한",
  "근엄한",
  "당당한",
  "수줍은",
  "억울한",
  "졸린",
  "수상한",
  "해맑은",
  "장엄한",
  "도도한",
  "태연한",
  "느긋한",
  "당돌한",
  "상냥한",
  "냉철한",
  "황당한",
  "엉뚱한",
  "점잖은",
  "침착한",
  "다급한",
  "날쌘",
  "굳센",
  "들뜬",
  "성급한",
  "진지한",
  "조용한",
  "허술한",
  "씩씩한",
];

const nouns = [
  "양말",
  "감자",
  "주걱",
  "식빵",
  "국자",
  "두부",
  "슬리퍼",
  "만두",
  "어묵",
  "뚜껑",
  "이불",
  "바지",
  "당근",
  "호빵",
  "수저",
  "냄비",
  "약과",
  "우동",
  "단무지",
  "김밥",
  "빗자루",
  "베개",
  "양파",
  "도토리",
  "수박",
  "참외",
  "물병",
  "수건",
  "옥수수",
  "연필",
  "지우개",
  "붕어빵",
];

export function createName() {
  const adjective = adjectives[Math.floor(Math.random() * adjectives.length)];
  const noun = nouns[Math.floor(Math.random() * nouns.length)];
  return adjective + noun;
}

export function parseChat(raw: string, sender: User): string | null {
  try {
    const chat = JSON.parse(raw);
    if (chat?.type !== "chat" || typeof chat.text !== "string") return null;

    // 메시지에 적힌 발신자가 이 웹소켓으로 접속한 참가자인지 확인한다.
    if (chat.user?.id !== sender.id || chat.user?.name !== sender.name) {
      return null;
    }
    return chat.text.trim();
  } catch {
    return null;
  }
}
