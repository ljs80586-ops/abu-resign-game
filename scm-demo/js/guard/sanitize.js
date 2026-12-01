/* =========================================================
 * 기밀 입력 가드
 * - 검사 전에 NFKC 정규화 + 숫자 사이 쉼표/공백 제거.
 * - "값"을 막고 "주제"는 통과시킨다.
 *   · 금액·원가 키워드 + 숫자      → 차단
 *   · 금액·원가 키워드만            → 경고 (원가절감 TF 회의는 정상 업무)
 *   · 숫자 5자리 이상, 원/억/만원, 통화 기호 → 차단
 * - Firestore 규칙(firestore.rules)이 단순 패턴으로 2차 방어한다.
 * =======================================================*/
(function (global) {
  'use strict';
  var SCM = (global.SCM = global.SCM || {});

  var LIMITS = {
    title: 40,
    memo: 100,
    comment: 60,
    name: 12,
    bossTitle: 40,
    checklist: 30
  };

  var LONG_NUM = /\d{5,}/;
  var WON = /\d+(\.\d+)?\s*(조|억|천만|백만|만|천)?\s*원(?!료|칙|인|형|부|자재)/;
  var BIG_UNIT = /\d+(\.\d+)?\s*(조|억|천만|백만)/;
  var CURRENCY = /(₩|￦|\$|USD|KRW|달러)\s*\d|\d\s*(달러|USD|KRW)/i;
  var PRICE_WORDS = /(원가|단가|매입가|공급가|납품가|판매가|견적가|계약금|마진|이익률|원가율)/;
  var PARTNER_WORDS = /(거래처|업체명|법인명|고객사)/;

  function norm(v) {
    return typeof v === 'string' ? v : (v == null ? '' : String(v));
  }

  /** NFKC + 숫자 사이 구분자 제거 ("1,250,000" → "1250000") */
  function normalizeDigits(s) {
    var t = s;
    try { t = t.normalize('NFKC'); } catch (e) { /* 구형 브라우저 */ }
    for (var i = 0; i < 4; i++) {
      var next = t.replace(/(\d)[,\u00a0\u2009\s](?=\d)/g, '$1');
      if (next === t) break;
      t = next;
    }
    return t;
  }

  function check(text, kind) {
    var raw = norm(text);
    var max = LIMITS[kind] || 100;
    var s = normalizeDigits(raw);
    var errors = [];
    var warnings = [];

    if (raw.length > max) errors.push('최대 ' + max + '자까지 쓸 수 있어요. (현재 ' + raw.length + '자)');
    if (!raw.trim()) errors.push('내용을 입력해 주세요.');

    if (LONG_NUM.test(s)) {
      errors.push('5자리 이상 숫자(금액·코드)는 사외 서버에 남길 수 없어요.');
    } else if (WON.test(s)) {
      errors.push('금액(원) 표현은 입력할 수 없어요. 숫자는 SAP·그룹웨어에 남겨 주세요.');
    } else if (BIG_UNIT.test(s)) {
      errors.push('억·만 단위 금액은 입력할 수 없어요.');
    } else if (CURRENCY.test(s)) {
      errors.push('통화·환율 표시는 입력할 수 없어요.');
    }

    if (PRICE_WORDS.test(raw)) {
      if (/\d/.test(s)) {
        errors.push('원가·단가·마진 같은 값은 입력할 수 없어요. 금액 없이 무엇을 했는지만 적어 주세요.');
      } else {
        warnings.push('원가·단가 같은 주제만 적는 건 괜찮아요. 숫자·금액은 넣지 마세요.');
      }
    }

    if (PARTNER_WORDS.test(raw)) {
      warnings.push('거래처는 실명 대신 별칭(동맹 A)으로 적어 주세요.');
    }

    return {
      ok: errors.length === 0,
      errors: errors,
      warnings: warnings,
      length: raw.length,
      max: max
    };
  }

  function message(result) {
    if (!result) return '';
    if (result.errors.length) return result.errors[0];
    if (result.warnings.length) return result.warnings[0];
    return '';
  }

  function clamp(text, kind) {
    var max = LIMITS[kind] || 100;
    return norm(text).slice(0, max);
  }

  SCM.Guard = {
    LIMITS: LIMITS,
    check: check,
    message: message,
    clamp: clamp,
    normalizeDigits: normalizeDigits
  };
})(window);
