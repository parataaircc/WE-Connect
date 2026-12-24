// Cabin Report service worker — 앱 화면은 오프라인에서도 열리게 캐시, 데이터 요청은 항상 네트워크
const CACHE = 'ccr-crew-v286';
const DOCS_CACHE = 'we-docs';   // 문서(Cabin Crew Notice · WE: Together · 작성 안내) — 앱을 업데이트해도 지우지 않음 → 오프라인에서도 보임
const ASSETS = ['./', 'index.html', 'style.css', 'common.js', 'manifest.json', 'icon-192.png', 'icon-512.png', 'logo-navy.png', 'symbol-white.png', 'symbol-navy.png'];
// 설치: 서버의 최신 파일로 저장 (브라우저 캐시 건너뜀) — 하나가 실패해도 나머지는 저장
self.addEventListener('install', e => { e.waitUntil(caches.open(CACHE).then(c => Promise.all(ASSETS.map(u => fetch(new Request(u, { cache: 'reload' })).then(r => r.ok && c.put(u, r)).catch(() => {}))))); self.skipWaiting(); });
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE && k !== DOCS_CACHE).map(k => caches.delete(k)))));
  self.clients.claim();
});
self.addEventListener('fetch', e => {
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET' || url.origin !== location.origin) return;
  if (url.pathname.indexOf('/admin/') >= 0) return;   // 관리자 화면은 서비스워커를 거치지 않음 (홈 화면 앱에서도 빠르게)
  // 문서 그림 묶음·작성 안내 그림: 저장된 것 먼저 (오프라인에서도 바로)
  if (/\/(docs|guide|pdfjs|lib)\//.test(url.pathname) && !/index\.json$/.test(url.pathname)) {
    e.respondWith(caches.open(DOCS_CACHE).then(c => c.match(e.request).then(hit => hit || fetch(e.request).then(res => { if (res.ok) c.put(e.request, res.clone()); return res; }))));
    return;
  }
  // 문서 목록(index.json): 새 판 확인 → 안 되면 저장된 것
  if (/\/docs\/.+\/index\.json$/.test(url.pathname)) {
    e.respondWith(Promise.race([
      fetch(e.request, { cache: 'no-cache' }).then(res => { if (res.ok) { const copy = res.clone(); caches.open(DOCS_CACHE).then(c => c.put(url.pathname, copy)); } return res; }),
      new Promise((_, rej) => setTimeout(() => rej(new Error('timeout')), 5000))
    ]).catch(() => caches.open(DOCS_CACHE).then(c => c.match(url.pathname)).then(r => r || Response.error())));
    return;
  }
  // 앱 화면(index.html): 저장된 화면을 바로 열고(빠르게), 뒤에서 새 판을 받아 저장 → 바뀌었으면 앱에 '새 버전' 알림
  const fresh = () => fetch(e.request, { cache: 'no-cache' }).then(res => { if (res.ok) { const copy = res.clone(); caches.open(CACHE).then(c => c.put(e.request, copy)); } return res; });
  const root = new URL(self.registration.scope).pathname;
  if (url.pathname !== root && url.pathname !== root + 'index.html') {   // 도움말 등 다른 페이지: 네트워크 우선 → 안 되면 저장된 것
    if (e.request.mode === 'navigate') { e.respondWith(fetch(e.request).catch(() => caches.match(e.request, { ignoreSearch: true }).then(r => r || Response.error()))); return; }
  } else {
    e.respondWith(caches.match('index.html').then(hit => {
      const oldP = hit ? hit.clone().text() : Promise.resolve('');   // 화면에 넘기기 전에 미리 복사
      const net = fetch(root + 'index.html', { cache: 'no-cache' }).then(async res => {   // navigate 요청은 옵션을 붙일 수 없어서 주소로 받음
        if (!res.ok) return res;
        const copy = res.clone(), txt = await res.clone().text();
        const old = await oldP;
        await caches.open(CACHE).then(c => c.put('index.html', copy));
        if (hit && old !== txt) await new Promise(r => setTimeout(r, 2500)).then(() => self.clients.matchAll({ type: 'window' })).then(cs => cs.forEach(c => c.postMessage({ type: 'we-update' })));   // 화면이 다 열린 뒤에 알림
        return res;
      });
      if (hit) { e.waitUntil(net.catch(() => {})); return hit; }
      return net.catch(() => Response.error());
    }));
    return;
  }
  // 그 밖의 앱 파일(css·js·그림·manifest): 저장된 것 바로 → 뒤에서 새 판 저장 (다음 실행 때 반영)
  e.respondWith(caches.match(e.request, { ignoreSearch: true }).then(hit => {
    const net = fresh();
    if (hit) { e.waitUntil(net.catch(() => {})); return hit; }
    return net.catch(() => caches.match('index.html'));
  }));
});

// 📱 휴대폰 알림 (Firebase Cloud Messaging) — 앱이 꺼져 있을 때 알림 표시는 Firebase가 처리, 누르면 해당 화면으로
try {
  importScripts('https://www.gstatic.com/firebasejs/10.14.1/firebase-app-compat.js', 'https://www.gstatic.com/firebasejs/10.14.1/firebase-messaging-compat.js');
  firebase.initializeApp({ apiKey: 'AIzaSyBVIdktZWkkI6dxCSkDHx-9DeVnb_E1lQQ', authDomain: 'we-connect-dc09b.firebaseapp.com', projectId: 'we-connect-dc09b', storageBucket: 'we-connect-dc09b.firebasestorage.app', messagingSenderId: '608669316604', appId: '1:608669316604:web:072e12ed56f130bf69ee79' });
  firebase.messaging();
} catch (e) {}   // 오프라인 등으로 못 불러와도 앱은 그대로 동작
