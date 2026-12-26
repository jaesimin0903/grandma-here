import { scene } from './art.js';
// 첫 화면. 빌드할 때 HTML에 미리 넣고, 브라우저에서도 같은 것을 쓴다.
export const startHtml = (last = '') => `<section class="hero">${scene()}<h1 tabindex="-1">우리 손주,<br>뭐 사 주면 좋을까?</h1>
    <p class="lead">그림만 누르세요. 글씨는 안 쓰셔도 돼요.</p><button class="btn" data-go="gender">선물 고르러 가기</button>${last}</section>`;
export const weekText = (week) => { const [, m, d] = week.split('-').map(Number); return `${m}월 ${d}일 주`; };
export const catUrl = (key) => `https://www.genrank.com/ko-kr/c/${key}`;
export const itemUrl = (slug) => `https://www.genrank.com/ko-kr/e/${encodeURIComponent(slug)}`;
