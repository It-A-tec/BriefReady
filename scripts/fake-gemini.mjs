// Test double for the Gemini API. Scripted replies: it checks the app's plumbing, not AI quality.
import http from 'node:http';

export function startFake(port) {
  const server = http.createServer((req, res) => {
    let body = '';
    req.on('data', (c) => (body += c));
    req.on('end', () => {
      const prompt = JSON.parse(body).contents[0].parts[0].text;
      if (prompt.includes('FORCE_429')) return res.writeHead(429).end('{}');
      const output = {
        projectTitle: 'Business website', projectOverview: 'A website for the client’s business.',
        confirmed: [
          { requirement: 'A website is required', category: 'deliverable', evidence: 'website for my business' },
          { requirement: 'Online payments are required', category: 'feature', evidence: 'take card payments' },
        ],
        unclear: [{ statement: 'Delivery speed', category: 'timeline', evidence: 'finish it quickly', conflictingEvidence: '', ambiguity: 'No deadline is given.' }],
        missing: [{ item: 'Budget', importance: 'critical', reason: 'No budget is stated.' }],
        deliverables: [
          { item: 'Website', status: 'explicit', evidence: 'modern website' },
          { item: 'Contact form', status: 'suggested', evidence: '' },
        ],
        questions: [{ question: 'What is your deadline?', priority: 'critical', reason: '“Quickly” is not a date.' }],
      };
      setTimeout(() => {
        res.writeHead(200, { 'content-type': 'application/json' });
        res.end(JSON.stringify({ candidates: [{ content: { parts: [{ text: JSON.stringify(output) }] } }] }));
      }, 1500);
    });
  });
  return new Promise((done) => server.listen(port, () => done(server)));
}
