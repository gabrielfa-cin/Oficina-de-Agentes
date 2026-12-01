/*
 * Orb animada do assistente (canvas 2D, sem dependências).
 * Uma esfera de vidro envolta por fios de luz roxos e azuis, projetados em perspectiva e girando.
 * Pulsos de luz correm pelos fios e faíscas (algumas amarelas) passam por eles.
 *
 * Uso: MagasOrb.iniciar(canvas); MagasOrb.pensar(true|false) acelera e acende a orb enquanto
 * o assistente responde. Com "reduzir movimento" ligado no sistema, desenha um quadro só.
 */
(() => {
  "use strict";

  const W = 440, H = 420, R = 166, CX = W / 2, CY = H / 2 + 4, TAU = Math.PI * 2, N = 120;
  const INCLINACAO = -0.54, ic = Math.cos(INCLINACAO), is = Math.sin(INCLINACAO);

  const esfera = (r, lat, a) => {
    const h = r * Math.cos(lat);
    return [h * Math.cos(a), r * Math.sin(lat), h * Math.sin(a)];
  };
  const trilha = (fn) => Array.from({ length: N + 1 }, (_, i) => fn((TAU * i) / N));

  // Feixe principal (roxo): 15 fios quase paralelos, ondulando em volta da esfera.
  const pontoRoxo = (s, a) =>
    esfera(
      R * (0.9 + s * 0.0045 + 0.018 * Math.sin(a + s)),
      (s - 7) * 0.034 + Math.sin(a + 0.42 + s * 0.024) * 0.33 + Math.sin(a * 2 - 0.85) * 0.2,
      a,
    );
  const roxos = Array.from({ length: 15 }, (_, s) => trilha((a) => pontoRoxo(s, a)));
  // Feixe secundário (azul), cruzando o principal em outro ângulo.
  const azuis = Array.from({ length: 5 }, (_, s) =>
    trilha((a) =>
      esfera(
        R * (0.94 + s * 0.005),
        0.48 + (s - 2) * 0.03 + Math.sin(a + 2.4) * 0.46 - Math.sin(a * 2 + 1.1) * 0.12,
        a + 1.3,
      ),
    ),
  );
  // Reflexos finos na casca de vidro.
  const reflexos = Array.from({ length: 4 }, (_, k) =>
    trilha((a) => esfera(R * (0.978 + k * 0.003), -0.3 + k * 0.19 + Math.sin(a + k * 0.8) * 0.4, a)),
  );

  function projetar(p, sn, cs) {
    const x = p[0] * cs + p[2] * sn;
    const prof = p[2] * cs - p[0] * sn; // > 0: frente da esfera
    const k = 1100 / (1100 - prof);
    return [CX + (x * ic - p[1] * is) * k, CY + (x * is + p[1] * ic) * k, prof];
  }

  function crista(fase, centro, largura) {
    const d = Math.abs(fase - centro);
    const t = Math.max(0, 1 - Math.min(d, 1 - d) / largura);
    return t * t * (3 - 2 * t);
  }

  function calor(fase, prof, pulsos) {
    const f = Math.max(0, Math.min(1, prof / 0.55));
    return Math.min(1, crista(fase, pulsos[0], 0.16) + 0.7 * crista(fase, pulsos[1], 0.12)) * f * f * (3 - 2 * f);
  }

  function adicionarTrilha(faixas, pontos, sn, cs, quentes, pulsos) {
    let ant = projetar(pontos[0], sn, cs);
    for (let i = 1; i < pontos.length; i++) {
      const at = projetar(pontos[i], sn, cs);
      const prof = (at[2] + ant[2]) / (2 * R);
      const f = prof < 0 ? 0 : 1 + Math.min(2, Math.floor(prof * 3));
      faixas[f].moveTo(ant[0], ant[1]);
      faixas[f].lineTo(at[0], at[1]);
      if (quentes && prof > 0) {
        const c = calor((i - 0.5) / N, prof, pulsos);
        if (c >= 0.12) {
          const q = quentes[Math.min(3, Math.floor(c * 4))];
          q.moveTo(ant[0], ant[1]);
          q.lineTo(at[0], at[1]);
        }
      }
      ant = at;
    }
  }

  function brilho(ctx, x, y, r, paradas) {
    const g = ctx.createRadialGradient(x, y, 0, x, y, r);
    for (const [o, c] of paradas) g.addColorStop(o, c);
    ctx.fillStyle = g;
    ctx.fillRect(x - r, y - r, r * 2, r * 2);
  }

  const quatro = () => [new Path2D(), new Path2D(), new Path2D(), new Path2D()];

  let canvas = null, ctx = null, silhueta = null, corpo = null, borda = null;
  let reforco = 0, alvo = 0, girado = 0, luz = 0, ultimo = 0, quadro = 0;
  const reduzido = matchMedia("(prefers-reduced-motion: reduce)");

  function pintar() {
    const dpr = canvas.width / W;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const giro = 0.9 + (TAU * (girado % 30000)) / 30000;
    const sn = Math.sin(giro), cs = Math.cos(giro);
    const pulsos = [(luz / 9000 + 0.25) % 1, (luz / 13600 + 0.52) % 1];
    const fios = quatro(), quentes = quatro(), refl = quatro(), azul = quatro();
    for (const t of roxos) adicionarTrilha(fios, t, sn, cs, quentes, pulsos);
    for (const t of reflexos) adicionarTrilha(refl, t, sn, cs);
    for (const t of azuis) adicionarTrilha(azul, t, sn, cs);

    ctx.clearRect(0, 0, W, H);
    brilho(ctx, CX + 8, CY + 4, 212, [
      [0, `rgba(124,58,237,${0.24 + reforco * 0.14})`],
      [0.64, `rgba(109,40,217,${0.18 + reforco * 0.1})`],
      [1, "rgba(109,40,217,0)"],
    ]);
    brilho(ctx, CX + 70, CY + 80, 170, [[0, `rgba(59,130,246,${0.1 + reforco * 0.08})`], [1, "rgba(59,130,246,0)"]]);

    ctx.fillStyle = corpo;
    ctx.fill(silhueta);
    ctx.save();
    ctx.clip(silhueta);
    ctx.lineCap = "round";

    // fios do lado de trás
    ctx.lineWidth = 0.7;
    ctx.strokeStyle = "rgba(167,139,250,0.22)";
    ctx.stroke(fios[0]);
    ctx.lineWidth = 0.6;
    ctx.strokeStyle = "rgba(96,165,250,0.16)";
    ctx.stroke(azul[0]);

    brilho(ctx, CX + 88, CY + 86, 168, [[0, "rgba(147,51,234,0.22)"], [0.45, "rgba(91,33,182,0.14)"], [1, "rgba(91,33,182,0)"]]);
    const [gx, gy, gp] = projetar([100, 104, 61], sn, cs);
    const ga = 0.14 + Math.max(0, gp / R) * 0.2;
    brilho(ctx, gx, gy, 104, [[0, `rgba(168,85,247,${ga})`], [0.5, `rgba(139,92,246,${ga * 0.5})`], [1, "rgba(139,92,246,0)"]]);
    pulsos.forEach((fase, i) => {
      const [x, y, p] = projetar(pontoRoxo(7, fase * TAU), sn, cs);
      const c = calor(fase, p / R, pulsos);
      if (!c) return;
      const a = c * (i ? 0.22 : 0.34) * (1 + reforco * 0.6);
      brilho(ctx, x, y, i ? 50 : 66, [[0, `rgba(192,132,252,${a})`], [0.4, `rgba(147,51,234,${a * 0.64})`], [1, "rgba(147,51,234,0)"]]);
    });

    // fios da frente, do mais distante ao mais próximo
    for (let b = 1; b < 4; b++) {
      ctx.lineWidth = 5 + b * 0.8;
      ctx.strokeStyle = `rgba(139,92,246,${0.09 + b * 0.032})`;
      ctx.stroke(fios[b]);
      ctx.lineWidth = 0.7 + b * 0.21;
      ctx.strokeStyle = `rgba(${165 + b * 17},${135 + b * 27},255,${0.36 + b * 0.13})`;
      ctx.stroke(fios[b]);
      ctx.lineWidth = 3 + b * 0.5;
      ctx.strokeStyle = `rgba(59,130,246,${0.06 + b * 0.03})`;
      ctx.stroke(azul[b]);
      ctx.lineWidth = 0.55 + b * 0.15;
      ctx.strokeStyle = `rgba(147,197,253,${0.26 + b * 0.14})`;
      ctx.stroke(azul[b]);
      ctx.lineWidth = 0.45;
      ctx.strokeStyle = `rgba(219,234,254,${0.05 + b * 0.06})`;
      ctx.stroke(refl[b]);
    }
    quentes.forEach((p, n) => {
      ctx.lineWidth = 9.5 + n * 1.5;
      ctx.strokeStyle = `rgba(168,85,247,${(0.06 + n * 0.05) * (1 + reforco * 0.4)})`;
      ctx.stroke(p);
    });
    quentes.forEach((p, n) => {
      ctx.lineWidth = 1.1 + n * 0.22;
      ctx.strokeStyle = `rgba(${225 + n * 8},${215 + n * 10},255,${0.32 + n * 0.17})`;
      ctx.stroke(p);
    });

    // faíscas correndo pelos fios (1 em cada 6 é amarela)
    for (let k = 0; k < 32; k++) {
      const fase = (luz / (7800 + (k % 5) * 700) + k * 0.381966) % 1;
      const [x, y, p] = projetar(pontoRoxo((k * 7) % 15, fase * TAU), sn, cs);
      const perto = Math.max(0, p / R);
      const c = calor(fase, p / R, pulsos);
      const tremor = 0.76 + Math.sin(fase * TAU * 3 + k) * 0.24;
      const op = Math.min(1, (0.19 + (1 + p / R) * 0.14 + perto * 0.49 + c * 0.29) * tremor);
      const ouro = k % 6 === 0;
      brilho(ctx, x, y, 4.8 + perto * 5.2 + c * 4.2, [
        [0, ouro ? `rgba(254,240,138,${op})` : `rgba(245,240,255,${op})`],
        [0.2, ouro ? `rgba(250,204,21,${op * 0.85})` : `rgba(167,139,250,${op * 0.9})`],
        [1, ouro ? "rgba(250,204,21,0)" : "rgba(139,92,246,0)"],
      ]);
    }

    ctx.fillStyle = borda;
    ctx.fill(silhueta);
    brilho(ctx, CX - 112, CY - 106, 92, [[0, "rgba(237,233,254,0.5)"], [0.37, "rgba(196,181,253,0.15)"], [1, "rgba(196,181,253,0)"]]);
    ctx.restore();
  }

  function passo(agora) {
    quadro = 0;
    if (!ultimo || agora - ultimo >= 32) {
      const dt = ultimo ? Math.min(65, agora - ultimo) : 0;
      ultimo = agora;
      reforco += (alvo - reforco) * 0.08;
      girado += dt * (1 + reforco * 0.7);
      luz += dt * (1 + reforco * 1.2);
      pintar();
    }
    agendar();
  }

  function agendar() {
    if (quadro || !ctx) return;
    if (reduzido.matches || document.hidden) {
      ultimo = 0;
      return;
    }
    quadro = requestAnimationFrame(passo);
  }

  function preparar() {
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    canvas.width = Math.round(W * dpr);
    canvas.height = Math.round(H * dpr);
    silhueta = new Path2D();
    silhueta.arc(CX, CY, R, 0, TAU);
    corpo = ctx.createRadialGradient(CX - 60, CY - 100, 4, CX + 8, CY + 8, R * 1.13);
    corpo.addColorStop(0, "#3B2470");
    corpo.addColorStop(0.32, "#1E1238");
    corpo.addColorStop(0.69, "#0C0818");
    corpo.addColorStop(0.9, "#150C2B");
    corpo.addColorStop(1, "#241345");
    borda = ctx.createRadialGradient(CX - 4, CY - 8, R * 0.68, CX, CY, R);
    borda.addColorStop(0, "rgba(96,165,250,0)");
    borda.addColorStop(0.68, "rgba(99,102,241,0.05)");
    borda.addColorStop(0.94, "rgba(129,140,248,0.24)");
    borda.addColorStop(1, "rgba(165,180,252,0.5)");
  }

  window.MagasOrb = {
    iniciar(el) {
      canvas = el;
      ctx = canvas && canvas.getContext ? canvas.getContext("2d") : null;
      if (!ctx) return;
      preparar();
      pintar(); // primeiro quadro na hora, mesmo com movimento reduzido
      agendar();
      document.addEventListener("visibilitychange", agendar);
      reduzido.addEventListener("change", () => {
        if (!reduzido.matches) agendar();
      });
    },
    pensar(ligado) {
      alvo = ligado ? 1 : 0;
      if (reduzido.matches && ctx) {
        reforco = alvo;
        pintar();
      }
    },
  };
})();
