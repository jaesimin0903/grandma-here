// 선물 목록을 받는다. 느림(3초), 끊김(20초), 서버 오류, 빈 목록을 저마다 다른 말로 알린다.
export const MESSAGES = {
  waiting: '선물 목록을 받고 있어요. 잠깐만 기다려 주세요.',
  slow: '인터넷이 느려요. 선물 목록을 아직 받고 있어요.',
  timeout: ['인터넷이 너무 느려요', '와이파이를 확인하고 다시 눌러 주세요.'],
  offline: ['인터넷이 끊겼어요', '인터넷 연결을 확인하고 다시 눌러 주세요.'],
  server: ['선물 목록을 불러오지 못했어요', '잠시 뒤에 다시 눌러 주세요.'],
  empty: ['이번 주 선물 목록이 비어 있어요', '새 순위를 준비하고 있어요. 조금 뒤에 다시 와 주세요.'],
};
export async function loadGifts(onSlow) {
  const slow = setTimeout(() => onSlow(MESSAGES.slow), 3000);
  const fail = (kind, cause) => Object.assign(new Error(kind, { cause }), { kind });
  try {
    const res = await fetch('/data.json', { signal: AbortSignal.timeout(20000) }).catch((e) => { throw fail(e.name === 'TimeoutError' ? 'timeout' : 'offline', e); });
    if (!res.ok) throw fail('server');
    const data = await res.json().catch((e) => { throw fail(e.name === 'TimeoutError' ? 'timeout' : 'server', e); });
    if (!data.items?.length) throw fail('empty');
    return data;
  } finally { clearTimeout(slow); }
}
