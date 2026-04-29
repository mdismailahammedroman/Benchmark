/* eslint-disable @typescript-eslint/no-explicit-any */
import handlebars from "handlebars";

// ============= EXISTING HELPERS (আপনার যেগুলো আছে) =============
type AxisKey = "easting" | "northing" | "level";
type Vector3 = Record<AxisKey, number>;
type PositionPoint = { x: number; y: number };
type TimelineSeries = { name: string; values: Array<number | null> };

const toNumber = (value: unknown) => {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : 0;
};

const pad = (value: number) => String(value).padStart(2, "0");

const formatDateValue = (date: unknown) => {
  if (!date) return "N/A";
  const parsedDate = new Date(date as string | number | Date);
  if (Number.isNaN(parsedDate.getTime())) return "N/A";
  return `${pad(parsedDate.getUTCDate())}/${pad(parsedDate.getUTCMonth() + 1)}/${parsedDate.getUTCFullYear()}`;
};

const formatNumberValue = (value: unknown, digits = 3) =>
  Number(toNumber(value).toFixed(digits));

const vectorMillimetres = (source?: Partial<Vector3> | null) => ({
  easting: Math.round(toNumber(source?.easting) * 1000),
  northing: Math.round(toNumber(source?.northing) * 1000),
  level: Math.round(toNumber(source?.level) * 1000),
});

const escapeText = (value: unknown) =>
  handlebars.escapeExpression(String(value ?? ""));

const getReadingDateKey = (date: unknown) => {
  const parsedDate = new Date(date as string | number | Date);
  return Number.isNaN(parsedDate.getTime())
    ? null
    : parsedDate.toISOString().split("T")[0];
};

const getRangeFromValues = (values: number[], minimum = 10) => {
  const maxAbs = values.reduce((highest, value) => {
    const absolute = Math.abs(value);
    return absolute > highest ? absolute : highest;
  }, 0);
  const padded = Math.max(minimum, maxAbs);
  return Math.ceil((padded + 1) / 2) * 2;
};

const buildPositionPoints = (
  source: any[] | any,
  view: "plan" | "elevation",
): PositionPoint[] => {
  if (Array.isArray(source)) {
    return source
      .filter((target) => target?.latestReadings)
      .map((target) => {
        const movement =
          target.movementFromBaseMm ??
          vectorMillimetres(target.movementFromBase);
        return {
          x: toNumber(movement.easting),
          y:
            view === "plan"
              ? toNumber(movement.northing)
              : toNumber(movement.level),
        };
      });
  }
  return (source?.timeline ?? []).map((reading: any) => {
    const movement =
      reading.movementFromBaseMm ?? vectorMillimetres(reading.movementFromBase);
    return {
      x: toNumber(movement.easting),
      y:
        view === "plan"
          ? toNumber(movement.northing)
          : toNumber(movement.level),
    };
  });
};

const buildTargetHistoryPoints = (
  target: any,
  view: "plan" | "elevation",
): PositionPoint[] =>
  (target?.timeline ?? []).slice(-3).map((reading: any) => {
    const movement =
      reading.movementFromBaseMm ?? vectorMillimetres(reading.movementFromBase);
    return {
      x: toNumber(movement.easting),
      y:
        view === "plan"
          ? toNumber(movement.northing)
          : toNumber(movement.level),
    };
  });

const renderBullseye = (
  cx: number,
  cy: number,
  isLatest: boolean,
  index: number,
) => {
  const opacity = isLatest ? 1 : Math.max(0.4, 0.85 - index * 0.08);
  const stroke = isLatest ? "#0f172a" : "#475569";
  const fill = isLatest ? "#dbeafe" : "#eef2f7";
  return [
    `<circle cx="${cx.toFixed(2)}" cy="${cy.toFixed(2)}" r="9" fill="${fill}" opacity="${opacity}" stroke="${stroke}" stroke-width="1.4" />`,
    `<circle cx="${cx.toFixed(2)}" cy="${cy.toFixed(2)}" r="5.5" fill="none" opacity="${opacity}" stroke="${stroke}" stroke-width="1.2" />`,
    `<circle cx="${cx.toFixed(2)}" cy="${cy.toFixed(2)}" r="1.8" fill="${stroke}" opacity="${opacity}" />`,
  ].join("");
};

const renderPositionGraph = (
  source: any[] | any,
  view: "plan" | "elevation",
  triggerLimits: any,
  connectPoints: boolean,
) => {
  const xAxis: AxisKey = "easting";
  const yAxis: AxisKey = view === "plan" ? "northing" : "level";
  const points = buildPositionPoints(source, view);
  const warningX = toNumber(triggerLimits?.warning?.mm?.[xAxis]);
  const warningY = toNumber(triggerLimits?.warning?.mm?.[yAxis]);
  const alertX = toNumber(triggerLimits?.alert?.mm?.[xAxis]);
  const alertY = toNumber(triggerLimits?.alert?.mm?.[yAxis]);
  const range = getRangeFromValues(
    [
      ...points.flatMap((point: PositionPoint) => [point.x, point.y]),
      warningX,
      warningY,
      alertX,
      alertY,
      toNumber(triggerLimits?.chartRangeMm),
    ],
    10,
  );
  const left = 34;
  const top = 14;
  const size = 292;
  const center = left + size / 2;
  const scale = size / (range * 2);
  const toX = (value: number) => center + value * scale;
  const toY = (value: number) => center - value * scale;
  const gridLines: string[] = [];
  const labels: string[] = [];
  for (let value = -range; value <= range; value += 1) {
    const x = toX(value);
    const y = toY(value);
    const stroke =
      value === 0 ? "#90a4ae" : value % 2 === 0 ? "#d9dde2" : "#eceff3";
    gridLines.push(
      `<line x1="${x.toFixed(2)}" y1="${top}" x2="${x.toFixed(2)}" y2="${(top + size).toFixed(2)}" stroke="${stroke}" stroke-width="${value === 0 ? 1.2 : 0.7}" />`,
    );
    gridLines.push(
      `<line x1="${left}" y1="${y.toFixed(2)}" x2="${(left + size).toFixed(2)}" y2="${y.toFixed(2)}" stroke="${stroke}" stroke-width="${value === 0 ? 1.2 : 0.7}" />`,
    );
    if (value !== 0 && value % 2 === 0) {
      labels.push(
        `<text x="${x.toFixed(2)}" y="${(center + 14).toFixed(2)}" font-size="10" fill="#7b8794" text-anchor="middle">${value}</text>`,
      );
      labels.push(
        `<text x="${(center - 12).toFixed(2)}" y="${(y + 3).toFixed(2)}" font-size="10" fill="#7b8794" text-anchor="end">${value}</text>`,
      );
    }
  }
  const warningRect = `<rect x="${toX(-warningX).toFixed(2)}" y="${toY(warningY).toFixed(2)}" width="${(warningX * 2 * scale).toFixed(2)}" height="${(warningY * 2 * scale).toFixed(2)}" fill="none" stroke="#f0b323" stroke-width="1.4" />`;
  const alertRect = `<rect x="${toX(-alertX).toFixed(2)}" y="${toY(alertY).toFixed(2)}" width="${(alertX * 2 * scale).toFixed(2)}" height="${(alertY * 2 * scale).toFixed(2)}" fill="none" stroke="#ff4b4b" stroke-width="1.5" />`;
  const path =
    connectPoints && points.length > 1
      ? `<polyline points="${points
          .map(
            (point: PositionPoint) =>
              `${toX(point.x).toFixed(2)},${toY(point.y).toFixed(2)}`,
          )
          .join(" ")}" fill="none" stroke="#374151" stroke-width="1.2" opacity="0.75" />`
      : "";
  const markers = points
    .map((point: PositionPoint, index: number) =>
      renderBullseye(
        toX(point.x),
        toY(point.y),
        index === points.length - 1,
        index,
      ),
    )
    .join("");
  const topLabel = view === "plan" ? "BACK" : "UP";
  const bottomLabel = view === "plan" ? "FORWARD" : "DOWN";
  return new handlebars.SafeString(`
    <svg viewBox="0 0 360 360" class="position-svg" preserveAspectRatio="xMidYMid meet">
      <rect x="0" y="0" width="360" height="360" fill="#ffffff" />
      ${gridLines.join("")}
      ${alertRect}
      ${warningRect}
      ${labels.join("")}
      <text x="${center.toFixed(2)}" y="32" font-size="11" font-weight="700" fill="#111827" text-anchor="middle">${topLabel}</text>
      <text x="${center.toFixed(2)}" y="348" font-size="11" font-weight="700" fill="#111827" text-anchor="middle">${bottomLabel}</text>
      <text x="22" y="${(center + 4).toFixed(2)}" font-size="11" font-weight="700" fill="#111827" text-anchor="start">LEFT</text>
      <text x="338" y="${(center + 4).toFixed(2)}" font-size="11" font-weight="700" fill="#111827" text-anchor="end">RIGHT</text>
      ${path}
      ${markers}
    </svg>
  `);
};

const renderTargetHistoryMarker = (
  cx: number,
  cy: number,
  isLatest: boolean,
) => {
  const size = isLatest ? 6 : 5;
  const strokeWidth = isLatest ? 1.1 : 0.9;
  return `<rect x="${(cx - size / 2).toFixed(2)}" y="${(cy - size / 2).toFixed(2)}" width="${size}" height="${size}" fill="#f7f000" stroke="#f7f000" stroke-width="${strokeWidth}" />`;
};

const renderTargetPositionGraph = (target: any, view: "plan" | "elevation") => {
  const points = buildTargetHistoryPoints(target, view);
  const topLabel = view === "plan" ? "BACK" : "UP";
  const bottomLabel = view === "plan" ? "FORWARD" : "DOWN";
  const range = 20;
  const left = 26;
  const top = 16;
  const size = 308;
  const center = left + size / 2;
  const scale = size / (range * 2);
  const toX = (value: number) => center + value * scale;
  const toY = (value: number) => center - value * scale;
  const gridLines: string[] = [];
  const labels: string[] = [];
  for (let value = -range; value <= range; value += 1) {
    const x = toX(value);
    const y = toY(value);
    const isAxis = value === 0;
    const isMajor = value % 5 === 0;
    const stroke = isAxis ? "#7e7e7e" : isMajor ? "#3f3f3f" : "#272727";
    const strokeWidth = isAxis ? 0.8 : isMajor ? 0.45 : 0.28;
    gridLines.push(
      `<line x1="${x.toFixed(2)}" y1="${top}" x2="${x.toFixed(2)}" y2="${(top + size).toFixed(2)}" stroke="${stroke}" stroke-width="${strokeWidth}" />`,
    );
    gridLines.push(
      `<line x1="${left}" y1="${y.toFixed(2)}" x2="${(left + size).toFixed(2)}" y2="${y.toFixed(2)}" stroke="${stroke}" stroke-width="${strokeWidth}" />`,
    );
    if (value !== 0 && isMajor) {
      labels.push(
        `<text x="${x.toFixed(2)}" y="${(center + 12).toFixed(2)}" font-size="9" fill="#c9c9c9" text-anchor="middle">${value}</text>`,
      );
      labels.push(
        `<text x="${(center - 8).toFixed(2)}" y="${(y + 3).toFixed(2)}" font-size="9" fill="#c9c9c9" text-anchor="end">${value}</text>`,
      );
    }
  }
  const dashedPath =
    points.length > 1
      ? `<polyline points="${points
          .map(
            (point) => `${toX(point.x).toFixed(2)},${toY(point.y).toFixed(2)}`,
          )
          .join(" ")}" fill="none" stroke="#efefef" stroke-width="1.15" stroke-dasharray="1.7 1.2" stroke-linecap="round" stroke-linejoin="round" />`
      : "";
  const solidPath =
    points.length > 1
      ? `<polyline points="${points
          .map(
            (point) => `${toX(point.x).toFixed(2)},${toY(point.y).toFixed(2)}`,
          )
          .join(" ")}" fill="none" stroke="#f8f8f8" stroke-width="0.4" opacity="0.2" stroke-linecap="round" stroke-linejoin="round" />`
      : "";
  const markers = points
    .map((point, index) =>
      renderTargetHistoryMarker(
        toX(point.x),
        toY(point.y),
        index === points.length - 1,
      ),
    )
    .join("");
  return new handlebars.SafeString(`
    <svg viewBox="0 0 360 360" class="position-svg" preserveAspectRatio="xMidYMid meet">
      <rect x="0" y="0" width="360" height="360" fill="#000000" />
      ${gridLines.join("")}
      <text x="${center.toFixed(2)}" y="28" font-size="11" font-weight="700" fill="#f5f5f5" text-anchor="middle">${topLabel}</text>
      <text x="${center.toFixed(2)}" y="344" font-size="11" font-weight="700" fill="#f5f5f5" text-anchor="middle">${bottomLabel}</text>
      <text x="34" y="${(center + 5).toFixed(2)}" font-size="11" font-weight="700" fill="#f5f5f5" text-anchor="start">LEFT</text>
      <text x="332" y="${(center + 5).toFixed(2)}" font-size="11" font-weight="700" fill="#f5f5f5" text-anchor="end">RIGHT</text>
      ${labels.join("")}
      ${dashedPath}
      ${solidPath}
      ${markers}
    </svg>
  `);
};

const buildTimelineSource = (source: any[] | any, axis: AxisKey) => {
  if (Array.isArray(source)) {
    const dateMap = new Map<string, Date>();
    for (const target of source) {
      for (const reading of target?.timeline ?? []) {
        const dateKey = getReadingDateKey(reading?.surveyDate);
        if (!dateKey) continue;
        dateMap.set(dateKey, new Date(reading.surveyDate));
      }
    }
    const dates = Array.from(dateMap.entries())
      .sort((a, b) => a[1].getTime() - b[1].getTime())
      .map(([key, value]) => ({ key, date: value }));
    const series: TimelineSeries[] = source.map((target) => {
      const timelineMap = new Map<string, number>();
      for (const reading of target?.timeline ?? []) {
        const dateKey = getReadingDateKey(reading?.surveyDate);
        if (!dateKey) continue;
        const movement =
          reading.movementFromBaseMm ??
          vectorMillimetres(reading.movementFromBase);
        timelineMap.set(dateKey, toNumber(movement[axis]));
      }
      return {
        name: escapeText(target?.name),
        values: dates.map((dateItem) =>
          timelineMap.has(dateItem.key)
            ? toNumber(timelineMap.get(dateItem.key))
            : null,
        ),
      };
    });
    return {
      dates: dates.map((dateItem) => dateItem.date),
      series,
    };
  }
  const dates = (source?.timeline ?? []).map(
    (reading: any) => new Date(reading.surveyDate),
  );
  const series: TimelineSeries[] = [
    {
      name: escapeText(source?.name),
      values: (source?.timeline ?? []).map((reading: any) => {
        const movement =
          reading.movementFromBaseMm ??
          vectorMillimetres(reading.movementFromBase);
        return toNumber(movement[axis]);
      }),
    },
  ];
  return { dates, series };
};

const buildSeriesPath = (
  values: Array<number | null>,
  xForIndex: (index: number) => number,
  yForValue: (value: number) => number,
) => {
  let path = "";
  let hasOpenSegment = false;
  values.forEach((value, index) => {
    if (value === null || value === undefined) {
      hasOpenSegment = false;
      return;
    }
    const x = xForIndex(index);
    const y = yForValue(value);
    path += hasOpenSegment
      ? ` L ${x.toFixed(2)} ${y.toFixed(2)}`
      : ` M ${x.toFixed(2)} ${y.toFixed(2)}`;
    hasOpenSegment = true;
  });
  return path.trim();
};

const renderCrossMarker = (x: number, y: number) => {
  const markerSize = 3;
  return [
    `<line x1="${(x - markerSize).toFixed(2)}" y1="${(y - markerSize).toFixed(2)}" x2="${(x + markerSize).toFixed(2)}" y2="${(y + markerSize).toFixed(2)}" stroke="#111827" stroke-width="1" />`,
    `<line x1="${(x - markerSize).toFixed(2)}" y1="${(y + markerSize).toFixed(2)}" x2="${(x + markerSize).toFixed(2)}" y2="${(y - markerSize).toFixed(2)}" stroke="#111827" stroke-width="1" />`,
  ].join("");
};

const renderTimelineGraph = (
  source: any[] | any,
  axis: AxisKey,
  triggerLimits: any,
) => {
  const { dates, series } = buildTimelineSource(source, axis);
  const warning = toNumber(triggerLimits?.warning?.mm?.[axis]);
  const alert = toNumber(triggerLimits?.alert?.mm?.[axis]);
  const values = series.flatMap((item) =>
    item.values.filter(
      (value: number | null): value is number => value !== null,
    ),
  );
  const range = getRangeFromValues(
    [...values, warning, alert, toNumber(triggerLimits?.chartRangeMm)],
    10,
  );
  const width = 760;
  const height = 244;
  const plotLeft = 42;
  const plotRight = 16;
  const plotTop = 16;
  const plotBottom = 34;
  const plotWidth = width - plotLeft - plotRight;
  const plotHeight = height - plotTop - plotBottom;
  const xForIndex = (index: number) =>
    dates.length > 1
      ? plotLeft + (plotWidth * index) / (dates.length - 1)
      : plotLeft + plotWidth / 2;
  const yForValue = (value: number) =>
    plotTop + ((range - value) / (range * 2)) * plotHeight;
  const gridLines: string[] = [];
  const labels: string[] = [];
  const axisTicks: string[] = [];
  for (let value = -range; value <= range; value += 1) {
    const y = yForValue(value);
    let stroke = "#dfe5ea";
    let strokeWidth = 0.8;
    if (value === 0) {
      stroke = "#2f2f2f";
      strokeWidth = 1.05;
    }
    if (value === warning || value === -warning) {
      stroke = "#f0b323";
      strokeWidth = 1.1;
    }
    if (value === alert || value === -alert) {
      stroke = "#ff4b4b";
      strokeWidth = 1.15;
    }
    gridLines.push(
      `<line x1="${plotLeft}" y1="${y.toFixed(2)}" x2="${(plotLeft + plotWidth).toFixed(2)}" y2="${y.toFixed(2)}" stroke="${stroke}" stroke-width="${strokeWidth}" />`,
    );
    axisTicks.push(
      `<line x1="${(plotLeft - 4).toFixed(2)}" y1="${y.toFixed(2)}" x2="${plotLeft.toFixed(2)}" y2="${y.toFixed(2)}" stroke="#7c8793" stroke-width="0.8" />`,
    );
    if (value % 2 === 0) {
      labels.push(
        `<text x="${(plotLeft - 8).toFixed(2)}" y="${(y + 3).toFixed(2)}" font-size="9.5" fill="#6b7280" text-anchor="end">${value}</text>`,
      );
    }
  }
  dates.forEach((date: Date, index: number) => {
    const x = xForIndex(index);
    gridLines.push(
      `<line x1="${x.toFixed(2)}" y1="${plotTop}" x2="${x.toFixed(2)}" y2="${(plotTop + plotHeight).toFixed(2)}" stroke="#e2e8f0" stroke-width="0.8" />`,
    );
    labels.push(
      `<text x="${(x - 2).toFixed(2)}" y="${(plotTop + plotHeight - 2).toFixed(2)}" transform="rotate(-45 ${(
        x - 2
      ).toFixed(
        2,
      )} ${(plotTop + plotHeight - 2).toFixed(2)})" font-size="8.5" fill="#c2c2c2" text-anchor="end">${formatDateValue(date)}</text>`,
    );
  });
  const seriesMarkup = series
    .map((item) => {
      const path = buildSeriesPath(item.values, xForIndex, yForValue);
      const markers = item.values
        .map((value: number | null, index: number) =>
          value === null
            ? ""
            : renderCrossMarker(xForIndex(index), yForValue(value)),
        )
        .join("");
      return `
        <path d="${path}" fill="none" stroke="#1f1f1f" stroke-width="1.05" opacity="0.86" stroke-linecap="round" stroke-linejoin="round" />
        ${markers}
      `;
    })
    .join("");
  return new handlebars.SafeString(`
    <svg viewBox="0 0 ${width} ${height}" class="timeline-svg" preserveAspectRatio="xMidYMid meet">
      <rect x="0" y="0" width="${width}" height="${height}" fill="#ffffff" />
      ${gridLines.join("")}
      <line x1="${plotLeft}" y1="${plotTop}" x2="${plotLeft}" y2="${(plotTop + plotHeight).toFixed(2)}" stroke="#7c8793" stroke-width="0.95" />
      ${axisTicks.join("")}
      ${labels.join("")}
      ${seriesMarkup}
    </svg>
  `);
};

// ============= CORE HELPERS (আপনার আগের যেগুলো আছে) =============
export const registerHandlebarsHelpers = () => {
  handlebars.registerHelper("formatDate", (date: string | Date) =>
    formatDateValue(date),
  );
  handlebars.registerHelper(
    "formatNumber",
    (value: number, digits: number = 3) => formatNumberValue(value, digits),
  );
  handlebars.registerHelper("currentYear", () => new Date().getUTCFullYear());
  handlebars.registerHelper(
    "toLowerCase",
    (value: string) => value?.toLowerCase?.() || "",
  );
  handlebars.registerHelper("eq", (a: any, b: any) => a === b);
  handlebars.registerHelper("chunk", (array: any[], size: number) => {
    if (!array?.length || size < 1) return [];
    const chunks: any[][] = [];
    for (let index = 0; index < array.length; index += size) {
      chunks.push(array.slice(index, index + size));
    }
    return chunks;
  });
  handlebars.registerHelper("getCellClass", (ragStatus: string) => {
    if (ragStatus === "red" || ragStatus === "alert") return "cell-alert";
    if (ragStatus === "amber" || ragStatus === "warning") return "cell-warning";
    return "cell-normal";
  });
  handlebars.registerHelper("getUniqueVisitDates", (targets: any[]) => {
    if (!targets?.length) return [];
    const dateMap = new Map<string, Date>();
    for (const target of targets) {
      for (const reading of target?.timeline ?? []) {
        const dateKey = getReadingDateKey(reading?.surveyDate);
        if (!dateKey) continue;
        dateMap.set(dateKey, new Date(reading.surveyDate));
      }
    }
    return Array.from(dateMap.entries())
      .sort((a, b) => a[1].getTime() - b[1].getTime())
      .map(([dateKey, date], index) => ({
        dateKey,
        date,
        visitNumber: index + 1,
      }));
  });
  handlebars.registerHelper(
    "getReadingForDate",
    (target: any, date: string) => {
      if (!target?.timeline?.length) return null;
      const targetDateKey = getReadingDateKey(date);
      if (!targetDateKey) return null;
      const reading = target.timeline.find(
        (item: any) => getReadingDateKey(item?.surveyDate) === targetDateKey,
      );
      if (!reading) return null;
      return {
        movementFromBaseMm:
          reading.movementFromBaseMm ??
          vectorMillimetres(reading.movementFromBase),
        ragStatus: reading.ragStatus ?? {
          easting: "green",
          northing: "green",
          level: "green",
        },
      };
    },
  );
  handlebars.registerHelper(
    "renderSectionPositionGraph",
    (targets: any[], view: "plan" | "elevation", triggerLimits: any) =>
      renderPositionGraph(targets, view, triggerLimits, false),
  );
  handlebars.registerHelper(
    "renderTargetPositionGraph",
    (target: any, view: "plan" | "elevation") =>
      renderTargetPositionGraph(target, view),
  );
  handlebars.registerHelper(
    "renderSectionTimelineGraph",
    (targets: any[], axis: AxisKey, triggerLimits: any) =>
      renderTimelineGraph(targets, axis, triggerLimits),
  );
  handlebars.registerHelper(
    "renderTargetTimelineGraph",
    (target: any, axis: AxisKey, triggerLimits: any) =>
      renderTimelineGraph(target, axis, triggerLimits),
  );
  
  // ============= NEW HELPERS (এইগুলি যোগ করুন) =============
  // multiply helper - গুণ করার জন্য
  handlebars.registerHelper("multiply", (a: number, b: number) => {
    const numA = Number(a) || 0;
    const numB = Number(b) || 0;
    return numA * numB;
  });
  
  // add helper - যোগ করার জন্য
  handlebars.registerHelper("add", (a: number, b: number) => {
    const numA = Number(a) || 0;
    const numB = Number(b) || 0;
    return numA + numB;
  });
  
  // subtract helper - বিয়োগ করার জন্য
  handlebars.registerHelper("subtract", (a: number, b: number) => {
    const numA = Number(a) || 0;
    const numB = Number(b) || 0;
    return numA - numB;
  });
  
  // lt helper - less than comparison
  handlebars.registerHelper("lt", (a: number, b: number) => {
    return (Number(a) || 0) < (Number(b) || 0);
  });
  
  // gt helper - greater than comparison
  handlebars.registerHelper("gt", (a: number, b: number) => {
    return (Number(a) || 0) > (Number(b) || 0);
  });
  
  // divide helper - ভাগ করার জন্য
  handlebars.registerHelper("divide", (a: number, b: number) => {
    const numB = Number(b) || 1;
    return (Number(a) || 0) / numB;
  });
  
  // groupTargetsForVisit helper
  handlebars.registerHelper("groupTargetsForVisit", (targets: any[], itemsPerGroup: number = 8) => {
    if (!targets?.length) return [];
    const groups: any[][] = [];
    for (let i = 0; i < targets.length; i += itemsPerGroup) {
      groups.push(targets.slice(i, i + itemsPerGroup));
    }
    return groups;
  });
  
  // groupVisitData helper
  handlebars.registerHelper("groupVisitData", (visits: any[], itemsPerPage: number = 20) => {
    if (!visits?.length) return [];
    const groups: any[][] = [];
    for (let i = 0; i < visits.length; i += itemsPerPage) {
      groups.push(visits.slice(i, i + itemsPerPage));
    }
    return groups;
  });
  
  // groupTargetData helper
  handlebars.registerHelper("groupTargetData", (targets: any[], itemsPerPage: number = 15) => {
    if (!targets?.length) return [];
    const groups: any[][] = [];
    for (let i = 0; i < targets.length; i += itemsPerPage) {
      groups.push(targets.slice(i, i + itemsPerPage));
    }
    return groups;
  });
  
  // pageNumber helper
  handlebars.registerHelper("pageNumber", (index: number) => {
    return index + 1;
  });
  
  // getSectionImage helper
  handlebars.registerHelper("getSectionImage", (section: any) => {
    if (!section) return null;
    if (section.imageUrl) return section.imageUrl;
    if (section.imageBase64) return section.imageBase64;
    if (section.sitePlanImage) return section.sitePlanImage;
    if (section.drawingImage) return section.drawingImage;
    return null;
  });
  
  // hasSectionImage helper
  handlebars.registerHelper("hasSectionImage", (section: any) => {
    return !!(section?.imageUrl || section?.imageBase64 || section?.sitePlanImage || section?.drawingImage);
  });
};