---
title: "Streaming JSON: JSON Lines, NDJSON, JSON Text Sequences, and Server-Sent Events"
seo_title: "Streaming JSON: JSON Lines, NDJSON, and SSE"
description: "How JSON Lines, NDJSON, JSON text sequences, and Server-Sent Events each mark where one item ends, what breaks, and which format to choose."
summary: "How an API sends JSON piece by piece, what each streaming format does about it, and which one to choose."
lead: "Some responses arrive one piece at a time. JSON Lines, NDJSON, JSON text sequences, and Server-Sent Events are four ways to send them. This guide puts the same data through all four, breaks it on purpose, and shows which format to choose."
order: 5
date: 2026-12-20
image:
  path: /assets/images/guides/streaming-json.png
  webp: /assets/images/guides/streaming-json.webp
  width: 1200
  height: 630
  alt: "Three rows of rounded tiles with curly braces flow to the right. A dot follows each tile in the first row, a bright bar stands before each tile in the second, and wide gaps separate the tiles in the third. One tile in the second row is broken in half"
  caption: "The items are the same. What differs is how you know where one ends."
answer:
  query: "What is the difference between JSON Lines, NDJSON, JSON text sequences, and Server-Sent Events?"
  text: "They differ in how they mark where one item ends. JSON Lines and NDJSON end each item with a newline and are the same format in practice. JSON text sequences (RFC 7464) also put a record separator character before each item, so a reader can skip a truncated one. Server-Sent Events end each event with a blank line and add names and ids, and the browser's EventSource client reconnects by itself. Use Server-Sent Events for live updates and AI chats, and JSON Lines for files, logs, and exports."
  related:
    - /docs/guides/what-is-an-api/
    - /docs/guides/what-is-openapi/
toc:
  - id: why-stream
    title: Why not one JSON document?
  - id: chunks
    title: Why can't you parse each chunk?
  - id: json-lines
    title: JSON Lines and NDJSON
  - id: json-text-sequences
    title: JSON text sequences
  - id: server-sent-events
    title: Server-Sent Events
  - id: reconnecting
    title: What happens when the connection dies?
  - id: chat
    title: What does a chat over POST look like?
  - id: choosing
    title: Which format should you choose?
  - id: openapi
    title: How does OpenAPI describe a stream?
  - id: arazzo
    title: What does an Arazzo workflow see?
  - id: next-steps
    title: Next steps
sources:
  - title: "JSON Lines"
    url: https://jsonlines.org/
  - title: "NDJSON specification"
    url: https://github.com/ndjson/ndjson-spec
  - title: "RFC 7464: JavaScript Object Notation (JSON) Text Sequences"
    url: https://www.rfc-editor.org/rfc/rfc7464.html
  - title: "HTML Standard: Server-sent events"
    url: https://html.spec.whatwg.org/multipage/server-sent-events.html
  - title: "RFC 8259: The JavaScript Object Notation (JSON) Data Interchange Format"
    url: https://www.rfc-editor.org/rfc/rfc8259.html
  - title: "OpenAPI Specification 3.2.0: Sequential Media Types"
    url: https://spec.openapis.org/oas/v3.2.0.html#sequential-media-types
  - title: "IANA media types registry"
    url: https://www.iana.org/assignments/media-types/media-types.xhtml
faq:
  - question: "What is the difference between JSON Lines and NDJSON?"
    answer: |
      In practice there is none: both put one JSON value on each line, in UTF-8. The two specifications differ in small print. JSON Lines does not allow blank lines, while an NDJSON parser may ignore them. NDJSON requires a newline after the last value, while JSON Lines only recommends it.
  - question: "Can a JSON Lines file be pretty-printed?"
    answer: |
      No. In JSON Lines and NDJSON every value has to stay on one line, because the newline is what ends it. JSON text sequences allow indented JSON.
  - question: "How do I parse NDJSON or JSON Lines in JavaScript?"
    answer: |
      Collect the incoming text in a buffer, split it at `\n`, and call `JSON.parse` on each complete line. Don't parse network chunks directly, because a chunk can end in the middle of a line. Run this for every piece of text, where `handle` stands for your own function:

      ```js
      buffer += text;
      const lines = buffer.split('\n');
      buffer = lines.pop();
      for (const line of lines) if (line.trim()) handle(JSON.parse(line));
      ```

      When the stream ends, parse what is left in `buffer`, because the last line may have no newline:

      ```js
      if (buffer.trim()) handle(JSON.parse(buffer));
      ```
  - question: "What media type should I use for JSON Lines?"
    answer: |
      Use `application/jsonl` for JSON Lines and `application/x-ndjson` for NDJSON. Those are the names the two specifications suggest. Neither is registered with IANA, so a client should accept both.
  - question: "What is the 0x1E character in JSON text sequences?"
    answer: |
      `0x1E` is the ASCII record separator, an invisible control character. RFC 7464 puts one before every item. It can't appear inside JSON, so it always means that a new item starts.
  - question: "Do Server-Sent Events have to contain JSON?"
    answer: |
      No. The `data` of a Server-Sent Event is plain text. Many APIs put JSON in it, and then the client parses it as a separate step.
  - question: "Can I use Server-Sent Events with a POST request or an Authorization header?"
    answer: |
      Yes, but not with the browser's `EventSource`, which has no option for a method, a body, or headers. Send the request with `fetch` and read the event stream yourself or with a library. You then have to handle reconnecting too.
  - question: "What is the difference between Server-Sent Events and WebSocket?"
    answer: |
      Server-Sent Events go one way, from the server to the client, inside a normal HTTP response. WebSocket is a protocol of its own where both sides can send at any time. If only the server has something to say, Server-Sent Events are the simpler choice.
  - question: "Which OpenAPI version can describe a streamed response?"
    answer: |
      OpenAPI 3.2 and newer. Version 3.2 added the `itemSchema` field, which describes one item of a stream.
---

Ask an AI model a question over its API, and the answer comes back a few words at a time. You have seen this in a chat window. But what does the response itself look like?

Well, it depends on whom you ask. [Claude's API](https://platform.claude.com/docs/en/build-with-claude/streaming) sends this:

```text
event: content_block_delta
data: {"index": 0, "delta": {"type": "text_delta", "text": "Hello"}}

event: content_block_delta
data: {"index": 0, "delta": {"type": "text_delta", "text": "!"}}
```

[Ollama](https://github.com/ollama/ollama/blob/main/docs/api.md), which runs models on your own computer, sends one JSON object on each line:

```text
{"message":{"role":"assistant","content":"The"},"done":false}
```

Both samples come from the documentation of the two APIs, with a few fields left out. Ollama's documentation spreads its sample over several lines. Here it is on one line, the way it is sent.

The job is the same, and the formats are different. The first one is **Server-Sent Events**, and the second one is **NDJSON**. There are two more you will meet: **JSON Lines** and **JSON text sequences**.

You don't need to learn four separate things, though. Each format sends a series of **items**, such as a piece of text, a log entry, or a record. All four answer one question: **where does one item end and the next one begin?** If you call such an API, describe one, or have to pick a format for your own, this guide was written for you.

## Why not one JSON document? {#why-stream}

Because a client can't use one document until all of it has arrived. An API could put the pieces into one array:

```json
[{"text":"The café"},{"text":" is"},{"text":" open."}]
```

This is fine when the answer is short and complete. But `JSON.parse` needs everything up to the last `]`. That hurts in three situations:

- **The answer is slow.** The first word is ready now, and the last one in ten seconds. The person waiting sees nothing until the end.
- **The answer is big.** An export with a million records has to fit in memory before you can read the first one.
- **The answer never ends.** A feed of live updates has no last `]`.

So the streaming formats send many small JSON documents instead of a big one. Each is complete, and you can parse it as soon as you have it. Here is the second item, `{"text":" is"}`, in all four formats:

| Format | What is sent |
|---|---|
| JSON Lines, NDJSON | `{"text":" is"}\n` |
| JSON text sequences | `\x1e{"text":" is"}\n` |
| Server-Sent Events | `id: 2\ndata: {"text":" is"}\n\n` |

`\n` is a newline. `\x1e` is an invisible character, and `id: 2` is an extra that only Server-Sent Events have. We will get to both. The item is the same everywhere. Only what stands around it changes.

## Why can't you parse each chunk? {#chunks}

Because a chunk is not an item. A response arrives in **chunks**, pieces of whatever size the network happens to deliver. Let's see what that does.

This guide comes with a small server that sends the same three items in every format. You need Node.js 22.15.0 or newer, except 23. The samples are six short scripts, and you can [read them on GitHub](https://github.com/usearazzo/website/tree/main/assets/guides/streaming-json) first. Then download them into an empty directory and start the server:

```bash
curl --remote-name-all "{{ site.url }}/assets/guides/streaming-json/{server,readers,read,naive,resume,chat}.mjs"
node server.mjs
```

Open a second terminal in the same directory and ask for the three items as JSON Lines, the first format we will look at. `?delay=1000` puts a second before each item. `-N` tells `curl` to print each piece as soon as it arrives:

```text
$ curl -N 'http://localhost:3000/chat.jsonl?delay=1000'
{"text":"The café"}
{"text":" is"}
{"text":" open."}
```

The lines appear one by one, a second apart. So the simplest program seems obvious: take each chunk as it arrives and parse it. That is what `naive.mjs` does. It prints every chunk first, so we can see what went into `JSON.parse`:

```js
for await (const chunk of response.body) {
  const text = decoder.decode(chunk);
  console.log('chunk:', text.replaceAll('\n', '\\n'));
  console.log('item: ', JSON.parse(text));
}
```

`response` is what `fetch` returned, and `response.body` is a stream. The loop gets one chunk of bytes on each turn, and `decoder` turns the bytes into text.

Let's run it three times. First with the delay:

```text
$ node naive.mjs 'http://localhost:3000/chat.jsonl?delay=1000'
chunk: {"text":"The café"}\n
item:  { text: 'The café' }
chunk: {"text":" is"}\n
item:  { text: ' is' }
chunk: {"text":" open."}\n
item:  { text: ' open.' }
```

It works. Every chunk holds exactly one item. Now without the delay:

```text
$ node naive.mjs http://localhost:3000/chat.jsonl
chunk: {"text":"The café"}\n{"text":" is"}\n{"text":" open."}\n
SyntaxError: Unexpected non-whitespace character after JSON at position 20 (line 2 column 1)
```

The server sent everything at once, so all three items came in one chunk. `JSON.parse` read the first item and then found a second one, where it expected the end.

And when the server sends 10 bytes at a time:

```text
$ node naive.mjs 'http://localhost:3000/chat.jsonl?chunk=10'
chunk: {"text":"T
SyntaxError: Unterminated string in JSON at position 10 (line 1 column 11)
```

Now the chunk is the first 10 bytes of an item. The text `"T` never closes, so there is nothing to parse yet.

The program was the same in all three runs. Only the chunks changed:

| Run | What one chunk held | Result |
|---|---|---|
| `?delay=1000` | One item | Works |
| No option | Three items | Fails |
| `?chunk=10` | A piece of an item | Fails |

`naive.mjs` assumes that one chunk is one item. Nothing promises that. The network cuts the response wherever it likes, and it can even cut in the middle of a character, because `é` takes two bytes in UTF-8. That makes this bug easy to miss: the code works as long as the items come slowly. A quick test against a slow source, such as a model writing its answer, tends to give you exactly that.

So a program that reads a stream, a **reader**, does three things:

1. It puts the incoming text into a buffer.
2. It takes every complete item out of the buffer.
3. It keeps the unfinished rest for the next chunk.

Step 2 is where the formats differ.

## JSON Lines and NDJSON {#json-lines}

Here a newline ends the item. That is the whole format: one JSON value on each line, in UTF-8.

Why does a newline work? Inside a JSON string, a line break has to be escaped. The string `"one\ntwo"` holds a backslash and an `n`, not a real line break. A real line break can only stand between keys and values, as in pretty-printed JSON, where it is formatting. Leave the formatting out, and every real line break is the end of an item.

Every reader in this guide starts with the same small helper. `readText` turns the chunks, which are bytes, into text. It is an `async function*`, a generator: every `yield` hands over one value, and you loop over the values with `for await`.

```js
async function* readText(body) {
  const decoder = new TextDecoder();
  for await (const chunk of body) yield decoder.decode(chunk, { stream: true });
  yield decoder.decode();
}
```

`stream: true` matters. When a chunk ends in the middle of a character, such as the first byte of `é`, the decoder holds that byte back until the rest arrives. The last line hands over whatever the decoder still holds when the stream ends.

The reader for JSON Lines builds on it:

```js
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
```

Three things to notice:

- **`lines.pop()`** takes the last piece after the split. It is the unfinished line, or an empty string if the text ended in a newline. Either way it goes back to the buffer.
- **`line.trim()`** skips blank lines.
- **The last line** parses what is left when the stream ends without a final newline.

Both functions are in [`readers.mjs`]({{ '/assets/guides/streaming-json/readers.mjs' | relative_url }}). The script `read.mjs` puts them to work. It fetches an address, picks the reader by the `Content-Type` of the response, and prints every item.

Now the size of the chunks doesn't matter, not even one byte at a time:

```text
$ node read.mjs 'http://localhost:3000/chat.jsonl?chunk=1'
{ text: 'The café' }
{ text: ' is' }
{ text: ' open.' }
```

### Are JSON Lines and NDJSON the same thing?

In practice, yes. The JSON Lines site says its format is "also called newline-delimited JSON", and that is what NDJSON stands for. They are two specifications of one idea, and they differ in the small print. JSON Lines doesn't allow blank lines, while an NDJSON parser may ignore them. NDJSON requires a newline after the last item, while JSON Lines only recommends one. Each has its own media type, `application/jsonl` and `application/x-ndjson`, and its own file extension, `.jsonl` and `.ndjson`.

To satisfy both, write no blank lines and put a newline after every item. Neither media type is registered with IANA, the organization that keeps the official list, so a client should accept both names. Our server has both: `/chat.ndjson` sends the same lines as `/chat.jsonl`, under the other media type.

### What breaks a JSON Lines stream?

A writer that stops halfway. The **writer** is the program that produces the items. Say it appends items to a log, crashes inside the second one, starts again, and carries on. With `?cut=2` our server sends what such a log would contain:

```text
$ curl 'http://localhost:3000/chat.jsonl?cut=2'
{"text":"The café"}
{"text"{"text":" open."}
```

The broken item never got its newline, so the next one landed on the same line. One crash damaged two items. Our reader stops at the broken line:

```text
$ node read.mjs 'http://localhost:3000/chat.jsonl?cut=2'
{ text: 'The café' }
SyntaxError: Expected ':' after property name in JSON at position 7 (line 1 column 8)
```

This is a problem of files and logs that a program keeps adding to. In a single HTTP response, a crash usually ends the stream, and the cut item is simply the last thing in it.

You can do better. A reader can report the bad line and go on. A writer that opens an existing log can check how the log ends, and write a newline first if the last line was never finished. Then the cut item stays on a line of its own, and only that item is lost.

But there is one case that no reader can catch. Here the items are the numbers `987` and `1234`. The first one was cut after the `9`, so the server sent `9`, then `1234` and a newline:

```text
$ node read.mjs 'http://localhost:3000/numbers.jsonl?cut=1'
91234
```

There is no error. `91234` is perfectly good JSON, it's just not what was sent. Objects are safer, because half an object is never valid. If your items are plain numbers, put them into objects.

## JSON text sequences {#json-text-sequences}

This format was designed to survive such a cut. It is defined in [RFC 7464](https://www.rfc-editor.org/rfc/rfc7464.html), and it marks each item twice. One character goes before it, and a newline goes after it.

The character before is `0x1E`, the ASCII **record separator**. It is invisible, so we send the output through `cat -v`, which makes control characters visible. It prints this one as `^^`:

```text
$ curl -s http://localhost:3000/chat.json-seq | cat -v
^^{"text":"The cafM-CM-)"}
^^{"text":" is"}
^^{"text":" open."}
```

(`M-CM-)` is how `cat -v` prints the two bytes of `é`.)

Why such an unusual character? Because it can't appear inside JSON. Control characters are allowed in JSON strings only in escaped form. When a reader sees a real `0x1E`, there is no doubt that a new item starts here, no matter what came before it.

The reader splits the text at that character. Otherwise it follows the pattern from before, so it isn't printed here. It is `readSequence` in [`readers.mjs`]({{ '/assets/guides/streaming-json/readers.mjs' | relative_url }}). What matters is what it does with a broken item. Let's cut the second item again:

```text
$ node read.mjs 'http://localhost:3000/chat.json-seq?cut=2'
{ text: 'The café' }
skipped a broken item: "{\"text\""
{ text: ' open.' }
```

The broken item is lost, and the next one is fine. The RFC asks for this behavior: a reader should skip what it can't parse and go on from the next record separator.

### Why does a JSON text sequence also need a newline?

The newline shows that a number is complete. `9` may be a whole item, or the start of `987`. If the newline after it is missing, the reader has to drop it. The server sends the same cut `9` as before:

```text
$ node read.mjs 'http://localhost:3000/numbers.json-seq?cut=1'
skipped a broken item: "9"
1234
```

This is the case that JSON Lines turned into `91234`. The RFC applies the same rule to `true`, `false`, and `null`. Objects, arrays, and strings don't need it, because they have a closing character of their own.

There is one more advantage. The newline no longer separates items, so an item may span several lines.

The price is the invisible character. You don't see it in a terminal, and a tool that expects plain JSON can stop at the first one.

## Server-Sent Events {#server-sent-events}

The first three formats were made for data in general. This one was made for browsers, and it is part of the [HTML Standard](https://html.spec.whatwg.org/multipage/server-sent-events.html). People often say SSE for short.

Here an item is called an **event**, and a blank line ends it:

```text
$ curl http://localhost:3000/chat.sse
id: 1
data: {"text":"The café"}

id: 2
data: {"text":" is"}

id: 3
data: {"text":" open."}

```

An event is a few lines of text, each with a field name and a value. There are only four fields:

- **`data`** is the content. An event can have several `data` lines, and the reader joins them with a newline.
- **`event`** is the name of the event. Without it the name is `message`. Claude's API uses it to tell a piece of text from the end of the answer.
- **`id`** is the event's id. The client remembers the last one it saw, and sends it back when it reconnects. The next section shows that.
- **`retry`** tells the client how many milliseconds to wait before it reconnects.

A line that starts with a colon is a comment, and the reader ignores it. The standard suggests sending one every 15 seconds or so, to keep a quiet connection open, because some proxies close a connection that stays silent.

Notice what is missing from the list: JSON. To this format, `data` is just text:

```text
$ node read.mjs http://localhost:3000/chat.sse
{ type: 'message', id: '1', data: '{"text":"The café"}' }
{ type: 'message', id: '2', data: '{"text":" is"}' }
{ type: 'message', id: '3', data: '{"text":" open."}' }
```

`type` holds the name of the event. It is `message` here, because these events have no `event` line. If `data` holds JSON, parsing it is a second step, and it's your job.

So why do chat APIs put JSON into `data` at all? Because an answer has line breaks of its own. A real line break would end the `data` line, so plain text would need a `data` line for every line of the answer. Inside JSON the line breaks are escaped, and the whole piece stays on one line.

`read.mjs` printed these objects with the reader for events, `readEvents`:

```js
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
```

The buffer works as before. What is new is that one line is no longer one item. Several lines make an event:

- **Lines.** The buffer is split into lines. The standard allows three line endings, so the reader accepts all of them. A lone `\r` at the very end of the buffer stays there, because its `\n` may come in the next chunk.
- **A blank line** ends the event. The reader hands it over if it has any `data`, and starts a new one.
- **Any other line** is split at the first colon, into a field name and a value. One space after the colon is dropped. A line without a colon has an empty value.
- **`data`** lines are collected and joined with a newline. **`event`** sets the name. **`id`** stays for all the events that follow, until a new one comes. The standard says to ignore an id that contains a NUL character, so the reader does.
- **Nothing follows the loop.** An event that never got its blank line is dropped.

A comment has an empty field name, so the reader ignores it. It also ignores every field it doesn't know, and that includes `retry`. Waiting and reconnecting is a client's job, as we will see.

### What happens to a cut event?

It depends on what comes after it. If the stream ends there, the reader throws the unfinished event away, as the last bullet said. Over HTTP that is the usual case. If the writer carries on, the next event runs into the broken one, as in JSON Lines:

```text
$ curl 'http://localhost:3000/chat.sse?cut=2'
id: 1
data: {"text":"The café"}

id: 2
data: {"text"id: 3
data: {"text":" open."}

```

The reader makes this of it:

```text
$ node read.mjs 'http://localhost:3000/chat.sse?cut=2'
{ type: 'message', id: '1', data: '{"text":"The café"}' }
{ type: 'message', id: '2', data: '{"text"id: 3\n{"text":" open."}' }
```

Event 3 is gone, and event 2 carries its remains. The second `data` line belonged to the same event, so the reader joined it on with a newline. The reader sees no problem, because any text is a valid `data`. You only find out when you parse the JSON inside.

## What happens when the connection dies? {#reconnecting}

The first three formats have no answer to that. They say how to write items down, and that's all. You start again or write your own way to continue.

Server-Sent Events come with an answer. The standard defines the format and also a client that reads it. The client is called `EventSource`, and browsers have it built in. Node.js has an experimental one.

The address `/resume` on our server sends five items, and the first connection dies inside the third. Their `data` is plain text this time, `item 1` to `item 5`:

```text
$ curl -N http://localhost:3000/resume
retry: 300

id: 1
data: item 1

id: 2
data: item 2

id: 3
data: itecurl: (18) transfer closed with outstanding read data remaining
```

The item broke off at `ite`, and the rest of that line is `curl` reporting the dead connection.

Now the same address with `EventSource`:

```js
const source = new EventSource('http://localhost:3000/resume');
source.onmessage = (event) => console.log(event.lastEventId, event.data);
```

`lastEventId` is the browser's name for the id. The full script, `resume.mjs`, also has an `onerror` handler. It prints a line when the connection is lost, and `stopped` when `EventSource` gives up for good:

```text
$ node --experimental-eventsource resume.mjs
1 item 1
2 item 2
connection lost, reconnecting
3 item 3
4 item 4
5 item 5
connection lost, reconnecting
stopped
```

(Node.js also prints a warning that `EventSource` is experimental.)

Item 3 arrived once, and complete. The script has no code for that. The server's terminal shows what happened during the run:

```text
connected, Last-Event-ID: none
connected, Last-Event-ID: 2
connected, Last-Event-ID: 5
```

Step by step:

1. The connection died inside item 3. The client threw the half away. The last complete id was `2`.
2. It waited 300 milliseconds, because `retry` said so.
3. It sent the request again, with a `Last-Event-ID: 2` header.
4. The server read the header and continued with item 3.

The third connection, with `Last-Event-ID: 5`, comes up below.

Step 4 is the server's work. This is how `server.mjs` does it, shortened. The `retry` line and the planned failure are left out, and we will get to the first `if` in a moment:

```js
const last = Number(request.headers['last-event-id']) || 0;
if (last >= 5) return response.writeHead(204).end();

response.writeHead(200, { 'content-type': 'text/event-stream' });
for (let n = last + 1; n <= 5; n += 1) {
  response.write(`id: ${n}\ndata: item ${n}\n\n`);
}
response.end();
```

It's important to realize what this asks of you. The server has to keep the events it has already sent, at least for a while. For a chat, that is the answer written so far. If it ignores the header and starts from the beginning, the client gets the same events twice.

### When does EventSource stop?

The output says "connection lost" again after item 5, but nothing broke. The server had sent everything and closed the response. `EventSource` was made for feeds that don't end, so it comes back after every end. There are two ways to stop it:

- **The server** answers with the status `204`, No Content. Our server does that on the third connection, and the script prints `stopped`.
- **The client** calls `source.close()`, for example when it receives an event that means "done".

Any other final status than `200` stops it too, even a `503` from a server that is only restarting. So does a wrong `Content-Type`. Redirects are followed. After a stop, reconnecting is up to you.

## What does a chat over POST look like? {#chat}

The same event stream, as the answer to a `POST`. A chat sends the whole conversation with every question, and often a key in a header, so the question travels in a request body. `EventSource` can't send one: it has no option for a method, a body, or headers of your own. So a chat client sends the request with `fetch` and reads the events itself. The format is Server-Sent Events, but the client that reconnects is not there.

Our server has such an endpoint. The question goes up in the request body, and the answer comes down as events. Let's ask it with `curl`:

```text
$ curl -N -H 'content-type: application/json' -d '{"question":"Is the café open?"}' http://localhost:3000/chat
event: text
data: {"text":"The café"}

event: text
data: {"text":" is"}

event: text
data: {"text":" open."}

event: done
data: {}
```

(The server answers every question the same way. It is a sample, not a model.)

Three things to notice:

- **The `event` lines.** A chat stream carries more than text, and the name tells the client what each event is. Here `text` is a piece of the answer, and `done` is its end. A third name, `error`, comes up below.
- **No `id` lines.** Nobody reconnects here, so nobody needs them.
- **`data: {}` on the last event.** It looks pointless, but a client hands over only events that have `data`. A `done` event without it would never arrive.

### How does the server send it?

It sets the `Content-Type` and writes one event after another into the response. This is the handler in `server.mjs`, shortened to its core. Reading the question from the request body is left out, and `items.chat` holds the three pieces:

```js
response.writeHead(200, { 'content-type': 'text/event-stream' });
for (const item of items.chat) {
  response.write(`event: text\ndata: ${JSON.stringify(item)}\n\n`);
}
response.end('event: done\ndata: {}\n\n');
```

A real chat has the same shape. The loop runs over the stream that comes from the model's API, so the server is a reader on one side and a writer on the other. Write each piece the moment you have it. If the server collects pieces first, the answer arrives in bursts. A proxy in front of the server can do the same, so check that it doesn't buffer or compress this response.

### How does the client read it?

With `fetch` and `readEvents`. This is the main part of [`chat.mjs`]({{ '/assets/guides/streaming-json/chat.mjs' | relative_url }}). `question` and `url` come from the command line:

```js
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
```

It checks the status first, because a `400` or a `500` has no events to read. Then every `text` event is printed as soon as it arrives. Notice where `problem` starts. The client assumes that the answer was cut off, until a `done` event says otherwise.

Let's ask:

```text
$ node chat.mjs 'Is the café open?'
The café is open.
```

### What if the answer fails halfway? {#errors}

Then the status code can't help any more. It went out before the first event, so a stream that fails halfway has already said `200`. There are two cases, and the client has to handle both.

**The server notices the problem.** It sends the error as an event. With `?fail=2` our server does that in place of the second piece:

```text
$ curl -N -H 'content-type: application/json' -d '{"question":"Is the café open?"}' 'http://localhost:3000/chat?fail=2'
event: text
data: {"text":"The café"}

event: error
data: {"message":"the model stopped answering"}
```

The client prints the message:

```text
$ node chat.mjs 'Is the café open?' 'http://localhost:3000/chat?fail=2'
The café
error: the model stopped answering
```

Decide what an error looks like in your stream, and write it down for the people who call your API.

**Nobody notices.** The server crashes, or the connection breaks. With `?cut=2` the stream ends inside the second piece:

```text
$ node chat.mjs 'Is the café open?' 'http://localhost:3000/chat?cut=2'
The café
error: the answer was cut off
```

The reader dropped the unfinished event, and no `done` ever came. If the stream had no `done` event at all, the client couldn't tell, and would show "The café" as the whole answer.

Here the server closed the response in an orderly way, so the loop simply ended. A connection that is reset makes the loop throw instead, which is why it sits in a `try`. The result is the same.

So the rule is simple: an answer that ends without `done` is not complete. The APIs from the beginning follow it too. Claude's API has an `error` event and a `message_stop` event. Ollama's last object has `"done": true`.

And what does a chat do with an incomplete answer? Usually it shows what arrived and offers to ask again. Continuing the same answer takes a server that kept it, as in the last section.

### What changes in a browser?

Not much. A chat window adds each piece to what is on screen instead of printing it. Two things are different.

**Stopping.** A Stop button needs an `AbortController`. Pass its `signal` to `fetch`, and call `abort()` when the person presses Stop or leaves the page:

```js
const stop = new AbortController();
const response = await fetch(url, { method: 'POST', body, signal: stop.signal });
```

`abort()` makes the reading loop throw, like a broken connection. So in the `catch`, look at `stop.signal.aborted` first. A stop that the person asked for is not an error.

**Reading the body.** Not every browser can loop over a response body with `for await` yet. `getReader()` works everywhere and does the same job. This is `readText` with it:

```js
async function* readText(body) {
  const decoder = new TextDecoder();
  const reader = body.getReader();
  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    yield decoder.decode(value, { stream: true });
  }
  yield decoder.decode();
}
```

## Which format should you choose? {#choosing}

Use Server-Sent Events when somebody is waiting for the next item, and JSON Lines for almost everything else:

- **Live updates to a browser:** Server-Sent Events. The client is already there, and it reconnects.
- **An AI chat, or another answer to a `POST`:** Server-Sent Events too. Reconnecting is not included, but named events keep the text, the errors, and the end of the answer apart. NDJSON does the job as well, with a field inside each object that says what it is.
- **Files, logs, exports, and streams between programs:** JSON Lines. `head`, `grep`, and `wc -l` work on it as they are.
- **Items that span several lines, or a log where a cut item must never spoil the next one:** JSON text sequences.
- **A short and complete answer:** none of them. Send a normal JSON array.
- **Both sides send at any time:** none of them either. That is what WebSocket is for.

Here are the four side by side:

| What differs | JSON Lines, NDJSON | JSON text sequences | Server-Sent Events |
|---|---|---|---|
| Marks an item with | A newline after it | `0x1E` before it, a newline after it | A blank line after it |
| An item is | JSON on one line | Any JSON | Text, with an optional name and id |
| Cut item, then the writer carries on | Merges with the next one | Only the cut one is lost | Merges with the next one |
| Continues after a lost connection | No | No | With `EventSource`, if the server supports it |
| Media type | `application/jsonl`, `application/x-ndjson` | `application/json-seq` | `text/event-stream` |

Whatever you choose, send the right `Content-Type`. It is how a client knows which reader to use.

## How does OpenAPI describe a stream? {#openapi}

With a field called `itemSchema`, since version 3.2. [OpenAPI]({{ '/docs/guides/what-is-openapi/' | relative_url }}) calls all of these formats **sequential media types**. The usual `schema` describes the whole response, which is the list of all items. `itemSchema` describes one item.

Here is our chat as JSON Lines:

```yaml
responses:
  '200':
    description: The answer, one piece at a time
    content:
      application/jsonl:
        itemSchema:
          type: object
          required: [text]
          properties:
            text:
              type: string
```

For NDJSON or JSON text sequences, only the media type changes. For Server-Sent Events the item is the event:

```yaml
      text/event-stream:
        itemSchema:
          type: object
          required: [data]
          properties:
            data:
              type: string
              contentMediaType: application/json
              contentSchema:
                type: object
                required: [text]
                properties:
                  text:
                    type: string
```

`data` is a string here too. `contentMediaType` says that there is JSON inside, and `contentSchema` says what it looks like. Validators don't check `contentSchema` by default, so don't count on a validator to look inside.

And a stream with several event names, like our chat? Describe each kind of event and join them with `oneOf`. This is the `POST /chat` response in [`chat.openapi.yaml`]({{ '/assets/guides/streaming-json/chat.openapi.yaml' | relative_url }}), with the `error` event left out:

```yaml
      text/event-stream:
        itemSchema:
          oneOf:
            - properties:
                event:
                  const: text
                data:
                  type: string
                  contentMediaType: application/json
                  contentSchema:
                    $ref: '#/components/schemas/Piece'
            - properties:
                event:
                  const: done
```

## What does an Arazzo workflow see? {#arazzo}

An array of items, if the tool reads the stream the way OpenAPI does. [Arazzo](https://spec.openapis.org/arazzo/latest.html) describes an API workflow: a list of steps, where each step usually calls one operation and can check what comes back. You could write one to test a streaming endpoint, for example.

A step reads the answer through `$response.body`. For one JSON document, that is the parsed document. For a stream, Arazzo 1.1 doesn't say. OpenAPI 3.2 is clearer. When a tool checks a stream against a schema, it has to treat it "as if the values were in an array in the same order". A workflow tool that does the same lets you address an item by its position. The operation ids below come from `chat.openapi.yaml`, which describes our sample server:

```yaml
- stepId: jsonLines
  operationId: chatAsJSONLines
  successCriteria:
    - condition: $statusCode == 200
    - condition: $response.body#/1/text == ' is'
- stepId: events
  operationId: chatAsEvents
  successCriteria:
    - condition: $statusCode == 200
    - condition: $response.body#/1/data == '{"text":" is"}'
```

Every condition under `successCriteria` has to hold, or the step fails. `#/1/text` is a JSON Pointer. It takes item 1, which is the second one, and then its `text`. Notice the second step. The `data` of an event is a string, so the condition compares it with a string. The JSON inside is still yours to parse.

Keep two things in mind:

- **This is an interpretation, not a rule.** The specification leaves it open, and [an issue](https://github.com/OAI/Arazzo-Specification/issues/684) asks for an answer. Check what your tool does before you count on it.
- **An array needs an end.** A step can check the items only when the stream is over. A feed that never ends has no such moment, and Arazzo doesn't say when that step is done.

The whole workflow is in [`chat.arazzo.yaml`]({{ '/assets/guides/streaming-json/chat.arazzo.yaml' | relative_url }}). It calls the sample server in all four formats through [`chat.openapi.yaml`]({{ '/assets/guides/streaming-json/chat.openapi.yaml' | relative_url }}). A fifth step asks the chat over `POST` and checks that the last event is `done`. [Next steps](#next-steps) has the command that runs it.

## Next steps {#next-steps}

Run the workflow from the last section. One tool that can do it is the UseArazzo CLI. With `server.mjs` still running:

```bash
npx @usearazzo/cli run-workflow {{ site.url }}/assets/guides/streaming-json/chat.arazzo.yaml -w readChat
```

It reads each stream as an array, so all five steps pass. The output ends like this:

```text
✔ Step ask  POST /chat  (11 ms)
  │ success criteria  ✔ $statusCode == 200
  │                   ✔ $response.body#/0/event == 'text'
  │                   ✔ $response.body#/3/event == 'done'

Summary
  Workflow  readChat completed
  Server    http://localhost:3000
  Steps     5 passed, 5 total
  Criteria  11 passed, 11 total
  Time      256 ms
  Outputs   lastEvent
```

From here:

- Break it yourself. Start [`server.mjs`]({{ '/assets/guides/streaming-json/server.mjs' | relative_url }}) and try `?cut=1`, `?cut=3`, and different chunk sizes on each format. Can you guess the output before you run it?
- Read the specifications. They are short, and the [sources](#sources) below link to them.
- [What Is OpenAPI?]({{ '/docs/guides/what-is-openapi/' | relative_url }}) explains the document that `itemSchema` lives in.
- [What Is AsyncAPI?]({{ '/docs/guides/what-is-asyncapi/' | relative_url }}) covers APIs where messages arrive and nobody asked.
- [Can Your Arazzo Workflows Run Against OpenAPI 3.2?]({{ '/blog/can-your-arazzo-workflows-run-against-openapi-3-2/' | relative_url }}) shows an API workflow that calls a streaming API and checks the events it gets back, run with the UseArazzo Runner.
