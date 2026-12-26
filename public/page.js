// 종류별, 상품별 페이지에서 쓰는 '아이 부모에게 물어보기'
document.addEventListener('click', async (e) => {
  const b = e.target.closest('[data-ask]');
  if (!b) return;
  const url = `${location.origin}/?ask=${encodeURIComponent(b.dataset.ask)}`;
  const text = `${b.dataset.name}, 우리 손주가 이미 갖고 있니? 눌러서 답해 다오.`;
  if (navigator.share) { try { await navigator.share({ text, url }); return; } catch (err) { if (err.name === 'AbortError') return; } }
  try { await navigator.clipboard.writeText(`${text}\n${url}`); b.textContent = '복사했어요. 카카오톡에 붙여 넣어 주세요'; } catch { prompt('아래 글을 복사해서 보내 주세요.', `${text}\n${url}`); }
});
