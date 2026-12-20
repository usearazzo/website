// Sends the same items in every format. Start it with: node server.mjs
//
//   /chat.jsonl  /chat.ndjson  /chat.json-seq  /chat.sse   three pieces of a chat answer
//   /numbers.jsonl  /numbers.json-seq                      two numbers
//   ?delay=500   wait 500 milliseconds before each item
//   ?chunk=10    send the body 10 bytes at a time
//   ?cut=2       write only the first half of item 2, as a crash would
//   /resume      Server-Sent Events, with a connection that dies inside item 3
//   POST /chat   a chat answer as named events: text, text, text, done
//                takes ?delay, ?cut=2 (the stream ends inside piece 2), ?fail=2 (an error event replaces piece 2)
import { createServer } from 'node:http';
import { setTimeout as wait } from 'node:timers/promises';

const items = {
  chat: [{ text: 'The café' }, { text: ' is' }, { text: ' open.' }],
  numbers: [987, 1234],
};

const formats = {
  jsonl: { type: 'application/jsonl', write: (json) => `${json}\n` },
  ndjson: { type: 'application/x-ndjson', write: (json) => `${json}\n` },
  'json-seq': { type: 'application/json-seq', write: (json) => `\x1e${json}\n` },
  sse: { type: 'text/event-stream', write: (json, n) => `id: ${n}\ndata: ${json}\n\n` },
};

const sendItems = async (response, url) => {
  const [name, extension] = url.pathname.slice(1).split('.');
  const format = formats[extension];
  if (!items[name] || !format) return response.writeHead(404).end();

  const cut = Number(url.searchParams.get('cut'));
  const written = items[name].map((item, index) => {
    const json = JSON.stringify(item);
    const half = json.slice(0, json.length / 2);
    const whole = format.write(json, index + 1);
    return index + 1 === cut ? whole.slice(0, whole.indexOf(json)) + half : whole;
  });

  response.writeHead(200, { 'content-type': format.type });

  const delay = Number(url.searchParams.get('delay'));
  if (delay) {
    for (const item of written) {
      await wait(delay);
      response.write(item);
    }
    return response.end();
  }

  const body = Buffer.from(written.join(''));
  const size = Math.max(Number(url.searchParams.get('chunk')), 0) || body.length;
  for (let at = 0; at < body.length; at += size) {
    response.write(body.subarray(at, at + size));
    await wait(5);
  }
  response.end();
};

const sendResumable = async (request, response) => {
  const last = Number(request.headers['last-event-id']) || 0;
  console.log(`connected, Last-Event-ID: ${request.headers['last-event-id'] ?? 'none'}`);

  // Everything was delivered: 204 tells the client to stop reconnecting.
  if (last >= 5) return response.writeHead(204).end();

  response.writeHead(200, { 'content-type': 'text/event-stream' });
  response.write('retry: 300\n\n');
  for (let n = last + 1; n <= 5; n += 1) {
    if (n === 3 && last === 0) {
      response.write(`id: ${n}\ndata: ite`);
      await wait(50);
      return response.destroy();
    }
    response.write(`id: ${n}\ndata: item ${n}\n\n`);
    await wait(50);
  }
  response.end();
};

const sendChat = async (request, response, url) => {
  let question;
  try {
    let body = '';
    request.setEncoding('utf8');
    for await (const chunk of request) body += chunk;
    question = JSON.parse(body).question;
  } catch {
    return response.writeHead(400).end();
  }
  console.log(`question: ${question}`);

  const delay = Number(url.searchParams.get('delay'));
  const cut = Number(url.searchParams.get('cut'));
  const fail = Number(url.searchParams.get('fail'));

  response.writeHead(200, { 'content-type': 'text/event-stream' });
  for (const [index, item] of items.chat.entries()) {
    await wait(delay);
    // The stream ends inside this piece, as it would if the server crashed.
    if (index + 1 === cut) return response.end('event: text\ndata: {"te');
    // The server noticed a problem. The status 200 is gone, so it says so in an event.
    if (index + 1 === fail) {
      return response.end('event: error\ndata: {"message":"the model stopped answering"}\n\n');
    }
    response.write(`event: text\ndata: ${JSON.stringify(item)}\n\n`);
  }
  response.end('event: done\ndata: {}\n\n');
};

createServer((request, response) => {
  const url = new URL(request.url, 'http://localhost');
  if (request.method === 'POST' && url.pathname === '/chat') return sendChat(request, response, url);
  return url.pathname === '/resume' ? sendResumable(request, response) : sendItems(response, url);
}).listen(3000, () => console.log('listening on http://localhost:3000'));
