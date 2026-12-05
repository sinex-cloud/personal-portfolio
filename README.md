<p align="center">
  <img src="docs/assets/portfolio-hero.png" alt="The top of the portfolio: the headline, a pipeline that has just finished, and the Run it again button" width="100%">
</p>

# Ahmed Brini, portfolio

The personal site of Ahmed Brini, a software engineering student in Tunis focused on Cloud & DevOps across AWS and GCP. It is open to a capstone internship (PFE) starting January 2027.

**Live:** https://ahmedbrini.vercel.app

## What is on the page

Four small interactive pieces, each built from real data from my own projects.

- **The EKS canary.** It replays two real releases of the [Kubernetes GitOps platform](https://github.com/sinex-cloud/eks-gitops-platform) on Amazon EKS, 10 times faster than they ran. The bad release is aborted after two failed Prometheus checks (error ratio 0.488 and 0.468 against a 0.02 limit), and traffic is back on stable after about 96 s. The good release reaches 100% after 2 min 2 s. It is a replay, not a live system.
- **The hero pipeline.** It replays GitLab pipeline [#2911155655](https://gitlab.com/brinidev/gcp-delivery-pipeline/-/pipelines/2911155655) of `brinidev/gcp-delivery-pipeline` 14 times faster than it ran. It is an earlier run, from before the security scans were added. The step times (test 16.7 s, build 30.9 s, deploy 36.5 s) and the 84 s total are the real ones.
- **The scroll story.** As you scroll through the delivery project, a pipeline panel fills in step by step and shows the matching part of the real Ansible deploy log.
- **The Terraform approval gate.** It shows a real comment from the review agent on [PR #5](https://github.com/sinex-cloud/infrastructure-terraform-gcp/pull/5). The Approve button demonstrates how the flow works: nothing is applied until a person approves. It is a demo of the flow, not a live system.

<p align="center">
  <img src="docs/assets/portfolio-eks.png" alt="The EKS project section: the canary replay after a bad release was aborted, next to the four project bullets" width="100%">
</p>

<p align="center">
  <img src="docs/assets/portfolio-terraform.png" alt="The Terraform project section: a six-step review flow with the approval gate, the real bot comment and an Approve button" width="100%">
</p>

## How it is built

Plain HTML, CSS and JavaScript. There is no framework, no build step to deploy and no tracking. The page is drawn like a blueprint, and behind it a 3D world (three.js, WebGL) builds a road as you scroll, with one drawn structure per project. The EKS canary, the pipeline steps and the Terraform approval button on the page also move that structure. The world loads after the page. If WebGL is missing or the file fails to load, the flat blueprint page is the finished page. The fonts (Big Shoulders Display, IBM Plex Mono, Caveat and a small Arabic subset of Aref Ruqaa) load from Google Fonts. The animations turn off, and the 3D world only jumps between sections, when the visitor's system asks for reduced motion.

## Run locally

```bash
python3 -m http.server 8765
```

Then open http://127.0.0.1:8765.

## Files

| File | What it is |
|---|---|
| `index.html` | All the content, plus a small inline SVG icon sprite |
| `styles.css` | Colors, layout and motion |
| `world.js` | The 3D world, bundled and minified (three.js included, about 145 KB gzipped). Loaded on the side by `main.js` |
| `src/world.src.js` | Source of the 3D world. Rebuild with the command below |
| `main.js` | The hero replay, the EKS canary replay, the scroll story, the approval gate, the copy-email button |
| `og.html` → `og.png` | Social preview image (the regenerate command is in `og.html`) |
| `Ahmed_Brini_Resume.pdf` | The resume behind the download buttons |

## Rebuild the 3D world

Only needed after editing `src/world.src.js`. Install three.js and esbuild in a scratch folder, outside this repo:

```bash
npm install three@0.187.0 esbuild
NODE_PATH=./node_modules ./node_modules/.bin/esbuild src/world.src.js --bundle --minify --format=esm --target=es2020 --outfile=world.js
```

Run the second command from this repo and point `NODE_PATH` and the esbuild path at that scratch folder.

## Deploy

Vercel deploys every push to `main`. `vercel.json` sets the framework to "Other", so there is no build step. It also redirects the old `/cv.pdf` link to the current resume.
