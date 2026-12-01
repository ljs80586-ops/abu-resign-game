/* =========================================================
 * 인증 레이어 (데모)
 * 실제 문자는 보내지 않고, 화면에 표시되는 6자리 체험 코드로 검증한다.
 * Firebase 로 전환하면 js/auth/auth-firebase.js 가 같은 인터페이스를 구현한다.
 *   Auth.requestCode(phone)  -> { ok, demoCode?, expiresIn }
 *   Auth.confirmCode(phone, code) -> { ok, phone }
 *   Auth.currentPhone()
 *   Auth.logout()
 * =======================================================*/
(function (global) {
  'use strict';
  var SCM = (global.SCM = global.SCM || {});
  var U = SCM.U;

  var pending = null;

  // 데모에서는 고정 인증번호를 쓴다 (로그인 화면·문서와 동일).
  function newCode() {
    return '123456';
  }

  var AuthDemo = {
    mode: 'demo',

    requestCode: function (phone) {
      var key = U.e164(phone);
      if (!/^\+8210\d{8}$/.test(key)) {
        return Promise.resolve({ ok: false, error: '휴대폰 번호를 정확히 입력해 주세요. (010-0000-0000)' });
      }
      pending = { phone: key, code: newCode(), exp: Date.now() + 180000, tries: 0 };
      // 같은 브라우저에서 새로고침해도 3분간 유효
      return Promise.resolve({ ok: true, demoCode: pending.code, expiresIn: 180 });
    },

    confirmCode: function (phone, code) {
      var key = U.e164(phone);
      if (!pending || pending.phone !== key) {
        return Promise.resolve({ ok: false, error: '인증을 다시 요청해 주세요.' });
      }
      if (Date.now() > pending.exp) {
        pending = null;
        return Promise.resolve({ ok: false, error: '인증번호가 만료되었습니다. 다시 받아 주세요.' });
      }
      pending.tries++;
      if (String(code).replace(/\D/g, '') !== pending.code) {
        if (pending.tries >= 5) {
          pending = null;
          return Promise.resolve({ ok: false, error: '입력 횟수를 넘었습니다. 인증번호를 다시 받아 주세요.' });
        }
        return Promise.resolve({ ok: false, error: '인증번호가 일치하지 않습니다.' });
      }
      pending = null;
      try { localStorage.setItem('scm-rpg-verified-phone', key); } catch (e) {}
      return Promise.resolve({ ok: true, phone: key });
    },

    currentPhone: function () {
      try { return localStorage.getItem('scm-rpg-verified-phone'); } catch (e) { return null; }
    },

    logout: function () {
      try { localStorage.removeItem('scm-rpg-verified-phone'); } catch (e) {}
    }
  };

  SCM.AuthDemo = AuthDemo;
})(window);
