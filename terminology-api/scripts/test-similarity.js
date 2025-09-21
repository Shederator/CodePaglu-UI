const { scoreSimple } = require('../dist/services/similarity.service.js');

function test(a, b) {
  const s = scoreSimple(a, b);
  console.log(`${s.toFixed(4)}\t${a}  ~  ${b}`);
}

console.log('Similarity test results:');

test('Shiro-ruja headache', 'Headache Shiro-ruja');

test('Diabetes mellitus', 'diabetes');

test('Acute fever', 'fever');

test('liver disease', 'hepatic disorder');

test('paratyphoid fever', 'typhoid fever');
