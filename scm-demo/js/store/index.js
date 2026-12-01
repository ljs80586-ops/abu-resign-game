/* =========================================================
 * 저장소 · 인증 선택기
 * - Firebase 설정(apiKey + projectId)이 채워져 있으면 Firebase 모드
 * - 아니면 데모 모드(localStorage, 6자리 체험 인증)
 * app.js는 SCM.Store / SCM.Auth 만 알면 된다.
 * =======================================================*/
(function (global) {
  'use strict';
  var SCM = (global.SCM = global.SCM || {});

  function firebaseReady() {
    var c = SCM.FIREBASE_CONFIG || {};
    return !!(c.apiKey && c.projectId && c.authDomain && c.appId);
  }

  var useFirebase = firebaseReady();

  SCM.MODE = useFirebase ? 'firebase' : 'demo';
  SCM.Store = useFirebase ? SCM.FirebaseStore() : SCM.DemoStore();
  SCM.Auth = useFirebase ? SCM.AuthFirebase : SCM.AuthDemo;

  SCM.MODE_LABEL = useFirebase ? '실서버' : '데모';
})(window);
