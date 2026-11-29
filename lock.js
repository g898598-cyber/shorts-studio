/* ============================================================
   쇼핑쇼츠 스튜디오 — 입장 코드(PIN) 잠금
   · 비밀번호는 SHA-256 해시로만 비교합니다 (소스에 평문 없음)
   · 한 번 풀면 이 브라우저에 기억합니다 (탭 세션 + 7일)
   ============================================================ */
(() => {
  'use strict';

  /* 입장 코드의 SHA-256 해시 — 평문은 소스 어디에도 적지 않습니다 */
  const PIN_HASH = '736e537f0f664a3d8208e88c114f2c5a16fff5800e5c146b0b83b1c43213d003';
  const SS_KEY = 'shortsStudio.unlock';
  const LS_KEY = 'shortsStudio.unlockAt';
  const REMEMBER_DAYS = 7;
  const MAX_TRIES = 5;
  const COOLDOWN_MS = 30 * 1000;

  const root = document.documentElement;
  let tries = 0;
  let lockedUntil = 0;
  let busy = false;

  /* ---------- SHA-256 ---------- */
  function sha256Fallback(str) {
    const rotr = (x, n) => (x >>> n) | (x << (32 - n));
    const utf8 = unescape(encodeURIComponent(str));
    const H = [0x6a09e667, 0xbb67ae85, 0x3c6ef372, 0xa54ff53a,
               0x510e527f, 0x9b05688c, 0x1f83d9ab, 0x5be0cd19];
    const K = [
      0x428a2f98, 0x71374491, 0xb5c0fbcf, 0xe9b5dba5, 0x3956c25b, 0x59f111f1, 0x923f82a4, 0xab1c5ed5,
      0xd807aa98, 0x12835b01, 0x243185be, 0x550c7dc3, 0x72be5d74, 0x80deb1fe, 0x9bdc06a7, 0xc19bf174,
      0xe49b69c1, 0xefbe4786, 0x0fc19dc6, 0x240ca1cc, 0x2de92c6f, 0x4a7484aa, 0x5cb0a9dc, 0x76f988da,
      0x983e5152, 0xa831c66d, 0xb00327c8, 0xbf597fc7, 0xc6e00bf3, 0xd5a79147, 0x06ca6351, 0x14292967,
      0x27b70a85, 0x2e1b2138, 0x4d2c6dfc, 0x53380d13, 0x650a7354, 0x766a0abb, 0x81c2c92e, 0x92722c85,
      0xa2bfe8a1, 0xa81a664b, 0xc24b8b70, 0xc76c51a3, 0xd192e819, 0xd6990624, 0xf40e3585, 0x106aa070,
      0x19a4c116, 0x1e376c08, 0x2748774c, 0x34b0bcb5, 0x391c0cb3, 0x4ed8aa4a, 0x5b9cca4f, 0x682e6ff3,
      0x748f82ee, 0x78a5636f, 0x84c87814, 0x8cc70208, 0x90befffa, 0xa4506ceb, 0xbef9a3f7, 0xc67178f2
    ];
    const bytes = [];
    for (let i = 0; i < utf8.length; i++) bytes.push(utf8.charCodeAt(i) & 255);
    const bitLen = bytes.length * 8;
    bytes.push(0x80);
    while (bytes.length % 64 !== 56) bytes.push(0);
    bytes.push(0, 0, 0, 0);
    bytes.push((bitLen >>> 24) & 255, (bitLen >>> 16) & 255, (bitLen >>> 8) & 255, bitLen & 255);

    const w = new Array(64);
    for (let i = 0; i < bytes.length; i += 64) {
      for (let t = 0; t < 16; t++) {
        w[t] = (bytes[i + t * 4] << 24) | (bytes[i + t * 4 + 1] << 16) |
               (bytes[i + t * 4 + 2] << 8) | bytes[i + t * 4 + 3];
      }
      for (let t = 16; t < 64; t++) {
        const s0 = rotr(w[t - 15], 7) ^ rotr(w[t - 15], 18) ^ (w[t - 15] >>> 3);
        const s1 = rotr(w[t - 2], 17) ^ rotr(w[t - 2], 19) ^ (w[t - 2] >>> 10);
        w[t] = (w[t - 16] + s0 + w[t - 7] + s1) | 0;
      }
      let a = H[0], b = H[1], c = H[2], d = H[3], e = H[4], f = H[5], g = H[6], h = H[7];
      for (let t = 0; t < 64; t++) {
        const S1 = rotr(e, 6) ^ rotr(e, 11) ^ rotr(e, 25);
        const ch = (e & f) ^ (~e & g);
        const t1 = (h + S1 + ch + K[t] + w[t]) | 0;
        const S0 = rotr(a, 2) ^ rotr(a, 13) ^ rotr(a, 22);
        const maj = (a & b) ^ (a & c) ^ (b & c);
        const t2 = (S0 + maj) | 0;
        h = g; g = f; f = e; e = (d + t1) | 0;
        d = c; c = b; b = a; a = (t1 + t2) | 0;
      }
      H[0] = (H[0] + a) | 0; H[1] = (H[1] + b) | 0; H[2] = (H[2] + c) | 0; H[3] = (H[3] + d) | 0;
      H[4] = (H[4] + e) | 0; H[5] = (H[5] + f) | 0; H[6] = (H[6] + g) | 0; H[7] = (H[7] + h) | 0;
    }
    return H.map(x => (x >>> 0).toString(16).padStart(8, '0')).join('');
  }

  async function sha256(str) {
    if (window.crypto && crypto.subtle && crypto.subtle.digest && window.TextEncoder) {
      try {
        const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(str));
        return Array.prototype.map.call(new Uint8Array(buf), b => b.toString(16).padStart(2, '0')).join('');
      } catch (e) { /* file:// 등에서는 폴백 */ }
    }
    return sha256Fallback(str);
  }

  /* ---------- 기억(잠금 해제 상태) ---------- */
  function isRemembered() {
    try {
      if (sessionStorage.getItem(SS_KEY) === '1') return true;
      const t = Number(localStorage.getItem(LS_KEY) || 0);
      return t > 0 && (Date.now() - t) < REMEMBER_DAYS * 24 * 3600 * 1000;
    } catch (e) { return false; }
  }

  function remember() {
    try {
      sessionStorage.setItem(SS_KEY, '1');
      localStorage.setItem(LS_KEY, String(Date.now()));
    } catch (e) { /* 저장이 막혀도 이번 방문은 열림 */ }
  }

  function forget() {
    try {
      sessionStorage.removeItem(SS_KEY);
      localStorage.removeItem(LS_KEY);
    } catch (e) { /* noop */ }
  }

  /* ---------- 잠금 화면 ---------- */
  function paintLocked() {
    root.classList.add('pin-locked');
    const box = document.getElementById('pinLock');
    if (box) box.removeAttribute('hidden');
  }

  function paintOpen() {
    root.classList.remove('pin-locked');
    const box = document.getElementById('pinLock');
    if (box) box.setAttribute('hidden', '');
    const input = document.getElementById('pinInput');
    if (input) input.value = '';
    document.dispatchEvent(new CustomEvent('shorts:unlocked'));
  }

  /* 앱이 다시 잠기는 순간을 위해 전역으로 열어 둡니다 */
  window.ShortsPin = {
    lock() {
      forget();
      const box = document.getElementById('pinLock');
      if (box) {
        const input = document.getElementById('pinInput');
        if (input) { input.value = ''; }
        const err = document.getElementById('pinError');
        if (err) err.textContent = '';
      }
      paintLocked();
      window.scrollTo(0, 0);
      const input = document.getElementById('pinInput');
      if (input) setTimeout(() => input.focus(), 30);
    },
    get locked() { return root.classList.contains('pin-locked'); },
    clear: forget
  };

  /* ---------- 입력 처리 ---------- */
  function setError(msg, shake) {
    const err = document.getElementById('pinError');
    const card = document.getElementById('pinCard');
    if (err) err.textContent = msg || '';
    if (shake && card) {
      card.classList.remove('pin-shake');
      void card.offsetWidth;
      card.classList.add('pin-shake');
    }
  }

  async function submit() {
    if (busy) return;
    const input = document.getElementById('pinInput');
    const btn = document.getElementById('pinSubmit');
    if (!input) return;

    const now = Date.now();
    if (now < lockedUntil) {
      const left = Math.ceil((lockedUntil - now) / 1000);
      setError(`시도가 너무 많아요. ${left}초 뒤에 다시 입력해 주세요.`, true);
      return;
    }

    const value = input.value.trim();
    if (!/^\d{4}$/.test(value)) {
      setError('숫자 4자리를 입력해 주세요.', true);
      input.focus();
      return;
    }

    busy = true;
    if (btn) { btn.disabled = true; btn.classList.add('is-busy'); }
    let ok = false;
    try {
      ok = (await sha256(value)) === PIN_HASH;
    } catch (e) {
      ok = false;
    }
    busy = false;
    if (btn) { btn.disabled = false; btn.classList.remove('is-busy'); }

    if (ok) {
      tries = 0;
      setError('');
      remember();
      paintOpen();
      return;
    }

    tries += 1;
    input.value = '';
    input.focus();
    if (tries >= MAX_TRIES) {
      tries = 0;
      lockedUntil = Date.now() + COOLDOWN_MS;
      setError('입장 코드가 달라요. 30초 뒤에 다시 시도해 주세요.', true);
      if (btn) btn.disabled = true;
      const timer = setInterval(() => {
        const left = Math.ceil((lockedUntil - Date.now()) / 1000);
        if (left <= 0) {
          clearInterval(timer);
          if (btn) btn.disabled = false;
          setError('');
        } else if (btn) {
          btn.textContent = `대기 ${left}초`;
        }
      }, 250);
      setTimeout(() => { if (btn) btn.textContent = '입장하기'; }, COOLDOWN_MS + 50);
    } else {
      setError(`입장 코드가 달라요. (${MAX_TRIES - tries}번 더 입력할 수 있어요)`, true);
    }
  }

  function wire() {
    const form = document.getElementById('pinCard');
    const input = document.getElementById('pinInput');
    if (!form || !input) return;

    form.addEventListener('submit', (e) => { e.preventDefault(); submit(); });
    input.addEventListener('input', () => {
      input.value = input.value.replace(/[^0-9]/g, '').slice(0, 4);
      if (input.value.length === 4) submit();     /* 4자리 채우면 바로 확인 */
      else setError('');
    });
    input.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') { e.preventDefault(); submit(); }
    });
    document.addEventListener('keydown', (e) => {
      if (window.ShortsPin.locked && !busy) {
        const tag = (e.target && e.target.tagName) || '';
        if (tag !== 'INPUT' && /^[0-9]$/.test(e.key)) { input.focus(); }
      }
    });
  }

  /* ---------- 시작 ---------- */
  if (isRemembered()) paintOpen();   /* head에서 미리 — 깜빡임 없이 바로 열림 */

  function boot() {
    wire();
    const box = document.getElementById('pinLock');
    if (window.ShortsPin.locked) {
      if (box) box.removeAttribute('hidden');
      const input = document.getElementById('pinInput');
      if (input) setTimeout(() => input.focus(), 60);
    } else if (box) {
      box.setAttribute('hidden', '');   /* 기억된 방문 — 잠금 화면 없이 바로 */
    }
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();
