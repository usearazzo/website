// Prints the items of a stream: node read.mjs <url>
import { readEvents, readLines, readSequence } from './readers.mjs';

const readers = {
  'application/jsonl': readLines,
  'application/x-ndjson': readLines,
  'application/json-seq': readSequence,
  'text/event-stream': readEvents,
};

const response = await fetch(process.argv[2]);
const type = response.headers.get('content-type')?.split(';')[0].trim();
const read = readers[type];

if (!response.ok || !read) {
  console.error(`cannot read this: status ${response.status}, type ${type ?? 'missing'}`);
  process.exit(1);
}

try {
  for await (const item of read(response.body)) console.log(item);
} catch (error) {
  console.error(`${error.name}: ${error.message}`);
  process.exitCode = 1;
}
