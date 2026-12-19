import type { Difficulty, OptionKey, Question } from "../../types/exam";
import { computeFingerprint } from "../../utils/dedup";
import type { RawSeedQuestion } from "./englishBank";

const LETTERS: OptionKey[] = ["A", "B", "C", "D"];

/**
 * Deterministic PRNG (Mulberry32) so question IDs and fingerprints remain
 * identical across app reloads and browsers.
 */
function makeRng(seed: number) {
  let state = seed >>> 0;
  return () => {
    state += 0x6d2b79f5;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function buildOptions(
  correct: string,
  distractors: string[],
  rng: () => number
): { options: Record<OptionKey, string>; answer: OptionKey } | null {
  const unique: string[] = [correct];
  for (const d of distractors) {
    if (unique.length >= 4) break;
    if (d !== correct && !unique.includes(d) && d.trim().length > 0) {
      unique.push(d);
    }
  }
  if (unique.length < 4) return null;

  // Deterministic Fisher-Yates shuffle
  const shuffled = [...unique];
  for (let i = shuffled.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
  }

  const options = {
    A: shuffled[0],
    B: shuffled[1],
    C: shuffled[2],
    D: shuffled[3],
  };
  const answerIdx = shuffled.indexOf(correct);
  return { options, answer: LETTERS[answerIdx] };
}

function fmt(n: number, decimals = 2): string {
  if (Number.isInteger(n)) return String(n);
  return Number(n.toFixed(decimals)).toString();
}

function gcd(a: number, b: number): number {
  let x = Math.abs(a);
  let y = Math.abs(b);
  while (y !== 0) {
    const tmp = y;
    y = x % y;
    x = tmp;
  }
  return x || 1;
}

function frac(num: number, den: number): string {
  if (den === 0) return "0";
  const sign = (num < 0) !== (den < 0) ? "-" : "";
  const g = gcd(num, den);
  const n = Math.abs(num) / g;
  const d = Math.abs(den) / g;
  return d === 1 ? `${sign}${n}` : `${sign}${n}/${d}`;
}

function pickDifficulty(idx: number): Difficulty {
  const mod = idx % 5;
  if (mod === 0 || mod === 1) return "easy";
  if (mod === 2 || mod === 3) return "medium";
  return "hard";
}

function generateMathQuestions(targetCount: number, existingFingerprints: Set<string>): Question[] {
  const rng = makeRng(202701);
  const results: Question[] = [];
  const used = new Set(existingFingerprints);

  const push = (
    idx: number,
    topic: string,
    subtopic: string,
    prompt: string,
    correct: string,
    distractors: string[],
    explanation: string
  ) => {
    if (results.length >= targetCount) return false;
    const fp = computeFingerprint(prompt);
    if (used.has(fp)) return false;
    const built = buildOptions(correct, distractors, rng);
    if (!built) return false;
    used.add(fp);
    results.push({
      id: `MTH-GEN-${String(results.length + 1).padStart(4, "0")}`,
      subject: "Mathematics",
      topic,
      subtopic,
      difficulty: pickDifficulty(idx),
      passage: null,
      prompt,
      options: built.options,
      answer: built.answer,
      explanation,
      fingerprint: fp,
    });
    return true;
  };

  let seq = 0;
  // 1. Linear equations: ax + b = c
  for (let a = 2; a <= 13 && results.length < targetCount; a++) {
    for (let x = 2; x <= 14 && results.length < targetCount; x++) {
      const b = 3 + ((a * 5 + x * 3) % 19);
      const c = a * x + b;
      seq++;
      push(
        seq,
        "Algebraic Equations & Polynomials",
        "Linear & Simultaneous Equations",
        `Solve for x in the linear equation ${a}x + ${b} = ${c}.`,
        String(x),
        [String(x + 1), String(x - 1), String(x + 2), String(Math.max(1, x - 2))],
        `Subtract ${b} from both sides: ${a}x = ${c - b}. Divide by ${a}: x = ${x}.`
      );
      if (results.length >= 160) break;
    }
    if (results.length >= 160) break;
  }

  // 2. Arithmetic Progression nth term
  for (let a = 2; a <= 16 && results.length < 300; a++) {
    for (let d = 2; d <= 10 && results.length < 300; d++) {
      const n = 5 + ((a + d) % 14);
      const ans = a + (n - 1) * d;
      seq++;
      push(
        seq,
        "Sequences, Matrices & Sets",
        "Arithmetic & Geometric Progressions",
        `Find the ${n}th term of the Arithmetic Progression with first term ${a} and common difference ${d}.`,
        String(ans),
        [String(ans + d), String(ans - d), String(a + n * d), String(ans + 2)],
        `Using T_n = a + (n - 1)d = ${a} + (${n} - 1)(${d}) = ${a} + ${(n - 1) * d} = ${ans}.`
      );
    }
  }

  // 3. Quadratic roots sum & product
  for (let a = 1; a <= 5 && results.length < 440; a++) {
    for (let b = 3; b <= 20 && results.length < 440; b++) {
      const c = 2 + ((a * 7 + b * 3) % 11);
      if ((b + c) % a === 0 && results.length % 3 === 0) continue;
      const ans = frac(b + c, a);
      seq++;
      push(
        seq,
        "Algebraic Equations & Polynomials",
        "Quadratic Equations & Roots",
        `If α and β are the roots of ${a === 1 ? "" : a}x² - ${b}x + ${c} = 0, evaluate α + β + αβ.`,
        ans,
        [frac(b - c, a), frac(c - b, a), frac(b + c + 1, a), frac(b + c, a + 1)],
        `Sum of roots α + β = ${frac(b, a)}, product αβ = ${frac(c, a)}. Therefore α + β + αβ = ${frac(b, a)} + ${frac(c, a)} = ${ans}.`
      );
    }
  }

  // 4. Number base conversion to base 10
  for (let val = 20; val <= 165 && results.length < 560; val++) {
    const base = val % 2 === 0 ? 2 : val % 3 === 0 ? 5 : 8;
    const repr = val.toString(base);
    seq++;
    push(
      seq,
      "Number Bases, Indices & Logarithms",
      "Number Bases & Conversions",
      `Convert ${repr} (base ${base}) to base 10.`,
      String(val),
      [String(val + 1), String(val - 1), String(val + 2), String(val - 2)],
      `Expanding ${repr} in powers of ${base} gives ${val} in base 10.`
    );
  }

  // 5. Derivatives at a point
  for (let a = 1; a <= 8 && results.length < 700; a++) {
    for (let b = 1; b <= 9 && results.length < 700; b++) {
      const x = 1 + ((a + b) % 5);
      const ans = 2 * a * x + b;
      seq++;
      push(
        seq,
        "Differential & Integral Calculus",
        "Maxima, Minima & Tangents",
        `Find the gradient of the curve y = ${a === 1 ? "" : a}x² + ${b}x + ${a + b} at x = ${x}.`,
        String(ans),
        [String(ans + a), String(ans - b), String(2 * a * x - b), String(ans + 2)],
        `dy/dx = ${2 * a}x + ${b}. Substituting x = ${x} gives ${2 * a}(${x}) + ${b} = ${ans}.`
      );
    }
  }

  // 6. 2x2 Matrix determinant
  for (let a = 2; a <= 11 && results.length < 830; a++) {
    for (let d = 2; d <= 11 && results.length < 830; d++) {
      const b = 1 + ((a * 3 + d) % 7);
      const c = 1 + ((a + d * 2) % 7);
      const ans = a * d - b * c;
      seq++;
      push(
        seq,
        "Sequences, Matrices & Sets",
        "Matrices & Determinants",
        `Calculate the determinant of the matrix [[${a}, ${b}], [${c}, ${d}]].`,
        String(ans),
        [String(a * d + b * c), String(ans + 2), String(ans - 2), String(b * c - a * d)],
        `det = (${a}×${d}) - (${b}×${c}) = ${a * d} - ${b * c} = ${ans}.`
      );
    }
  }

  // 7. Distance between two coordinates
  const triples: Array<[number, number, number]> = [
    [3, 4, 5],
    [5, 12, 13],
    [6, 8, 10],
    [8, 15, 17],
    [9, 12, 15],
    [7, 24, 25],
    [12, 16, 20],
    [15, 20, 25],
  ];
  for (let t = 0; t < triples.length && results.length < targetCount; t++) {
    const [dx, dy, h] = triples[t];
    for (let x1 = -5; x1 <= 15 && results.length < targetCount; x1++) {
      const y1 = -3 + ((x1 + t * 2) % 10);
      const x2 = x1 + dx;
      const y2 = y1 + dy;
      seq++;
      push(
        seq,
        "Geometry & Coordinate Geometry",
        "Gradient, Midpoint & Distance",
        `Find the distance between points P(${x1}, ${y1}) and Q(${x2}, ${y2}).`,
        String(h),
        [String(h + 1), String(h - 1), String(dx + dy), String(h + 2)],
        `d = √[(${x2} - (${x1}))² + (${y2} - (${y1}))²] = √(${dx * dx} + ${dy * dy}) = √${h * h} = ${h}.`
      );
    }
  }

  // 8. Top up with back-bearings & polygon angles & definite integrals if still below target
  for (let deg = 1; deg <= 179 && results.length < targetCount; deg++) {
    const back = deg + 180;
    const label = String(deg).padStart(3, "0");
    seq++;
    push(
      seq,
      "Trigonometry & Mensuration",
      "Bearings",
      `If the bearing of town Y from town X is ${label}°, find the bearing of X from Y.`,
      `${back}°`,
      [`${180 - deg}°`, `${back - 10}°`, `${Math.min(359, back + 10)}°`, `${360 - deg}°`],
      `For a bearing less than 180°, the reverse bearing is found by adding 180°: ${label}° + 180° = ${back}°.`
    );
  }

  return results;
}

function generatePhysicsQuestions(targetCount: number, existingFingerprints: Set<string>): Question[] {
  const rng = makeRng(202702);
  const results: Question[] = [];
  const used = new Set(existingFingerprints);

  const push = (
    idx: number,
    topic: string,
    subtopic: string,
    prompt: string,
    correct: string,
    distractors: string[],
    explanation: string
  ) => {
    if (results.length >= targetCount) return false;
    const fp = computeFingerprint(prompt);
    if (used.has(fp)) return false;
    const built = buildOptions(correct, distractors, rng);
    if (!built) return false;
    used.add(fp);
    results.push({
      id: `PHY-GEN-${String(results.length + 1).padStart(4, "0")}`,
      subject: "Physics",
      topic,
      subtopic,
      difficulty: pickDifficulty(idx),
      passage: null,
      prompt,
      options: built.options,
      answer: built.answer,
      explanation,
      fingerprint: fp,
    });
    return true;
  };

  let seq = 0;
  // 1. Equations of motion: v = u + at
  for (let u = 0; u <= 20 && results.length < 160; u += 2) {
    for (let a = 1; a <= 8 && results.length < 160; a++) {
      const t = 2 + ((u + a) % 9);
      const v = u + a * t;
      seq++;
      push(
        seq,
        "Measurements, Vectors & Kinematics",
        "Equations of Linear Motion",
        `An object starts with initial velocity ${u} m/s and accelerates uniformly at ${a} m/s² for ${t} s. Calculate its final velocity.`,
        `${v} m/s`,
        [`${v + a} m/s`, `${Math.max(1, v - a)} m/s`, `${u + a + t} m/s`, `${v + 5} m/s`],
        `Using v = u + at = ${u} + (${a} × ${t}) = ${v} m/s.`
      );
    }
  }

  // 2. Kinetic energy: KE = 1/2 m v^2
  for (let m = 2; m <= 24 && results.length < 320; m += 2) {
    for (let v = 2; v <= 16 && results.length < 320; v++) {
      const ke = 0.5 * m * v * v;
      seq++;
      push(
        seq,
        "Dynamics, Energy & Machines",
        "Work, Energy & Power",
        `Calculate the kinetic energy of a body of mass ${m} kg moving at a speed of ${v} m/s.`,
        `${fmt(ke)} J`,
        [`${fmt(ke * 2)} J`, `${fmt(m * v)} J`, `${fmt(ke + m * 2)} J`, `${fmt(Math.max(1, ke - v))} J`],
        `KE = ½mv² = ½ × ${m} × (${v}²) = ${fmt(ke)} J.`
      );
    }
  }

  // 3. Linear momentum: p = mv
  for (let m = 3; m <= 19 && results.length < 440; m++) {
    for (let v = 3; v <= 14 && results.length < 440; v++) {
      const p = m * v;
      seq++;
      push(
        seq,
        "Dynamics, Energy & Machines",
        "Newton's Laws & Momentum",
        `What is the linear momentum of a ${m} kg trolley traveling at ${v} m/s?`,
        `${p} kg·m/s`,
        [`${p + m} kg·m/s`, `${p - v} kg·m/s`, `${m + v} kg·m/s`, `${fmt(p / 2)} kg·m/s`],
        `Momentum p = mv = ${m} × ${v} = ${p} kg·m/s.`
      );
    }
  }

  // 4. Wave equation: v = f λ
  for (let f = 10; f <= 160 && results.length < 580; f += 10) {
    for (let lam = 2; lam <= 12 && results.length < 580; lam++) {
      const speed = f * lam;
      seq++;
      push(
        seq,
        "Waves, Sound & Optics",
        "Wave Equations & Interference",
        `A wave has a frequency of ${f} Hz and a wavelength of ${lam} m. Calculate its velocity.`,
        `${speed} m/s`,
        [`${fmt(f / lam)} m/s`, `${f + lam} m/s`, `${speed + f} m/s`, `${Math.max(1, speed - f)} m/s`],
        `Using v = fλ = ${f} × ${lam} = ${speed} m/s.`
      );
    }
  }

  // 5. Ohm's Law & Power: E = I^2 R t
  for (let i = 1; i <= 8 && results.length < 720; i++) {
    for (let r = 2; r <= 18 && results.length < 720; r += 2) {
      const t = 3 + ((i + r) % 7);
      const energy = i * i * r * t;
      seq++;
      push(
        seq,
        "Electricity & Magnetism",
        "Ohm's Law, Circuits & Cells",
        `A steady current of ${i} A flows through a ${r} Ω resistor for ${t} s. How much electrical heat energy is dissipated?`,
        `${energy} J`,
        [`${i * r * t} J`, `${energy + r * t} J`, `${fmt(energy / 2)} J`, `${energy + 10} J`],
        `Heat energy E = I²Rt = (${i}²) × ${r} × ${t} = ${energy} J.`
      );
    }
  }

  // 6. Transformer ratio: Vs = Vp * (Ns / Np)
  for (let vp = 10; vp <= 120 && results.length < 850; vp += 10) {
    for (let ratio = 2; ratio <= 12 && results.length < 850; ratio++) {
      const np = 100 + (vp % 3) * 50;
      const ns = np * ratio;
      const vs = vp * ratio;
      seq++;
      push(
        seq,
        "Electricity & Magnetism",
        "Electromagnetic Induction & Transformers",
        `An ideal transformer has ${np} primary turns and ${ns} secondary turns. If the input voltage is ${vp} V a.c., calculate the output voltage.`,
        `${vs} V`,
        [`${fmt(vp / ratio)} V`, `${vs + vp} V`, `${Math.max(1, vs - vp)} V`, `${ns} V`],
        `Vs / Vp = Ns / Np ⇒ Vs = ${vp} × (${ns} / ${np}) = ${vs} V.`
      );
    }
  }

  // 7. Specific Heat Capacity: Q = mcΔθ
  const materials = [
    { name: "water", c: 4200 },
    { name: "aluminium", c: 900 },
    { name: "copper", c: 400 },
    { name: "iron", c: 460 },
  ];
  for (const mat of materials) {
    for (let m = 1; m <= 6 && results.length < targetCount; m++) {
      for (let dT = 5; dT <= 45 && results.length < targetCount; dT += 5) {
        const q = m * mat.c * dT;
        seq++;
        push(
          seq,
          "Thermal Physics & Gas Laws",
          "Specific Heat & Latent Heat",
          `How much heat energy is required to raise the temperature of ${m} kg of ${mat.name} (c = ${mat.c} J/kg·K) by ${dT} K?`,
          `${q.toLocaleString()} J`,
          [
            `${(q + mat.c).toLocaleString()} J`,
            `${Math.round(q / 2).toLocaleString()} J`,
            `${(q * 2).toLocaleString()} J`,
            `${(m * mat.c * (dT + 5)).toLocaleString()} J`,
          ],
          `Q = mcΔθ = ${m} × ${mat.c} × ${dT} = ${q.toLocaleString()} J.`
        );
      }
    }
  }

  // 8. Kelvin conversion top-up if needed
  for (let c = -40; c <= 200 && results.length < targetCount; c++) {
    const k = c + 273;
    seq++;
    push(
      seq,
      "Thermal Physics & Gas Laws",
      "Thermometry & Thermal Expansion",
      `Convert a temperature of ${c}°C to the Kelvin scale.`,
      `${k} K`,
      [`${k + 10} K`, `${k - 10} K`, `${Math.abs(273 - c)} K`, `${k + 1} K`],
      `T(K) = θ(°C) + 273 = ${c} + 273 = ${k} K.`
    );
  }

  return results;
}

function generateChemistryQuestions(targetCount: number, existingFingerprints: Set<string>): Question[] {
  const rng = makeRng(202703);
  const results: Question[] = [];
  const used = new Set(existingFingerprints);

  const push = (
    idx: number,
    topic: string,
    subtopic: string,
    prompt: string,
    correct: string,
    distractors: string[],
    explanation: string
  ) => {
    if (results.length >= targetCount) return false;
    const fp = computeFingerprint(prompt);
    if (used.has(fp)) return false;
    const built = buildOptions(correct, distractors, rng);
    if (!built) return false;
    used.add(fp);
    results.push({
      id: `CHM-GEN-${String(results.length + 1).padStart(4, "0")}`,
      subject: "Chemistry",
      topic,
      subtopic,
      difficulty: pickDifficulty(idx),
      passage: null,
      prompt,
      options: built.options,
      answer: built.answer,
      explanation,
      fingerprint: fp,
    });
    return true;
  };

  let seq = 0;
  // 1. Moles from volume at STP (22.4 dm^3/mol)
  const gases = [
    { name: "O₂", m: 32 },
    { name: "CO₂", m: 44 },
    { name: "N₂", m: 28 },
    { name: "CH₄", m: 16 },
    { name: "NH₃", m: 17 },
    { name: "H₂", m: 2 },
    { name: "SO₂", m: 64 },
  ];
  for (const gas of gases) {
    for (let k = 1; k <= 24 && results.length < 168; k++) {
      const moles = k * 0.25;
      const vol = moles * 22.4;
      seq++;
      push(
        seq,
        "Stoichiometry, Gas Laws & Matter",
        "Mole Concept & Empirical Formula",
        `How many moles are present in ${fmt(vol, 2)} dm³ of ${gas.name} gas at STP? (Molar volume = 22.4 dm³/mol)`,
        `${fmt(moles, 2)} mol`,
        [
          `${fmt(moles + 0.25, 2)} mol`,
          `${fmt(moles + 0.5, 2)} mol`,
          `${fmt(moles * 2, 2)} mol`,
          `${fmt(Math.max(0.1, moles - 0.25), 2)} mol`,
        ],
        `Moles n = V / 22.4 = ${fmt(vol, 2)} / 22.4 = ${fmt(moles, 2)} mol.`
      );
    }
  }

  // 2. Mass from moles (m = n * M)
  const compounds = [
    { name: "NaOH", m: 40 },
    { name: "H₂SO₄", m: 98 },
    { name: "CaCO₃", m: 100 },
    { name: "NaCl", m: 58.5 },
    { name: "HCl", m: 36.5 },
    { name: "KOH", m: 56 },
    { name: "NH₃", m: 17 },
    { name: "CO₂", m: 44 },
  ];
  for (const comp of compounds) {
    for (let k = 1; k <= 22 && results.length < 340; k++) {
      const moles = k * 0.5;
      const mass = moles * comp.m;
      seq++;
      push(
        seq,
        "Stoichiometry, Gas Laws & Matter",
        "Mole Concept & Empirical Formula",
        `Calculate the mass of ${fmt(moles, 1)} moles of ${comp.name} (molar mass = ${comp.m} g/mol).`,
        `${fmt(mass, 1)} g`,
        [
          `${fmt(mass + comp.m, 1)} g`,
          `${fmt(Math.max(1, mass - comp.m / 2), 1)} g`,
          `${fmt(mass * 2, 1)} g`,
          `${fmt(comp.m / moles, 1)} g`,
        ],
        `Mass = n × M = ${fmt(moles, 1)} × ${comp.m} = ${fmt(mass, 1)} g.`
      );
    }
  }

  // 3. Dilution formula C1V1 = C2V2
  for (let c1 = 1; c1 <= 10 && results.length < 520; c1++) {
    for (let v1 = 10; v1 <= 100 && results.length < 520; v1 += 10) {
      const mult = 2 + ((c1 + v1 / 10) % 4);
      const v2 = v1 * mult;
      const c2 = c1 / mult;
      seq++;
      push(
        seq,
        "Acids, Bases, Salts & Volumetric Analysis",
        "Titration Calculations",
        `If ${v1} cm³ of a ${c1} M solution is diluted with distilled water to a final volume of ${v2} cm³, what is the new molarity?`,
        `${fmt(c2, 2)} M`,
        [
          `${fmt(c1 * mult, 2)} M`,
          `${fmt(c2 * 2, 2)} M`,
          `${fmt(c2 + 0.5, 2)} M`,
          `${fmt(Math.max(0.05, c2 / 2), 2)} M`,
        ],
        `Using C₁V₁ = C₂V₂ ⇒ C₂ = (${c1} × ${v1}) / ${v2} = ${fmt(c2, 2)} M.`
      );
    }
  }

  // 4. Titration neutralization (1:1 strong acid & base)
  for (let ca = 1; ca <= 10 && results.length < 680; ca++) {
    for (let va = 10; va <= 45 && results.length < 680; va += 5) {
      const factor = 2;
      const vb = va * factor;
      const molarA = ca * 0.1;
      const molarB = molarA / factor;
      seq++;
      push(
        seq,
        "Acids, Bases, Salts & Volumetric Analysis",
        "Titration Calculations",
        `In a titration, ${va} cm³ of ${fmt(molarA, 2)} M HCl completely neutralizes ${vb} cm³ of NaOH. Calculate the concentration of NaOH.`,
        `${fmt(molarB, 2)} M`,
        [
          `${fmt(molarA, 2)} M`,
          `${fmt(molarA * factor, 2)} M`,
          `${fmt(molarB + 0.1, 2)} M`,
          `${fmt(molarB + 0.2, 2)} M`,
        ],
        `Since HCl:NaOH reacts 1:1, C_b = (C_a × V_a) / V_b = (${fmt(molarA, 2)} × ${va}) / ${vb} = ${fmt(molarB, 2)} M.`
      );
    }
  }

  // 5. Charles' Law V2 = V1 * (T2 / T1)
  for (let v1 = 100; v1 <= 450 && results.length < 830; v1 += 25) {
    for (let k = 2; k <= 5 && results.length < 830; k++) {
      const t1 = 200 + ((v1 / 25) % 4) * 20;
      const t2 = t1 * k;
      const v2 = v1 * k;
      seq++;
      push(
        seq,
        "Stoichiometry, Gas Laws & Matter",
        "Boyle's, Charles' & Ideal Gas Laws",
        `A fixed mass of gas occupies ${v1} cm³ at ${t1} K. What volume will it occupy at ${t2} K if pressure stays constant?`,
        `${v2} cm³`,
        [`${fmt(v1 / k)} cm³`, `${v2 + v1} cm³`, `${v2 - 25} cm³`, `${v1 + t2 - t1} cm³`],
        `By Charles' Law, V₁/T₁ = V₂/T₂ ⇒ V₂ = ${v1} × (${t2}/${t1}) = ${v2} cm³.`
      );
    }
  }

  // 6. Alkanes molecular mass calculation (C_n H_{2n+2})
  for (let n = 1; n <= 30 && results.length < 860; n++) {
    const h = 2 * n + 2;
    const mm = 12 * n + h;
    seq++;
    push(
      seq,
      "Inorganic & Organic Chemistry",
      "Alkanes, Alkenes & Alkynes",
      `Calculate the relative molecular mass of the straight-chain alkane with molecular formula C${n}H${h} (C = 12, H = 1).`,
      `${mm}`,
      [`${mm + 2}`, `${mm - 2}`, `${mm + 12}`, `${mm - 1}`],
      `M = (${n} × 12) + (${h} × 1) = ${12 * n} + ${h} = ${mm}.`
    );
  }

  // 7. Boyle's Law P2 = P1 * V1 / V2
  for (let p1 = 1; p1 <= 10 && results.length < targetCount; p1++) {
    for (let v1 = 200; v1 <= 800 && results.length < targetCount; v1 += 50) {
      const v2 = v1 / 2;
      const p2 = p1 * 2;
      seq++;
      push(
        seq,
        "Stoichiometry, Gas Laws & Matter",
        "Boyle's, Charles' & Ideal Gas Laws",
        `At constant temperature, ${v1} cm³ of gas at ${p1} atm pressure is compressed to ${v2} cm³. Calculate the new pressure.`,
        `${p2} atm`,
        [`${fmt(p1 / 2)} atm`, `${p2 + 1} atm`, `${p2 + p1} atm`, `${Math.max(1, p2 - 1)} atm`],
        `By Boyle's Law, P₁V₁ = P₂V₂ ⇒ P₂ = (${p1} × ${v1}) / ${v2} = ${p2} atm.`
      );
    }
  }

  // 8. Faraday's First Law: Q = I × t (coulombs)
  for (let i = 1; i <= 15 && results.length < targetCount; i++) {
    for (let t = 20; t <= 300 && results.length < targetCount; t += 20) {
      const q = i * t;
      seq++;
      push(
        seq,
        "Electrochemistry & Redox",
        "Faraday's Laws of Electrolysis",
        `Calculate the quantity of electricity passed when a steady current of ${i} A flows through an electrolytic cell for ${t} s.`,
        `${q.toLocaleString()} C`,
        [
          `${(q + t).toLocaleString()} C`,
          `${Math.max(1, q - i).toLocaleString()} C`,
          `${(q * 2).toLocaleString()} C`,
          `${(i + t).toLocaleString()} C`,
        ],
        `Quantity of charge Q = I × t = ${i} × ${t} = ${q.toLocaleString()} C.`
      );
    }
  }

  // 9. Faraday electrolysis moles of metal deposited (Q = n * z * F)
  const ions = [
    { symbol: "Ag⁺", metal: "silver", z: 1 },
    { symbol: "Cu²⁺", metal: "copper", z: 2 },
    { symbol: "Al³⁺", metal: "aluminium", z: 3 },
    { symbol: "Mg²⁺", metal: "magnesium", z: 2 },
  ];
  for (const ion of ions) {
    for (let faradays = 1; faradays <= 18 && results.length < targetCount; faradays++) {
      const moles = faradays / ion.z;
      seq++;
      push(
        seq,
        "Electrochemistry & Redox",
        "Faraday's Laws of Electrolysis",
        `How many moles of ${ion.metal} are deposited at the cathode when ${faradays} Faraday(s) of electricity pass through molten ${ion.symbol} salt?`,
        `${fmt(moles, 2)} mol`,
        [
          `${fmt(moles + 1, 2)} mol`,
          `${fmt(faradays * ion.z, 2)} mol`,
          `${fmt(moles + 0.5, 2)} mol`,
          `${fmt(Math.max(0.25, moles / 2), 2)} mol`,
        ],
        `Moles deposited n = Faradays / charge = ${faradays} / ${ion.z} = ${fmt(moles, 2)} mol.`
      );
    }
  }

  // 10. Strong acid/base pH + pOH = 14 top-up
  for (let pH = 1; pH <= 13 && results.length < targetCount; pH++) {
    const pOH = 14 - pH;
    seq++;
    push(
      seq,
      "Acids, Bases, Salts & Volumetric Analysis",
      "pH, pOH & Indicators",
      `If an aqueous solution at 25°C has a pH of ${pH}, what is its pOH?`,
      `${pOH}`,
      [`${Math.min(14, pOH + 1)}`, `${Math.max(0, pOH - 1)}`, `${pH}`, `${Math.min(14, pOH + 2)}`],
      `At 25°C, pH + pOH = 14 ⇒ pOH = 14 - ${pH} = ${pOH}.`
    );
  }

  return results;
}

/**
 * Generates mathematically verified, non-repeating JAMB calculation banks so
 * Mathematics, Physics, and Chemistry each reach exactly 1,000 unique questions
 * (combined with their 40 core syllabus questions).
 */
export function buildParametricThousandBanks(coreQuestions: RawSeedQuestion[]): Question[] {
  const mathExisting = new Set(
    coreQuestions.filter((q) => q.subject === "Mathematics").map((q) => computeFingerprint(q.prompt))
  );
  const phyExisting = new Set(
    coreQuestions.filter((q) => q.subject === "Physics").map((q) => computeFingerprint(q.prompt))
  );
  const chmExisting = new Set(
    coreQuestions.filter((q) => q.subject === "Chemistry").map((q) => computeFingerprint(q.prompt))
  );

  const mathNeed = Math.max(0, 1000 - mathExisting.size);
  const phyNeed = Math.max(0, 1000 - phyExisting.size);
  const chmNeed = Math.max(0, 1000 - chmExisting.size);

  return [
    ...generateMathQuestions(mathNeed, mathExisting),
    ...generatePhysicsQuestions(phyNeed, phyExisting),
    ...generateChemistryQuestions(chmNeed, chmExisting),
  ];
}
