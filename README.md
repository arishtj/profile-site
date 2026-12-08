# Abhijit Jain · Platform engineering portfolio

Seven static HTML pages, one shared stylesheet, and a small script for the existing recovery simulation. No framework, third-party runtime requests, portrait, or canvas. Manrope is self-hosted under the included SIL Open Font License.

`python3 -m http.server 8000` from the repository root is sufficient for a local preview. `npm install puppeteer` in a disposable workspace and set `PUPPETEER_MODULE` if needed to run the browser checks in `tests/site.cjs`. The checks can target the live site via `BASE_URL`.

## Design references

I compared Brittany Chiang (scanable role and project evidence), Rauno Freiberg (restrained interaction), Bruno Simon (medium as work sample, best for creative dev), Josh Comeau (explain engineering decisions by showing them), and Emil Kowalski (work links close to the introduction). Brittany’s role-first project structure was the best fit; this is an independent design and implementation using original vector illustrations. Existing public route and case-study anchors are preserved.
