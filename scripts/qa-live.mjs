// Runs tests A-F against a running app that has a real API key. Usage: npm run qa:live [-- https://your-app.vercel.app]
const base = process.argv[2] || 'http://localhost:3000';
const cases = [
  ['A vague website', 'Build a modern website for my business. Make it attractive and finish it quickly.', '"modern", "attractive", "quickly" unclear; budget and pages missing'],
  ['B detailed request', 'Build a 5-page website (Home, About, Services, Gallery, Contact) for Sen Dental Clinic. Include a contact form that emails reception@example.com. Budget is INR 40,000. Deadline is 15 March 2027. The clinic provides all text and photos.', 'pages, form, budget and date confirmed; little unclear'],
  ['C contradiction', 'The app must work fully offline. All data should sync live with our server at every moment. We need it in two weeks, but there is no rush at all.', 'contradictions under Unclear with two quotations, not under Confirmed'],
  ['D very short', 'Make an app.', 'almost nothing confirmed; many gaps'],
  ['E empty', '', 'rejected with a validation message'],
  ['F no deadline or budget', 'We want an inventory tool for our warehouse staff to scan barcodes and see stock levels. We will decide the deadline and budget later.', 'deadline and budget never Confirmed as values'],
];
for (const [name, request, expected] of cases) {
  console.log(`\n=== ${name}\nExpected (judge by eye): ${expected}`);
  const started = Date.now();
  const res = await fetch(`${base}/api/analyze`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ request }) });
  const body = await res.json().catch(() => ({}));
  console.log(`HTTP ${res.status} in ${((Date.now() - started) / 1000).toFixed(1)}s`);
  if (!body.analysis) { console.log('Error:', body.error); continue; }
  const a = body.analysis;
  console.log('Confirmed :', a.confirmed.map((c) => `${c.requirement} <"${c.evidence}">`));
  console.log('Unclear   :', a.unclear.map((u) => `${u.statement} <"${u.evidence}"${u.conflictingEvidence ? ` vs "${u.conflictingEvidence}"` : ''}>`));
  console.log('Missing   :', a.missing.map((m) => `[${m.importance}] ${m.item}`));
  console.log('Questions :', a.questions.map((q) => `[${q.priority}] ${q.question}`));
  console.log('Unverified:', a.unverified.length);
}
