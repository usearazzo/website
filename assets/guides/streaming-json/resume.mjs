// Run with: node --experimental-eventsource resume.mjs
const source = new EventSource('http://localhost:3000/resume');

// Node.js exits when it has nothing to do, and waiting to reconnect does not count.
const keepAlive = setInterval(() => {}, 1000);

source.onmessage = (event) => console.log(event.lastEventId, event.data);
source.onerror = () => {
  if (source.readyState === EventSource.CLOSED) {
    clearInterval(keepAlive);
    console.log('stopped');
  } else {
    console.log('connection lost, reconnecting');
  }
};
