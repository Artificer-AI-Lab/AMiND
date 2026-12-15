# AMiND project page

Project page of **Mind the Cache: Agentic KV Memory Control for World Action Models**, served by GitHub Pages from this
`gh-pages` branch. The code is on `main`. A static site in English and Chinese, with no build step.

## Files

- `index.html`: the page. Every text has an English and a Chinese version.
- `assets/css/`, `assets/js/`: styles, interactions and the data shown on the page.
- `assets/hero/`, `assets/ep/`, `assets/real/`, `assets/fig/`: clips, frames and figures.
- `assets/video/`: the full video (1:59) and the trailer (0:29), each in a dark and a light version, with their posters
  and the muted preview loop. The page plays the version that matches its theme.
- `paper/AMiND.pdf`: the paper, opened by the PDF button.
- `.nojekyll`: tells GitHub Pages to serve the files as they are, without Jekyll.

To preview it locally, serve this folder with any static file server. The chapter buttons of the video player need a
server that answers byte-range requests, as GitHub Pages does.
