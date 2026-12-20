// Network chunks in, text out. `stream: true` keeps a character
// that was split between two chunks in one piece.
async function* readText(body) {
  const decoder = new TextDecoder();
  for await (const chunk of body) yield decoder.decode(chunk, { stream: true });
  yield decoder.decode();
}

// JSON Lines and NDJSON: a newline ends each item.
export async function* readLines(body) {
  let buffer = '';
  for await (const text of readText(body)) {
    buffer += text;
    const lines = buffer.split('\n');
    buffer = lines.pop();
    for (const line of lines) if (line.trim()) yield JSON.parse(line);
  }
  if (buffer.trim()) yield JSON.parse(buffer);
}

// JSON text sequences: a record separator starts each item.
export async function* readSequence(body) {
  let buffer = '';
  for await (const text of readText(body)) {
    const records = (buffer + text).split('\x1e');
    buffer = records.pop();
    for (const record of records) yield* report(record);

    // Don't wait for the next separator if the newest item is already complete.
    const newest = buffer.endsWith('\n') && parseRecord(buffer);
    if (newest) {
      yield newest.value;
      buffer = '';
    }
  }
  yield* report(buffer);
}

function* report(record) {
  if (!record.trim()) return;
  const item = parseRecord(record);
  if (item) yield item.value;
  else console.error('skipped a broken item:', JSON.stringify(record));
}

function parseRecord(record) {
  // Objects, arrays, and strings show their own end. A number, true, false,
  // or null is complete only if whitespace follows it.
  if (!/^\s*[[{"]/.test(record) && !/\s$/.test(record)) return undefined;
  try {
    return { value: JSON.parse(record) };
  } catch {
    return undefined;
  }
}

// Server-Sent Events: a blank line ends each event.
export async function* readEvents(body) {
  let buffer = '';
  let event = { type: 'message', data: [] };
  let id = '';
  for await (const text of readText(body)) {
    buffer += text;
    const lines = buffer.split(/\r\n|\n|\r(?!$)/);
    buffer = lines.pop();
    for (const line of lines) {
      if (line === '') {
        if (event.data.length) yield { type: event.type, id, data: event.data.join('\n') };
        event = { type: 'message', data: [] };
        continue;
      }
      const [, field, value = ''] = line.match(/^([^:]*)(?:: ?(.*))?$/s);
      if (field === 'data') event.data.push(value);
      if (field === 'event') event.type = value || 'message';
      if (field === 'id' && !value.includes('\0')) id = value;
    }
  }
}
