import {
  THREE,
  FONT_JP,
  FONT_DISPLAY,
  makeCanvasTexture,
  roundRect,
  drawStar,
  fittedText,
  verticalText,
  mulberry32,
} from './core.js';

/* ------------------------------------------------------------------ */
/*  Shared palette for printed matter                                  */
/* ------------------------------------------------------------------ */

export const ART = {
  cream: '#fff3d8',
  creamDeep: '#f6e1b8',
  navy: '#12263f',
  navyDeep: '#0a1529',
  teal: '#118c91',
  tealBright: '#24bfb3',
  mint: '#8fdccf',
  coral: '#ee6658',
  orange: '#f8963d',
  amber: '#ffc857',
  pink: '#f28a9a',
  brown: '#6d4029',
};

function spaced(ctx, text, x, y, spacing = 0, align = 'left') {
  const chars = [...text];
  let total = 0;
  const widths = chars.map((ch) => {
    const w = ctx.measureText(ch).width;
    total += w + spacing;
    return w;
  });
  total -= spacing;
  let xx = align === 'center' ? x - total / 2 : align === 'right' ? x - total : x;
  const prevAlign = ctx.textAlign;
  ctx.textAlign = 'left';
  chars.forEach((ch, i) => {
    ctx.fillText(ch, xx, y);
    xx += widths[i] + spacing;
  });
  ctx.textAlign = prevAlign;
  return total;
}

function tinyStarRow(ctx, cx, y, count, gap, r, color, alpha = 1) {
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.fillStyle = color;
  const start = cx - ((count - 1) * gap) / 2;
  for (let i = 0; i < count; i++) {
    drawStar(ctx, start + i * gap, y, r, r * 0.45);
    ctx.fill();
  }
  ctx.restore();
}

/* ------------------------------------------------------------------ */
/*  Brand signage                                                      */
/* ------------------------------------------------------------------ */

export function mainSignTexture() {
  return makeCanvasTexture(2048, 256, (ctx, w, h) => {
    // warm illuminated acrylic face
    const bg = ctx.createLinearGradient(0, 0, 0, h);
    bg.addColorStop(0, '#fffaf0');
    bg.addColorStop(0.55, '#fff2d8');
    bg.addColorStop(1, '#ffe7bd');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, w, h);

    // faint halftone shimmer in the top right
    ctx.save();
    ctx.globalAlpha = 0.15;
    ctx.fillStyle = '#ffb34f';
    for (let i = 0; i < 10; i++) {
      for (let j = 0; j < 3; j++) {
        ctx.beginPath();
        ctx.arc(1220 + i * 28, 36 + j * 28, 4.5, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.restore();

    // star badge
    roundRect(ctx, 44, 34, 132, 132, 31);
    ctx.fillStyle = ART.teal;
    ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.16)';
    roundRect(ctx, 52, 40, 116, 48, 24);
    ctx.fill();
    ctx.fillStyle = ART.amber;
    drawStar(ctx, 110, 100, 52, 24);
    ctx.fill();
    ctx.fillStyle = ART.cream;
    drawStar(ctx, 110, 100, 33, 15);
    ctx.fill();
    // orbiting dot
    ctx.fillStyle = ART.coral;
    ctx.beginPath();
    ctx.arc(166, 54, 10, 0, Math.PI * 2);
    ctx.fill();

    // Japanese wordmark
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = ART.navy;
    ctx.font = `900 146px ${FONT_DISPLAY}`;
    ctx.fillText('ほしマート', 210, 114);

    // small latin descriptor
    ctx.fillStyle = ART.teal;
    ctx.font = `900 38px ${FONT_DISPLAY}`;
    spaced(ctx, 'HOSHI MART', 220, 184, 9);
    ctx.fillStyle = ART.navy;
    ctx.font = `700 26px ${FONT_JP}`;
    ctx.fillText('星町三丁目店', 560, 186);

    // right badge
    roundRect(ctx, 1518, 46, 476, 100, 34);
    ctx.fillStyle = ART.coral;
    ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.14)';
    roundRect(ctx, 1528, 51, 456, 34, 20);
    ctx.fill();
    fittedText(ctx, 'OPEN 24 HOURS', 1756, 99, 420, 53, FONT_DISPLAY, '900', {
      fill: '#fff8e8',
    });

    // tagline
    ctx.fillStyle = ART.navy;
    ctx.font = `700 35px ${FONT_JP}`;
    ctx.textAlign = 'center';
    ctx.fillText('いつでも、あかりを。', 1756, 180);
    ctx.fillStyle = ART.orange;
    drawStar(ctx, 1518, 180, 12, 5.5);
    ctx.fill();
    ctx.fillStyle = ART.teal;
    drawStar(ctx, 1994, 180, 12, 5.5);
    ctx.fill();

    // brand stripes
    ctx.fillStyle = ART.teal;
    ctx.fillRect(0, 204, w, 18);
    ctx.fillStyle = ART.coral;
    ctx.fillRect(0, 222, w, 14);
    ctx.fillStyle = ART.orange;
    ctx.fillRect(0, 236, w, 12);
    ctx.fillStyle = ART.amber;
    ctx.fillRect(0, 248, w, 8);

    // edge glint
    const gl = ctx.createLinearGradient(0, 0, w, 0);
    gl.addColorStop(0, 'rgba(255,255,255,0.4)');
    gl.addColorStop(0.08, 'rgba(255,255,255,0)');
    gl.addColorStop(0.92, 'rgba(255,255,255,0)');
    gl.addColorStop(1, 'rgba(255,255,255,0.28)');
    ctx.fillStyle = gl;
    ctx.fillRect(0, 0, w, 8);
  });
}

export function pylonTexture() {
  return makeCanvasTexture(512, 1024, (ctx, w, h) => {
    ctx.fillStyle = ART.cream;
    ctx.fillRect(0, 0, w, h);

    // top cap
    const tg = ctx.createLinearGradient(0, 0, 0, 280);
    tg.addColorStop(0, '#1fb4ae');
    tg.addColorStop(1, '#0c7d89');
    ctx.fillStyle = tg;
    ctx.fillRect(0, 0, w, 280);

    ctx.fillStyle = ART.cream;
    drawStar(ctx, 256, 118, 88, 40);
    ctx.fill();
    ctx.fillStyle = ART.amber;
    drawStar(ctx, 256, 118, 74, 34);
    ctx.fill();
    ctx.fillStyle = '#0c7d89';
    drawStar(ctx, 256, 118, 32, 14.5);
    ctx.fill();
    ctx.fillStyle = ART.cream;
    ctx.font = `900 47px ${FONT_DISPLAY}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    spaced(ctx, 'HOSHI MART', 256, 240, 6, 'center');

    // main 24H
    ctx.fillStyle = ART.navy;
    ctx.font = `900 210px ${FONT_DISPLAY}`;
    ctx.fillText('24', 198, 415);
    ctx.fillStyle = ART.coral;
    ctx.fillText('H', 384, 415);
    ctx.fillStyle = ART.coral;
    ctx.font = `900 40px ${FONT_DISPLAY}`;
    spaced(ctx, 'OPEN ALL NIGHT', 256, 532, 5, 'center');

    // divider stars
    ctx.fillStyle = ART.teal;
    ctx.fillRect(52, 572, 172, 5);
    ctx.fillRect(288, 572, 172, 5);
    ctx.fillStyle = ART.amber;
    drawStar(ctx, 256, 574, 17, 7.5);
    ctx.fill();

    ctx.fillStyle = ART.navy;
    ctx.font = `900 88px ${FONT_DISPLAY}`;
    ctx.fillText('ほしマート', 256, 658);
    ctx.fillStyle = ART.teal;
    ctx.font = `700 31px ${FONT_JP}`;
    ctx.fillText('星町三丁目店  ·  いつでも、あかりを。', 256, 724);

    // stripes
    ctx.fillStyle = ART.teal;
    ctx.fillRect(0, 766, w, 22);
    ctx.fillStyle = ART.coral;
    ctx.fillRect(0, 788, w, 17);
    ctx.fillStyle = ART.orange;
    ctx.fillRect(0, 805, w, 14);
    ctx.fillStyle = ART.amber;
    ctx.fillRect(0, 819, w, 11);

    // parking strip
    ctx.fillStyle = ART.navy;
    ctx.fillRect(0, 840, w, 184);
    roundRect(ctx, 42, 876, 112, 112, 22);
    ctx.fillStyle = ART.amber;
    ctx.fill();
    fittedText(ctx, 'P', 98, 936, 96, 92, FONT_DISPLAY, '900', { fill: ART.navy });
    ctx.textAlign = 'left';
    ctx.fillStyle = ART.cream;
    ctx.font = `900 62px ${FONT_JP}`;
    ctx.fillText('駐車場 2台', 186, 922);
    ctx.fillStyle = '#a8c2e0';
    ctx.font = `700 33px ${FONT_JP}`;
    ctx.fillText('FREE PARKING', 190, 974);
  });
}

export function starBadgeTexture() {
  return makeCanvasTexture(256, 256, (ctx, w, h) => {
    roundRect(ctx, 8, 8, 240, 240, 56);
    ctx.fillStyle = ART.navy;
    ctx.fill();
    ctx.fillStyle = ART.amber;
    drawStar(ctx, 128, 128, 88, 39);
    ctx.fill();
    ctx.fillStyle = ART.coral;
    ctx.beginPath();
    ctx.arc(198, 58, 18, 0, Math.PI * 2);
    ctx.fill();
  });
}

/* ------------------------------------------------------------------ */
/*  Posters                                                            */
/* ------------------------------------------------------------------ */

function paperEdge(ctx, w, h, color = 'rgba(10,20,32,0.24)') {
  ctx.strokeStyle = color;
  ctx.lineWidth = 10;
  ctx.strokeRect(5, 5, w - 10, h - 10);
}

function drawSteam(ctx, x, y, scale, color, alpha = 0.85, t = 0) {
  ctx.save();
  ctx.strokeStyle = color;
  ctx.globalAlpha = alpha;
  ctx.lineWidth = 13 * scale;
  ctx.lineCap = 'round';
  for (let k = -1; k <= 1; k++) {
    ctx.beginPath();
    const bx = x + k * 56 * scale;
    ctx.moveTo(bx, y);
    ctx.bezierCurveTo(
      bx - 34 * scale + t * 8,
      y - 42 * scale,
      bx + 36 * scale,
      y - 76 * scale,
      bx - 4 * scale,
      y - 126 * scale,
    );
    ctx.stroke();
  }
  ctx.restore();
}

function drawKaraage(ctx, x, y, s, rot = 0) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(rot);
  ctx.fillStyle = '#8b441b';
  ctx.beginPath();
  ctx.ellipse(4 * s, 8 * s, 52 * s, 40 * s, 0.3, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#e8a03c';
  ctx.beginPath();
  ctx.ellipse(0, 0, 48 * s, 36 * s, 0.3, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#ffcf70';
  ctx.beginPath();
  ctx.ellipse(-12 * s, -11 * s, 21 * s, 11 * s, 0.35, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(124,60,20,0.55)';
  for (let i = 0; i < 5; i++) {
    ctx.beginPath();
    ctx.arc((-22 + i * 11) * s, (4 + (i % 2) * 10) * s, 3.5 * s, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

export function posterOden() {
  return makeCanvasTexture(512, 720, (ctx, w, h) => {
    const g = ctx.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0, '#12737a');
    g.addColorStop(1, '#0b4957');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);
    // rising pale sun disc
    ctx.fillStyle = '#ffb358';
    ctx.beginPath();
    ctx.arc(256, 354, 182, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffd38a';
    ctx.beginPath();
    ctx.arc(236, 314, 130, 0, Math.PI * 2);
    ctx.fill();
    // rays
    ctx.save();
    ctx.strokeStyle = 'rgba(255,243,216,0.14)';
    ctx.lineWidth = 8;
    for (let i = 0; i < 9; i++) {
      const a = (i / 9) * Math.PI * 2;
      ctx.beginPath();
      ctx.moveTo(256 + Math.cos(a) * 196, 360 + Math.sin(a) * 196);
      ctx.lineTo(256 + Math.cos(a) * 380, 360 + Math.sin(a) * 380);
      ctx.stroke();
    }
    ctx.restore();

    roundRect(ctx, 36, 34, 238, 56, 28);
    ctx.fillStyle = ART.amber;
    ctx.fill();
    fittedText(ctx, '冬のごちそう', 155, 64, 204, 35, FONT_JP, '900', { fill: ART.navy });
    roundRect(ctx, 288, 38, 188, 48, 24);
    ctx.strokeStyle = 'rgba(255,243,216,0.7)';
    ctx.lineWidth = 4;
    ctx.stroke();
    fittedText(ctx, 'HOSHI DELI', 382, 64, 160, 27, FONT_DISPLAY, '900', { fill: ART.cream });

    fittedText(ctx, 'おでん', 256, 180, 410, 124, FONT_JP, '900', {
      fill: ART.cream,
      stroke: '#0a3d4b',
      strokeWidth: 16,
    });
    ctx.fillStyle = ART.amber;
    drawStar(ctx, 76, 190, 20, 9);
    ctx.fill();
    drawStar(ctx, 436, 174, 15, 6.5);
    ctx.fill();

    // steam
    drawSteam(ctx, 256, 330, 0.78, '#fff9eb', 0.7, -1);

    // pot
    ctx.fillStyle = '#1b2d3e';
    roundRect(ctx, 122, 456, 268, 112, 24);
    ctx.fill();
    ctx.fillStyle = '#d7e1e6';
    ctx.beginPath();
    ctx.ellipse(256, 458, 140, 44, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#c07b25';
    ctx.beginPath();
    ctx.ellipse(256, 464, 120, 33, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#e2a747';
    ctx.beginPath();
    ctx.ellipse(246, 457, 78, 17, -0.05, 0, Math.PI * 2);
    ctx.fill();
    // handles
    ctx.strokeStyle = '#243b50';
    ctx.lineWidth = 22;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(118, 492);
    ctx.quadraticCurveTo(74, 494, 80, 530);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(394, 492);
    ctx.quadraticCurveTo(438, 494, 432, 530);
    ctx.stroke();

    // daikon
    ctx.fillStyle = '#f7dba4';
    ctx.beginPath();
    ctx.ellipse(200, 456, 44, 25, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#fbedc9';
    ctx.beginPath();
    ctx.ellipse(200, 448, 31, 15, 0, 0, Math.PI * 2);
    ctx.fill();
    // egg
    ctx.fillStyle = '#fff3df';
    ctx.beginPath();
    ctx.ellipse(268, 458, 30, 22, -0.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#f5b53d';
    ctx.beginPath();
    ctx.ellipse(268, 461, 15, 12, -0.2, 0, Math.PI * 2);
    ctx.fill();
    // konjac
    ctx.fillStyle = '#777c84';
    ctx.beginPath();
    ctx.moveTo(310, 470);
    ctx.lineTo(338, 466);
    ctx.lineTo(330, 438);
    ctx.closePath();
    ctx.fill();
    // chikuwa
    ctx.fillStyle = '#d99c57';
    roundRect(ctx, 332, 470, 46, 20, 10);
    ctx.fill();
    ctx.fillStyle = '#f6d192';
    ctx.beginPath();
    ctx.arc(376, 480, 6.5, 0, Math.PI * 2);
    ctx.fill();
    // skewer
    ctx.strokeStyle = '#f6dba5';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(158, 446);
    ctx.lineTo(186, 420);
    ctx.stroke();
    ctx.fillStyle = '#a7613c';
    ctx.beginPath();
    ctx.arc(182, 428, 14, 0, Math.PI * 2);
    ctx.fill();

    // price badge
    ctx.fillStyle = ART.coral;
    ctx.beginPath();
    ctx.arc(400, 598, 74, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#ffd5aa';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.arc(400, 598, 64, 0, Math.PI * 2);
    ctx.stroke();
    fittedText(ctx, '70', 400, 584, 108, 64, FONT_DISPLAY, '900', { fill: '#fff8e8' });
    fittedText(ctx, '円〜', 400, 628, 104, 29, FONT_JP, '900', { fill: '#fff8e8' });

    ctx.textAlign = 'left';
    ctx.fillStyle = ART.cream;
    ctx.font = `900 40px ${FONT_JP}`;
    ctx.fillText('だいこん・たまご・こんにゃく', 46, 636);
    ctx.fillStyle = '#bfe4dd';
    ctx.font = `700 24px ${FONT_JP}`;
    ctx.fillText('あつあつ、はじめました。', 48, 678);
    ctx.fillStyle = ART.amber;
    ctx.fillRect(46, 604, 64, 6);
    paperEdge(ctx);
  });
}

export function posterCoffee() {
  return makeCanvasTexture(512, 720, (ctx, w, h) => {
    const g = ctx.createLinearGradient(0, 0, w, h);
    g.addColorStop(0, '#f07860');
    g.addColorStop(1, '#d9504e');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);

    // decorative arcs
    ctx.strokeStyle = 'rgba(255,244,220,0.2)';
    ctx.lineWidth = 26;
    ctx.beginPath();
    ctx.arc(470, 40, 240, 0, Math.PI * 1.5);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(24, 700, 170, 0, Math.PI * 1.5);
    ctx.stroke();

    // corner star badge
    ctx.fillStyle = ART.cream;
    ctx.beginPath();
    ctx.arc(94, 96, 54, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = ART.coral;
    drawStar(ctx, 94, 96, 37, 16.5);
    ctx.fill();
    ctx.fillStyle = ART.cream;
    ctx.font = `900 32px ${FONT_DISPLAY}`;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    spaced(ctx, 'HOSHI CAFE', 166, 84, 4);
    ctx.font = `700 25px ${FONT_JP}`;
    ctx.fillStyle = '#ffe2c4';
    ctx.fillText('挽きたてを、ひと休み。', 168, 122);

    // headline
    fittedText(ctx, 'ホット', 42, 228, 280, 96, FONT_JP, '900', { align: 'left', fill: ART.cream });
    fittedText(ctx, 'コーヒー', 42, 332, 412, 112, FONT_JP, '900', {
      align: 'left',
      fill: ART.cream,
      stroke: '#8f2e36',
      strokeWidth: 8,
    });

    // cup
    ctx.fillStyle = 'rgba(40,20,25,0.24)';
    ctx.beginPath();
    ctx.ellipse(272, 610, 154, 34, 0, 0, Math.PI * 2);
    ctx.fill();
    drawSteam(ctx, 260, 394, 0.82, '#fff5e5', 0.78, 1);
    // cup body
    ctx.fillStyle = '#fff5e5';
    ctx.beginPath();
    ctx.moveTo(146, 418);
    ctx.lineTo(378, 418);
    ctx.lineTo(349, 606);
    ctx.quadraticCurveTo(262, 630, 175, 606);
    ctx.closePath();
    ctx.fill();
    // shade on cup
    ctx.fillStyle = '#ecd8bb';
    ctx.beginPath();
    ctx.moveTo(334, 418);
    ctx.lineTo(378, 418);
    ctx.lineTo(349, 606);
    ctx.quadraticCurveTo(330, 611, 318, 611);
    ctx.closePath();
    ctx.fill();
    // sleeve
    ctx.fillStyle = ART.navy;
    roundRect(ctx, 157, 476, 208, 82, 10);
    ctx.fill();
    ctx.fillStyle = ART.amber;
    drawStar(ctx, 198, 517, 24, 10.5);
    ctx.fill();
    ctx.fillStyle = ART.cream;
    ctx.font = `900 32px ${FONT_DISPLAY}`;
    ctx.textAlign = 'center';
    spaced(ctx, 'HOSHI', 288, 516, 3, 'center');
    // lid
    roundRect(ctx, 132, 386, 260, 42, 14);
    ctx.fillStyle = ART.navy;
    ctx.fill();
    roundRect(ctx, 176, 368, 172, 26, 12);
    ctx.fillStyle = '#1e3956';
    ctx.fill();

    // price pill
    roundRect(ctx, 44, 548, 188, 86, 43);
    ctx.fillStyle = ART.amber;
    ctx.fill();
    fittedText(ctx, '120', 106, 590, 106, 66, FONT_DISPLAY, '900', { fill: ART.navy });
    fittedText(ctx, '円', 192, 598, 40, 40, FONT_JP, '900', { fill: ART.navy });
    ctx.fillStyle = ART.navy;
    ctx.font = `700 23px ${FONT_JP}`;
    ctx.textAlign = 'left';
    ctx.fillText('S 120円 / R 180円', 54, 670);
    ctx.fillStyle = 'rgba(255,243,216,0.86)';
    ctx.font = `700 23px ${FONT_JP}`;
    ctx.textAlign = 'right';
    ctx.fillText('ホットスナックも好評販売中', 468, 670);
    paperEdge(ctx, w, h, 'rgba(70,20,24,0.24)');
  });
}

export function posterMatcha() {
  return makeCanvasTexture(512, 720, (ctx, w, h) => {
    ctx.fillStyle = '#eef4d9';
    ctx.fillRect(0, 0, w, h);
    // big green wave at bottom
    ctx.fillStyle = '#2f7d5b';
    ctx.beginPath();
    ctx.moveTo(0, 520);
    ctx.bezierCurveTo(132, 446, 290, 612, 512, 486);
    ctx.lineTo(512, 720);
    ctx.lineTo(0, 720);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#1f6049';
    ctx.beginPath();
    ctx.moveTo(0, 592);
    ctx.bezierCurveTo(170, 520, 310, 690, 512, 572);
    ctx.lineTo(512, 720);
    ctx.lineTo(0, 720);
    ctx.closePath();
    ctx.fill();

    // starburst
    ctx.save();
    ctx.translate(398, 108);
    ctx.rotate(0.13);
    ctx.fillStyle = ART.orange;
    ctx.beginPath();
    for (let i = 0; i < 24; i++) {
      const a = (i / 24) * Math.PI * 2;
      const r = i % 2 === 0 ? 96 : 78;
      ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
    }
    ctx.closePath();
    ctx.fill();
    ctx.rotate(-0.13);
    fittedText(ctx, '新発売', 0, -5, 132, 48, FONT_JP, '900', { fill: '#fff9e9' });
    ctx.restore();

    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = ART.navy;
    ctx.font = `900 40px ${FONT_JP}`;
    ctx.fillText('ほしマートの', 42, 78);
    ctx.fillStyle = '#1d5f47';
    ctx.font = `900 109px ${FONT_JP}`;
    ctx.fillText('抹茶ラテ', 36, 178);
    ctx.fillStyle = '#3e8166';
    ctx.font = `700 29px ${FONT_JP}`;
    ctx.fillText('石臼びき抹茶と、やさしいミルク。', 44, 250);
    ctx.fillStyle = ART.orange;
    ctx.fillRect(44, 276, 102, 8);

    // drink cup
    ctx.save();
    ctx.translate(252, 414);
    ctx.rotate(-0.09);
    ctx.fillStyle = 'rgba(30,64,46,0.2)';
    ctx.beginPath();
    ctx.ellipse(18, 178, 124, 26, 0, 0, Math.PI * 2);
    ctx.fill();
    // straw
    ctx.strokeStyle = '#fff3d8';
    ctx.lineWidth = 22;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(24, -82);
    ctx.lineTo(76, -228);
    ctx.stroke();
    ctx.strokeStyle = '#f3867e';
    ctx.lineWidth = 8;
    ctx.setLineDash([16, 16]);
    ctx.beginPath();
    ctx.moveTo(24, -82);
    ctx.lineTo(76, -228);
    ctx.stroke();
    ctx.setLineDash([]);
    // body
    ctx.fillStyle = '#fffaf0';
    ctx.beginPath();
    ctx.moveTo(-98, -128);
    ctx.lineTo(98, -128);
    ctx.lineTo(78, 174);
    ctx.quadraticCurveTo(0, 198, -78, 174);
    ctx.closePath();
    ctx.fill();
    // tea gradient inside
    const tg = ctx.createLinearGradient(0, -82, 0, 165);
    tg.addColorStop(0, '#c4df86');
    tg.addColorStop(0.45, '#87b962');
    tg.addColorStop(1, '#4d8b52');
    ctx.fillStyle = tg;
    ctx.beginPath();
    ctx.moveTo(-88, -84);
    ctx.lineTo(88, -84);
    ctx.lineTo(75, 150);
    ctx.quadraticCurveTo(0, 172, -75, 150);
    ctx.closePath();
    ctx.fill();
    // cream swirl
    ctx.fillStyle = '#fff6dc';
    ctx.beginPath();
    ctx.ellipse(-8, -72, 88, 27, -0.04, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#e8d3a4';
    ctx.lineWidth = 7;
    ctx.beginPath();
    ctx.arc(-8, -72, 48, 0.2, Math.PI * 1.4);
    ctx.stroke();
    // lid rim
    roundRect(ctx, -108, -142, 216, 30, 13);
    ctx.fillStyle = '#fffaf0';
    ctx.fill();
    ctx.strokeStyle = 'rgba(33,84,63,0.25)';
    ctx.lineWidth = 4;
    roundRect(ctx, -108, -142, 216, 30, 13);
    ctx.stroke();
    // leaf icon on cup
    ctx.fillStyle = '#1f6049';
    ctx.beginPath();
    ctx.ellipse(0, 76, 38, 18, -0.55, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#e6f2cf';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(-28, 92);
    ctx.lineTo(27, 60);
    ctx.stroke();
    ctx.restore();

    // price tag
    ctx.save();
    ctx.translate(416, 446);
    ctx.rotate(0.1);
    roundRect(ctx, -76, -52, 152, 104, 20);
    ctx.fillStyle = '#fff8e8';
    ctx.fill();
    ctx.fillStyle = '#235f49';
    ctx.font = `700 24px ${FONT_JP}`;
    ctx.textAlign = 'center';
    ctx.fillText('税込', 0, -25);
    fittedText(ctx, '180円', 0, 16, 132, 49, FONT_JP, '900', { fill: '#e25f4e' });
    ctx.restore();

    ctx.textAlign = 'left';
    ctx.fillStyle = '#fff5db';
    ctx.font = `900 38px ${FONT_JP}`;
    ctx.fillText('ほっと、ひと休み。', 44, 634);
    ctx.fillStyle = '#b8dfc7';
    ctx.font = `700 23px ${FONT_JP}`;
    ctx.fillText('MATCHA LATTE  ·  店内で挽きたてを', 46, 678);
    ctx.fillStyle = ART.amber;
    drawStar(ctx, 440, 640, 28, 12.5);
    ctx.fill();
    paperEdge(ctx);
  });
}

export function posterKaraage() {
  return makeCanvasTexture(512, 720, (ctx, w, h) => {
    const g = ctx.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0, '#ffd76c');
    g.addColorStop(0.55, '#ffbe48');
    g.addColorStop(1, '#f39036');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);

    // red sun shape behind
    ctx.fillStyle = '#e9563f';
    ctx.beginPath();
    ctx.arc(256, 400, 174, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(255,236,170,0.2)';
    for (let i = 0; i < 7; i++) {
      ctx.beginPath();
      ctx.arc(40 + i * 80, 570, 20, 0, Math.PI * 2);
      ctx.fill();
    }

    roundRect(ctx, 36, 34, 224, 58, 29);
    ctx.fillStyle = ART.navy;
    ctx.fill();
    fittedText(ctx, '揚げたて', 148, 64, 178, 38, FONT_JP, '900', { fill: ART.amber });
    ctx.fillStyle = ART.navy;
    ctx.font = `900 30px ${FONT_DISPLAY}`;
    ctx.textAlign = 'right';
    ctx.textBaseline = 'middle';
    ctx.fillText('HOT SNACK', 474, 66);

    fittedText(ctx, 'からあげ', 256, 184, 446, 126, FONT_JP, '900', {
      fill: ART.cream,
      stroke: '#70351f',
      strokeWidth: 16,
    });
    ctx.fillStyle = ART.cream;
    ctx.font = `900 39px ${FONT_JP}`;
    ctx.textAlign = 'center';
    ctx.fillText('外はカリッと、中はジューシー。', 256, 266);

    drawSteam(ctx, 256, 350, 0.8, '#fff8e7', 0.72, 1);

    // paper tray
    ctx.save();
    ctx.translate(256, 500);
    ctx.rotate(-0.05);
    ctx.fillStyle = '#a64e2e';
    roundRect(ctx, -188, -86, 376, 190, 28);
    ctx.fill();
    ctx.fillStyle = '#fff0d0';
    roundRect(ctx, -178, -96, 356, 182, 24);
    ctx.fill();
    ctx.fillStyle = ART.coral;
    roundRect(ctx, -178, -96, 356, 42, 20);
    ctx.fill();
    // lettuce
    ctx.fillStyle = '#75a94e';
    for (let i = 0; i < 6; i++) {
      ctx.beginPath();
      ctx.ellipse(-130 + i * 52, 8 + (i % 2) * 8, 48, 28, i * 0.4, 0, Math.PI * 2);
      ctx.fill();
    }
    drawKaraage(ctx, -102, -6, 0.86, -0.2);
    drawKaraage(ctx, 24, -24, 0.95, 0.15);
    drawKaraage(ctx, 130, 2, 0.82, 0.35);
    drawKaraage(ctx, -40, 26, 0.98, 0.05);
    drawKaraage(ctx, 88, 30, 0.8, -0.25);
    // lemon
    ctx.fillStyle = '#ffe36b';
    ctx.beginPath();
    ctx.arc(164, 42, 26, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#e8b73d';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(164, 42, 18, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();

    // price label
    roundRect(ctx, 326, 596, 154, 88, 22);
    ctx.fillStyle = ART.navy;
    ctx.fill();
    fittedText(ctx, '220円', 403, 630, 130, 48, FONT_JP, '900', { fill: ART.amber });
    fittedText(ctx, '5個入', 403, 666, 110, 24, FONT_JP, '700', { fill: ART.cream });
    ctx.fillStyle = ART.navy;
    ctx.font = `900 42px ${FONT_JP}`;
    ctx.textAlign = 'left';
    ctx.fillText('できたて、', 44, 626);
    ctx.fillText('揚げました。', 44, 674);
    paperEdge(ctx, w, h, 'rgba(110,50,25,0.24)');
  });
}

export function posterPoint() {
  return makeCanvasTexture(512, 720, (ctx, w, h) => {
    const g = ctx.createLinearGradient(0, 0, w, h);
    g.addColorStop(0, '#27466f');
    g.addColorStop(1, '#13233f');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = 'rgba(133,204,214,0.26)';
    ctx.lineWidth = 8;
    for (let i = 0; i < 6; i++) {
      ctx.beginPath();
      ctx.arc(430, 110, 70 + i * 48, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.fillStyle = ART.amber;
    drawStar(ctx, 112, 116, 64, 29);
    ctx.fill();
    ctx.fillStyle = ART.cream;
    ctx.font = `900 34px ${FONT_DISPLAY}`;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    spaced(ctx, 'HOSHI POINT', 206, 98, 4);
    ctx.font = `700 25px ${FONT_JP}`;
    ctx.fillStyle = '#b6d7e8';
    ctx.fillText('毎日、ちょっとおトク。', 206, 140);
    fittedText(ctx, 'ポイント', 44, 270, 420, 112, FONT_JP, '900', { align: 'left', fill: ART.cream });
    fittedText(ctx, '2倍デー', 44, 384, 424, 126, FONT_JP, '900', { align: 'left', fill: ART.amber });
    roundRect(ctx, 46, 456, 420, 104, 26);
    ctx.fillStyle = 'rgba(255,243,216,0.12)';
    ctx.fill();
    fittedText(ctx, '毎週 水曜日・日曜日', 256, 508, 372, 42, FONT_JP, '900', { fill: ART.cream });
    ctx.fillStyle = '#f27a6b';
    ctx.beginPath();
    ctx.arc(404, 618, 68, 0, Math.PI * 2);
    ctx.fill();
    fittedText(ctx, '会員', 404, 598, 96, 34, FONT_JP, '900', { fill: '#fff3d8' });
    fittedText(ctx, '募集中', 404, 642, 100, 34, FONT_JP, '900', { fill: '#fff3d8' });
    ctx.fillStyle = ART.cream;
    ctx.font = `700 28px ${FONT_JP}`;
    ctx.textAlign = 'left';
    ctx.fillText('アプリでかんたん登録', 48, 620);
    ctx.fillStyle = '#b6d7e8';
    ctx.font = `700 22px ${FONT_JP}`;
    ctx.fillText('HOSHI MART 公式アプリ', 48, 660);
    ctx.fillStyle = ART.tealBright;
    ctx.fillRect(0, 686, w, 34);
    tinyStarRow(ctx, 256, 703, 9, 42, 8, '#f4ffe9', 0.9);
    paperEdge(ctx);
  });
}

/* ------------------------------------------------------------------ */
/*  Hanging menu lightboxes & aisle signs                              */
/* ------------------------------------------------------------------ */

export function menuBoardTexture(kind) {
  return makeCanvasTexture(512, 448, (ctx, w, h) => {
    ctx.fillStyle = '#fff5df';
    ctx.fillRect(0, 0, w, h);

    if (kind === 'karaage') {
      const g = ctx.createLinearGradient(0, 0, 0, h);
      g.addColorStop(0, '#ffd770');
      g.addColorStop(1, '#ffaa42');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, w, h);
      roundRect(ctx, 28, 26, 190, 50, 25);
      ctx.fillStyle = ART.coral;
      ctx.fill();
      fittedText(ctx, 'HOT SNACK', 123, 52, 160, 27, FONT_DISPLAY, '900', { fill: '#fff5df' });
      fittedText(ctx, 'からあげ', 256, 132, 424, 102, FONT_JP, '900', {
        fill: ART.navy,
        stroke: '#fff0c2',
        strokeWidth: 9,
      });
      drawKaraage(ctx, 142, 286, 0.93, -0.16);
      drawKaraage(ctx, 248, 270, 1.02, 0.12);
      drawKaraage(ctx, 350, 302, 0.85, 0.34);
      ctx.fillStyle = ART.navy;
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.font = `900 41px ${FONT_JP}`;
      ctx.fillText('5個入', 44, 388);
      roundRect(ctx, 312, 350, 166, 70, 22);
      ctx.fillStyle = ART.coral;
      ctx.fill();
      fittedText(ctx, '220円', 395, 386, 138, 48, FONT_JP, '900', { fill: '#fff6e4' });
    } else if (kind === 'coffee') {
      ctx.fillStyle = '#3b2b36';
      ctx.fillRect(0, 0, w, h);
      roundRect(ctx, 28, 26, 224, 48, 24);
      ctx.fillStyle = ART.amber;
      ctx.fill();
      fittedText(ctx, 'HOSHI CAFE', 140, 51, 184, 29, FONT_DISPLAY, '900', { fill: '#3b2b36' });
      fittedText(ctx, 'ホットコーヒー', 36, 140, 326, 62, FONT_JP, '900', { align: 'left', fill: '#fff3d8' });
      fittedText(ctx, '120', 42, 262, 180, 138, FONT_DISPLAY, '900', { align: 'left', fill: ART.amber });
      fittedText(ctx, '円', 232, 286, 72, 66, FONT_JP, '900', { align: 'left', fill: '#fff3d8' });
      ctx.fillStyle = '#f2c8a2';
      ctx.font = `700 29px ${FONT_JP}`;
      ctx.textAlign = 'left';
      ctx.fillText('Sサイズ / 挽きたて', 45, 366);
      ctx.fillStyle = ART.mint;
      ctx.fillRect(44, 396, 280, 5);
      // cup illustration right
      ctx.save();
      ctx.translate(392, 270);
      ctx.fillStyle = '#fff3d8';
      ctx.beginPath();
      ctx.moveTo(-64, -42);
      ctx.lineTo(64, -42);
      ctx.lineTo(50, 102);
      ctx.quadraticCurveTo(0, 124, -50, 102);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = ART.coral;
      roundRect(ctx, -54, 10, 108, 44, 8);
      ctx.fill();
      roundRect(ctx, -70, -62, 140, 26, 11);
      ctx.fillStyle = '#2a1d27';
      ctx.fill();
      drawSteam(ctx, 0, -86, 0.42, '#fff3d8', 0.7, 0.5);
      ctx.restore();
    } else {
      ctx.fillStyle = '#0f6f76';
      ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = '#0b5762';
      ctx.beginPath();
      ctx.arc(420, 390, 210, 0, Math.PI * 2);
      ctx.fill();
      roundRect(ctx, 28, 26, 172, 48, 24);
      ctx.fillStyle = ART.amber;
      ctx.fill();
      fittedText(ctx, 'HOSHI DELI', 114, 51, 140, 27, FONT_DISPLAY, '900', { fill: ART.navy });
      fittedText(ctx, 'おでん', 36, 142, 290, 94, FONT_JP, '900', { align: 'left', fill: '#fff3d8' });
      ctx.fillStyle = '#bfe4dd';
      ctx.font = `700 29px ${FONT_JP}`;
      ctx.textAlign = 'left';
      ctx.fillText('だいこん 70円 / たまご 90円', 42, 208);
      ctx.fillStyle = '#fff3d8';
      ctx.font = `900 40px ${FONT_JP}`;
      ctx.fillText('全品 70円〜', 42, 286);
      // pot
      roundRect(ctx, 78, 332, 250, 74, 18);
      ctx.fillStyle = '#142737';
      ctx.fill();
      ctx.fillStyle = '#e8c078';
      ctx.beginPath();
      ctx.ellipse(203, 334, 126, 27, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#f7dba4';
      ctx.beginPath();
      ctx.ellipse(162, 332, 36, 17, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#fff3df';
      ctx.beginPath();
      ctx.ellipse(232, 336, 26, 18, -0.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#7b8088';
      ctx.beginPath();
      ctx.moveTo(268, 346);
      ctx.lineTo(292, 342);
      ctx.lineTo(284, 318);
      ctx.closePath();
      ctx.fill();
      drawSteam(ctx, 196, 308, 0.45, '#fff9ed', 0.75, 0.2);
      ctx.fillStyle = ART.coral;
      roundRect(ctx, 348, 36, 132, 92, 24);
      ctx.fill();
      fittedText(ctx, 'あったか', 414, 68, 110, 28, FONT_JP, '900', { fill: '#fff3d8' });
      fittedText(ctx, 'START', 414, 100, 100, 25, FONT_DISPLAY, '900', { fill: '#fff3d8' });
    }
    paperEdge(ctx, w, h, 'rgba(10,20,30,0.32)');
  });
}

export function aisleSignTexture(jp, en, accent = '#ee6658', bg = '#12263f') {
  return makeCanvasTexture(768, 216, (ctx, w, h) => {
    roundRect(ctx, 0, 0, w, h, 30);
    ctx.fillStyle = bg;
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,243,216,0.48)';
    ctx.lineWidth = 6;
    roundRect(ctx, 7, 7, w - 14, h - 14, 25);
    ctx.stroke();
    // accent tab
    ctx.save();
    roundRect(ctx, 0, 0, w, h, 30);
    ctx.clip();
    ctx.fillStyle = accent;
    ctx.fillRect(0, 0, 42, h);
    ctx.fillStyle = 'rgba(255,255,255,0.08)';
    ctx.fillRect(42, 0, w - 42, 58);
    ctx.restore();
    // star icon
    ctx.fillStyle = accent;
    ctx.beginPath();
    ctx.arc(114, 108, 43, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#fff5df';
    drawStar(ctx, 114, 108, 26, 11.5);
    ctx.fill();
    ctx.fillStyle = '#fff5df';
    ctx.font = `900 92px ${FONT_JP}`;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    const jpWidth = ctx.measureText(jp).width;
    const jpSize = Math.min(92, (92 * 420) / jpWidth);
    ctx.font = `900 ${jpSize}px ${FONT_JP}`;
    ctx.fillText(jp, 184, 96);
    ctx.fillStyle = accent;
    ctx.font = `900 31px ${FONT_DISPLAY}`;
    spaced(ctx, en, 188, 164, 5);
    ctx.fillStyle = 'rgba(255,245,223,0.46)';
    ctx.font = `700 26px ${FONT_JP}`;
    ctx.textAlign = 'right';
    ctx.fillText('HOSHI MART', 730, 164);
    // tiny dots
    ctx.fillStyle = 'rgba(255,245,223,0.45)';
    for (let i = 0; i < 3; i++) {
      ctx.beginPath();
      ctx.arc(704 + i * 18, 62, 4, 0, Math.PI * 2);
      ctx.fill();
    }
  });
}

export function coolerHeaderTexture() {
  return makeCanvasTexture(2048, 192, (ctx, w, h) => {
    const g = ctx.createLinearGradient(0, 0, w, 0);
    g.addColorStop(0, '#2e80b9');
    g.addColorStop(0.5, '#4fb8d0');
    g.addColorStop(1, '#2784bc');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);
    // snowflake motif
    const flake = (cx, cy, r, a) => {
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(a);
      ctx.strokeStyle = 'rgba(236,251,255,0.86)';
      ctx.lineWidth = 7;
      ctx.lineCap = 'round';
      for (let i = 0; i < 3; i++) {
        ctx.rotate(Math.PI / 3);
        ctx.beginPath();
        ctx.moveTo(-r, 0);
        ctx.lineTo(r, 0);
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(r * 0.6, 0);
        ctx.lineTo(r * 0.82, -r * 0.22);
        ctx.moveTo(-r * 0.6, 0);
        ctx.lineTo(-r * 0.82, r * 0.22);
        ctx.stroke();
      }
      ctx.restore();
    };
    flake(118, 96, 50, 0.1);
    flake(1930, 90, 46, 0.4);
    for (let i = 0; i < 9; i++) {
      ctx.fillStyle = 'rgba(235,251,255,0.28)';
      ctx.beginPath();
      ctx.arc(282 + i * 188, 26 + (i % 2) * 128, 4.5, 0, Math.PI * 2);
      ctx.fill();
    }
    fittedText(ctx, 'つめたいお飲み物', 1024, 84, 1180, 92, FONT_JP, '900', { fill: '#f7fdff' });
    ctx.fillStyle = '#0c415f';
    ctx.font = `900 33px ${FONT_DISPLAY}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    spaced(ctx, 'COLD DRINKS  ·  ICE COLD  ·  HOSHI SELECTION', 1024, 154, 4, 'center');
  });
}

export function chillerHeaderTexture() {
  return makeCanvasTexture(1024, 192, (ctx, w, h) => {
    ctx.fillStyle = '#fff1d2';
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = ART.teal;
    ctx.fillRect(0, 0, 24, h);
    ctx.fillStyle = ART.coral;
    ctx.fillRect(24, 0, 10, h);
    ctx.fillStyle = ART.amber;
    ctx.fillRect(1000, 0, 24, h);
    fittedText(ctx, 'おにぎり・お弁当', 512, 82, 730, 88, FONT_JP, '900', { fill: ART.navy });
    ctx.fillStyle = ART.coral;
    ctx.font = `900 29px ${FONT_DISPLAY}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    spaced(ctx, 'FRESH DELI  ·  HANDMADE EVERY MORNING', 512, 150, 4, 'center');
    ctx.fillStyle = ART.amber;
    drawStar(ctx, 108, 96, 38, 17);
    ctx.fill();
    ctx.fillStyle = ART.teal;
    drawStar(ctx, 911, 96, 34, 15);
    ctx.fill();
  });
}

export function staffDoorTexture() {
  return makeCanvasTexture(512, 224, (ctx, w, h) => {
    roundRect(ctx, 6, 6, w - 12, h - 12, 26);
    ctx.fillStyle = '#f7ead0';
    ctx.fill();
    ctx.strokeStyle = ART.navy;
    ctx.lineWidth = 10;
    roundRect(ctx, 8, 8, w - 16, h - 16, 24);
    ctx.stroke();
    fittedText(ctx, 'STAFF ONLY', 256, 84, 400, 68, FONT_DISPLAY, '900', { fill: ART.navy });
    ctx.fillStyle = ART.coral;
    ctx.font = `900 33px ${FONT_JP}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('関係者以外立入禁止', 256, 152);
    ctx.fillStyle = ART.teal;
    ctx.fillRect(58, 184, 396, 8);
  });
}

export function posScreenTexture() {
  return makeCanvasTexture(512, 384, (ctx, w, h) => {
    ctx.fillStyle = '#0f2b40';
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#27b3ab';
    ctx.fillRect(0, 0, w, 66);
    ctx.fillStyle = '#fff7e5';
    ctx.font = `900 33px ${FONT_DISPLAY}`;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText('HOSHI POS', 24, 34);
    ctx.fillStyle = '#0d5a65';
    fittedText(ctx, 'レジ 01', 462, 34, 130, 28, FONT_JP, '700', { align: 'right', fill: '#cbfaf3' });
    // items list
    const rows = [
      ['からあげ (5個)', '¥220'],
      ['ホットコーヒー', '¥120'],
      ['おにぎり 鮭', '¥150'],
      ['抹茶ラテ', '¥180'],
    ];
    ctx.font = `700 24px ${FONT_JP}`;
    rows.forEach((r, i) => {
      ctx.fillStyle = i % 2 ? '#143b56' : '#102f47';
      roundRect(ctx, 22, 86 + i * 42, 468, 36, 8);
      ctx.fill();
      ctx.fillStyle = '#e4f4f4';
      ctx.textAlign = 'left';
      ctx.fillText(r[0], 38, 105 + i * 42);
      ctx.textAlign = 'right';
      ctx.fillText(r[1], 472, 105 + i * 42);
    });
    ctx.fillStyle = '#ffd05c';
    ctx.fillRect(22, 262, 468, 4);
    ctx.fillStyle = '#fff7e5';
    ctx.font = `900 27px ${FONT_JP}`;
    ctx.textAlign = 'left';
    ctx.fillText('合計', 32, 302);
    ctx.fillStyle = '#ffd05c';
    ctx.font = `900 66px ${FONT_DISPLAY}`;
    ctx.textAlign = 'right';
    ctx.fillText('¥670', 478, 300);
    roundRect(ctx, 128, 328, 360, 40, 14);
    ctx.fillStyle = '#2bb6a9';
    ctx.fill();
    fittedText(ctx, 'お会計  ·  CASH / IC', 308, 349, 320, 23, FONT_JP, '900', { fill: '#082735' });
  });
}

/* ------------------------------------------------------------------ */
/*  Store floor guide                                                  */
/* ------------------------------------------------------------------ */

export function storeFloorTexture() {
  return makeCanvasTexture(1600, 1180, (ctx, w, h) => {
    // warm vinyl tile base
    ctx.fillStyle = '#efe3cc';
    ctx.fillRect(0, 0, w, h);
    const rnd = mulberry32(77);
    const tw = 80;
    const th = 80;
    for (let y = 0; y < h; y += th) {
      for (let x = 0; x < w; x += tw) {
        const c = (Math.floor(x / tw) + Math.floor(y / th)) % 2 === 0 ? '#f5ebd8' : '#ecdfc7';
        ctx.fillStyle = c;
        ctx.fillRect(x, y, tw, th);
        ctx.fillStyle = `rgba(120,105,85,${0.025 + rnd() * 0.025})`;
        ctx.fillRect(x, y, tw, th);
        ctx.strokeStyle = 'rgba(155,138,112,0.38)';
        ctx.lineWidth = 3;
        ctx.strokeRect(x + 1.5, y + 1.5, tw - 3, th - 3);
      }
    }

    // soft warm entrance light pool
    const glow = ctx.createRadialGradient(930, 1120, 20, 930, 1060, 500);
    glow.addColorStop(0, 'rgba(255,250,232,0.5)');
    glow.addColorStop(1, 'rgba(255,250,232,0)');
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, w, h);

    // teal guidance lane from entrance up the central aisle
    ctx.save();
    ctx.fillStyle = '#3a9f98';
    ctx.beginPath();
    roundRect(ctx, 836, 838, 188, 322, 44);
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,247,228,0.82)';
    ctx.lineWidth = 7;
    ctx.setLineDash([22, 16]);
    roundRect(ctx, 856, 862, 148, 278, 34);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.restore();

    // tactile paving at threshold
    ctx.fillStyle = '#e8b84b';
    ctx.fillRect(798, 1128, 264, 52);
    ctx.fillStyle = 'rgba(130,84,15,0.42)';
    for (let i = 0; i < 11; i++) {
      for (let j = 0; j < 2; j++) {
        ctx.beginPath();
        ctx.arc(816 + i * 23, 1141 + j * 24, 4.5, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // chevrons up the lane
    const chevron = (x, y, dir, color) => {
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(dir === 'up' ? 0 : -Math.PI / 2);
      ctx.strokeStyle = color;
      ctx.lineWidth = 15;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.beginPath();
      ctx.moveTo(-42, 20);
      ctx.lineTo(0, -24);
      ctx.lineTo(42, 20);
      ctx.stroke();
      ctx.restore();
    };
    chevron(930, 1070, 'up', '#fff6df');
    chevron(930, 994, 'up', '#fff6df');
    chevron(930, 920, 'up', '#fff6df');
    // turn toward the register
    ctx.save();
    ctx.translate(1002, 868);
    ctx.strokeStyle = '#fff6df';
    ctx.lineWidth = 14;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(0, 20);
    ctx.lineTo(0, -18);
    ctx.lineTo(1086 - 1002, -18);
    ctx.stroke();
    ctx.fillStyle = '#fff6df';
    ctx.beginPath();
    ctx.moveTo(1136, 850);
    ctx.lineTo(1084, 824);
    ctx.lineTo(1084, 876);
    ctx.closePath();
    ctx.fill();
    ctx.restore();

    // welcome copy on the floor
    ctx.fillStyle = 'rgba(255,248,231,0.92)';
    ctx.font = `900 31px ${FONT_JP}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('ようこそ ほしマートへ', 930, 1112);

    // star emblem in front of the fresh deli corner
    ctx.save();
    ctx.translate(604, 590);
    ctx.globalAlpha = 0.42;
    ctx.strokeStyle = '#168a8b';
    ctx.lineWidth = 10;
    ctx.beginPath();
    ctx.arc(0, 0, 110, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = '#1a9995';
    drawStar(ctx, 0, 0, 72, 32);
    ctx.fill();
    ctx.restore();

    // queue footsteps toward register
    const footprint = (x, y, side, angle, color) => {
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(angle + side * 0.08);
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.ellipse(side * 17, 0, 14, 31, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.ellipse(side * 18, 42, 11, 16, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    };
    const steps = [
      [1050, 902, '#e86355'],
      [1154, 882, '#ea9245'],
      [1256, 862, '#e8b54b'],
      [1358, 842, '#3ca8a0'],
      [1460, 822, '#3ca8a0'],
    ];
    steps.forEach(([x, y, color], i) => {
      const a = -0.18;
      ctx.save();
      ctx.globalAlpha = 0.86;
      footprint(x, y, -1, a, color);
      footprint(x + 42, y + 6, 1, a, color);
      ctx.restore();
      ctx.strokeStyle = 'rgba(255,248,231,0.75)';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(x + 20, y + 14, 46, 0, Math.PI * 2);
      ctx.stroke();
    });

    // register callout on the floor
    ctx.save();
    ctx.translate(1372, 756);
    ctx.rotate(-0.09);
    roundRect(ctx, -126, -40, 252, 80, 26);
    ctx.fillStyle = '#14324b';
    ctx.fill();
    ctx.strokeStyle = '#fff1d4';
    ctx.lineWidth = 5;
    roundRect(ctx, -120, -34, 240, 68, 22);
    ctx.stroke();
    fittedText(ctx, 'レジはこちら', 0, 1, 206, 41, FONT_JP, '900', { fill: '#fff1d4' });
    ctx.restore();

    // warm contact shadows under the shelving rows (very subtle)
    const shelfShadows = [
      [-5.18, -1.35],
      [-4.5, -1.35],
      [-3.96, -1.35],
      [-3.28, -1.35],
      [-2.85, -1.35],
      [-2.17, -1.35],
      [0.55, -1.3],
      [1.25, -1.3],
    ];
    ctx.save();
    for (const [wx] of shelfShadows) {
      const px = ((wx + 6.42) / 9.54) * w;
      const g2 = ctx.createLinearGradient(px - 30, 0, px + 30, 0);
      g2.addColorStop(0, 'rgba(60,45,30,0)');
      g2.addColorStop(0.5, 'rgba(60,45,30,0.1)');
      g2.addColorStop(1, 'rgba(60,45,30,0)');
      ctx.fillStyle = g2;
      ctx.fillRect(px - 30, 160, 60, 760);
    }
    ctx.restore();

    // subtle wear / reflection variation
    for (let i = 0; i < 160; i++) {
      const x = rnd() * w;
      const y = rnd() * h;
      ctx.fillStyle = `rgba(255,250,235,${rnd() * 0.06})`;
      ctx.beginPath();
      ctx.ellipse(x, y, 8 + rnd() * 30, 3 + rnd() * 8, rnd() * 3, 0, Math.PI * 2);
      ctx.fill();
    }
  });
}

/* ------------------------------------------------------------------ */
/*  Outside pavers, plaques, backdrop                                  */
/* ------------------------------------------------------------------ */

export function paverTexture(seed = 1, palette = ['#3e4b63', '#44516a', '#38445a', '#4a5872']) {
  return makeCanvasTexture(512, 512, (ctx, w, h) => {
    const rnd = mulberry32(seed);
    ctx.fillStyle = '#1a2237';
    ctx.fillRect(0, 0, w, h);
    const n = 4;
    const g = 5;
    const cell = (w - g * n) / n;
    for (let j = 0; j < n; j++) {
      for (let i = 0; i < n; i++) {
        const x = g + i * (cell + g);
        const y = g + j * (cell + g);
        ctx.fillStyle = palette[Math.floor(rnd() * palette.length)];
        roundRect(ctx, x, y, cell, cell, 7);
        ctx.fill();
        // top bevel light
        const lg = ctx.createLinearGradient(x, y, x, y + cell);
        lg.addColorStop(0, 'rgba(202,225,255,0.22)');
        lg.addColorStop(0.2, 'rgba(202,225,255,0.04)');
        lg.addColorStop(1, 'rgba(5,10,24,0.2)');
        ctx.fillStyle = lg;
        roundRect(ctx, x, y, cell, cell, 7);
        ctx.fill();
        // speckles
        for (let k = 0; k < 18; k++) {
          ctx.fillStyle = k % 2 ? 'rgba(210,228,255,0.11)' : 'rgba(9,15,30,0.14)';
          ctx.beginPath();
          ctx.arc(x + rnd() * cell, y + rnd() * cell, 1 + rnd() * 2.2, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    }
    // faint damp mottling
    for (let k = 0; k < 12; k++) {
      const x = rnd() * w;
      const y = rnd() * h;
      const r = 30 + rnd() * 70;
      const rg = ctx.createRadialGradient(x, y, 0, x, y, r);
      rg.addColorStop(0, 'rgba(15,26,48,0.22)');
      rg.addColorStop(1, 'rgba(15,26,48,0)');
      ctx.fillStyle = rg;
      ctx.fillRect(x - r, y - r, r * 2, r * 2);
    }
  }, { wrapS: THREE.RepeatWrapping, wrapT: THREE.RepeatWrapping });
}

export function asphaltTexture() {
  return makeCanvasTexture(
    512,
    512,
    (ctx, w, h) => {
      const rnd = mulberry32(311);
      const g = ctx.createLinearGradient(0, 0, w, h);
      g.addColorStop(0, '#20283d');
      g.addColorStop(0.5, '#1b2235');
      g.addColorStop(1, '#1d253a');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, w, h);
      // broad damp patches
      for (let i = 0; i < 12; i++) {
        const x = rnd() * w;
        const y = rnd() * h;
        const r = 40 + rnd() * 90;
        const rg = ctx.createRadialGradient(x, y, 0, x, y, r);
        const dark = rnd() > 0.45;
        rg.addColorStop(0, dark ? 'rgba(9,14,27,0.34)' : 'rgba(62,74,103,0.18)');
        rg.addColorStop(1, dark ? 'rgba(9,14,27,0)' : 'rgba(62,74,103,0)');
        ctx.fillStyle = rg;
        ctx.fillRect(x - r, y - r, r * 2, r * 2);
      }
      // aggregate speckles
      for (let i = 0; i < 5200; i++) {
        const x = rnd() * w;
        const y = rnd() * h;
        const a = 0.03 + rnd() * 0.07;
        ctx.fillStyle = rnd() > 0.5 ? `rgba(160,180,220,${a})` : `rgba(4,8,18,${a + 0.05})`;
        const s = 1 + rnd() * 1.8;
        ctx.fillRect(x, y, s, s);
      }
      // a few hairline cracks & tar seams
      ctx.strokeStyle = 'rgba(7,11,22,0.42)';
      ctx.lineWidth = 1.6;
      for (let i = 0; i < 4; i++) {
        let x = rnd() * w;
        let y = rnd() * h;
        ctx.beginPath();
        ctx.moveTo(x, y);
        for (let k = 0; k < 9; k++) {
          x += (rnd() - 0.5) * 45;
          y += 12 + rnd() * 32;
          ctx.lineTo(x, y);
        }
        ctx.stroke();
      }
      // faint tar patch rectangle
      ctx.fillStyle = 'rgba(10,15,29,0.2)';
      roundRect(ctx, 290, 160, 128, 70, 8);
      ctx.fill();
      ctx.strokeStyle = 'rgba(7,11,21,0.34)';
      ctx.lineWidth = 3;
      ctx.stroke();
    },
    { wrapS: THREE.RepeatWrapping, wrapT: THREE.RepeatWrapping, repeat: [6, 6] },
  );
}

export function basePlaqueTexture() {
  return makeCanvasTexture(1536, 168, (ctx, w, h) => {
    const g = ctx.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0, '#1a223d');
    g.addColorStop(0.5, '#0f1730');
    g.addColorStop(1, '#0a1022');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = '#c7a561';
    ctx.lineWidth = 4;
    roundRect(ctx, 12, 12, w - 24, h - 24, 14);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(199,165,97,0.35)';
    ctx.lineWidth = 2;
    roundRect(ctx, 22, 22, w - 44, h - 44, 8);
    ctx.stroke();
    ctx.fillStyle = '#e8b958';
    drawStar(ctx, 88, 84, 35, 15.5);
    ctx.fill();
    drawStar(ctx, 1448, 84, 35, 15.5);
    ctx.fill();
    ctx.fillStyle = '#f0cf8a';
    ctx.font = `900 56px ${FONT_JP}`;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText('雨夜のコンビニ', 152, 84);
    ctx.fillStyle = '#a9bdd4';
    ctx.font = `700 32px ${FONT_DISPLAY}`;
    spaced(ctx, 'HOSHI MART CORNER', 602, 86, 4);
    ctx.fillStyle = '#c7a561';
    ctx.font = `700 28px ${FONT_JP}`;
    ctx.textAlign = 'right';
    ctx.fillText('星町三丁目  ·  No. 07  ·  1:50', 1386, 86);
    ctx.fillStyle = 'rgba(255,243,216,0.25)';
    ctx.fillRect(152, 128, 1234, 2);
  });
}

export function baseSidePlateTexture() {
  return makeCanvasTexture(256, 256, (ctx, w, h) => {
    ctx.fillStyle = '#0e1730';
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = '#c7a561';
    ctx.lineWidth = 10;
    roundRect(ctx, 12, 12, w - 24, h - 24, 28);
    ctx.stroke();
    ctx.fillStyle = '#e8b958';
    drawStar(ctx, 128, 106, 62, 27);
    ctx.fill();
    ctx.fillStyle = '#d5b77e';
    ctx.font = `900 35px ${FONT_DISPLAY}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    spaced(ctx, 'HOSHI', 128, 186, 4, 'center');
    ctx.font = `700 22px ${FONT_JP}`;
    ctx.fillText('CORNER DIORAMA', 128, 222);
  });
}

export function backdropTexture() {
  return makeCanvasTexture(512, 1024, (ctx, w, h) => {
    const g = ctx.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0, '#091126');
    g.addColorStop(0.36, '#112040');
    g.addColorStop(0.68, '#1a2e54');
    g.addColorStop(1, '#0a1226');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);
    // soft ambient aurora / city glow
    let rg = ctx.createRadialGradient(w * 0.62, h * 0.48, 0, w * 0.62, h * 0.48, w * 0.72);
    rg.addColorStop(0, 'rgba(43,103,165,0.44)');
    rg.addColorStop(0.45, 'rgba(35,64,128,0.25)');
    rg.addColorStop(1, 'rgba(10,16,38,0)');
    ctx.fillStyle = rg;
    ctx.fillRect(0, 0, w, h);
    rg = ctx.createRadialGradient(w * 0.86, h * 0.68, 0, w * 0.86, h * 0.68, w * 0.38);
    rg.addColorStop(0, 'rgba(104,62,143,0.3)');
    rg.addColorStop(1, 'rgba(40,25,70,0)');
    ctx.fillStyle = rg;
    ctx.fillRect(0, 0, w, h);
    // fine grain to prevent banding
    const rnd = mulberry32(9);
    for (let i = 0; i < 1400; i++) {
      ctx.fillStyle = `rgba(255,255,255,${rnd() * 0.025})`;
      ctx.fillRect(rnd() * w, rnd() * h, 2, 2);
    }
  });
}

export function underBaseGlowTexture() {
  return makeCanvasTexture(512, 512, (ctx, w, h) => {
    ctx.clearRect(0, 0, w, h);
    const g = ctx.createRadialGradient(w / 2, h / 2, 30, w / 2, h / 2, w / 2);
    g.addColorStop(0, 'rgba(70,126,212,0.42)');
    g.addColorStop(0.42, 'rgba(41,78,158,0.23)');
    g.addColorStop(0.75, 'rgba(34,47,110,0.08)');
    g.addColorStop(1, 'rgba(10,15,40,0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);
  });
}
