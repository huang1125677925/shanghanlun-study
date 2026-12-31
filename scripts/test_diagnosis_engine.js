#!/usr/bin/env node
/* 无浏览器依赖的方证规则回归：node scripts/test_diagnosis_engine.js */
'use strict';
global.window = global;
require('../app/www/diagnosis_data.js');
require('../app/www/diagnosis_engine.js');
const E = global.DiagnosisEngine;
let count = 0;
function assert(ok, message) { count++; if (!ok) throw new Error(message); }
function top(text) { const r = E.analyze(text, []); return r.results[0] && r.results[0].pattern.id; }
const ranking = [
  ['发热，有汗，恶风，头痛，鼻塞，脉浮缓', 'guizhi'],
  ['恶寒，无汗，头痛，身痛，脉浮紧', 'mahuang'],
  ['恶寒无汗，项背强痛，脉浮紧', 'gegen'],
  ['无汗，烦躁，身痛，恶寒', 'da_qinglong'],
  ['恶寒无汗，咳嗽，喘，痰清稀', 'xiao_qinglong'],
  ['往来寒热，胸胁苦满，心烦喜呕，口苦，不欲饮食', 'xiao_chaihu'],
  ['往来寒热，便秘，腹满，脉洪大，心烦喜呕', 'da_chaihu'],
  ['心下痞，呕吐，肠鸣，下利', 'banxia_xiexin'],
  ['口渴，小便不利，水肿', 'wuling'],
  ['小便不利，口渴，心烦不得眠，舌红，苔干燥', 'zhuling'],
  ['腹满，呕吐，食不下，腹泻，腹痛，口不渴', 'lizhong'],
  ['四肢厥冷，但欲寐，下利清谷，脉微', 'sini'],
  ['不恶寒，有汗，大渴，怕热，脉洪大', 'baihu'],
  ['便秘，小便频数，大便硬', 'maziren'],
  ['自汗，恶风，小便难，四肢拘急', 'guizhi_fuzi']
];
ranking.forEach(([text, expected]) => assert(top(text) === expected, `${text}: ${top(text)} != ${expected}`));
['胸痛，呼吸困难', '神昏，谵语', '剧烈腹痛，呕血', '高热不退，抽搐'].forEach(text => {
  const r = E.analyze(text, []);
  assert(r.blocked && r.redFlags.length > 0 && r.results.length === 0 && r.questions.length === 0, `危险症状未拦截: ${text}`);
});
['发热', '头痛', '不发热，无汗', '没有咳嗽，发热'].forEach(text => {
  const r = E.analyze(text, []);
  assert(r.insufficient && r.results.length === 0, `信息不足时不应强行排序: ${text}`);
});
assert(!E.extract('不发热，没有咳嗽，无头痛').symptoms.includes('fever'), '“不发热”误识别');
assert(!E.extract('不发热，没有咳嗽，无头痛').symptoms.includes('cough'), '“没有咳嗽”误识别');
assert(!E.extract('不发热，没有咳嗽，无头痛').symptoms.includes('headache'), '“无头痛”误识别');
assert(E.extract('无汗').symptoms.includes('no_sweat') && !E.extract('无汗').symptoms.includes('sweat'), '无汗识别错误');
assert(E.extract('不恶寒').symptoms.includes('no_aversion_cold') && !E.extract('不恶寒').symptoms.includes('aversion_cold'), '不恶寒识别错误');
const conflict = E.analyze('', ['sweat', 'no_sweat']);
assert(conflict.blocked && conflict.conflicts.length === 1 && conflict.results.length === 0, '矛盾标签未拦截');
const rich = E.analyze('发热，有汗，恶风，头痛', []);
assert(rich.results[0].matchedAnchors.length > 0 && rich.questions.length > 0, '候选解释或关键追问缺失');
console.log(`Diagnosis engine passed: ${count} assertions; ${ranking.length} representative rankings, negation, conflicts, red flags and explanations.`);
