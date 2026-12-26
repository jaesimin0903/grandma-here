// 상품 이름에 든 회사, 만년필, 이야기가 시작된 해. GenRank.com 데이터가 아니라 출처를 하나씩 보고 적었다.
// [상품 id의 앞부분, 해, 무엇, 출처, 상품 자체는 새것인가]
const wiki = (t) => `https://en.wikipedia.org/wiki/${t}`;
const LIST = [
  ['products-baby-toys~레고', 1932, '회사', wiki('The_Lego_Group')],
  ['products-baby-toys~피셔프라이스', 1930, '회사', wiki('Fisher-Price')],
  ['products-baby-dolls~sanrio-characters', 1960, '회사', wiki('Sanrio')],
  ['products-electronics-gaming~amd-', 1969, '회사', wiki('AMD'), true],
  ['products-electronics-gaming~switch-2', 1889, '회사', wiki('Nintendo'), true],
  ['products-fashion-bags~셀린느', 1945, '회사', wiki('Celine_(brand)')],
  ['products-fashion-bags~루이-비통', 1854, '회사', wiki('Louis_Vuitton')],
  ['products-fashion-bags~프라다', 1913, '회사', wiki('Prada')],
  ['products-fashion-bags~캉골', 1938, '회사', wiki('Kangol')],
  ['products-fashion-bags~l-l-bean', 1912, '회사', wiki('L.L.Bean')],
  ['products-fashion-shoes~락포트', 1971, '회사', wiki('Rockport_(company)')],
  ['products-fashion-shoes~뉴발란스', 1906, '회사', wiki('New_Balance')],
  ['products-fashion-activewear~나이키', 1964, '회사', wiki('Nike,_Inc.')],
  ['products-fashion-accessories~닥스', 1894, '회사', wiki('DAKS')],
  ['products-fashion-accessories~폴로', 1967, '회사', wiki('Ralph_Lauren_Corporation')],
  ['products-fashion-jewelry~cartier', 1847, '회사', wiki('Cartier_(jeweler)')],
  ['products-fashion-jewelry~티파니', 1837, '회사', wiki('Tiffany_%26_Co.')],
  ['products-beauty-lip~맥', 1984, '회사', wiki('MAC_Cosmetics')],
  ['products-electronics-audio~apple-', 1976, '회사', wiki('Apple_Inc.'), true],
  ['products-electronics-audio~samsung-', 1969, '회사', wiki('Samsung_Electronics'), true],
  ['products-electronics-power~삼성', 1969, '회사', wiki('Samsung_Electronics'), true],
  ['products-electronics-wearables~samsung-', 1969, '회사', wiki('Samsung_Electronics'), true],
  ['products-electronics-wearables~삼성', 1969, '회사', wiki('Samsung_Electronics'), true],
  ['content-books-children~강아지-똥', 1969, '이야기', 'https://encykorea.aks.ac.kr/Article/E0071412'],
  ['products-office-pens~라미-사파리', 1980, '만년필', wiki('Lamy')],
  ['products-office-art~daniel-smith', 1976, '회사', wiki('Daniel_Smith_(art_materials)')],
  ['products-office-art~faber-castell', 1761, '회사', wiki('Faber-Castell')],
  ['products-office-notebooks~미도리', 1950, '회사', 'https://www.midori-japan.co.jp/english/about/history/'],
  ['products-food-chocolate~godiva', 1926, '회사', wiki('Godiva_Chocolatier')],
  ['products-food-chocolate~페레로-로쉐', 1982, '초콜릿', wiki('Ferrero_Rocher')],
];
// 측정한 해를 기준으로 40년이 넘은 이름만 돌려준다.
export function oldName(item, week) {
  const hit = LIST.find(([id]) => item.id.normalize('NFC').startsWith(id));
  if (!hit || Number(week.slice(0, 4)) - hit[1] < 40) return null;
  const [, year, what, source, fresh = false] = hit;
  return { year, what, source, fresh, text: `${year}년에 ${what === '회사' ? '시작한 회사예요' : `나온 ${what}${what === '이야기' ? '예요' : '이에요'}`}.` };
}
