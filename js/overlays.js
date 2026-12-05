// 「戻る」でメモ・シートを閉じる
// ------------------------------------------------------------
// Android の戻るボタン／戻るジェスチャー、PC ブラウザの戻る、iPhone Safari の端スワイプで、
// 読書画面ごと本棚へ戻ってしまわないように、メモやシートを開くたびに履歴を1つ積む。
//   開く   → overlays.open(name, closeFn)   … 履歴を1つ積む
//   戻る   → popstate で closeFn({ fromHistory: true }) を呼ぶ
//   ×で閉じる → overlays.closed(name)       … 積んだ履歴を自分で1つ戻す
const stack = [];           // [{ name, close }]
let skipPops = 0;           // 自分で history.back() した分の popstate を無視する
let queued = [];            // 戻る処理中に開かれたものは、戻り終わってから積む
let unwindResolve = null;

function push(name) { history.pushState({ overlay: name }, '', location.href); }

// 再読み込み直後に「開いていたときの履歴」が一番上に残っていたら、空振りの「戻る」にならないよう1つ戻しておく
if (history.state?.overlay) { skipPops++; history.back(); }

addEventListener('popstate', () => {
  if (skipPops > 0) {
    skipPops--;
    if (!skipPops) {
      queued.forEach(push); queued = [];
      unwindResolve?.(); unwindResolve = null;
    }
    return;
  }
  const top = stack.pop();
  if (top) top.close({ fromHistory: true });
});

export const overlays = {
  has: (name) => stack.some(o => o.name === name),

  open(name, close) {
    if (this.has(name)) return;
    stack.push({ name, close });
    if (skipPops) queued.push(name); else push(name);
  },

  // 画面の×・背景タップ・Esc などで閉じたとき
  closed(name) {
    const i = stack.findIndex(o => o.name === name);
    if (i < 0) return;
    const n = stack.length - i;
    stack.splice(i);
    const q = queued.indexOf(name);
    if (q >= 0) { queued.splice(q, 1); return; } // まだ積んでいなかった
    skipPops++;
    history.go(-n);
  },

  // 本棚へ移る前に：開いているものを閉じ、積んだ履歴を戻し終えてから resolve
  closeAll() {
    if (!stack.length) return Promise.resolve();
    const items = stack.splice(0).reverse();
    items.forEach(o => o.close({ fromHistory: true }));
    const n = items.length - queued.length;
    queued = [];
    if (n <= 0) return Promise.resolve();
    return new Promise((resolve) => {
      unwindResolve = resolve;
      skipPops++;
      history.go(-n);
      setTimeout(() => { if (unwindResolve === resolve) { unwindResolve = null; skipPops = 0; resolve(); } }, 600);
    });
  },

  // 画面が切り替わった後の後始末（履歴は触らない）
  reset() { stack.length = 0; queued = []; }
};
