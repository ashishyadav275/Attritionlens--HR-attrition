import { jsPDF } from 'jspdf';
import {
  AnalyticsSnapshot,
  CategoryStat,
  DatasetMetadata,
  EmployeeRecord,
  FilterState,
  REQUIRED_COLUMNS,
} from '../types/hr';
import { formatNum, formatPct } from './analyticsEngine';

function escapeCsvCell(value: unknown): string {
  const str = value === null || value === undefined ? '' : String(value);
  if (/[",\r\n]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

function pdfSafeText(text: string): string {
  return text
    .replace(/₹/g, 'INR ')
    .replace(/[–—]/g, '-')
    .replace(/[“”]/g, '"')
    .replace(/[‘’]/g, "'")
    .replace(/·/g, '|');
}

function triggerDownload(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function exportFilteredEmployeesCsv(
  records: EmployeeRecord[],
  filename = 'AttritionLens_Filtered_Employee_Data.csv'
) {
  const header = REQUIRED_COLUMNS.join(',');
  const rows = records.map((rec) =>
    REQUIRED_COLUMNS.map((col) => escapeCsvCell(rec[col])).join(',')
  );
  const csvContent = '\uFEFF' + [header, ...rows].join('\r\n');
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  triggerDownload(blob, filename);
}

export function exportDashboardSummaryCsv(
  analytics: AnalyticsSnapshot,
  filters: FilterState,
  meta: DatasetMetadata,
  filename = 'AttritionLens_Dashboard_Summary.csv'
) {
  const lines: string[] = [];
  const addRow = (cells: Array<string | number>) => {
    lines.push(cells.map(escapeCsvCell).join(','));
  };

  addRow(['AttritionLens – HR Attrition Story Desk', 'Dashboard Summary Export']);
  addRow(['Dataset Source', meta.sourceName]);
  addRow(['Reporting Period', analytics.kpis.reportingPeriod]);
  addRow([
    'Active Filters',
    `Dept=${filters.department} | Level=${filters.jobLevel} | Location=${filters.location} | Mode=${filters.workMode} | Overtime=${filters.overtime} | ExitType=${filters.exitType}`,
  ]);
  addRow([]);

  addRow(['KEY PERFORMANCE INDICATORS', 'Value']);
  addRow(['Total Headcount', analytics.kpis.totalHeadcount]);
  addRow(['Total Employee Exits', analytics.kpis.totalExits]);
  addRow(['Overall Attrition Rate', formatPct(analytics.kpis.attritionRate)]);
  addRow(['Average Tenure of Leavers (Years)', formatNum(analytics.kpis.avgTenureLeavers)]);
  addRow(['Voluntary Exits', analytics.kpis.voluntaryExits]);
  addRow(['Involuntary Exits', analytics.kpis.involuntaryExits]);
  addRow(['Voluntary Exit Percentage', formatPct(analytics.kpis.voluntaryExitPct)]);
  addRow(['High-Performer Total (Rating 4-5)', analytics.highPerformer.totalHighPerformers]);
  addRow(['High-Performer Exits (Rating 4-5)', analytics.highPerformer.highPerformerExits]);
  addRow(['High-Performer Attrition Rate', formatPct(analytics.highPerformer.highPerformerAttritionRate)]);
  addRow(['High-Performer Voluntary Exits', analytics.highPerformer.voluntaryExits]);
  addRow(['High-Performer Involuntary Exits', analytics.highPerformer.involuntaryExits]);
  addRow(['High-Performer Leaver Avg Tenure (Years)', formatNum(analytics.highPerformer.avgTenureLeavers)]);
  addRow(['High-Performer Leaver Avg Years Since Promotion', formatNum(analytics.highPerformer.avgYearsSincePromotionLeavers)]);
  addRow([]);

  const addSection = (title: string, items: CategoryStat[]) => {
    addRow([title, 'Total Headcount', 'Exits', 'Retained', 'Attrition Rate (%)', 'Voluntary Exits']);
    for (const item of items) {
      addRow([
        item.label,
        item.total,
        item.exits,
        item.retained,
        item.attritionRate.toFixed(2),
        item.voluntaryExits,
      ]);
    }
    addRow([]);
  };

  addSection('DEPARTMENT-WISE ATTRITION', analytics.byDepartment);
  addSection('JOB-LEVEL-WISE ATTRITION', analytics.byJobLevel);
  addSection('LOCATION-WISE ATTRITION', analytics.byLocation);

  addRow(['EXIT REASONS', 'Exit Count', 'Share of Total Exits (%)']);
  for (const item of analytics.byExitReason) {
    addRow([item.label, item.exits, item.shareOfExitsPct.toFixed(2)]);
  }
  addRow([]);

  addSection('HIGH-PERFORMER ATTRITION BY DEPARTMENT', analytics.highPerformer.byDepartment);
  addSection('HIGH-PERFORMER ATTRITION BY JOB LEVEL', analytics.highPerformer.byJobLevel);
  addSection('HIGH-PERFORMER ATTRITION BY LOCATION', analytics.highPerformer.byLocation);

  addRow(['HIGH-PERFORMER EXIT REASONS', 'Exit Count', 'Share of HP Exits (%)']);
  for (const item of analytics.highPerformer.exitReasons) {
    addRow([item.label, item.exits, item.shareOfExitsPct.toFixed(2)]);
  }
  addRow([]);

  addSection('JOB SATISFACTION & ATTRITION', analytics.byJobSatisfaction);
  addSection('OVERTIME & ATTRITION', analytics.byOvertime);
  addSection('MANAGER RATING & ATTRITION', analytics.byManagerRating);
  addSection('SALARY BAND & ATTRITION', analytics.bySalaryBand);
  addSection('TENURE BAND & ATTRITION', analytics.byTenureBand);
  addSection('PROMOTION GAP & ATTRITION', analytics.byPromotionGap);
  addSection('PERFORMANCE RATING & ATTRITION', analytics.byPerformanceRating);

  addRow(['THE ATTRITION STORY']);
  addRow(['Headline Finding', analytics.story.headlineFinding]);
  addRow(['A. Context', analytics.story.context]);
  addRow(['B. Insight', analytics.story.insight]);
  analytics.story.insightHighlights.forEach((h, i) => {
    addRow([`B.${i + 1} Key Insight`, h]);
  });
  analytics.story.actions.forEach((a, i) => {
    addRow([
      `C.${i + 1} Recommended Action: ${a.title}`,
      `Identified Problem: ${a.problemIdentified} | Supporting Figures: ${a.supportingFigures} | Recommended Action: ${a.actionDetail} | Expected Benefit: ${a.expectedBenefit} | Success KPI: ${a.successMetric} | Monitoring Period: ${a.monitoringPeriod}`,
    ]);
  });
  addRow(['D. Management Takeaway', analytics.story.managementTakeaway]);

  const blob = new Blob(['\uFEFF' + lines.join('\r\n')], {
    type: 'text/csv;charset=utf-8;',
  });
  triggerDownload(blob, filename);
}

export function exportBusinessStoryPdf(
  analytics: AnalyticsSnapshot,
  filters: FilterState,
  meta: DatasetMetadata,
  filename = 'AttritionLens_HR_Attrition_Story.pdf'
) {
  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const margin = 16;
  const maxWidth = pageWidth - margin * 2;
  let y = 18;

  const ensureSpace = (neededMm: number) => {
    if (y + neededMm > pageHeight - 16) {
      doc.addPage();
      y = 18;
    }
  };

  // Navy Header Banner
  doc.setFillColor(10, 19, 36);
  doc.rect(0, 0, pageWidth, 36, 'F');
  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(17);
  doc.text(pdfSafeText('AttritionLens - HR Attrition Story Desk'), margin, 13);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(10);
  doc.setTextColor(191, 219, 254);
  doc.text(
    pdfSafeText(
      `Executive Story Report | Reporting Period: ${analytics.kpis.reportingPeriod}`
    ),
    margin,
    20
  );
  doc.setFontSize(8.2);
  doc.setTextColor(148, 163, 184);
  const filterLine = pdfSafeText(
    `Source: ${meta.sourceName} | Filters: Dept=${filters.department}, Level=${filters.jobLevel}, Loc=${filters.location}, Mode=${filters.workMode}, OT=${filters.overtime}, Exit=${filters.exitType}`
  );
  doc.text(doc.splitTextToSize(filterLine, maxWidth)[0], margin, 27);
  doc.text(
    'Bennett University BBA Semester 5 Business Storytelling (MBBA3070L)',
    margin,
    32
  );

  y = 44;

  // Headline Finding Box
  doc.setFillColor(239, 246, 255);
  doc.setDrawColor(191, 219, 254);
  const headlineLines = doc.splitTextToSize(
    pdfSafeText(analytics.story.headlineFinding),
    maxWidth - 10
  );
  const boxHeight = headlineLines.length * 5.0 + 12;
  doc.roundedRect(margin, y, maxWidth, boxHeight, 2, 2, 'FD');
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8.5);
  doc.setTextColor(37, 99, 235);
  doc.text('HEADLINE FINDING', margin + 5, y + 6);
  doc.setFontSize(10.5);
  doc.setTextColor(15, 23, 42);
  doc.text(headlineLines, margin + 5, y + 11.5);
  y += boxHeight + 7;

  // KPI Strip (8 Metrics in 4x2 grid)
  const kpiItems = [
    ['Total Headcount', analytics.kpis.totalHeadcount.toLocaleString()],
    ['Total Exits', analytics.kpis.totalExits.toLocaleString()],
    ['Attrition Rate', formatPct(analytics.kpis.attritionRate)],
    ['Avg Leaver Tenure', formatNum(analytics.kpis.avgTenureLeavers, ' yrs')],
    ['Voluntary Exits', `${analytics.kpis.voluntaryExits.toLocaleString()} (${formatPct(analytics.kpis.voluntaryExitPct)})`],
    ['Involuntary Exits', analytics.kpis.involuntaryExits.toLocaleString()],
    ['High-Perf Exits', `${analytics.highPerformer.highPerformerExits} / ${analytics.highPerformer.totalHighPerformers}`],
    ['High-Perf Attrition', formatPct(analytics.highPerformer.highPerformerAttritionRate)],
  ];
  const colW = maxWidth / 4;
  for (let i = 0; i < kpiItems.length; i++) {
    const col = i % 4;
    const row = Math.floor(i / 4);
    const x = margin + col * colW;
    const ky = y + row * 13;
    doc.setFillColor(248, 250, 252);
    doc.setDrawColor(226, 232, 240);
    doc.rect(x, ky, colW - 2, 11, 'FD');
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7.2);
    doc.setTextColor(100, 116, 139);
    doc.text(kpiItems[i][0], x + 2.5, ky + 4);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(9.2);
    doc.setTextColor(15, 23, 42);
    doc.text(pdfSafeText(kpiItems[i][1]), x + 2.5, ky + 9);
  }
  y += 31;

  const addProseSection = (
    heading: string,
    body: string,
    accentRgb: [number, number, number]
  ) => {
    const lines = doc.splitTextToSize(pdfSafeText(body), maxWidth);
    ensureSpace(lines.length * 4.6 + 14);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(10);
    doc.setTextColor(accentRgb[0], accentRgb[1], accentRgb[2]);
    doc.text(pdfSafeText(heading), margin, y);
    y += 5.5;
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(9.2);
    doc.setTextColor(30, 41, 59);
    doc.text(lines, margin, y);
    y += lines.length * 4.6 + 5;
  };

  addProseSection('A. CONTEXT', analytics.story.context, [37, 99, 235]);
  addProseSection('B. INSIGHT', analytics.story.insight, [124, 58, 237]);

  if (analytics.story.insightHighlights.length > 0) {
    analytics.story.insightHighlights.forEach((bullet) => {
      const bLines = doc.splitTextToSize(pdfSafeText(`- ${bullet}`), maxWidth - 4);
      ensureSpace(bLines.length * 4.3 + 2.5);
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(8.5);
      doc.setTextColor(51, 65, 85);
      doc.text(bLines, margin + 2, y);
      y += bLines.length * 4.2 + 1.8;
    });
    y += 4;
  }

  // Visual Chart Summary Helper (Horizontal Bar Chart rendered via jsPDF vector bars)
  const drawVisualBarSection = (
    title: string,
    items: Array<{ label: string; pctVal: number; subtext: string }>,
    maxScale = 50
  ) => {
    if (items.length === 0) return;
    ensureSpace(items.length * 6.5 + 14);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(9.5);
    doc.setTextColor(10, 19, 36);
    doc.text(pdfSafeText(title), margin, y);
    y += 5.5;

    const labelColW = 44;
    const barTrackW = 82;
    const effectiveMax = Math.max(
      maxScale,
      ...items.map((it) => it.pctVal + 4)
    );

    items.forEach((item, idx) => {
      ensureSpace(7);
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(8.2);
      doc.setTextColor(30, 41, 59);
      doc.text(pdfSafeText(item.label).slice(0, 24), margin, y + 3.4);

      // Track background
      doc.setFillColor(241, 245, 249);
      doc.rect(margin + labelColW, y + 0.5, barTrackW, 3.6, 'F');

      // Value bar (purple for top item, blue for others)
      const fillW = Math.max(
        1,
        Math.min(barTrackW, (item.pctVal / effectiveMax) * barTrackW)
      );
      if (idx === 0) {
        doc.setFillColor(124, 58, 237);
      } else {
        doc.setFillColor(37, 99, 235);
      }
      doc.rect(margin + labelColW, y + 0.5, fillW, 3.6, 'F');

      doc.setFont('helvetica', 'bold');
      doc.setFontSize(8);
      doc.setTextColor(15, 23, 42);
      doc.text(
        pdfSafeText(item.subtext),
        margin + labelColW + barTrackW + 3,
        y + 3.4
      );
      y += 6.2;
    });
    y += 4;
  };

  drawVisualBarSection(
    'KEY CHART SUMMARY: DEPARTMENT-WISE ATTRITION RATE',
    analytics.byDepartment.map((d) => ({
      label: d.label,
      pctVal: d.attritionRate,
      subtext: `${d.attritionRate.toFixed(2)}% (${d.exits}/${d.total})`,
    }))
  );

  drawVisualBarSection(
    'KEY CHART SUMMARY: TOP RECORDED EXIT REASONS',
    analytics.byExitReason.slice(0, 6).map((d) => ({
      label: d.label,
      pctVal: d.shareOfExitsPct,
      subtext: `${d.shareOfExitsPct.toFixed(2)}% (${d.exits} exits)`,
    })),
    35
  );

  // High-Performer Retention Analysis Summary
  const hp = analytics.highPerformer;
  const topHpDept = hp.byDepartment[0];
  const topHpLevel = hp.byJobLevel[0];
  const topHpLoc = hp.byLocation[0];
  const hpSummaryText =
    `Out of ${hp.totalHighPerformers.toLocaleString()} high performers (Rating 4-5), ${hp.highPerformerExits.toLocaleString()} exited (${formatPct(hp.highPerformerAttritionRate)} group rate; ${formatPct(hp.shareOfAllExitsPct)} of all exits). ` +
    `Voluntary vs Involuntary: ${hp.voluntaryExits} voluntary (${formatPct(hp.voluntaryExitPct)}) vs ${hp.involuntaryExits} involuntary. ` +
    `Avg tenure of HP leavers: ${formatNum(hp.avgTenureLeavers, ' yrs')} (retained HP: ${formatNum(hp.avgTenureRetained, ' yrs')}). ` +
    `Avg years since promotion (HP leavers): ${formatNum(hp.avgYearsSincePromotionLeavers, ' yrs')} (retained HP: ${formatNum(hp.avgYearsSincePromotionRetained, ' yrs')}). ` +
    `Hotspots: Dept ${topHpDept ? `${topHpDept.label} (${formatPct(topHpDept.attritionRate)})` : 'N/A'}, ` +
    `Level ${topHpLevel ? `${topHpLevel.label} (${formatPct(topHpLevel.attritionRate)})` : 'N/A'}, ` +
    `Location ${topHpLoc ? `${topHpLoc.label} (${formatPct(topHpLoc.attritionRate)})` : 'N/A'}. ` +
    `Top HP exit reasons: ${hp.exitReasons.slice(0, 3).map((r) => `${r.label} (${r.exits})`).join(', ') || 'None'}.`;
  addProseSection(
    'HIGH PERFORMER RETENTION ANALYSIS (RATINGS 4 & 5)',
    hpSummaryText,
    [124, 58, 237]
  );

  // C. Recommended Action
  ensureSpace(16);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10);
  doc.setTextColor(15, 23, 42);
  doc.text('C. RECOMMENDED ACTION', margin, y);
  y += 6;

  analytics.story.actions.forEach((act, idx) => {
    const bodyText = pdfSafeText(
      `Identified Problem: ${act.problemIdentified}\n` +
        `Supporting Figures: ${act.supportingFigures}\n` +
        `Recommended Action: ${act.actionDetail}\n` +
        `Expected Benefit: ${act.expectedBenefit}\n` +
        `Success KPI: ${act.successMetric}\n` +
        `Monitoring Period: ${act.monitoringPeriod}`
    );
    const detailLines = doc.splitTextToSize(bodyText, maxWidth - 4);
    ensureSpace(detailLines.length * 4.4 + 12);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(9.5);
    doc.setTextColor(15, 23, 42);
    doc.text(pdfSafeText(`${idx + 1}. ${act.title}`), margin, y);
    y += 4.8;
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8.6);
    doc.setTextColor(51, 65, 85);
    doc.text(detailLines, margin + 2, y);
    y += detailLines.length * 4.3 + 4.5;
  });

  addProseSection(
    'D. MANAGEMENT TAKEAWAY',
    analytics.story.managementTakeaway,
    [15, 23, 42]
  );

  // 5 Mandatory Business Questions summary
  ensureSpace(18);
  y += 2;
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10);
  doc.setTextColor(10, 19, 36);
  doc.text('FIVE MANDATORY BUSINESS QUESTIONS', margin, y);
  y += 6;

  for (const q of analytics.questions) {
    const qLines = doc.splitTextToSize(
      pdfSafeText(`Q${q.number}. ${q.question}`),
      maxWidth
    );
    const aLines = doc.splitTextToSize(pdfSafeText(q.answer), maxWidth - 2);
    ensureSpace((qLines.length + aLines.length) * 4.5 + 8);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8.8);
    doc.setTextColor(37, 99, 235);
    doc.text(qLines, margin, y);
    y += qLines.length * 4.3 + 1.5;
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8.5);
    doc.setTextColor(30, 41, 59);
    doc.text(aLines, margin + 2, y);
    y += aLines.length * 4.2 + 4;
  }

  // Ethical note footer
  const ethLines = doc.splitTextToSize(
    pdfSafeText(analytics.story.ethicalNote),
    maxWidth
  );
  ensureSpace(ethLines.length * 4.2 + 8);
  doc.setDrawColor(226, 232, 240);
  doc.line(margin, y, pageWidth - margin, y);
  y += 5;
  doc.setFont('helvetica', 'italic');
  doc.setFontSize(8);
  doc.setTextColor(100, 116, 139);
  doc.text(ethLines, margin, y);

  doc.save(filename);
}
