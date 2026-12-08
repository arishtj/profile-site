# Abhijit Jain portfolio

Static pages served by Cloudflare Workers Assets. Preview with `python3 -m http.server 4173 --bind 127.0.0.1`. Production deploys from the repository main branch.

The homepage uses the original painted portrait on a frontal WebGL relief. The head and neck deform over stationary shoulders. Two curved eye surfaces remap the painted iris and sclera inside the original eyelids. The depth profile and lid coordinates in `portrait-gl.js` are tuned to `assets/abhijit-painted.webp`. A different source image needs new coordinates.

The head and gaze follow a mouse across the viewport. On touch, swipe horizontally over the portrait. Vertical scrolling and pinch zoom remain native browser gestures. The image stays available for reduced motion, unavailable WebGL, context loss, or disabled JavaScript. The recovery simulation has four local scenarios and makes no service calls.

Run `node tests/portfolio.cjs` with Chrome and Puppeteer to exercise the seven routes, render the portrait, test desktop and touch input, and capture screenshots in `../qa`. Set `CHROME_PATH`, `PUPPETEER_PATH`, or `PORTFOLIO_QA` to override their local paths. The runner intercepts requests and serves files directly to Chrome. `node tests/portfolio.cjs --static` checks the source without opening Chrome.

Platform marks: Kubernetes and Argo official CNCF artwork (https://github.com/cncf/artwork); Amazon EKS from the official AWS architecture icon package (https://aws.amazon.com/architecture/icons/). Terraform artwork from https://www.hashicorp.com/en/brand/hcp-product-logos. Alibaba Cloud, Helm, GitLab, Prometheus and Grafana marks from https://github.com/simple-icons/simple-icons/tree/develop/icons. Terraform and the Terraform logo are trademarks of HashiCorp, Inc. The marks identify tools used in the portfolio and do not imply endorsement.
