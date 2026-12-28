// Turns Newman's JSON report into a Markdown table for the GitHub Actions job summary.
// Usage: node scripts/summary.mjs reports/run.json
import { appendFileSync, readFileSync } from 'node:fs';

const { collection, run } = JSON.parse(readFileSync(process.argv[2] ?? 'reports/run.json', 'utf8'));

// Map every request id to the folder it sits in.
const folderOf = new Map();
for (const folder of collection.item) {
  for (const item of folder.item ?? []) folderOf.set(item.id, folder.name);
}

const folders = new Map();
for (const exec of run.executions) {
  const name = folderOf.get(exec.item.id) ?? 'Other';
  const stats = folders.get(name) ?? { requests: new Set(), passed: 0, failed: 0 };
  stats.requests.add(exec.item.id);
  for (const a of exec.assertions ?? []) a.error ? stats.failed++ : stats.passed++;
  folders.set(name, stats);
}

const { stats, timings, failures } = run;
const seconds = Math.round((timings.completed - timings.started) / 100) / 10;
const lines = [
  '## API test results',
  '',
  `**${stats.assertions.total - stats.assertions.failed} of ${stats.assertions.total} assertions passed** ` +
    `in ${seconds}s, average response ${Math.round(timings.responseAverage)} ms.`,
  '',
  '| Folder | Requests | Passed | Failed |',
  '| --- | :-: | :-: | :-: |',
  ...[...folders].map(([name, f]) => `| ${name} | ${f.requests.size} | ${f.passed} | ${f.failed ? `**${f.failed}**` : 0} |`),
];

if (failures.length) {
  lines.push('', '### Failures', '');
  for (const f of failures) lines.push(`- **${f.source?.name ?? 'unknown'}**: ${f.error?.test ?? ''}. ${f.error?.message ?? ''}`);
}

const markdown = `${lines.join('\n')}\n`;
if (process.env.GITHUB_STEP_SUMMARY) appendFileSync(process.env.GITHUB_STEP_SUMMARY, markdown);
console.log(markdown);
