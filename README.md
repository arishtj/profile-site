# Abhijit Jain · Platform engineering portfolio

The portfolio leads with three areas of platform ownership: multi-cloud Kubernetes,
production reliability and software delivery. Each interactive model demonstrates
one operating decision; capability pages and project evidence sit behind it.
The models are original procedural assemblies. Scrolling moves between them; each
model has a specific operation and direct links to the underlying engineering work.

Eight static routes; no runtime API or analytics. Three.js and Manrope are served
locally with their licenses. Native scrolling, keyboard and touch controls, and still
plates for reduced motion, data saving and browsers without WebGL2. The site and case
links also work without JavaScript.

Run `python3 -m http.server 8000` from the repository root for a local preview.
Run `node tests/site.cjs` with Puppeteer installed (or set `PUPPETEER_MODULE` to an
installed copy). Set `BASE_URL` to verify a hosted copy, `CHROME_BIN` for a local
Chrome binary and `SHOTS` to collect screenshots. The browser checks cover all
eight routes, the original recovery lab, and actual rendered motion.

The design takes its cue from [ITom](https://itomdev.com/): travel through one
continuous space and let an interaction reveal the work. The artwork, code and
interaction concept are independent.

## Credentials and hierarchy
The homepage presents capabilities, a featured credential, then selected case studies.
Distinct headings, proximity and contrasting surfaces support scanning, following
[NN/g’s eyetracking research](https://www.nngroup.com/articles/layer-cake-pattern-scanning/).
Badge artwork comes from official Credly issuer pages. Issuer links explain each
certification. The CNCF directory links to the individual Kubestronaut.
