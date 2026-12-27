# Khair Ummah (خير أمة)

This repository contains the production GitHub Pages site at the repository root and the original Vite/React project snapshot in `source/`.

## GitHub Pages

- Branch: `main`
- Folder: `/ (root)`
- Entry file: `index.html`
- Production base path: `/khair-ummah/`

## Rebuild

```sh
cd source
npm ci
VITE_BASE_PATH=/khair-ummah/ npm run build
```

Copy the contents of `source/dist/` to the repository root when preparing the branch-deployment build. The root `index.html` is the generated production entry, not the Vite source entry.
