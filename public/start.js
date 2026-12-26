import { portrait } from './art.js';
const PHONE = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6.6 3 9.5 8 7.5 10a13 13 0 0 0 6.5 6.5l2-2 5 2.9c0 2.5-1.500 4.100-3.700 4.100C9.800 21.500 2.5 14.200 2.5 6.700 2.5 4.500 4.100 3 6.6 3z"/></svg>';
// 첫 화면. 빌드할 때 HTML에 미리 넣고, 브라우저에서도 같은 것을 쓴다.
export const startHtml = (last = '') => `<section class="hero ring"><div class="caller">${portrait('ef')}</div>
    <h1 tabindex="-1">할머니, 저예요!<br>갖고 싶은 거 있어요</h1>
    <p class="lead">전화를 받으면 손주 또래가 좋아하는 선물을 하나씩 말로 알려 드려요.</p>
    <button class="btn call" data-go="who">${PHONE}전화 받기</button><button class="btn pale" data-go="gender">그림으로 고르기</button>${last}</section>`;
export const weekText = (week) => { const [, m, d] = week.split('-').map(Number); return `${m}월 ${d}일 주`; };
export const catUrl = (key) => `https://www.genrank.com/ko-kr/c/${key}`;
export const itemUrl = (slug) => `https://www.genrank.com/ko-kr/e/${encodeURIComponent(slug)}`;
