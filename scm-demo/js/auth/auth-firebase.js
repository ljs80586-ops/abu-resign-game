/* =========================================================
 * 인증 레이어 (Firebase Phone Auth)
 * - SCM.FIREBASE_CONFIG 가 채워지면 js/store/index.js 가 이 구현을 고른다.
 * - reCAPTCHA 컨테이너가 필요하다: Auth.mount('#recaptcha')
 * - 테스트 번호는 Firebase 콘솔 > Authentication > Phone 에서 등록한다.
 * =======================================================*/
(function (global) {
  'use strict';
  var SCM = (global.SCM = global.SCM || {});

  var SDK = 'https://www.gstatic.com/firebasejs/10.12.2/';
  var mods = null;
  var confirmation = null;
  var phone = null;

  function load() {
    if (mods) return mods;
    mods = Promise.all([
      import(SDK + 'firebase-app.js'),
      import(SDK + 'firebase-auth.js')
    ]).then(function (m) {
      var cfg = SCM.FIREBASE_CONFIG || {};
      var app = m[0].getApps().length ? m[0].getApp() : m[0].initializeApp(cfg);
      var auth = m[1].getAuth(app);
      auth.languageCode = 'ko';
      return { app: app, auth: auth, authMod: m[1] };
    });
    return mods;
  }

  var AuthFirebase = {
    mode: 'firebase',
    _recaptcha: null,

    mount: function (selector) {
      return load().then(function (m) {
        if (AuthFirebase._recaptcha) return AuthFirebase._recaptcha;
        AuthFirebase._recaptcha = new m.authMod.RecaptchaVerifier(m.auth, selector, { size: 'invisible' });
        return AuthFirebase._recaptcha;
      });
    },

    requestCode: function (phoneNumber) {
      return load().then(function (m) {
        return AuthFirebase.mount('#recaptcha').then(function (verifier) {
          return m.authMod.signInWithPhoneNumber(m.auth, SCM.U.e164(phoneNumber), verifier);
        }).then(function (res) {
          confirmation = res;
          phone = SCM.U.e164(phoneNumber);
          return { ok: true, expiresIn: 180 };
        });
      }).catch(function (err) {
        return { ok: false, error: mapError(err) };
      });
    },

    confirmCode: function (phoneNumber, code) {
      if (!confirmation) return Promise.resolve({ ok: false, error: '인증을 다시 요청해 주세요.' });
      return confirmation.confirm(String(code).replace(/\D/g, '')).then(function () {
        confirmation = null;
        phone = SCM.U.e164(phoneNumber);
        return { ok: true, phone: phone };
      }).catch(function (err) {
        return { ok: false, error: mapError(err) };
      });
    },

    currentPhone: function () { return phone; },

    logout: function () {
      phone = null;
      confirmation = null;
      return load().then(function (m) { return m.authMod.signOut(m.auth); }).catch(function () {});
    }
  };

  function mapError(err) {
    var code = (err && err.code) || '';
    if (code === 'auth/invalid-phone-number') return '휴대폰 번호 형식이 올바르지 않습니다.';
    if (code === 'auth/too-many-requests') return '요청이 너무 많습니다. 잠시 후 다시 시도해 주세요.';
    if (code === 'auth/code-expired') return '인증번호가 만료되었습니다. 다시 받아 주세요.';
    if (code === 'auth/invalid-verification-code') return '인증번호가 일치하지 않습니다.';
    if (code === 'auth/billing-not-enabled') return 'Firebase Phone Auth는 Blaze 요금제에서 사용할 수 있습니다.';
    return '인증에 실패했습니다. (' + (code || 'unknown') + ')';
  }

  SCM.AuthFirebase = AuthFirebase;
})(window);
