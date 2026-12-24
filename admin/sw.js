// WE Connect 관리자 페이지 — 휴대폰·PC 알림 전용 (Firebase Cloud Messaging). 화면 파일은 저장하지 않음
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', e => e.waitUntil(self.clients.claim()));
try {
  importScripts('https://www.gstatic.com/firebasejs/10.14.1/firebase-app-compat.js', 'https://www.gstatic.com/firebasejs/10.14.1/firebase-messaging-compat.js');
  firebase.initializeApp({ apiKey: 'AIzaSyBVIdktZWkkI6dxCSkDHx-9DeVnb_E1lQQ', authDomain: 'we-connect-dc09b.firebaseapp.com', projectId: 'we-connect-dc09b', storageBucket: 'we-connect-dc09b.firebasestorage.app', messagingSenderId: '608669316604', appId: '1:608669316604:web:072e12ed56f130bf69ee79' });
  firebase.messaging();
} catch (e) {}
