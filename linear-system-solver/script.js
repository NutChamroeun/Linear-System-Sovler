/* ============================================================
   ដោះស្រាយប្រព័ន្ធសមីការលីនេអ៊ែរ — Application Logic
   Group 5 · Group Project 1
   ============================================================ */

"use strict";

const TOL = 1e-9;
const SUBSCRIPT = {'0':'\u2080','1':'\u2081','2':'\u2082','3':'\u2083','4':'\u2084',
                    '5':'\u2085','6':'\u2086','7':'\u2087','8':'\u2088','9':'\u2089'};

const fmt = (v) => {
  if (Math.abs(v) < TOL) return '0';
  if (Math.abs(v - Math.round(v)) < TOL) return String(Math.round(v));
  return v.toFixed(2);
};
const sub = (n) => String(n).split('').map(d => SUBSCRIPT[d] || d).join('');

/* =========================================================
   Matrix — small helper class for the linear-algebra bits
   ========================================================= */
class Matrix {
  static clone(M){ return M.map(r => r.slice()); }

  static transpose(M){
    const rows = M.length, cols = M[0].length, T = [];
    for (let j = 0; j < cols; j++){
      T.push([]);
      for (let i = 0; i < rows; i++) T[j].push(M[i][j]);
    }
    return T;
  }

  static multiply(A, B){
    const rows = A.length, inner = A[0].length, cols = B[0].length, R = [];
    for (let i = 0; i < rows; i++){
      R.push([]);
      for (let j = 0; j < cols; j++){
        let s = 0;
        for (let k = 0; k < inner; k++) s += A[i][k] * B[k][j];
        R[i].push(s);
      }
    }
    return R;
  }

  static applyVector(A, v){
    return A.map(row => row.reduce((s, val, j) => s + val * v[j], 0));
  }

  static subtractVectors(a, b){ return a.map((v, i) => v - b[i]); }

  static invert(square){
    const n = square.length;
    const augmented = square.map((row, i) => row.concat(row.map((_, j) => j === i ? 1 : 0)));
    const { pivotCols, reduced } = ReductionEngine.silent(augmented);
    if (pivotCols.length < n) return null;
    return reduced.map(row => row.slice(n));
  }
}

/* =========================================================
   ReductionEngine — row-reduces a matrix to RREF.
   .trace() keeps a full log of every elementary operation,
   .silent() just returns the final answer (used internally
   for matrix inversion where we don't need a narration).
   ========================================================= */
class ReductionEngine {
  static silent(matrixIn){
    const M = Matrix.clone(matrixIn);
    const rows = M.length, cols = M[0].length;
    const pivotCols = [];
    let lead = 0;
    for (let r = 0; r < rows && lead < cols; r++){
      let i = r;
      while (i < rows && Math.abs(M[i][lead]) < TOL) i++;
      if (i === rows){ lead++; r--; continue; }
      if (i !== r) [M[i], M[r]] = [M[r], M[i]];
      const pivotVal = M[r][lead];
      if (Math.abs(pivotVal - 1) > TOL) M[r] = M[r].map(x => x / pivotVal);
      for (let other = 0; other < rows; other++){
        if (other === r) continue;
        const factor = M[other][lead];
        if (Math.abs(factor) > TOL) M[other] = M[other].map((val, c) => val - factor * M[r][c]);
      }
      pivotCols.push(lead);
      lead++;
    }
    return { reduced: M, pivotCols };
  }

  static trace(matrixIn){
    const M = Matrix.clone(matrixIn);
    const rows = M.length, cols = M[0].length;
    const pivotCols = [];
    const log = [];
    let lead = 0;

    log.push(StepEntry.init(M));

    for (let r = 0; r < rows && lead < cols; r++){
      let i = r;
      while (i < rows && Math.abs(M[i][lead]) < TOL) i++;
      if (i === rows){ lead++; r--; continue; }

      if (i !== r){
        [M[i], M[r]] = [M[r], M[i]];
        log.push(StepEntry.swap(M, r, i, cols));
      }

      const pivotVal = M[r][lead];
      if (Math.abs(pivotVal - 1) > TOL){
        M[r] = M[r].map(x => x / pivotVal);
        log.push(StepEntry.scale(M, r, pivotVal, lead, cols));
      }

      for (let other = 0; other < rows; other++){
        if (other === r) continue;
        const factor = M[other][lead];
        if (Math.abs(factor) > TOL){
          const before = M[other].slice();
          M[other] = M[other].map((val, c) => val - factor * M[r][c]);
          log.push(StepEntry.combine(M, other, r, factor, before, lead, cols));
        }
      }

      pivotCols.push(lead);
      lead++;
    }

    return { reduced: M, pivotCols, log };
  }
}

/* =========================================================
   StepEntry — builds one narrated snapshot for the log
   ========================================================= */
const StepEntry = {
  init(M){
    return { op: 'ម៉ាទ្រីស Augmented [A|b] ដំបូង', mat: Matrix.clone(M), changed: new Set(), pivot: null, isInit: true };
  },
  swap(M, r, i, cols){
    const changed = new Set();
    for (let c = 0; c < cols; c++){ changed.add(r+','+c); changed.add(i+','+c); }
    return { op: `R${r+1} ↔ R${i+1}`, mat: Matrix.clone(M), changed, pivot: null };
  },
  scale(M, r, pivotVal, lead, cols){
    const changed = new Set();
    for (let c = 0; c < cols; c++) changed.add(r+','+c);
    return { op: `R${r+1} ← (1/${fmt(pivotVal)}) · R${r+1}`, mat: Matrix.clone(M), changed, pivot: r+','+lead };
  },
  combine(M, targetRow, sourceRow, factor, beforeRow, lead, cols){
    const changed = new Set();
    for (let c = 0; c < cols; c++){
      if (Math.abs(M[targetRow][c] - beforeRow[c]) > TOL) changed.add(targetRow+','+c);
    }
    const sign = factor > 0 ? '−' : '+';
    const magnitude = Math.abs(parseFloat(fmt(factor)));
    const coefStr = magnitude === 1 ? '' : magnitude + ' · ';
    return { op: `R${targetRow+1} ← R${targetRow+1} ${sign} ${coefStr}R${sourceRow+1}`, mat: Matrix.clone(M), changed, pivot: sourceRow+','+lead };
  }
};

/* =========================================================
   Renderers — turn data into HTML strings
   ========================================================= */
const Render = {
  augmentedTable(M, sepCol, changedCells, pivotCell){
    const rows = M.length, cols = M[0].length;
    let out = '<div class="aug-scroll"><table class="aug">';
    for (let i = 0; i < rows; i++){
      out += '<tr>';
      for (let j = 0; j < cols; j++){
        const key = i + ',' + j;
        let cls = '';
        if (j === sepCol) cls = 'sep';
        else if (pivotCell === key) cls = 'pivot';
        else if (changedCells && changedCells.has(key)) cls = 'changed';
        out += `<td class="${cls}">${fmt(M[i][j])}</td>`;
      }
      out += '</tr>';
    }
    out += '</table></div>';
    return out;
  },

  stepTrail(log, sepCol){
    let out = '<div class="steps-section"><h3>ជំហានដោះស្រាយ (Row Reduction Trail)</h3>';
    log.forEach((step, idx) => {
      const classes = ['step-note'];
      if (step.isInit) classes.push('is-init');
      if (step.pivot) classes.push('on-pivot');
      out += `<div class="${classes.join(' ')}">`;
      out += '<div class="step-op">';
      if (!step.isInit) out += `<span class="step-idx">${idx}</span>`;
      out += step.op;
      out += '</div>';
      out += '<div class="step-label">ម៉ាទ្រីស</div>';
      out += Render.augmentedTable(step.mat, sepCol, step.changed, step.pivot);
      out += '</div>';
    });
    out += '</div>';
    return out;
  }
};

/* =========================================================
   Presets
   ========================================================= */
const PRESETS = {
  '1': { A: [[1,2,1],[2,1,1],[1,3,2]],                       b: [10,11,14] },
  '2': { A: [[1,2,1,4,0],[2,1,1,0.5,0],[1,3,2,0.5,3]],       b: [10,11,14] },
  '3': { A: [[1,2,1],[2,1,1],[1,3,2],[25,30,20]],            b: [10,11,14,200] }
};

/* =========================================================
   MatrixInputBuilder — draws the graph-paper input grid
   ========================================================= */
const MatrixInputBuilder = {
  build(m, n, A, b){
    const area = document.getElementById('matrixArea');
    area.innerHTML = '';

    const aBlock = document.createElement('div');
    aBlock.innerHTML = `<div class="mat-label">ម៉ាទ្រីស A (${m}×${n})</div>`;
    const aGrid = document.createElement('div');
    aGrid.className = 'grid-mat';
    aGrid.style.gridTemplateColumns = `repeat(${n}, 44px)`;
    aGrid.style.gridTemplateRows = `repeat(${m}, 40px)`;
    for (let i = 0; i < m; i++){
      for (let j = 0; j < n; j++){
        const input = document.createElement('input');
        input.type = 'text';
        input.id = `A_${i}_${j}`;
        input.value = (A && A[i] && A[i][j] !== undefined) ? A[i][j] : 0;
        aGrid.appendChild(input);
      }
    }
    aBlock.appendChild(aGrid);

    const sep = document.createElement('div');
    sep.className = 'eq-sep';
    sep.textContent = 'x  =';

    const bBlock = document.createElement('div');
    bBlock.innerHTML = `<div class="mat-label">វ៉ិចទ័រ b (${m}×1)</div>`;
    const bGrid = document.createElement('div');
    bGrid.className = 'grid-mat';
    bGrid.style.gridTemplateColumns = `44px`;
    bGrid.style.gridTemplateRows = `repeat(${m}, 40px)`;
    for (let i = 0; i < m; i++){
      const input = document.createElement('input');
      input.type = 'text';
      input.id = `b_${i}`;
      input.value = (b && b[i] !== undefined) ? b[i] : 0;
      bGrid.appendChild(input);
    }
    bBlock.appendChild(bGrid);

    area.appendChild(aBlock);
    area.appendChild(sep);
    area.appendChild(bBlock);

    document.getElementById('resultCard').style.display = 'none';
  },

  read(){
    const m = parseInt(document.getElementById('rows').value, 10);
    const n = parseInt(document.getElementById('cols').value, 10);
    const A = [], b = [];
    for (let i = 0; i < m; i++){
      const row = [];
      for (let j = 0; j < n; j++){
        row.push(parseFloat(document.getElementById(`A_${i}_${j}`).value) || 0);
      }
      A.push(row);
      b.push(parseFloat(document.getElementById(`b_${i}`).value) || 0);
    }
    return { A, b, m, n };
  }
};

/* =========================================================
   ResultRenderer — the three outcome branches
   ========================================================= */
const ResultRenderer = {
  build({ A, b, m, n }){
    const augmented = A.map((row, i) => row.concat([b[i]]));
    const { reduced, pivotCols, log } = ReductionEngine.trace(augmented);
    const inconsistent = pivotCols.includes(n);

    if (inconsistent) return this.leastSquares(A, b, m, log, n);

    const rank = pivotCols.length;
    if (rank === n) return this.uniqueSolution(reduced, pivotCols, n) + Render.stepTrail(log, n);
    return this.infiniteSolutions(reduced, pivotCols, n, rank) + Render.stepTrail(log, n);
  },

  uniqueSolution(reduced, pivotCols, n){
    let html = '<span class="stamp stamp-unique">ចម្លើយតែមួយ (Unique Solution)</span>';
    const x = new Array(n).fill(0);
    pivotCols.forEach((col, rowIdx) => { x[col] = reduced[rowIdx][n]; });
    html += '<div class="result-cards">';
    x.forEach((v, i) => {
      html += `<div class="val-card"><div class="k">x${sub(i+1)}</div><div class="v">${fmt(v)}</div></div>`;
    });
    html += '</div>';
    return html;
  },

  infiniteSolutions(reduced, pivotCols, n, rank){
    let html = '<span class="stamp stamp-infinite">ចម្លើយច្រើនមិនកំណត់ (Infinite Solutions)</span>';
    const freeCols = [];
    for (let j = 0; j < n; j++) if (!pivotCols.includes(j)) freeCols.push(j);

    html += `<div class="note">Rank = ${rank} &lt; ${n} → ${n - rank} ដឺក្រេនៃសេរីភាព។ `
          + `អថេរសេរី: ${freeCols.map(c => 'x' + sub(c+1)).join(', ')}</div>`;

    html += '<div style="margin-top:10px;">';
    pivotCols.forEach((col, rowIdx) => {
      let line = `<span class="param-var">x${sub(col+1)}</span> = ${fmt(reduced[rowIdx][n])}`;
      freeCols.forEach(fc => {
        const coef = reduced[rowIdx][fc];
        if (Math.abs(coef) > TOL){
          const magnitude = (Math.abs(Math.abs(coef) - 1) < TOL) ? '' : fmt(Math.abs(coef));
          line += (coef > 0 ? ' − ' : ' + ') + magnitude + ' x' + sub(fc+1);
        }
      });
      html += `<div class="param-line">${line}</div>`;
    });
    freeCols.forEach(fc => {
      html += `<div class="param-line"><span class="param-var">x${sub(fc+1)}</span> = សេរី (free)</div>`;
    });
    html += '</div>';
    return html;
  },

  leastSquares(A, b, m, log, sepCol){
    let html = '<span class="stamp stamp-ls">គ្មានចម្លើយពិត → Least Square</span>';
    html += '<div class="note">ប្រព័ន្ធនេះ Inconsistent (RREF មានជួរដេកទម្រង់ 0 = c, c≠0)។ '
          + 'បង្ហាញចម្លើយប៉ាន់ស្មានល្អបំផុតតាម Normal Equation AᵀA x = Aᵀb។</div>';

    const At = Matrix.transpose(A);
    const AtA = Matrix.multiply(At, A);
    const Atb = Matrix.applyVector(At, b).map(v => [v]);
    const AtAInverse = Matrix.invert(AtA);

    if (!AtAInverse){
      html += '<div class="note" style="color:var(--bad)">AᵀA ជាម៉ាទ្រីស Singular — មិនអាចគណនា Least Square ដោយផ្ទាល់បានទេ។</div>';
      html += Render.stepTrail(log, sepCol);
      return html;
    }

    const xLS = Matrix.multiply(AtAInverse, Atb).map(r => r[0]);
    const Ax = Matrix.applyVector(A, xLS);
    const residual = Matrix.subtractVectors(b, Ax);
    const SSE = residual.reduce((s, r) => s + r * r, 0);
    const norm = Math.sqrt(SSE);

    html += '<div class="result-cards">';
    xLS.forEach((v, i) => {
      html += `<div class="val-card"><div class="k">x${sub(i+1)}</div><div class="v">${fmt(v)}</div></div>`;
    });
    html += `<div class="val-card"><div class="k">SSE</div><div class="v">${fmt(SSE)}</div></div>`;
    html += `<div class="val-card"><div class="k">norm(b−Ax)</div><div class="v">${fmt(norm)}</div></div>`;
    html += '</div>';

    html += '<table class="resid"><tr><th>សមីការ</th><th>b</th><th>Ax</th><th>Residual</th></tr>';
    for (let i = 0; i < m; i++){
      html += `<tr><td>R${i+1}</td><td>${fmt(b[i])}</td><td>${fmt(Ax[i])}</td><td>${fmt(residual[i])}</td></tr>`;
    }
    html += '</table>';

    html += Render.stepTrail(log, sepCol);
    return html;
  }
};

/* =========================================================
   App wiring
   ========================================================= */
function rebuildFromDims(){
  const m = parseInt(document.getElementById('rows').value, 10) || 1;
  const n = parseInt(document.getElementById('cols').value, 10) || 1;
  MatrixInputBuilder.build(m, n);
}

function loadPreset(key){
  if (key === 'clear'){ rebuildFromDims(); return; }
  const { A, b } = PRESETS[key];
  document.getElementById('rows').value = A.length;
  document.getElementById('cols').value = A[0].length;
  MatrixInputBuilder.build(A.length, A[0].length, A, b);
}

function solve(){
  const data = MatrixInputBuilder.read();
  const html = ResultRenderer.build(data);
  document.getElementById('resultBody').innerHTML = html;
  const card = document.getElementById('resultCard');
  card.style.display = 'block';
  card.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
}

document.getElementById('rows').addEventListener('change', rebuildFromDims);
document.getElementById('cols').addEventListener('change', rebuildFromDims);
document.getElementById('solveBtn').addEventListener('click', solve);
document.querySelectorAll('.chip').forEach(btn => {
  btn.addEventListener('click', () => loadPreset(btn.dataset.preset));
});

// init
loadPreset('1');
