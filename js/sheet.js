// 下から出るシート（入れ物）：開閉・つまみのドラッグ・タブ。中身は toc / settings / row-menu / help / work が作る
// （片手の親指で届くよう、操作はすべて画面下側に集める）
import { $ } from './ui.js';
import { overlays } from './overlays.js';

let onCloseFn = null;
let returnFocus = null;
const behind = () => ['#library', '#reader'].map(q => $(q));

// low：背を低くし、背景も暗くしない（後ろの本文を見ながら使う）
export function openSheet(title, html, { onClose, onMount, low = false } = {}) {
  const wasOpen = sheetOpen();
  $('#sheetTitle').textContent = title;
  // 中身の入れ物を毎回作り直す（前に開いたシートのクリック処理が残って、2回動くのを防ぐ）
  const oldBody = $('#sheetBody'), body = oldBody.cloneNode(false);
  oldBody.replaceWith(body);
  body.innerHTML = html;
  body.scrollTop = 0;
  const sheet = $('#sheet'), back = $('#sheetBackdrop');
  sheet.hidden = false; back.hidden = false;
  setSheetLow(low);
  requestAnimationFrame(() => { sheet.classList.add('show'); back.classList.add('show'); });
  if (onCloseFn && wasOpen) { const fn = onCloseFn; onCloseFn = null; fn(); }
  onCloseFn = onClose || null;
  if (!wasOpen) returnFocus = document.activeElement;
  behind().forEach(el => { el.inert = true; });   // 後ろの画面は、読み上げソフトにもキーボードにも触れさせない
  sheet.focus({ preventScroll: true });
  onMount?.(body);
  overlays.open('sheet', closeSheet); // Android の戻る・ブラウザの戻るで閉じる
}
export function setSheetLow(low) {
  $('#sheet').classList.toggle('half', low);
  $('#sheetBackdrop').classList.toggle('clear', low);
}
export function closeSheet({ fromHistory = false } = {}) {
  const sheet = $('#sheet'), back = $('#sheetBackdrop');
  if (!fromHistory) overlays.closed('sheet');
  behind().forEach(el => { el.inert = false; });
  if (sheet.hidden) return;
  sheet.classList.remove('show'); back.classList.remove('show');
  sheet.style.transform = '';
  setTimeout(() => { if (!sheet.classList.contains('show')) { sheet.hidden = true; back.hidden = true; } }, 280);
  if (returnFocus?.isConnected) returnFocus.focus?.({ preventScroll: true });
  returnFocus = null;
  const fn = onCloseFn; onCloseFn = null; fn?.();
}
export const sheetOpen = () => !$('#sheet').hidden && $('#sheet').classList.contains('show');

export function initSheet() {
  $('#sheetBackdrop').addEventListener('click', () => closeSheet());
  // つまみを下へドラッグして閉じる
  const grip = $('#sheetGrip'), sheet = $('#sheet');
  let y0 = null;
  grip.addEventListener('pointerdown', e => { y0 = e.clientY; sheet.classList.add('dragging'); grip.setPointerCapture(e.pointerId); });
  grip.addEventListener('pointermove', e => { if (y0 != null) sheet.style.transform = `translateY(${Math.max(0, e.clientY - y0)}px)`; });
  const end = e => {
    if (y0 == null) return;
    const dy = e.clientY - y0; y0 = null;
    sheet.classList.remove('dragging');
    if (dy > 80) closeSheet(); else sheet.style.transform = '';
  };
  grip.addEventListener('pointerup', end);
  grip.addEventListener('pointercancel', end);
}

// ---- タブ（data-tab の札と data-pane の中身） ----
export const tabsHtml = (defs, cur) => `<div class="tabs" role="tablist">${defs.map(([id, label]) => `<button type="button" role="tab" data-tab="${id}" aria-selected="${id === cur}">${label}</button>`).join('')}</div>`;
export function switchTab(body, id) {
  body.querySelectorAll('[data-tab]').forEach(b => b.setAttribute('aria-selected', String(b.dataset.tab === id)));
  body.querySelectorAll('[data-pane]').forEach(p => { p.hidden = p.dataset.pane !== id; });
  body.scrollTop = 0;
}
