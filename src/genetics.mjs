/** Pure DNA base-pairing, mRNA transcription, translation & point-mutation logic. */

export const DEFAULT_CODING_SEQUENCE = 'ATGGCTAGCTACGAACAGTAG'; // 21 nt = 7 codons (Met..STOP)

export const DNA_COMPLEMENT = Object.freeze({
  A: 'T',
  T: 'A',
  C: 'G',
  G: 'C',
});

/** Template strand (3'->5') to mRNA (5'->3'): A->U, T->A, C->G, G->C. */
export const TEMPLATE_TO_MRNA = Object.freeze({
  A: 'U',
  T: 'A',
  C: 'G',
  G: 'C',
});

export const BASE_COLORS = Object.freeze({
  A: 0x22d3ee, // Adenina (cyan)
  T: 0xf59e0b, // Timina (amber)
  C: 0x818cf8, // Citosina (indigo)
  G: 0x34d399, // Guanina (emerald)
  U: 0xf43f5e, // Uracilo (rose)
  MUTATION: 0xef4444, // Mutación (red)
});

const CODON_TABLE = Object.freeze({
  UUU: 'Phe', UUC: 'Phe', UUA: 'Leu', UUG: 'Leu',
  CUU: 'Leu', CUC: 'Leu', CUA: 'Leu', CUG: 'Leu',
  AUU: 'Ile', AUC: 'Ile', AUA: 'Ile', AUG: 'Met (Inicio)',
  GUU: 'Val', GUC: 'Val', GUA: 'Val', GUG: 'Val',
  UCU: 'Ser', UCC: 'Ser', UCA: 'Ser', UCG: 'Ser',
  CCU: 'Pro', CCC: 'Pro', CCA: 'Pro', CCG: 'Pro',
  ACU: 'Thr', ACC: 'Thr', ACA: 'Thr', ACG: 'Thr',
  GCU: 'Ala', GCC: 'Ala', GCA: 'Ala', GCG: 'Ala',
  UAU: 'Tyr', UAC: 'Tyr', UAA: 'STOP', UAG: 'STOP',
  CAU: 'His', CAC: 'His', CAA: 'Gln', CAG: 'Gln',
  AAU: 'Asn', AAC: 'Asn', AAA: 'Lys', AAG: 'Lys',
  GAU: 'Asp', GAC: 'Asp', GAA: 'Glu', GAG: 'Glu',
  UGU: 'Cys', UGC: 'Cys', UGA: 'STOP', UGG: 'Trp',
  CGU: 'Arg', CGC: 'Arg', CGA: 'Arg', CGG: 'Arg',
  AGU: 'Ser', AGC: 'Ser', AGA: 'Arg', AGG: 'Arg',
  GGU: 'Gly', GGC: 'Gly', GGA: 'Gly', GGG: 'Gly',
});

export function normalizeDnaSequence(seq) {
  const clean = String(seq ?? '').toUpperCase().replace(/\s+/g, '');
  if (!clean || /[^ATCG]/.test(clean)) {
    throw new Error(`Secuencia de ADN inválida: "${seq}". Solo se permiten A, T, C, G.`);
  }
  return clean;
}

export function complementBase(base) {
  const b = String(base ?? '').toUpperCase();
  const comp = DNA_COMPLEMENT[b];
  if (!comp) throw new Error(`Base de ADN inválida: "${base}"`);
  return comp;
}

export function transcribeTemplateBase(templateBase) {
  const b = String(templateBase ?? '').toUpperCase();
  const rna = TEMPLATE_TO_MRNA[b];
  if (!rna) throw new Error(`Base molde inválida: "${templateBase}"`);
  return rna;
}

export function hydrogenBondCount(base) {
  const b = String(base ?? '').toUpperCase();
  if (b === 'A' || b === 'T') return 2;
  if (b === 'C' || b === 'G') return 3;
  throw new Error(`Base inválida: "${base}"`);
}

/** Builds paired DNA strands + corresponding mRNA sequence from 5'->3' coding strand. */
export function buildDnaModel(codingSeq = DEFAULT_CODING_SEQUENCE) {
  const coding = normalizeDnaSequence(codingSeq);
  const pairs = [];
  let template = '';
  let mrna = '';
  for (let i = 0; i < coding.length; i++) {
    const c = coding[i];
    const t = complementBase(c);
    const r = transcribeTemplateBase(t);
    template += t;
    mrna += r;
    pairs.push({
      index: i,
      coding: c,
      template: t,
      mrna: r,
      hydrogenBonds: hydrogenBondCount(c),
    });
  }
  return { coding, template, mrna, pairs };
}

export function translateCodon(codon) {
  const c = String(codon ?? '').toUpperCase();
  return CODON_TABLE[c] ?? '???';
}

export function translateMrna(mrnaSeq) {
  const clean = String(mrnaSeq ?? '').toUpperCase().replace(/\s+/g, '');
  const aminoAcids = [];
  for (let i = 0; i + 3 <= clean.length; i += 3) {
    const codon = clean.slice(i, i + 3);
    aminoAcids.push({ codon, aa: translateCodon(codon) });
  }
  return aminoAcids;
}

/** Introduces a point mutation on the coding strand and explains its biological impact in Spanish. */
export function applyPointMutation(codingSeq, index, forcedBase) {
  const clean = normalizeDnaSequence(codingSeq);
  if (!Number.isInteger(index) || index < 0 || index >= clean.length) {
    throw new RangeError(`Índice de mutación fuera de rango: ${index}`);
  }
  const originalBase = clean[index];
  const alternatives = ['A', 'T', 'C', 'G'].filter((b) => b !== originalBase);
  const newBase = forcedBase ? normalizeDnaSequence(forcedBase)[0] : alternatives[index % alternatives.length];
  if (newBase === originalBase) {
    throw new Error('La nueva base debe ser distinta a la base original.');
  }

  const mutatedSequence = clean.slice(0, index) + newBase + clean.slice(index + 1);
  const before = buildDnaModel(clean);
  const after = buildDnaModel(mutatedSequence);

  const codonStart = Math.floor(index / 3) * 3;
  const originalCodon = before.mrna.slice(codonStart, codonStart + 3);
  const mutatedCodon = after.mrna.slice(codonStart, codonStart + 3);
  const originalAa = originalCodon.length === 3 ? translateCodon(originalCodon) : 'N/A';
  const mutatedAa = mutatedCodon.length === 3 ? translateCodon(mutatedCodon) : 'N/A';

  let impactType = 'missense';
  let explanationEs = '';
  if (originalAa === mutatedAa) {
    impactType = 'silent';
    explanationEs = `Mutación silenciosa en posición ${index + 1} (${originalBase}→${newBase}): el codón cambia de ${originalCodon} a ${mutatedCodon}, pero ambos codifican ${mutatedAa}. La proteína final no cambia.`;
  } else if (mutatedAa === 'STOP') {
    impactType = 'nonsense';
    explanationEs = `Mutación sin sentido (STOP prematuro) en posición ${index + 1} (${originalBase}→${newBase}): el codón ${originalCodon} (${originalAa}) pasa a ${mutatedCodon} (STOP), cortando la proteína antes de tiempo.`;
  } else {
    impactType = 'missense';
    explanationEs = `Mutación de cambio de sentido en posición ${index + 1} (${originalBase}→${newBase}): el codón cambia de ${originalCodon} (${originalAa}) a ${mutatedCodon} (${mutatedAa}), alterando un aminoácido de la proteína.`;
  }

  return {
    index,
    originalBase,
    newBase,
    mutatedSequence,
    originalCodon,
    mutatedCodon,
    originalAa,
    mutatedAa,
    impactType,
    explanationEs,
  };
}
