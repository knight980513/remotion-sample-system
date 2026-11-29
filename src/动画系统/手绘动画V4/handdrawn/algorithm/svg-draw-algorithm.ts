import { svgPathProperties } from 'svg-path-properties';

// ====== 路径基本信息 ======

export interface PathInfo {
  d: string;
  length: number;
  startX: number;
  centerX: number;
  centerY: number;
  bbox: { minX: number; minY: number; maxX: number; maxY: number };
}

export interface AnimGroup {
  paths: PathInfo[];
  isMajor: boolean;
  startX: number;
  centerX: number;
  centerY: number;
}

export interface GroupTiming {
  startFrame: number;
  duration: number;
}

export interface AnimPlan {
  groups: AnimGroup[];
  groupTimings: GroupTiming[];
  totalDrawFrames: number;
  shortRevealFrame: number | null;
}

// ====== 时长映射 ======

export function getDrawDuration(plen: number): number {
  if (plen < 20) return 3;
  if (plen < 100) return 5;
  if (plen < 500) return 8;
  if (plen < 2000) return 12;
  if (plen < 10000) return 20;
  return 35;
}

// ====== 路径采样 ======

function samplePath(d: string, tf: { tx: number; ty: number; sx: number; sy: number }): { points: { x: number; y: number }[]; length: number } {
  const props = new svgPathProperties(d);
  const totalLength = props.getTotalLength();
  const count = Math.min(100, Math.max(10, Math.ceil(totalLength / 5)));
  const points: { x: number; y: number }[] = [];
  for (let i = 0; i <= count; i++) {
    const pt = props.getPointAtLength((i / count) * totalLength);
    points.push({ x: pt.x * tf.sx + tf.tx, y: pt.y * tf.sy + tf.ty });
  }
  return { points, length: totalLength };
}

export function computePathInfo(d: string, transform?: { tx: number; ty: number; sx: number; sy: number }): PathInfo {
  const tf = transform || { tx: 0, ty: 0, sx: 1, sy: 1 };
  const { points, length } = samplePath(d, tf);
  let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
  let sumX = 0, sumY = 0;
  for (const p of points) {
    if (p.x < minX) minX = p.x;
    if (p.y < minY) minY = p.y;
    if (p.x > maxX) maxX = p.x;
    if (p.y > maxY) maxY = p.y;
    sumX += p.x; sumY += p.y;
  }
  return {
    d,
    length,
    startX: points[0].x,
    centerX: sumX / points.length,
    centerY: sumY / points.length,
    bbox: { minX, minY, maxX, maxY },
  };
}

// ====== 3×3 网格覆盖 ======

export function ensureGridCoverage(
  allPaths: PathInfo[],
  viewBox: { width: number; height: number },
  topN: number,
  gridCols: number,
  gridRows: number,
): Set<number> {
  const major = new Set<number>();
  const cellW = viewBox.width / gridCols;
  const cellH = viewBox.height / gridRows;
  const covered = new Set<string>();

  for (let i = 0; i < Math.min(topN, allPaths.length); i++) {
    major.add(i);
    const p = allPaths[i];
    const cx = Math.min(gridCols - 1, Math.max(0, Math.floor(p.centerX / cellW)));
    const cy = Math.min(gridRows - 1, Math.max(0, Math.floor(p.centerY / cellH)));
    covered.add(`${cx},${cy}`);
  }

  for (let row = 0; row < gridRows; row++) {
    for (let col = 0; col < gridCols; col++) {
      const key = `${col},${row}`;
      if (covered.has(key)) continue;
      for (let i = topN; i < allPaths.length; i++) {
        if (major.has(i)) continue;
        const p = allPaths[i];
        const cx = Math.min(gridCols - 1, Math.max(0, Math.floor(p.centerX / cellW)));
        const cy = Math.min(gridRows - 1, Math.max(0, Math.floor(p.centerY / cellH)));
        if (cx === col && cy === row) {
          major.add(i);
          covered.add(key);
          break;
        }
      }
    }
  }

  return major;
}

// ====== 贪心聚类 ======

export function greedyCluster(
  paths: PathInfo[],
  targetClusters: number,
): PathInfo[][] {
  if (paths.length <= targetClusters || targetClusters <= 0) {
    return paths.length > 0 ? [paths] : [];
  }

  interface Cluster {
    paths: PathInfo[];
    centerX: number;
    centerY: number;
  }

  const clusters: Cluster[] = paths.map(p => ({
    paths: [p],
    centerX: p.centerX,
    centerY: p.centerY,
  }));

  while (clusters.length > targetClusters) {
    let minDist = Infinity;
    let minI = 0, minJ = 1;
    for (let i = 0; i < clusters.length; i++) {
      for (let j = i + 1; j < clusters.length; j++) {
        const dx = clusters[i].centerX - clusters[j].centerX;
        const dy = clusters[i].centerY - clusters[j].centerY;
        const dist = dx * dx + dy * dy;
        if (dist < minDist) {
          minDist = dist;
          minI = i;
          minJ = j;
        }
      }
    }

    const merged = clusters[minI];
    const other = clusters[minJ];
    merged.paths.push(...other.paths);
    let sumX = 0, sumY = 0;
    for (const p of merged.paths) { sumX += p.centerX; sumY += p.centerY; }
    const total = merged.paths.length;
    merged.centerX = sumX / total;
    merged.centerY = sumY / total;

    clusters.splice(minJ, 1);
  }

  return clusters.map(c => c.paths);
}

// ====== 主入口 ======

export function buildAnimPlan(
  pathInfos: PathInfo[],
  mode: 'full' | 'filtered' | 'clustered' | 'sequential-clustered',
  viewBox: { width: number; height: number },
  options?: {
    filtered?: { longPathCount: number; revealAfterNth: number; fadeInDuration: number };
    clustered?: { targetGroups: number };
    sequentialClustered?: { proximityThreshold: number };
    groupDuration?: number;
  },
): AnimPlan {
  const lengthSorted = [...pathInfos].sort((a, b) => b.length - a.length);

  // ── full ──
  if (mode === 'full') {
    const sorted = [...pathInfos].sort((a, b) => a.startX - b.startX);
    const groups: AnimGroup[] = sorted.map(p => ({
      paths: [p], isMajor: true,
      startX: p.startX, centerX: p.centerX, centerY: p.centerY,
    }));
    let cur = 0;
    const groupTimings: GroupTiming[] = groups.map(g => {
      const d = options?.groupDuration ?? getDrawDuration(g.paths[0].length);
      const t = { startFrame: cur, duration: d };
      cur += d;
      return t;
    });
    return { groups, groupTimings, totalDrawFrames: cur, shortRevealFrame: null };
  }

  // ── filtered ──
  if (mode === 'filtered') {
    const fOpt = options?.filtered || { longPathCount: 80, revealAfterNth: 70, fadeInDuration: 10 };
    const majorSet = ensureGridCoverage(lengthSorted, viewBox, fOpt.longPathCount, 3, 3);
    const major: PathInfo[] = [];
    const minor: PathInfo[] = [];
    lengthSorted.forEach((p, i) => { if (majorSet.has(i)) major.push(p); else minor.push(p); });

    major.sort((a, b) => a.startX - b.startX);

    const groups: AnimGroup[] = major.map(p => ({
      paths: [p], isMajor: true,
      startX: p.startX, centerX: p.centerX, centerY: p.centerY,
    }));

    let cur = 0;
    const groupTimings: GroupTiming[] = groups.map(g => {
      const d = options?.groupDuration ?? getDrawDuration(g.paths[0].length);
      const t = { startFrame: cur, duration: d };
      cur += d;
      return t;
    });

    const revealIdx = Math.min(fOpt.revealAfterNth, groups.length);
    const revealFrame = revealIdx > 0 ? groupTimings[revealIdx - 1].startFrame + groupTimings[revealIdx - 1].duration : 0;

    if (minor.length > 0) {
      const minSX = Math.min(...minor.map(p => p.startX));
      const cx = minor.reduce((s, p) => s + p.centerX, 0) / minor.length;
      const cy = minor.reduce((s, p) => s + p.centerY, 0) / minor.length;
      groups.push({ paths: minor, isMajor: false, startX: minSX, centerX: cx, centerY: cy });
      const fd = options?.groupDuration ?? fOpt.fadeInDuration;
      groupTimings.push({ startFrame: revealFrame, duration: fd });
    }

    return { groups, groupTimings, totalDrawFrames: cur, shortRevealFrame: revealFrame };
  }

  // ── sequential-clustered ──
  if (mode === 'sequential-clustered') {
    const sOpt = options?.sequentialClustered ?? { proximityThreshold: 100 };
    const gDur = options?.groupDuration ?? 3;

    const groups: AnimGroup[] = [];
    let curGroup: PathInfo[] = [pathInfos[0]];
    let cx = pathInfos[0].centerX, cy = pathInfos[0].centerY;

    for (let i = 1; i < pathInfos.length; i++) {
      const p = pathInfos[i];
      if (Math.hypot(p.centerX - cx, p.centerY - cy) < sOpt.proximityThreshold) {
        curGroup.push(p);
        cx = curGroup.reduce((s, p) => s + p.centerX, 0) / curGroup.length;
        cy = curGroup.reduce((s, p) => s + p.centerY, 0) / curGroup.length;
      } else {
        groups.push({ paths: curGroup, isMajor: false, startX: curGroup[0].startX, centerX: cx, centerY: cy });
        curGroup = [p];
        cx = p.centerX; cy = p.centerY;
      }
    }
    groups.push({ paths: curGroup, isMajor: false, startX: curGroup[0].startX, centerX: cx, centerY: cy });

    let cur = 0;
    const groupTimings: GroupTiming[] = groups.map(g => {
      const t = { startFrame: cur, duration: gDur };
      cur += gDur;
      return t;
    });

    return { groups, groupTimings, totalDrawFrames: cur, shortRevealFrame: null };
  }

  // ── clustered ──
  const cOpt = options?.clustered || { targetGroups: 50 };
  const majorCount = Math.min(
    Math.ceil(lengthSorted.length * 0.5),
    Math.floor(cOpt.targetGroups * 0.5),
  );
  const majorSet = ensureGridCoverage(lengthSorted, viewBox, majorCount, 3, 3);
  const allMajors: PathInfo[] = [];
  const allMinors: PathInfo[] = [];
  lengthSorted.forEach((p, i) => { if (majorSet.has(i)) allMajors.push(p); else allMinors.push(p); });

  // Sort majors by startX → left to right
  allMajors.sort((a, b) => a.startX - b.startX);

  // Distribute minors among majors by spatial proximity
  const groups: AnimGroup[] = [];
  const assigned = new Set<number>();
  const perMajor = Math.max(1, Math.ceil(allMinors.length / allMajors.length));

  for (const major of allMajors) {
    groups.push({
      paths: [major], isMajor: true,
      startX: major.startX, centerX: major.centerX, centerY: major.centerY,
    });

    const minorsWithDist = allMinors
      .map((m, i) => ({ idx: i, dist: Math.hypot(m.centerX - major.centerX, m.centerY - major.centerY) }))
      .filter(m => !assigned.has(m.idx))
      .sort((a, b) => a.dist - b.dist);

    const slots = Math.min(perMajor, minorsWithDist.length);
    if (slots > 0) {
      const chosen = minorsWithDist.slice(0, slots);
      chosen.forEach(c => assigned.add(c.idx));
      const cluster = chosen.map(c => allMinors[c.idx]);
      const minSX = Math.min(...cluster.map(p => p.startX));
      const cx = cluster.reduce((s, p) => s + p.centerX, 0) / cluster.length;
      const cy = cluster.reduce((s, p) => s + p.centerY, 0) / cluster.length;
      groups.push({ paths: cluster, isMajor: false, startX: minSX, centerX: cx, centerY: cy });
    }
  }

  // Remaining unassigned minors
  const remaining = allMinors.filter((_, i) => !assigned.has(i));
  if (remaining.length > 0) {
    const minSX = Math.min(...remaining.map(p => p.startX));
    const cx = remaining.reduce((s, p) => s + p.centerX, 0) / remaining.length;
    const cy = remaining.reduce((s, p) => s + p.centerY, 0) / remaining.length;
    groups.push({ paths: remaining, isMajor: false, startX: minSX, centerX: cx, centerY: cy });
  }

  let cur = 0;
  const groupTimings: GroupTiming[] = groups.map(g => {
    const maxLen = g.paths.reduce((mx, p) => Math.max(mx, p.length), 0);
    const d = options?.groupDuration ?? getDrawDuration(maxLen);
    const t = { startFrame: cur, duration: d };
    cur += d;
    return t;
  });

  return { groups, groupTimings, totalDrawFrames: cur, shortRevealFrame: null };
}
