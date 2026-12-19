# OAIOIL 2.0 publishing

- Current 2.0: https://oaioil.cn/
- Classic 1.0: https://oaioil.cn/v1/
- Both headers include a version-switch link.
- `main` preserves the original 1.0 source. `site-v2` contains 2.0 and its classic archive.
- `site-v2` is the repository default branch; changing this does not remove the classic archive or change the domain.

GitHub Pages publishes `site-v2`, root `/`, with the existing CNAME. Rollback by switching Pages back to `main`, root `/`; keep the domain unchanged.

Local preview: `python -m http.server 4175 --bind 127.0.0.1`.
Checks: `node scripts/check-editorial.cjs` and `node scripts/check-opening.cjs` (static/mocked lifecycle, not browser acceptance).

Both editions link to `#portfolio` in their headers. The live classic edition shares the work selection, cover assets, and portfolio controller with Edition 02, while retaining its own visual treatment. The original 1.0 snapshot remains on `main`.

Edit the portfolio in the root `index.html`. After reviewing any independent changes in `v1/index.html`, run `node scripts/check-editorial.cjs --sync-portfolio` to update just that section. Without the flag the check is read-only.

Bundled Three.js retains its license/source notice. See assets/SVGL-LICENSE.txt and assets/AMICRO-LICENSE.txt for third-party attribution.
