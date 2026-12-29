# Side Note, a conversation cue demo for display glasses

Two pages. The phone page (`listen/`) hears a conversation and turns it into text. The glasses page (this folder) shows that text and short facts on a 600 by 600 lens.

- **Why the phone listens:** Meta gives a page added with "Add a shortcut" no microphone. That needs Developer Mode with a verified developer account.
- **Speech to text:** the Moonshine base model runs in the phone's browser (`listen/worker.js`). No sound leaves the phone. The browser's own speech recognition is a second choice in the page.
- **Cues:** `listen/cues.js` spots questions and names with patterns, then asks Wikipedia and Wikidata. No key.
- **The link:** `link.js` encrypts each message with a key made from the 10-character code, and sends it through two free public MQTT relays.
- **Kept:** only the code and the chosen listener, in the browser.

`listen/worker.js` is built from `src/worker.js` with esbuild and the CPU-only build of onnxruntime-web 1.31.1. The model files come from Hugging Face. The CPU-only build avoids the WebAssembly memory problem in WebKit bug 304810.
