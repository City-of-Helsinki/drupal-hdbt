/**
 * Copy only the failed images to the "publish" folder.
 *
 * Usage: node collectResults.js <backstop type folder>
 */
const fs = require('fs');
const path = require('path');

const baseDir = process.argv[2] ?? 'backstop/full';
const reportDir = path.join(baseDir, 'html_report');
const publishReportDir = path.join(baseDir, 'publish', 'html_report');

const source = fs.readFileSync(path.join(reportDir, 'config.js'), 'utf8');
const report = JSON.parse(source.slice(source.indexOf('(') + 1, source.lastIndexOf(')')));

fs.rmSync(path.join(baseDir, 'publish'), { recursive: true, force: true });
fs.cpSync(reportDir, publishReportDir, { recursive: true });

const total = report.tests.length;
report.tests = report.tests.filter(test => test.status === 'fail');
const failed = report.tests.length;

for (const { pair } of report.tests) {
  for (const image of [pair.reference, pair.test, pair.diffImage]) {
    if (image && fs.existsSync(path.join(reportDir, image))) {
      fs.cpSync(path.join(reportDir, image), path.join(publishReportDir, image));
    }
  }
}

fs.writeFileSync(path.join(publishReportDir, 'config.js'), `report(${JSON.stringify(report, null, 2)});`);

const summary = failed === 0
  ? `All ${total} tests passed.`
  : `${total - failed} of ${total} tests passed and ${failed} failed.`;
const banner = `
    <div class="summary summary--${failed === 0 ? 'passed' : 'failed'}">
      <strong>${summary}</strong> Only failed tests and their images are published.
    </div>
    <style>
      .summary { margin: 0 30px 20px; padding: 16px 25px; font-family: latoregular, sans-serif; font-size: 16px; color: #fff; }
      .summary strong { font-family: latobold, sans-serif; }
      .summary--passed { background: #6fac29; }
      .summary--failed { background: #f44336; }
    </style>
    <div id="root">`;

// Move the summary below the report header.
const script = `
    <script>document.querySelector('.header').after(document.querySelector('.summary'));</script>`;

const indexFile = path.join(publishReportDir, 'index.html');
const index = fs.readFileSync(indexFile, 'utf8')
  .replace('<div id="root">', banner)
  .replace('<script src="index_bundle.js"></script>', `<script src="index_bundle.js"></script>${script}`);
fs.writeFileSync(indexFile, index);

console.log(`${summary} Publishing ${failed} failed tests.`);
