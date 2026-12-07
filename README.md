# Cluster Keeper — Abhijit Jain Portfolio

A static, multi-page portfolio for Abhijit Jain. It uses a fictional, native-generated character illustration, a restrained pointer response on desktop, and a static reduced-motion/mobile pose. The recovery case study contains an optional text-only walkthrough; it is illustrative and does not connect to a cluster.

## Run locally

From the extracted folder, run `python3 -m http.server 8000` and open `http://localhost:8000/`. The site uses ordinary static directory indexes and root-relative asset paths. `manus-routes.json` is retained as the project’s route-manifest filename.

## Routes

- `/` — Portfolio homepage
- `/work/` — Selected field notes
- `/work/restore-automation/` — Argo Workflows recovery with Vault, SonarQube and Nexus; text-only demo
- `/work/elk-gp3/` — ELK/gp3 bottleneck decision
- `/work/eks-upgrades/` — Supporting EKS upgrade case
- `/work/helm-delivery/` — Helm delivery across AWS and Alibaba Cloud
- `/toolkit/` — CNCF Kubestronaut and five certifications

## Portable static hosting

Upload the extracted build to a static host that supports directory index pages and root-relative paths. The preferred canonical domain is `https://arisht.com/`. LinkedIn remains the existing contact destination. No private reference image is included.

## Accuracy

Case studies are sanitized narratives and do not claim unverified performance metrics or production outcomes. The character is fictional and is not a portrait of Abhijit Jain.
