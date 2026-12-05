// タップ・長押し・横フリックの判定（Pointer Events）
// ------------------------------------------------------------
// 縦スクロールはブラウザに任せ（.row は touch-action: pan-y）、横方向の動きだけを拾う。
// 慣性スクロール中に画面を触って止めた場合はタップ扱いにしない（誤再生防止）。
// PC（マウス・トラックパッド）では：
//   クリック＝再生、右クリック＝長押しメニュー（Shift＋右クリックはブラウザのメニュー）、
//   ドラッグ＝文字選択（辞書・コピー用）、トラックパッドの二本指で横スワイプ＝メモの開閉（左へ＝開く）
import { CONFIG } from './config.js';

export function attachGestures(root, opts) {
  const G = CONFIG.gesture;
  let st = null;
  let suppressClickUntil = 0;
  let lastPointerType = 'touch';
  let lastMouseTap = { row: null, t: 0 };

  const reset = () => {
    if (st?.lpTimer) clearTimeout(st.lpTimer);
    st = null;
  };

  root.addEventListener('pointerdown', (e) => {
    lastPointerType = e.pointerType || 'touch';
    if (!e.isPrimary || (e.pointerType === 'mouse' && e.button !== 0)) return;
    if (opts.isIgnored(e.target)) return;
    const now = performance.now();
    const row = e.target.closest('.row');
    const tapTarget = row && !e.target.closest('.memo') ? row : null;
    st = {
      id: e.pointerId, x: e.clientX, y: e.clientY, t: now, row: tapTarget,
      moved: false, locked: null, lpFired: false,
      noTap: now - opts.lastScrollAt() < G.scrollGuardMs,
      samples: [[e.clientX, now]], lpTimer: 0,
      mouse: e.pointerType === 'mouse'   // マウスは長押し・横ドラッグを使わない（右クリック・文字選択に任せる）
    };
    if (tapTarget && !st.noTap && !st.mouse && opts.longPressEnabled()) {
      st.lpTimer = setTimeout(() => {
        if (!st || st.moved || st.locked) return;
        st.lpFired = true;
        opts.onLongPress(st.row, e);
      }, G.longPressMs);
    }
  }, { passive: true });

  root.addEventListener('pointermove', (e) => {
    if (!st || e.pointerId !== st.id) return;
    const dx = e.clientX - st.x, dy = e.clientY - st.y;
    const now = performance.now();
    st.samples.push([e.clientX, now]);
    if (st.samples.length > 6) st.samples.shift();

    if (st.locked === 'h') { opts.onSwipeMove(dx); return; }
    if (st.locked === 'none') return;
    if (st.mouse) {
      if (Math.abs(dx) > G.tapMaxMove || Math.abs(dy) > G.tapMaxMove) st.moved = true;
      return;
    }

    if (Math.abs(dx) >= G.swipeLockPx && Math.abs(dx) > Math.abs(dy) * G.swipeRatio) {
      clearTimeout(st.lpTimer);
      const dir = dx > 0 ? 'right' : 'left';
      if (opts.canSwipe(dir)) {
        st.locked = 'h';
        try { root.setPointerCapture(e.pointerId); } catch (_) {}
        opts.onSwipeStart(dir);
        opts.onSwipeMove(dx);
      } else {
        st.locked = 'none';
      }
      st.moved = true;
      return;
    }
    if (Math.abs(dx) > G.tapMaxMove || Math.abs(dy) > G.tapMaxMove) {
      st.moved = true;
      clearTimeout(st.lpTimer);
    }
  }, { passive: true });

  root.addEventListener('pointerup', (e) => {
    if (!st || e.pointerId !== st.id) return;
    const s = st;
    reset();
    if (s.locked === 'h') {
      const dx = e.clientX - s.x;
      const [x0, t0] = s.samples[0];
      const vx = (e.clientX - x0) / Math.max(1, performance.now() - t0);
      suppressClickUntil = Date.now() + 400;
      opts.onSwipeEnd(dx, vx);
      return;
    }
    if (s.row && !s.moved && !s.lpFired && !s.noTap && performance.now() - s.t <= G.tapMaxMs) {
      if (s.mouse) {
        if (String(getSelection?.() || '').trim()) return;          // 文字を選んでいる最中
        const now = performance.now();
        const dbl = lastMouseTap.row === s.row && now - lastMouseTap.t < G.doubleClickMs;
        lastMouseTap = { row: s.row, t: now };
        if (dbl) return;                                             // ダブルクリック（単語選択）で止めない
      }
      opts.onTap(s.row, e);
    }
  });

  root.addEventListener('pointercancel', () => {
    if (st?.locked === 'h') opts.onSwipeEnd(0, 0);
    reset();
  });

  // 横フリックの直後に誤ってボタンの click が発火しないように
  root.addEventListener('click', (e) => {
    if (Date.now() < suppressClickUntil) { e.preventDefault(); e.stopPropagation(); }
  }, true);

  // 長押しでOSのメニューが出ないように（文字選択モード以外）。マウスの右クリックは長押しメニューに
  root.addEventListener('contextmenu', (e) => {
    const row = e.target.closest('.row');
    if (!row || e.target.closest('.memo') || opts.isIgnored(e.target)) return;
    if (lastPointerType === 'mouse') {
      if (e.shiftKey) return;
      e.preventDefault();
      opts.onLongPress(row, e);
      return;
    }
    if (opts.longPressEnabled()) e.preventDefault();
  });

  // トラックパッドの二本指・横スワイプ（Mac・Windows の高精度タッチパッド）
  //   指を左へ（deltaX > 0）＝右→左フリックと同じ（メモを開く）、指を右へ＝しまう
  let acc = 0, lastWheel = 0, coolUntil = 0;
  root.addEventListener('wheel', (e) => {
    if (!opts.onWheelSwipe || e.ctrlKey) return;               // ctrl＋ホイール＝ピンチ拡大
    const now = performance.now();
    if (now < coolUntil) { coolUntil = now + 300; return; }  // 慣性で流れてくる分を読み捨てる
    if (now - lastWheel > 250) acc = 0;
    lastWheel = now;
    if (Math.abs(e.deltaX) < Math.abs(e.deltaY) * 1.5) { acc = 0; return; }
    acc += e.deltaMode === 1 ? e.deltaX * 16 : e.deltaX;
    if (Math.abs(acc) >= G.wheelSwipePx) {
      opts.onWheelSwipe(acc < 0 ? 'right' : 'left');
      acc = 0; coolUntil = now + 300;
    }
  }, { passive: true });
}
