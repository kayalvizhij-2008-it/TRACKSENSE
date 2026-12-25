import type { DemoMetrics, InspectionEvent, MaintenanceRecommendation } from '../types';
import { CLASS_COLORS, DEMO_META, PRIORITY_LABELS, SEVERITY_COLORS } from '../data/demoRailway';

/**
 * Builds a self-contained HTML demo inspection report.
 * Everything in the report is synthetic demonstration data.
 */
export function buildDemoReportHtml(
  events: InspectionEvent[],
  queue: MaintenanceRecommendation[],
  metrics: DemoMetrics,
): string {
  const now = new Date();
  const stamp = now.toISOString().replace('T', ' ').slice(0, 16) + ' UTC';
  const rows = events
    .map((e) => {
      const rec = queue.find((q) => q.defectId === e.id);
      return `<tr>
        <td class="mono">${e.id}</td>
        <td class="mono">${e.chainageLabel}</td>
        <td>${e.railSide}</td>
        <td>${e.modality}</td>
        <td><span class="dot" style="background:${CLASS_COLORS[e.defectClass] ?? '#20C982'}"></span>${e.defectClass}</td>
        <td style="color:${SEVERITY_COLORS[e.severity] ?? '#91D9B2'}">${e.severity}</td>
        <td class="mono">${e.depthMm.toFixed(1)} mm / ${e.lengthMm} mm</td>
        <td class="mono">${(e.confidence * 100).toFixed(0)}%</td>
        <td><span class="pill" style="border-color:${SEVERITY_COLORS[e.severity] ?? '#91D9B2'}">${PRIORITY_LABELS[e.priority]}</span></td>
        <td>${e.action}${rec ? ` <em>(risk index ${rec.riskScore}/100, illustrative)</em>` : ''}</td>
      </tr>`;
    })
    .join('\n');

  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1" />
<title>TrackSense — Demo Inspection Report ${DEMO_META.demoInspectionId}</title>
<style>
  :root { --bg:#080d0a; --panel:#0d1711; --line:rgba(145,217,178,.18); --em:#20c982; --em2:#42e6a0; --gold:#c6ad78; --ivory:#f3f3ea; --muted:#a0aaa1; }
  * { box-sizing: border-box; }
  body { margin:0; background:var(--bg); color:var(--ivory); font-family: Inter, "Segoe UI", Arial, sans-serif; line-height:1.5; }
  .wrap { max-width: 1180px; margin: 0 auto; padding: 40px 28px 64px; }
  h1,h2 { font-family: Sora, Inter, Arial, sans-serif; letter-spacing:-0.01em; }
  .head { display:flex; justify-content:space-between; gap:24px; align-items:flex-start; border-bottom:1px solid var(--line); padding-bottom:22px; }
  .brand { font-size: 34px; margin:0; letter-spacing:.04em; }
  .brand span { color: var(--gold); }
  .tag { color: var(--muted); margin:6px 0 0; }
  .badge { border:1px solid rgba(198,173,120,.55); color:var(--gold); border-radius:999px; padding:7px 14px; font-size:11px; letter-spacing:.14em; text-transform:uppercase; white-space:nowrap; }
  .meta { display:grid; grid-template-columns: repeat(auto-fit, minmax(190px, 1fr)); gap:12px; margin:24px 0; }
  .card { background:var(--panel); border:1px solid var(--line); border-radius:12px; padding:14px 16px; }
  .k { font-size:10px; letter-spacing:.16em; text-transform:uppercase; color:var(--muted); }
  .v { font-size:18px; margin-top:4px; color:var(--ivory); }
  .warn { border:1px solid rgba(235,164,59,.45); background:rgba(235,164,59,.07); border-radius:12px; padding:14px 18px; color:#f0d6a8; font-size:13px; margin: 18px 0 26px; }
  h2 { font-size: 18px; margin: 30px 0 12px; }
  table { width:100%; border-collapse: collapse; font-size: 12.5px; }
  th { text-align:left; font-size:10px; text-transform:uppercase; letter-spacing:.14em; color:var(--muted); padding: 10px 10px; border-bottom:1px solid var(--line); white-space:nowrap; }
  td { padding: 11px 10px; border-bottom:1px solid rgba(145,217,178,.09); vertical-align: top; }
  .mono { font-variant-numeric: tabular-nums; white-space:nowrap; }
  .dot { display:inline-block; width:8px; height:8px; border-radius:50%; margin-right:7px; }
  .pill { border:1px solid; border-radius:999px; padding:2px 8px; font-size:10.5px; white-space:nowrap; }
  .scroll { overflow-x:auto; border:1px solid var(--line); border-radius:12px; background: rgba(13,23,17,.6); }
  .foot { margin-top: 30px; color: var(--muted); font-size: 12px; border-top:1px solid var(--line); padding-top:16px; display:flex; justify-content:space-between; gap:16px; flex-wrap:wrap; }
  @media print { body { background:#fff; color:#111; } .card,.scroll { background:#fff; } .warn{ color:#5a3d05; } }
</style>
</head>
<body>
<div class="wrap">
  <div class="head">
    <div>
      <h1 class="brand">TRACK<span>SENSE</span></h1>
      <p class="tag">Smarter Detection, Safer Railways · ${DEMO_META.team} · ${DEMO_META.event}</p>
    </div>
    <div class="badge">Synthetic Demo Report</div>
  </div>

  <div class="meta">
    <div class="card"><div class="k">Demo inspection ID</div><div class="v mono">${DEMO_META.demoInspectionId}</div></div>
    <div class="card"><div class="k">Generated</div><div class="v mono">${stamp}</div></div>
    <div class="card"><div class="k">Corridor (demo)</div><div class="v mono">${(metrics.corridorLengthM / 1000).toFixed(1)} km loop</div></div>
    <div class="card"><div class="k">Track gauge assumption</div><div class="v">${metrics.gaugeLabel}</div></div>
    <div class="card"><div class="k">Synthetic events</div><div class="v mono">${events.length}</div></div>
    <div class="card"><div class="k">Illustrative confidence (mean)</div><div class="v mono">${(metrics.confidenceMean * 100).toFixed(1)}%</div></div>
  </div>

  <div class="warn">
    <strong>Synthetic data disclaimer.</strong> This report is generated from a local synthetic demonstration dataset for Tech Expo 2027.
    TrackSense is a software-only concept that analyses existing inspection data. It does not scan tracks physically, receive live sensor data,
    or contain a trained or deployed AI model. All chainages, classes, severities, depths, confidence values, risk indices and actions are illustrative.
  </div>

  <h2>Synthetic inspection events</h2>
  <div class="scroll">
    <table>
      <thead>
        <tr>
          <th>Event</th><th>Chainage</th><th>Rail side</th><th>Modality</th><th>Classification</th><th>Severity</th>
          <th>Depth / length (illustrative)</th><th>Confidence</th><th>Priority</th><th>Recommended action</th>
        </tr>
      </thead>
      <tbody>
${rows}
      </tbody>
    </table>
  </div>

  <h2>Priority queue summary</h2>
  <div class="meta">
    ${(['P1', 'P2', 'P3'] as const)
      .map((p) => {
        const list = queue.filter((q) => q.priority === p);
        return `<div class="card"><div class="k">${PRIORITY_LABELS[p]}</div><div class="v">${list.length} item${list.length === 1 ? '' : 's'}</div><div style="color:var(--muted);font-size:12px;margin-top:6px">${list.map((q) => q.defectId).join(', ') || 'None'}</div></div>`;
      })
      .join('\n    ')}
  </div>

  <div class="foot">
    <span>${DEMO_META.hudLabel}</span>
    <span>${DEMO_META.team} · ${DEMO_META.event}</span>
  </div>
</div>
</body>
</html>`;
}

export function downloadDemoReport(
  events: InspectionEvent[],
  queue: MaintenanceRecommendation[],
  metrics: DemoMetrics,
): string {
  const html = buildDemoReportHtml(events, queue, metrics);
  const blob = new Blob([html], { type: 'text/html;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  const filename = `TrackSense_Demo_Inspection_Report_${DEMO_META.demoInspectionId}.html`;
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1500);
  return filename;
}
