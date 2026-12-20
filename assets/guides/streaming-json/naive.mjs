// The version that looks right: one chunk, one JSON.parse.
// It prints every chunk before it parses it, so you can see what went in.
const response = await fetch(process.argv[2]);
const decoder = new TextDecoder();

try {
  for await (const chunk of response.body) {
    const text = decoder.decode(chunk);
    console.log('chunk:', text.replaceAll('\n', '\\n'));
    console.log('item: ', JSON.parse(text));
  }
} catch (error) {
  console.log(`${error.name}: ${error.message}`);
  process.exitCode = 1;
}
