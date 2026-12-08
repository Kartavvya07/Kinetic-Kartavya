# Kynetic desktop downloads

Open `index.html` for the landing page or serve this directory with a static HTTP server. The desktop app runs locally. The site contains no workspace API.

## Build and stage a release

On **each** target OS (x64 Windows or x64 Linux), use Node 24 and pnpm 10.33.0. The packaging command requires the system tar utility.

1. Run `pnpm install --frozen-lockfile`, `pnpm build`, then `pnpm package`.
2. Run `pnpm desktop:smoke` in a graphical session. On headless Linux use `xvfb-run -a pnpm desktop:smoke` with a working Chromium sandbox.
3. Collect both archives in one checkout under `website/files/`. Preserve the filenames `Kynetic-Windows-x64.zip` and `Kynetic-Linux-x64.tar.gz`. From that directory run `sha256sum Kynetic-Windows-x64.zip Kynetic-Linux-x64.tar.gz > SHA256SUMS.txt` (Git Bash or Linux).
4. Check the download page and matching checksums before publishing. For static hosts with a per-file size limit, host the versioned archives as release assets and replace the two relative archive URLs with those assets' download URLs.

Generated downloads are excluded from Git. Both archives are portable preview builds. Users must extract the whole directory. Linux requires the normal Electron desktop libraries and a working Chromium sandbox.
