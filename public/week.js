// 다시 왔을 때 보여 줄 이번 주 소식. 빌드할 때 첫 화면 HTML에도 쓴다.
// stay는 몇 주를 이어서 10위 안에 있었는지로, scripts/trend.mjs가 GenRank.com 주별 순위로 센다. 1이면 이번 주에 들어온 것이다.
const agesOf = (data, i) => i.ages ?? data.categories.find((c) => c.key === i.cat).ages;
export function freshGifts(data, age) {
  const top = data.items.filter((i) => i.rank <= 10);
  const fresh = top.filter((i) => i.stay === 1);
  // 지난주 순위가 통째로 빠진 주에는 모두 새것으로 보이므로 아무것도 새것이라 하지 않는다.
  if (fresh.length > top.length / 2) return [];
  return fresh.filter((i) => !age || agesOf(data, i).includes(age)).sort((a, b) => !!b.desc - !!a.desc || a.rank - b.rank);
}
// 지난번에 '이걸로 하자'고 한 선물이 이번 주에는 어떤지. picked: { id, name, rank, week }
export function pickedNews(data, picked) {
  if (!picked || picked.week === data.week) return null;
  const item = data.items.find((i) => i.id === picked.id);
  if (!item) return { text: '이번 주에는 100위 밖이에요. 다른 선물도 들어 보세요.' };
  if (item.rank > 10) return { item, text: `이번 주에는 ${item.rank}위예요. 다른 선물도 들어 보세요.` };
  return { item, text: item.rank === picked.rank ? `이번 주에도 ${item.rank}위예요.` : `이번 주에는 ${item.rank}위예요. 여전히 인기가 많아요.` };
}
