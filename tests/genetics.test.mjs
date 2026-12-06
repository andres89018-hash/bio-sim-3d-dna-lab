import assert from 'node:assert/strict';
import test from 'node:test';
import {
  DEFAULT_CODING_SEQUENCE,
  applyPointMutation,
  buildDnaModel,
  complementBase,
  hydrogenBondCount,
  transcribeTemplateBase,
  translateMrna,
} from '../src/genetics.mjs';

test('DNA base pairing A-T (2 H-bonds) and C-G (3 H-bonds)', () => {
  assert.equal(complementBase('A'), 'T');
  assert.equal(complementBase('T'), 'A');
  assert.equal(complementBase('C'), 'G');
  assert.equal(complementBase('G'), 'C');
  assert.equal(hydrogenBondCount('A'), 2);
  assert.equal(hydrogenBondCount('T'), 2);
  assert.equal(hydrogenBondCount('C'), 3);
  assert.equal(hydrogenBondCount('G'), 3);
  assert.throws(() => complementBase('X'));
});

test('mRNA transcription replaces T with U from coding/template relationship', () => {
  assert.equal(transcribeTemplateBase('A'), 'U');
  assert.equal(transcribeTemplateBase('T'), 'A');
  assert.equal(transcribeTemplateBase('C'), 'G');
  assert.equal(transcribeTemplateBase('G'), 'C');

  const model = buildDnaModel('ATGGCTTAG');
  assert.equal(model.template, 'TACCGAATC');
  assert.equal(model.mrna, 'AUGGCUUAG');
  assert.equal(model.pairs.length, 9);
  assert.ok(!model.mrna.includes('T'));
});

test('translates default sequence starting with Met (Inicio) and ending with STOP', () => {
  const model = buildDnaModel(DEFAULT_CODING_SEQUENCE);
  const chain = translateMrna(model.mrna);
  assert.equal(chain[0].aa, 'Met (Inicio)');
  assert.equal(chain[chain.length - 1].aa, 'STOP');
});

test('point mutation classifies silent, missense, and nonsense mutations accurately', () => {
  // GCT (Ala) -> GCC (Ala) = silent
  const silent = applyPointMutation('ATGGCTTAG', 5, 'C');
  assert.equal(silent.impactType, 'silent');
  assert.equal(silent.originalAa, 'Ala');
  assert.equal(silent.mutatedAa, 'Ala');

  // TAC (Tyr) -> TAG (STOP) = nonsense
  const nonsense = applyPointMutation('ATGTACTAG', 5, 'G');
  assert.equal(nonsense.impactType, 'nonsense');
  assert.equal(nonsense.mutatedAa, 'STOP');

  // GCT (Ala) -> GTT (Val) = missense
  const missense = applyPointMutation('ATGGCTTAG', 4, 'T');
  assert.equal(missense.impactType, 'missense');
  assert.equal(missense.mutatedAa, 'Val');
});
