// Asks a question and prints the answer as it arrives: node chat.mjs <question> [url]
import { readEvents } from './readers.mjs';

const [question = 'Is the café open?', url = 'http://localhost:3000/chat'] = process.argv.slice(2);

const response = await fetch(url, {
  method: 'POST',
  headers: { 'content-type': 'application/json' },
  body: JSON.stringify({ question }),
});

if (!response.ok) {
  console.error(`cannot ask: status ${response.status}`);
  process.exit(1);
}

let problem = 'the answer was cut off';
try {
  for await (const event of readEvents(response.body)) {
    const data = JSON.parse(event.data);
    if (event.type === 'text') process.stdout.write(data.text);
    if (event.type === 'error') problem = data.message;
    if (event.type === 'done') problem = '';
  }
} catch {
  // A connection that breaks in the middle of the answer ends up here.
}
console.log(problem ? `\nerror: ${problem}` : '');
