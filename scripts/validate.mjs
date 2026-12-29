// 받은 순위는 HTML과 파일 경로에 들어가므로, 저장하기 전과 페이지를 만들기 전에 형식을 확인한다.
export function validate(data) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(data.week)) throw new Error(`주 형식이 이상합니다: ${data.week}`);
  for (const i of data.items) {
    if (!Number.isInteger(i.rank)) throw new Error(`순위가 숫자가 아닙니다: ${i.rank}`);
    if (i.slug !== undefined && !/^[\p{L}\p{M}\p{N}_-]+$/u.test(i.slug)) throw new Error(`주소로 쓸 수 없는 이름입니다: ${i.slug}`);
    if (!/^[a-z0-9-]+$/.test(i.cat)) throw new Error(`종류 이름이 이상합니다: ${i.cat}`);
  }
  for (const g of data.trend?.gone ?? []) if (g.slug !== undefined && !/^[\p{L}\p{M}\p{N}_-]+$/u.test(g.slug)) throw new Error(`주소로 쓸 수 없는 이름입니다: ${g.slug}`);
  return data;
}
