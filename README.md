# How Should a Model Remember the Past?

HTML slides by Jeongwan Shin on the background of Mamba: RNN memory decay, state space models, gating, and the Transformer KV cache.

- Open `index.html` in a browser, or run `python3 serve.py 8791` and go to http://127.0.0.1:8791/
- Click or use the arrow keys to move. `#/N` in the address opens page N.
- Example numbers in the figures are made up for teaching.

## Presenter view (two screens)

1. Run `python3 serve.py 8791` and open http://127.0.0.1:8791/
2. Press `P` (or the ▣ Presenter button). A second window opens with the current slide, the next click or slide, a timer, and notes.
3. Move the slide window to the projector and press `F` for full screen. Keep the presenter window on your laptop.
4. Arrow keys, Space and a clicker work in either window. While typing a note, use PgDn / PgUp to move.

Notes are kept per slide (by slide title) and saved to `notes.json` through `serve.py`. That file is not committed. Opened without the server, notes stay in the browser: use Export / Import to move them.
