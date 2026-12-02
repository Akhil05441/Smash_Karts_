export const STAGE_WIDTH = 2100;
export const STAGE_HEIGHT = 1220;

export const MATCH_BOX_WIDTH = 256;
export const MATCH_BOX_HEIGHT = 136;

export const CENTER_COL_X = 690;
export const CENTER_COL_WIDTH = 720;
export const R3_BOX_WIDTH = 720;
export const R3_BOX_HEIGHT = 76;

export interface BoxRect {
  x: number;
  y: number;
  w: number;
  h: number;
  cx: number;
  cy: number;
}

export interface ConnectorPath {
  id: string;
  fromMatchId: string;
  toMatchId: string;
  toSlot: 'teamA' | 'teamB';
  d: string;
}

const R1_Y_COORDS = [56, 240, 424, 608, 792, 976];
const R2_Y_COORDS = [148, 516, 884];
const R3_Y_COORDS = [62, 156, 250];

export const R1_LEFT_X = 24;
export const R2_LEFT_X = 356;
export const R2_RIGHT_X = 1488;
export const R1_RIGHT_X = 1820;

export const MATCH_RECTS: Record<string, BoxRect> = (() => {
  const rects: Record<string, BoxRect> = {};

  for (let i = 0; i < 6; i++) {
    const y = R1_Y_COORDS[i];
    rects[`R1-L${i + 1}`] = {
      x: R1_LEFT_X,
      y,
      w: MATCH_BOX_WIDTH,
      h: MATCH_BOX_HEIGHT,
      cx: R1_LEFT_X + MATCH_BOX_WIDTH / 2,
      cy: y + MATCH_BOX_HEIGHT / 2,
    };
    rects[`R1-R${i + 1}`] = {
      x: R1_RIGHT_X,
      y,
      w: MATCH_BOX_WIDTH,
      h: MATCH_BOX_HEIGHT,
      cx: R1_RIGHT_X + MATCH_BOX_WIDTH / 2,
      cy: y + MATCH_BOX_HEIGHT / 2,
    };
  }

  for (let i = 0; i < 3; i++) {
    const y = R2_Y_COORDS[i];
    rects[`R2-L${i + 1}`] = {
      x: R2_LEFT_X,
      y,
      w: MATCH_BOX_WIDTH,
      h: MATCH_BOX_HEIGHT,
      cx: R2_LEFT_X + MATCH_BOX_WIDTH / 2,
      cy: y + MATCH_BOX_HEIGHT / 2,
    };
    rects[`R2-R${i + 1}`] = {
      x: R2_RIGHT_X,
      y,
      w: MATCH_BOX_WIDTH,
      h: MATCH_BOX_HEIGHT,
      cx: R2_RIGHT_X + MATCH_BOX_WIDTH / 2,
      cy: y + MATCH_BOX_HEIGHT / 2,
    };
  }

  for (let i = 0; i < 3; i++) {
    const y = R3_Y_COORDS[i];
    rects[`R3-${i + 1}`] = {
      x: CENTER_COL_X,
      y,
      w: R3_BOX_WIDTH,
      h: R3_BOX_HEIGHT,
      cx: CENTER_COL_X + R3_BOX_WIDTH / 2,
      cy: y + R3_BOX_HEIGHT / 2,
    };
  }

  return rects;
})();

function makeSmoothCubic(x1: number, y1: number, x2: number, y2: number): string {
  const dx = Math.abs(x2 - x1);
  const c1x = x1 < x2 ? x1 + dx * 0.55 : x1 - dx * 0.55;
  const c2x = x1 < x2 ? x2 - dx * 0.55 : x2 + dx * 0.55;
  return `M ${x1} ${y1} C ${c1x} ${y1}, ${c2x} ${y2}, ${x2} ${y2}`;
}

export const BRACKET_CONNECTORS: ConnectorPath[] = (() => {
  const paths: ConnectorPath[] = [];

  // R1 Left -> R2 Left
  for (let i = 0; i < 6; i++) {
    const fromId = `R1-L${i + 1}`;
    const toIdx = Math.floor(i / 2) + 1;
    const toId = `R2-L${toIdx}`;
    const slot: 'teamA' | 'teamB' = i % 2 === 0 ? 'teamA' : 'teamB';
    const from = MATCH_RECTS[fromId];
    const to = MATCH_RECTS[toId];
    const x1 = from.x + from.w;
    const y1 = from.cy;
    const x2 = to.x;
    const y2 = slot === 'teamA' ? to.y + 28 : to.y + to.h - 28;
    paths.push({
      id: `${fromId}->${toId}`,
      fromMatchId: fromId,
      toMatchId: toId,
      toSlot: slot,
      d: makeSmoothCubic(x1, y1, x2, y2),
    });
  }

  // R1 Right -> R2 Right
  for (let i = 0; i < 6; i++) {
    const fromId = `R1-R${i + 1}`;
    const toIdx = Math.floor(i / 2) + 1;
    const toId = `R2-R${toIdx}`;
    const slot: 'teamA' | 'teamB' = i % 2 === 0 ? 'teamA' : 'teamB';
    const from = MATCH_RECTS[fromId];
    const to = MATCH_RECTS[toId];
    const x1 = from.x;
    const y1 = from.cy;
    const x2 = to.x + to.w;
    const y2 = slot === 'teamA' ? to.y + 28 : to.y + to.h - 28;
    paths.push({
      id: `${fromId}->${toId}`,
      fromMatchId: fromId,
      toMatchId: toId,
      toSlot: slot,
      d: makeSmoothCubic(x1, y1, x2, y2),
    });
  }

  // R2 Left -> R3 Center (left edge)
  for (let i = 1; i <= 3; i++) {
    const fromId = `R2-L${i}`;
    const toId = `R3-${i}`;
    const from = MATCH_RECTS[fromId];
    const to = MATCH_RECTS[toId];
    paths.push({
      id: `${fromId}->${toId}`,
      fromMatchId: fromId,
      toMatchId: toId,
      toSlot: 'teamA',
      d: makeSmoothCubic(from.x + from.w, from.cy, to.x, to.cy),
    });
  }

  // R2 Right -> R3 Center (right edge)
  for (let i = 1; i <= 3; i++) {
    const fromId = `R2-R${i}`;
    const toId = `R3-${i}`;
    const from = MATCH_RECTS[fromId];
    const to = MATCH_RECTS[toId];
    paths.push({
      id: `${fromId}->${toId}`,
      fromMatchId: fromId,
      toMatchId: toId,
      toSlot: 'teamB',
      d: makeSmoothCubic(from.x, from.cy, to.x + to.w, to.cy),
    });
  }

  return paths;
})();

export const FINAL_LEAGUE_Y = 362;
export const R3_TO_LEAGUE_LINES: Array<{
  id: string;
  fromMatchId: string;
  d: string;
}> = [
  {
    id: 'R3-1->LEAGUE',
    fromMatchId: 'R3-1',
    d: `M ${CENTER_COL_X + 18} ${MATCH_RECTS['R3-1'].cy} L ${CENTER_COL_X - 18} ${MATCH_RECTS['R3-1'].cy} L ${CENTER_COL_X - 18} ${FINAL_LEAGUE_Y + 34} L ${CENTER_COL_X} ${FINAL_LEAGUE_Y + 34}`,
  },
  {
    id: 'R3-2->LEAGUE',
    fromMatchId: 'R3-2',
    d: `M ${CENTER_COL_X + R3_BOX_WIDTH - 18} ${MATCH_RECTS['R3-2'].cy} L ${CENTER_COL_X + R3_BOX_WIDTH + 18} ${MATCH_RECTS['R3-2'].cy} L ${CENTER_COL_X + R3_BOX_WIDTH + 18} ${FINAL_LEAGUE_Y + 34} L ${CENTER_COL_X + R3_BOX_WIDTH} ${FINAL_LEAGUE_Y + 34}`,
  },
  {
    id: 'R3-3->LEAGUE',
    fromMatchId: 'R3-3',
    d: `M ${CENTER_COL_X + R3_BOX_WIDTH / 2} ${MATCH_RECTS['R3-3'].y + R3_BOX_HEIGHT} L ${CENTER_COL_X + R3_BOX_WIDTH / 2} ${FINAL_LEAGUE_Y}`,
  },
];
