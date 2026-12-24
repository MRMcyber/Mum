/**
 * ═══════════════════════════════════════════════════════════════════════════
 *  CAKE.JS — Photorealistic Interactive Birthday Cake Engine
 *  Artisanal two-tier Swiss meringue buttercream cake with fresh berries,
 *  speckled stoneware pedestal, subsurface-glowing beeswax taper candles,
 *  multi-layer physics flames, dynamic candlelight illumination, pointer draft
 *  sway, cooling embers, curling smoke ribbons, and optional mic blow input.
 * ═══════════════════════════════════════════════════════════════════════════
 */

(function (global) {
  'use strict';

  /* Logical coordinate space (rendered crisp at full devicePixelRatio) */
  const LW = 640;
  const LH = 560;

  /* Exact geometric anchors for tiers & pedestal */
  const PED = { cx: 320, rimY: 468, rx: 196, ry: 30, stemTop: 484, stemBot: 526, footY: 534 };
  const T1  = { cx: 320, topY: 324, botY: 454, rx: 162, ry: 27 }; // Bottom tier
  const T2  = { cx: 320, topY: 204, botY: 320, rx: 112, ry: 20 }; // Top tier

  /* Five beeswax tapered candles seated on the top tier ellipse */
  const CANDLE_SPECS = [
    { x: 248, y: 197, h: 86, w: 12.5, tilt: -0.025, drips: [22, 42] },
    { x: 283, y: 204, h: 98, w: 13.0, tilt: -0.010, drips: [18, 36] },
    { x: 320, y: 208, h: 108, w: 13.5, tilt: 0.004, drips: [26, 48] },
    { x: 357, y: 204, h: 95, w: 13.0, tilt: 0.012, drips: [20, 38] },
    { x: 392, y: 197, h: 84, w: 12.5, tilt: 0.028, drips: [24, 40] }
  ];

  /* Seeded PRNG so buttercream ridges & berries look organic yet steady */
  function mulberry32(seed) {
    let a = seed >>> 0;
    return () => {
      a |= 0; a = (a + 0x6d2b79f5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  class RealisticCake {
    constructor(canvas, options = {}) {
      this.canvas = canvas;
      this.ctx = canvas.getContext('2d');
      this.onBlow = options.onBlow || (() => {});
      this.onAllOut = options.onAllOut || (() => {});
      this.onStatusChange = options.onStatusChange || (() => {});

      this.dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = LW * this.dpr;
      canvas.height = LH * this.dpr;
      this.ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);

      /* Offscreen cached layer for heavy textured buttercream + stoneware + berries */
      this.staticLayer = document.createElement('canvas');
      this.staticLayer.width = LW * this.dpr;
      this.staticLayer.height = LH * this.dpr;
      const sCtx = this.staticLayer.getContext('2d');
      sCtx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);

      /* Pre-build tactile procedural frosting texture & berries once */
      this._buildStaticCake(sCtx);

      /* Live candle state */
      this.candles = CANDLE_SPECS.map((spec, idx) => ({
        ...spec,
        idx,
        lit: true,
        flameScale: 1,
        sway: 0,
        swayVel: 0,
        gust: 0,
        emberLife: 0,
        hovered: false,
        smoke: []
      }));

      this.pointerX = LW / 2;
      this.pointerY = LH / 2;
      this.pointerVX = 0;
      this.pointerInside = false;
      this.micStream = null;
      this.micActive = false;
      this.micRaf = null;
      this.time = 0;
      this.lastFrame = performance.now();
      this.rafId = null;

      this._bindEvents();
      this._startLoop();
    }

    /* ═══════════════════════════════════════════════════════════════════════
       STATIC PHOTOREALISTIC LAYER (Pedestal, Textured Tiers, Fresh Berries)
       ═══════════════════════════════════════════════════════════════════════ */
    _buildStaticCake(c) {
      const rand = mulberry32(19741223);

      /* 1. Soft sunlit linen tabletop & diffused studio shadow */
      this._drawTabletop(c);

      /* 2. Handmade speckled stoneware cake pedestal */
      this._drawPedestal(c, rand);

      /* 3. Bottom tier: Swiss meringue buttercream with palette-knife ridges */
      this._drawButtercreamTier(c, T1, rand, true);

      /* 4. Natural contact shadow cast by upper tier onto lower tier top */
      c.save();
      const tierAO = c.createRadialGradient(T2.cx + 10, T1.topY + 2, 42, T2.cx + 10, T1.topY + 2, T2.rx + 28);
      tierAO.addColorStop(0, 'rgba(54, 34, 24, 0.34)');
      tierAO.addColorStop(0.65, 'rgba(54, 34, 24, 0.14)');
      tierAO.addColorStop(1, 'rgba(54, 34, 24, 0)');
      c.fillStyle = tierAO;
      c.beginPath();
      c.ellipse(T2.cx + 10, T1.topY + 2, T2.rx + 32, T2.ry + 12, 0, 0, Math.PI * 2);
      c.fill();
      c.restore();

      /* 5. Top tier */
      this._drawButtercreamTier(c, T2, rand, false);

      /* 6. Delicate edible gold leaf flecks on sides */
      this._drawGoldLeafFlecks(c, T1, rand, 12);
      this._drawGoldLeafFlecks(c, T2, rand, 9);

      /* 7. Fresh berries, sliced figs, rosemary sprigs & dried rose petals */
      this._drawGarnishRing(c, rand);

      /* 8. Subtle brushed-brass "52" cake topper tucked behind center candle */
      this._drawBrassTopper52(c);
    }

    _drawTabletop(c) {
      /* Tabletop horizon surface */
      const tbl = c.createLinearGradient(0, 445, 0, LH);
      tbl.addColorStop(0, 'rgba(214, 200, 180, 0.0)');
      tbl.addColorStop(0.28, 'rgba(202, 186, 165, 0.28)');
      tbl.addColorStop(1, 'rgba(176, 158, 138, 0.42)');
      c.fillStyle = tbl;
      c.fillRect(0, 445, LW, LH - 445);

      /* Soft diffused cast shadow rightward across table */
      const sh = c.createRadialGradient(PED.cx + 28, PED.footY - 2, 24, PED.cx + 38, PED.footY + 2, 215);
      sh.addColorStop(0, 'rgba(42, 28, 22, 0.28)');
      sh.addColorStop(0.5, 'rgba(42, 28, 22, 0.13)');
      sh.addColorStop(1, 'rgba(42, 28, 22, 0)');
      c.fillStyle = sh;
      c.beginPath();
      c.ellipse(PED.cx + 34, PED.footY + 1, 218, 24, 0, 0, Math.PI * 2);
      c.fill();
    }

    _drawPedestal(c, rand) {
      /* Flared ceramic foot */
      c.save();
      const footGrad = c.createLinearGradient(PED.cx - 88, 0, PED.cx + 88, 0);
      footGrad.addColorStop(0, '#cfc3b2');
      footGrad.addColorStop(0.28, '#efe8dc');
      footGrad.addColorStop(0.55, '#e2d8c8');
      footGrad.addColorStop(0.84, '#bdae9b');
      footGrad.addColorStop(1, '#a99986');
      c.fillStyle = footGrad;
      c.beginPath();
      c.moveTo(PED.cx - 34, PED.stemTop);
      c.quadraticCurveTo(PED.cx - 36, 514, PED.cx - 86, PED.footY - 4);
      c.ellipse(PED.cx, PED.footY - 3, 86, 11, 0, Math.PI, 0, true);
      c.quadraticCurveTo(PED.cx + 36, 514, PED.cx + 34, PED.stemTop);
      c.closePath();
      c.fill();

      /* Foot base bevel highlight */
      c.strokeStyle = 'rgba(255, 252, 245, 0.55)';
      c.lineWidth = 1.2;
      c.beginPath();
      c.ellipse(PED.cx, PED.footY - 4, 84, 10, 0, 0.12 * Math.PI, 0.88 * Math.PI);
      c.stroke();

      /* Under-plate thickness shadow */
      const under = c.createLinearGradient(PED.cx - PED.rx, 0, PED.cx + PED.rx, 0);
      under.addColorStop(0, '#b9aa97');
      under.addColorStop(0.25, '#e8dfd1');
      under.addColorStop(0.6, '#d3c5b2');
      under.addColorStop(1, '#9f8f7c');
      c.fillStyle = under;
      c.beginPath();
      c.ellipse(PED.cx, PED.rimY + 12, PED.rx - 2, PED.ry - 2, 0, 0, Math.PI);
      c.lineTo(PED.cx - PED.rx + 2, PED.rimY);
      c.ellipse(PED.cx, PED.rimY, PED.rx, PED.ry, 0, Math.PI, 0, true);
      c.closePath();
      c.fill();

      /* Top ceramic plate surface */
      const plate = c.createRadialGradient(PED.cx - 75, PED.rimY - 10, 20, PED.cx, PED.rimY, PED.rx);
      plate.addColorStop(0, '#fbf8f2');
      plate.addColorStop(0.55, '#ede5d7');
      plate.addColorStop(0.92, '#d8cab6');
      plate.addColorStop(1, '#c4b49e');
      c.fillStyle = plate;
      c.beginPath();
      c.ellipse(PED.cx, PED.rimY, PED.rx, PED.ry, 0, 0, Math.PI * 2);
      c.fill();

      /* Crisp handmade ceramic rim highlight */
      c.strokeStyle = 'rgba(255, 253, 248, 0.85)';
      c.lineWidth = 1.4;
      c.beginPath();
      c.ellipse(PED.cx, PED.rimY, PED.rx - 1, PED.ry - 1, 0, 0.1 * Math.PI, 0.9 * Math.PI);
      c.stroke();

      /* Subtle ceramic stoneware mineral speckles */
      c.fillStyle = 'rgba(92, 74, 58, 0.24)';
      for (let i = 0; i < 95; i++) {
        const a = rand() * Math.PI;
        const r = 0.65 + rand() * 0.34;
        const sx = PED.cx + Math.cos(a) * PED.rx * r;
        const sy = PED.rimY + Math.sin(a) * (PED.ry + 6) * r + rand() * 5;
        c.beginPath();
        c.arc(sx, sy, 0.55 + rand() * 0.8, 0, Math.PI * 2);
        c.fill();
      }
      c.restore();
    }

    _drawButtercreamTier(c, tier, rand, isBottom) {
      const { cx, topY, botY, rx, ry } = tier;
      const h = botY - topY;

      /* Contact shadow beneath tier */
      const baseSh = c.createRadialGradient(cx + 8, botY + 3, rx * 0.35, cx + 10, botY + 4, rx + 20);
      baseSh.addColorStop(0, 'rgba(54, 34, 24, 0.32)');
      baseSh.addColorStop(0.7, 'rgba(54, 34, 24, 0.11)');
      baseSh.addColorStop(1, 'rgba(54, 34, 24, 0)');
      c.fillStyle = baseSh;
      c.beginPath();
      c.ellipse(cx + 9, botY + 4, rx + 22, ry + 8, 0, 0, Math.PI * 2);
      c.fill();

      /* Cylinder clipping region */
      c.save();
      c.beginPath();
      c.moveTo(cx - rx, topY);
      c.lineTo(cx - rx, botY);
      c.ellipse(cx, botY, rx, ry, 0, Math.PI, 0, true);
      c.lineTo(cx + rx, topY);
      c.ellipse(cx, topY, rx, ry, 0, 0, Math.PI, true);
      c.closePath();

      /* Base cylindrical Lambertian shading (warm window key from left) */
      const bodyGrad = c.createLinearGradient(cx - rx, 0, cx + rx, 0);
      bodyGrad.addColorStop(0.00, '#e3d3bc'); // Soft rim wrap
      bodyGrad.addColorStop(0.16, '#fbf5ea'); // Key sunlit buttercream
      bodyGrad.addColorStop(0.38, '#f5ecdd'); // Cream midtone
      bodyGrad.addColorStop(0.68, '#e3d2bb'); // Gentle turn
      bodyGrad.addColorStop(0.88, '#cbb69a'); // Core shadow
      bodyGrad.addColorStop(1.00, '#bea688'); // Deep edge
      c.fillStyle = bodyGrad;
      c.fill();

      c.clip();

      /* Real horizontal palette-knife Swiss meringue swirls */
      const bands = isBottom ? 28 : 24;
      for (let i = 0; i < bands; i++) {
        const y0 = topY + (i / bands) * (h + ry * 0.7);
        const amp = 2.2 + rand() * 3.1;
        const phase = rand() * Math.PI * 2;
        const thick = 3.5 + rand() * 5.2;

        /* Soft underside ridge shadow */
        c.beginPath();
        for (let x = cx - rx - 6; x <= cx + rx + 6; x += 10) {
          const t = (x - cx) / rx;
          const curveY = y0 + Math.sqrt(Math.max(0, 1 - t * t)) * ry * 0.92 + Math.sin(t * 4.2 + phase) * amp;
          if (x === cx - rx - 6) c.moveTo(x, curveY + 2.2);
          else c.lineTo(x, curveY + 2.2);
        }
        c.strokeStyle = `rgba(148, 118, 86, ${(0.08 + rand() * 0.12).toFixed(3)})`;
        c.lineWidth = thick * 0.75;
        c.lineCap = 'round';
        c.stroke();

        /* Creamy raised highlight crest */
        c.beginPath();
        for (let x = cx - rx - 6; x <= cx + rx + 6; x += 10) {
          const t = (x - cx) / rx;
          const curveY = y0 + Math.sqrt(Math.max(0, 1 - t * t)) * ry * 0.92 + Math.sin(t * 4.2 + phase) * amp;
          if (x === cx - rx - 6) c.moveTo(x, curveY);
          else c.lineTo(x, curveY);
        }
        c.strokeStyle = `rgba(255, 252, 244, ${(0.18 + rand() * 0.24).toFixed(3)})`;
        c.lineWidth = thick * 0.45;
        c.stroke();
      }

      /* Vertical gentle buttercream spatular drags */
      for (let i = 0; i < 40; i++) {
        const sx = cx - rx + rand() * rx * 2;
        const sy = topY + rand() * h * 0.65;
        const sh = 18 + rand() * 44;
        c.strokeStyle = rand() > 0.45 ? 'rgba(255, 253, 247, 0.13)' : 'rgba(150, 120, 90, 0.08)';
        c.lineWidth = 1.5 + rand() * 3.5;
        c.beginPath();
        c.moveTo(sx, sy);
        c.quadraticCurveTo(sx + (rand() - 0.5) * 8, sy + sh * 0.5, sx + (rand() - 0.5) * 5, sy + sh);
        c.stroke();
      }

      /* Bottom ambient occlusion darkening where cake rests */
      const botAO = c.createLinearGradient(0, botY - 14, 0, botY + ry);
      botAO.addColorStop(0, 'rgba(72, 48, 32, 0)');
      botAO.addColorStop(1, 'rgba(72, 48, 32, 0.18)');
      c.fillStyle = botAO;
      c.fillRect(cx - rx, botY - 14, rx * 2, ry + 18);

      /* Subtle organic vanilla bean specks */
      c.fillStyle = 'rgba(72, 52, 36, 0.26)';
      for (let i = 0; i < (isBottom ? 75 : 50); i++) {
        c.beginPath();
        c.arc(cx - rx + rand() * rx * 2, topY + rand() * (h + ry * 0.6), 0.4 + rand() * 0.65, 0, Math.PI * 2);
        c.fill();
      }
      c.restore();

      /* Flat circular top buttercream face */
      c.save();
      const topGrad = c.createRadialGradient(cx - rx * 0.28, topY - ry * 0.22, 10, cx, topY, rx);
      topGrad.addColorStop(0, '#fffdf7');
      topGrad.addColorStop(0.58, '#f6eee1');
      topGrad.addColorStop(0.92, '#e6d6c0');
      topGrad.addColorStop(1, '#d8c5ab');
      c.fillStyle = topGrad;
      c.beginPath();
      c.ellipse(cx, topY, rx, ry, 0, 0, Math.PI * 2);
      c.fill();

      /* Subtle spiral palette-knife rings on top face */
      for (let r = 0.2; r < 0.96; r += 0.11) {
        c.strokeStyle = 'rgba(182, 152, 118, 0.12)';
        c.lineWidth = 1.1;
        c.beginPath();
        c.ellipse(cx + (rand() - 0.5) * 3, topY + (rand() - 0.5) * 1.5, rx * r, ry * r, 0, 0, Math.PI * 2);
        c.stroke();
      }

      /* Hand-beveled slight imperfect buttercream top edge highlight */
      c.strokeStyle = 'rgba(255, 253, 249, 0.85)';
      c.lineWidth = 1.8;
      c.beginPath();
      c.ellipse(cx, topY, rx - 0.5, ry - 0.5, 0, Math.PI * 0.08, Math.PI * 0.92);
      c.stroke();
      c.restore();
    }

    _drawGoldLeafFlecks(c, tier, rand, count) {
      const { cx, topY, botY, rx, ry } = tier;
      for (let i = 0; i < count; i++) {
        const angle = (rand() - 0.5) * Math.PI * 0.82;
        const x = cx + Math.sin(angle) * rx * 0.92;
        const y = topY + 26 + rand() * (botY - topY - 40) + Math.cos(angle) * ry * 0.4;
        const w = 3 + rand() * 5.5;
        const h = 2 + rand() * 4;
        c.save();
        c.translate(x, y);
        c.rotate(rand() * Math.PI);
        const g = c.createLinearGradient(-w, -h, w, h);
        g.addColorStop(0, '#c89b44');
        g.addColorStop(0.5, '#f0d68c');
        g.addColorStop(1, '#9d7428');
        c.fillStyle = g;
        c.globalAlpha = 0.72 + rand() * 0.24;
        c.beginPath();
        c.moveTo(-w * 0.5, -h * 0.3);
        c.lineTo(w * 0.4, -h * 0.5);
        c.lineTo(w * 0.55, h * 0.4);
        c.lineTo(-w * 0.35, h * 0.55);
        c.closePath();
        c.fill();
        c.restore();
      }
    }

    /* Fresh realistic raspberries, blackberries, sliced figs & rosemary */
    _drawGarnishRing(c, rand) {
      /* Rosemary sprigs tucked gently around tier seam and base */
      this._drawSprig(c, 212, 336, -0.45, 36);
      this._drawSprig(c, 426, 334, 2.55, 34);
      this._drawSprig(c, 198, 466, -0.35, 38);
      this._drawSprig(c, 444, 468, 2.75, 42);

      /* Upper seam berry cluster (deep burgundy & cream harmony) */
      this._drawFigSlice(c, 232, 326, 17, 0.28);
      this._drawRaspberry(c, 216, 332, 10.5, rand);
      this._drawBlackberry(c, 248, 336, 10.2, rand);
      this._drawRaspberry(c, 267, 339, 9.8, rand);
      this._drawRosePetal(c, 292, 342, 13, 0.15);

      this._drawBlackberry(c, 376, 338, 10.0, rand);
      this._drawRaspberry(c, 396, 335, 10.8, rand);
      this._drawFigSlice(c, 415, 327, 16, -0.32);

      /* Lower ceramic rim berry & fig clusters */
      this._drawRosePetal(c, 182, 468, 14, -0.2);
      this._drawFigSlice(c, 206, 465, 19, 0.24);
      this._drawBlackberry(c, 229, 474, 11.2, rand);
      this._drawRaspberry(c, 249, 477, 11.4, rand);
      this._drawRaspberry(c, 270, 480, 10.4, rand);

      this._drawRosePetal(c, 366, 480, 13, 0.4);
      this._drawRaspberry(c, 392, 478, 11.5, rand);
      this._drawBlackberry(c, 414, 474, 11.2, rand);
      this._drawFigSlice(c, 437, 465, 19, -0.25);
      this._drawRaspberry(c, 456, 470, 9.8, rand);
    }

    _drawRaspberry(c, x, y, r, rand) {
      /* Contact shadow */
      c.save();
      c.fillStyle = 'rgba(42, 22, 18, 0.34)';
      c.beginPath();
      c.ellipse(x + 2, y + r * 0.72, r * 0.95, r * 0.42, 0, 0, Math.PI * 2);
      c.fill();

      /* Cluster of individual glossy drupelets */
      const offsets = [
        [-0.5, -0.3], [0, -0.45], [0.5, -0.3],
        [-0.62, 0.12], [-0.2, 0.05], [0.22, 0.05], [0.62, 0.12],
        [-0.4, 0.48], [0, 0.52], [0.4, 0.48]
      ];
      offsets.forEach(([ox, oy]) => {
        const dx = x + ox * r;
        const dy = y + oy * r;
        const dr = r * (0.37 + rand() * 0.05);
        const dg = c.createRadialGradient(dx - dr * 0.3, dy - dr * 0.35, dr * 0.1, dx, dy, dr);
        dg.addColorStop(0, '#c84255');
        dg.addColorStop(0.45, '#8c1d2e');
        dg.addColorStop(1, '#4a0c16');
        c.fillStyle = dg;
        c.beginPath();
        c.arc(dx, dy, dr, 0, Math.PI * 2);
        c.fill();

        /* Real moist specular highlight */
        c.fillStyle = 'rgba(255, 226, 226, 0.42)';
        c.beginPath();
        c.arc(dx - dr * 0.28, dy - dr * 0.32, dr * 0.22, 0, Math.PI * 2);
        c.fill();
      });
      c.restore();
    }

    _drawBlackberry(c, x, y, r, rand) {
      c.save();
      c.fillStyle = 'rgba(30, 18, 22, 0.38)';
      c.beginPath();
      c.ellipse(x + 2, y + r * 0.72, r * 0.95, r * 0.42, 0, 0, Math.PI * 2);
      c.fill();

      const offsets = [
        [-0.48, -0.32], [0, -0.45], [0.48, -0.32],
        [-0.6, 0.12], [-0.18, 0.04], [0.22, 0.04], [0.6, 0.12],
        [-0.38, 0.48], [0.02, 0.54], [0.38, 0.48]
      ];
      offsets.forEach(([ox, oy]) => {
        const dx = x + ox * r;
        const dy = y + oy * r;
        const dr = r * (0.38 + rand() * 0.04);
        const dg = c.createRadialGradient(dx - dr * 0.3, dy - dr * 0.35, dr * 0.08, dx, dy, dr);
        dg.addColorStop(0, '#5a3a52');
        dg.addColorStop(0.42, '#281523');
        dg.addColorStop(1, '#12080f');
        c.fillStyle = dg;
        c.beginPath();
        c.arc(dx, dy, dr, 0, Math.PI * 2);
        c.fill();

        c.fillStyle = 'rgba(245, 232, 250, 0.48)';
        c.beginPath();
        c.arc(dx - dr * 0.3, dy - dr * 0.3, dr * 0.2, 0, Math.PI * 2);
        c.fill();
      });
      c.restore();
    }

    _drawFigSlice(c, x, y, r, rot) {
      c.save();
      c.translate(x, y);
      c.rotate(rot);

      /* Drop shadow */
      c.fillStyle = 'rgba(42, 22, 18, 0.28)';
      c.beginPath();
      c.ellipse(3, 5, r * 0.96, r * 0.72, 0, 0, Math.PI * 2);
      c.fill();

      /* Deep plum skin */
      c.fillStyle = '#472235';
      c.beginPath();
      c.ellipse(0, 0, r, r * 0.82, 0, 0, Math.PI * 2);
      c.fill();

      /* Cream inner pith */
      c.fillStyle = '#e8d8bf';
      c.beginPath();
      c.ellipse(0, 0, r * 0.85, r * 0.69, 0, 0, Math.PI * 2);
      c.fill();

      /* Ruby jammy flesh */
      const fg = c.createRadialGradient(-2, -2, 2, 0, 0, r * 0.72);
      fg.addColorStop(0, '#b94452');
      fg.addColorStop(0.65, '#862231');
      fg.addColorStop(1, '#58131d');
      c.fillStyle = fg;
      c.beginPath();
      c.ellipse(0, 0, r * 0.7, r * 0.56, 0, 0, Math.PI * 2);
      c.fill();

      /* Fine golden fig seeds */
      c.fillStyle = 'rgba(244, 212, 152, 0.75)';
      for (let i = 0; i < 14; i++) {
        const a = (i / 14) * Math.PI * 2;
        const sr = r * (0.24 + (i % 3) * 0.14);
        c.beginPath();
        c.arc(Math.cos(a) * sr, Math.sin(a) * sr * 0.78, 0.85, 0, Math.PI * 2);
        c.fill();
      }
      c.restore();
    }

    _drawRosePetal(c, x, y, r, rot) {
      c.save();
      c.translate(x, y);
      c.rotate(rot);
      const pg = c.createLinearGradient(-r, -r * 0.4, r, r * 0.4);
      pg.addColorStop(0, '#b54c5a');
      pg.addColorStop(0.6, '#892737');
      pg.addColorStop(1, '#611926');
      c.fillStyle = pg;
      c.beginPath();
      c.moveTo(-r, 0);
      c.quadraticCurveTo(-r * 0.2, -r * 0.55, r, -r * 0.1);
      c.quadraticCurveTo(r * 0.1, r * 0.58, -r, 0);
      c.fill();
      c.restore();
    }

    _drawSprig(c, x, y, angle, len) {
      c.save();
      c.translate(x, y);
      c.rotate(angle);
      c.strokeStyle = '#53624a';
      c.lineWidth = 1.6;
      c.beginPath();
      c.moveTo(0, 0);
      c.quadraticCurveTo(len * 0.5, -5, len, -2);
      c.stroke();

      for (let t = 0.2; t <= 0.95; t += 0.16) {
        const lx = t * len;
        c.strokeStyle = t % 0.32 > 0.1 ? '#647559' : '#4a5a42';
        c.lineWidth = 2.1;
        c.beginPath();
        c.moveTo(lx, -2);
        c.lineTo(lx + 7, -10);
        c.moveTo(lx, -2);
        c.lineTo(lx + 7, 6);
        c.stroke();
      }
      c.restore();
    }

    /* Subtle brushed-brass "52" cake pick nestled behind the candles */
    _drawBrassTopper52(c) {
      c.save();
      /* Two thin brass stems entering buttercream */
      c.strokeStyle = '#b4924e';
      c.lineWidth = 2;
      c.beginPath();
      c.moveTo(304, 198);
      c.lineTo(304, 165);
      c.moveTo(336, 198);
      c.lineTo(336, 165);
      c.stroke();

      /* Soft brushed brass numerals */
      const brass = c.createLinearGradient(286, 118, 354, 168);
      brass.addColorStop(0, '#a8833e');
      brass.addColorStop(0.38, '#e3ca87');
      brass.addColorStop(0.65, '#c49d52');
      brass.addColorStop(1, '#8c692c');
      c.fillStyle = brass;
      c.font = 'italic 500 54px "Newsreader", Georgia, serif';
      c.textAlign = 'center';
      c.textBaseline = 'middle';
      c.shadowColor = 'rgba(42, 26, 14, 0.28)';
      c.shadowBlur = 4;
      c.shadowOffsetY = 2;
      c.fillText('52', 320, 146);
      c.restore();
    }

    /* ═══════════════════════════════════════════════════════════════════════
       DYNAMIC REAL-TIME FRAME (Candlelight Glow, Beeswax, Flames & Smoke)
       ═══════════════════════════════════════════════════════════════════════ */
    _renderFrame(dt) {
      const c = this.ctx;
      c.clearRect(0, 0, LW, LH);

      const litCount = this.candles.filter((cd) => cd.lit).length;
      const litRatio = litCount / this.candles.length;

      /* Subtle warm twilight room dimming behind cake while candles glow */
      const bgGlow = c.createRadialGradient(T2.cx, 130, 15, T2.cx, 240, 340);
      bgGlow.addColorStop(0, `rgba(255, 192, 102, ${(litRatio * 0.22).toFixed(3)})`);
      bgGlow.addColorStop(0.55, `rgba(255, 164, 72, ${(litRatio * 0.08).toFixed(3)})`);
      bgGlow.addColorStop(1, 'rgba(255, 164, 72, 0)');
      c.fillStyle = bgGlow;
      c.fillRect(0, 0, LW, LH);

      /* Draw cached photorealistic buttercream cake & pedestal */
      c.drawImage(this.staticLayer, 0, 0, LW, LH);

      /* Dynamic warm candlelight illumination cast onto the buttercream surface */
      if (litRatio > 0) {
        c.save();
        c.globalCompositeOperation = 'screen';
        for (const cd of this.candles) {
          if (!cd.lit) continue;
          const flick = 0.9 + 0.1 * Math.sin(this.time * 13 + cd.idx * 2.1);
          const pool = c.createRadialGradient(cd.x, cd.y - 6, 4, cd.x, cd.y + 8, 92);
          pool.addColorStop(0, `rgba(255, 200, 112, ${(0.28 * flick).toFixed(3)})`);
          pool.addColorStop(0.5, `rgba(255, 160, 74, ${(0.09 * flick).toFixed(3)})`);
          pool.addColorStop(1, 'rgba(255, 140, 50, 0)');
          c.fillStyle = pool;
          c.beginPath();
          c.ellipse(cd.x, cd.y + 4, 96, 44, 0, 0, Math.PI * 2);
          c.fill();
        }
        c.restore();
      }

      /* Draw each translucent beeswax candle, flame, ember & smoke ribbons */
      for (const cd of this.candles) {
        this._updateCandlePhysics(cd, dt);
        this._drawBeeswaxCandle(c, cd);
        if (cd.lit) {
          this._drawRealisticFlame(c, cd);
        } else if (cd.emberLife > 0) {
          this._drawEmber(c, cd);
        }
        this._drawSmoke(c, cd);
      }

      /* Soft vignette when candles are lit to make the flames glow naturally */
      if (litRatio > 0) {
        const vig = c.createRadialGradient(T2.cx, 250, 145, T2.cx, 270, 380);
        vig.addColorStop(0, 'rgba(28, 16, 12, 0)');
        vig.addColorStop(1, `rgba(28, 16, 12, ${(0.18 * litRatio).toFixed(3)})`);
        c.fillStyle = vig;
        c.fillRect(0, 0, LW, LH);
      }
    }

    _updateCandlePhysics(cd, dt) {
      /* Gentle draft sway from cursor movement or breath gust */
      let targetSway = Math.sin(this.time * 2.8 + cd.idx * 1.4) * 0.08 + Math.sin(this.time * 7.2 + cd.idx) * 0.035;

      if (this.pointerInside && cd.lit) {
        const tipX = cd.x + Math.sin(cd.tilt) * cd.h;
        const tipY = cd.y - cd.h - 14;
        const dist = Math.hypot(this.pointerX - tipX, this.pointerY - tipY);
        if (dist < 110) {
          const push = (1 - dist / 110) * 0.55;
          targetSway += Math.sign(tipX - this.pointerX) * push * 0.6 + this.pointerVX * 0.032;
        }
      }

      targetSway += cd.gust;
      cd.gust *= Math.pow(0.06, dt);

      const spring = (targetSway - cd.sway) * 26;
      cd.swayVel = (cd.swayVel + spring * dt) * Math.pow(0.05, dt);
      cd.sway += cd.swayVel * dt;

      /* Cooling ember & curling smoke ribbon emitter */
      if (!cd.lit) {
        cd.emberLife = Math.max(0, cd.emberLife - dt * 0.36);
        if (cd.emberLife > 0.05 && Math.random() < dt * 24) {
          const topX = cd.x + Math.sin(cd.tilt) * cd.h;
          const topY = cd.y - Math.cos(cd.tilt) * cd.h - 12;
          cd.smoke.push({
            x: topX + (Math.random() - 0.5) * 2.5,
            y: topY,
            vx: (Math.random() - 0.5) * 14 + cd.sway * 18,
            vy: -(28 + Math.random() * 24),
            r: 3 + Math.random() * 2.5,
            alpha: 0.42 + Math.random() * 0.16,
            phase: Math.random() * Math.PI * 2,
            age: 0,
            life: 2.2 + Math.random() * 1.1
          });
        }
      }

      /* Advance smoke puffs */
      for (let i = cd.smoke.length - 1; i >= 0; i--) {
        const s = cd.smoke[i];
        s.age += dt;
        if (s.age >= s.life) {
          cd.smoke.splice(i, 1);
          continue;
        }
        s.x += s.vx * dt + Math.sin(this.time * 2.6 + s.phase + s.age * 3) * 16 * dt;
        s.y += s.vy * dt;
        s.r += dt * 11;
      }
    }

    _drawBeeswaxCandle(c, cd) {
      c.save();

      /* Soft wax contact ellipse melted into the buttercream */
      c.fillStyle = 'rgba(130, 102, 74, 0.25)';
      c.beginPath();
      c.ellipse(cd.x + 1.5, cd.y + 1, cd.w * 0.72, 4.2, 0, 0, Math.PI * 2);
      c.fill();

      c.translate(cd.x, cd.y);
      c.rotate(cd.tilt);

      const hw = cd.w / 2;
      const topHW = hw * 0.86;

      /* Wax body with translucent subsurface candlelight scatter near top */
      const wg = c.createLinearGradient(-hw, -cd.h, hw, 0);
      if (cd.lit) {
        wg.addColorStop(0.0, '#f4cf8e');
        wg.addColorStop(0.28, '#fff7e5');
        wg.addColorStop(0.65, '#f2e6d0');
        wg.addColorStop(1.0, '#cbb79c');
      } else {
        wg.addColorStop(0.0, '#ebe0cf');
        wg.addColorStop(0.45, '#f8f2e7');
        wg.addColorStop(1.0, '#c2b098');
      }
      c.fillStyle = wg;
      c.beginPath();
      c.moveTo(-hw, 0);
      c.lineTo(-topHW, -cd.h);
      c.ellipse(0, -cd.h, topHW, 3.2, 0, Math.PI, 0, true);
      c.lineTo(hw, 0);
      c.ellipse(0, 0, hw, 3.8, 0, 0, Math.PI);
      c.closePath();
      c.fill();

      /* Warm top translucent glow pool inside upper 32px of wax */
      if (cd.lit) {
        const sub = c.createLinearGradient(0, -cd.h, 0, -cd.h + 44);
        sub.addColorStop(0, 'rgba(255, 186, 78, 0.72)');
        sub.addColorStop(0.45, 'rgba(255, 198, 108, 0.25)');
        sub.addColorStop(1, 'rgba(255, 198, 108, 0)');
        c.fillStyle = sub;
        c.beginPath();
        c.moveTo(-topHW, -cd.h);
        c.lineTo(topHW, -cd.h);
        c.lineTo(hw * 0.94, -cd.h + 44);
        c.lineTo(-hw * 0.94, -cd.h + 44);
        c.closePath();
        c.fill();
      }

      /* Frozen organic melted wax drips down sides */
      c.fillStyle = cd.lit ? 'rgba(255, 248, 232, 0.92)' : 'rgba(244, 236, 224, 0.9)';
      cd.drips.forEach((len, idx) => {
        const dx = idx === 0 ? -topHW * 0.62 : topHW * 0.56;
        c.beginPath();
        c.moveTo(dx - 1.5, -cd.h + 1);
        c.lineTo(dx - 1.3, -cd.h + len);
        c.arc(dx, -cd.h + len, 1.9, Math.PI, 0, true);
        c.lineTo(dx + 1.5, -cd.h + 1);
        c.closePath();
        c.fill();
      });

      /* Concave melted wax cup at top */
      c.fillStyle = cd.lit ? '#ffd68c' : '#d5c6b0';
      c.beginPath();
      c.ellipse(0, -cd.h, topHW, 2.8, 0, 0, Math.PI * 2);
      c.fill();

      /* Slightly curved dark braided cotton wick */
      c.strokeStyle = '#2d2019';
      c.lineWidth = 1.9;
      c.lineCap = 'round';
      c.beginPath();
      c.moveTo(0, -cd.h);
      c.quadraticCurveTo(1.5, -cd.h - 6, 0.6, -cd.h - 11.5);
      c.stroke();

      c.restore();
    }

    _drawRealisticFlame(c, cd) {
      const topX = cd.x + Math.sin(cd.tilt) * cd.h;
      const topY = cd.y - Math.cos(cd.tilt) * cd.h - 9.5;
      const flick = 0.92 + 0.08 * Math.sin(this.time * 16 + cd.idx * 3.3);
      const heightBoost = 1 + 0.06 * Math.sin(this.time * 11 + cd.idx * 1.9);
      const tipShift = Math.max(-22, Math.min(22, cd.sway * 34));

      c.save();
      c.translate(topX, topY);

      /* Outer soft golden atmospheric halo */
      const halo = c.createRadialGradient(tipShift * 0.3, -14, 2, tipShift * 0.3, -14, 46 * flick);
      halo.addColorStop(0, 'rgba(255, 200, 96, 0.56)');
      halo.addColorStop(0.35, 'rgba(255, 148, 42, 0.18)');
      halo.addColorStop(1, 'rgba(255, 120, 20, 0)');
      c.fillStyle = halo;
      c.beginPath();
      c.arc(tipShift * 0.3, -14, 46 * flick, 0, Math.PI * 2);
      c.fill();

      /* Outer amber-orange teardrop body */
      const fh = 32 * heightBoost;
      const outerGrad = c.createLinearGradient(0, 2, tipShift, -fh);
      outerGrad.addColorStop(0.0, 'rgba(72, 130, 255, 0.78)'); // Blue oxygen base
      outerGrad.addColorStop(0.22, 'rgba(255, 152, 32, 0.94)');
      outerGrad.addColorStop(0.68, 'rgba(255, 212, 86, 0.95)');
      outerGrad.addColorStop(1.0, 'rgba(255, 118, 22, 0.15)');

      c.fillStyle = outerGrad;
      c.beginPath();
      c.moveTo(0, 2);
      c.bezierCurveTo(-11, -4, -9 + tipShift * 0.4, -fh * 0.65, tipShift, -fh);
      c.bezierCurveTo(9 + tipShift * 0.4, -fh * 0.65, 11, -4, 0, 2);
      c.closePath();
      c.fill();

      /* White-hot incandescent inner core */
      const innerGrad = c.createLinearGradient(0, -1, tipShift * 0.5, -fh * 0.62);
      innerGrad.addColorStop(0, '#fffef4');
      innerGrad.addColorStop(0.6, '#fff0b2');
      innerGrad.addColorStop(1, 'rgba(255, 198, 72, 0)');
      c.fillStyle = innerGrad;
      c.beginPath();
      c.moveTo(0, -1);
      c.bezierCurveTo(-5.2, -5, -4.5 + tipShift * 0.25, -fh * 0.42, tipShift * 0.5, -fh * 0.64);
      c.bezierCurveTo(4.5 + tipShift * 0.25, -fh * 0.42, 5.2, -5, 0, -1);
      c.closePath();
      c.fill();

      /* Crisp electric blue base rim right around wick */
      c.fillStyle = 'rgba(65, 145, 255, 0.65)';
      c.beginPath();
      c.ellipse(0, -1, 4.2, 2.8, 0, 0, Math.PI * 2);
      c.fill();

      c.restore();
    }

    _drawEmber(c, cd) {
      const topX = cd.x + Math.sin(cd.tilt) * cd.h + 0.6;
      const topY = cd.y - Math.cos(cd.tilt) * cd.h - 11.5;
      c.save();
      const eg = c.createRadialGradient(topX, topY, 0.5, topX, topY, 8);
      eg.addColorStop(0, `rgba(255, 175, 80, ${cd.emberLife.toFixed(3)})`);
      eg.addColorStop(0.5, `rgba(220, 62, 18, ${(cd.emberLife * 0.6).toFixed(3)})`);
      eg.addColorStop(1, 'rgba(220, 62, 18, 0)');
      c.fillStyle = eg;
      c.beginPath();
      c.arc(topX, topY, 8, 0, Math.PI * 2);
      c.fill();
      c.restore();
    }

    _drawSmoke(c, cd) {
      for (const s of cd.smoke) {
        const progress = s.age / s.life;
        const a = s.alpha * Math.sin(progress * Math.PI) * (1 - progress * 0.5);
        c.save();
        const sg = c.createRadialGradient(s.x, s.y, 0.5, s.x, s.y, s.r);
        sg.addColorStop(0, `rgba(244, 240, 236, ${a.toFixed(3)})`);
        sg.addColorStop(1, 'rgba(225, 218, 212, 0)');
        c.fillStyle = sg;
        c.beginPath();
        c.arc(s.x, s.y, s.r, 0, Math.PI * 2);
        c.fill();
        c.restore();
      }
    }

    _startLoop() {
      const tick = (now) => {
        const dt = Math.min(0.05, (now - this.lastFrame) / 1000);
        this.lastFrame = now;
        this.time += dt;
        this._renderFrame(dt);
        this.rafId = requestAnimationFrame(tick);
      };
      this.rafId = requestAnimationFrame(tick);
    }

    /* ── Interaction Handlers ──────────────────────────────────────────────── */
    _toLogical(clientX, clientY) {
      const rect = this.canvas.getBoundingClientRect();
      return {
        x: ((clientX - rect.left) / rect.width) * LW,
        y: ((clientY - rect.top) / rect.height) * LH
      };
    }

    _bindEvents() {
      this.canvas.addEventListener('mousemove', (e) => {
        const pt = this._toLogical(e.clientX, e.clientY);
        this.pointerVX = pt.x - this.pointerX;
        this.pointerX = pt.x;
        this.pointerY = pt.y;
        this.pointerInside = true;

        const overCandle = this.candles.some((cd) => {
          if (!cd.lit) return false;
          return Math.abs(pt.x - cd.x) < 22 && pt.y > cd.y - cd.h - 46 && pt.y < cd.y;
        });
        this.canvas.style.cursor = overCandle ? 'pointer' : 'default';
      });

      this.canvas.addEventListener('mouseleave', () => {
        this.pointerInside = false;
        this.pointerVX = 0;
      });

      this.canvas.addEventListener('click', (e) => {
        const pt = this._toLogical(e.clientX, e.clientY);
        /* Pick closest lit candle within generous touch-friendly radius */
        let hit = null;
        let best = 36;
        for (const cd of this.candles) {
          if (!cd.lit) continue;
          const dist = Math.hypot(pt.x - cd.x, pt.y - (cd.y - cd.h - 14));
          if (dist < best) { best = dist; hit = cd; }
        }
        if (hit) this.blowCandle(hit.idx);
      });
    }

    blowCandle(idx) {
      const cd = this.candles[idx];
      if (!cd || !cd.lit) return;
      cd.lit = false;
      cd.emberLife = 1.0;
      cd.gust = (Math.random() > 0.5 ? 1 : -1) * 0.9;
      const remaining = this.candles.filter((x) => x.lit).length;
      this.onBlow(idx, remaining === 0, remaining);
      if (remaining === 0) this.onAllOut();
    }

    blowAll() {
      const litOnes = this.candles.filter((cd) => cd.lit);
      if (!litOnes.length) return;
      litOnes.forEach((cd, i) => {
        /* Slight wind bend before each candle goes out sequentially */
        setTimeout(() => { cd.gust = 0.72; }, i * 110);
        setTimeout(() => this.blowCandle(cd.idx), 150 + i * 155);
      });
    }

    relight() {
      this.candles.forEach((cd) => {
        cd.lit = true;
        cd.emberLife = 0;
        cd.sway = 0;
        cd.gust = 0;
      });
      this.onStatusChange(this.candles.length);
    }

    /** Optional microphone blow-detection (gracefully ignored if blocked/unavailable). */
    async toggleMicBlow(onState) {
      if (this.micActive) {
        this._stopMic();
        if (onState) onState(false);
        return false;
      }
      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
        return false;
      }
      try {
        const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
        this.micStream = stream;
        const AudioCtx = global.AudioContext || global.webkitAudioContext;
        const mCtx = new AudioCtx();
        const src = mCtx.createMediaStreamSource(stream);
        const analyser = mCtx.createAnalyser();
        analyser.fftSize = 256;
        src.connect(analyser);
        const data = new Uint8Array(analyser.frequencyBinCount);
        this.micActive = true;
        if (onState) onState(true);

        const listen = () => {
          if (!this.micActive) { mCtx.close().catch(() => {}); return; }
          analyser.getByteFrequencyData(data);
          /* Low-mid breath energy detection */
          let sum = 0;
          for (let i = 2; i < 24; i++) sum += data[i];
          const avg = sum / 22;
          if (avg > 45) {
            this.candles.forEach((cd) => { if (cd.lit) cd.gust = 0.55; });
          }
          if (avg > 92) {
            const nextLit = this.candles.find((cd) => cd.lit);
            if (nextLit) this.blowCandle(nextLit.idx);
          }
          this.micRaf = requestAnimationFrame(listen);
        };
        listen();
        return true;
      } catch (_) {
        this.micActive = false;
        if (onState) onState(false);
        return false;
      }
    }

    _stopMic() {
      this.micActive = false;
      if (this.micRaf) cancelAnimationFrame(this.micRaf);
      if (this.micStream) {
        this.micStream.getTracks().forEach((t) => t.stop());
        this.micStream = null;
      }
    }
  }

  global.RealisticCake = RealisticCake;
})(window);
