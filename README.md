# Mithilesh Kumar Mahato – Portfolio

Static site (HTML, CSS, JavaScript). No build step.

```
index.html      page markup
styles.css      styles
script.js       menu, scroll effects, filters, live dashboard
assets/         photo.jpg, favicon.svg
netlify.toml    Netlify settings
vercel.json     Vercel settings
.nojekyll       lets GitHub Pages serve files as they are
```

## Deploy

**Netlify (quickest):** go to app.netlify.com/drop and drag this folder onto the page. Or connect a Git repo; leave the build command empty and set the publish directory to `.`.

**Vercel:** import the repo at vercel.com/new. Framework preset: Other. Leave build command and output directory empty. Or run `npx vercel` inside this folder.

**GitHub Pages:** create a repository, upload these files to the root of the `main` branch, then open Settings > Pages and choose Source: Deploy from a branch, Branch: `main`, folder `/ (root)`. The site appears at `https://<username>.github.io/<repo>/`.

## Before you go live
- Confirm the email and phone number in the Contact section (search `mithileshtmahato` and `9835141642` in `index.html`).
- Dashboard values are simulated. Keep client names, budgets and campaign IDs out of the page.
- Icons use Font Awesome and fonts use Google Fonts from their CDNs, so the page needs internet access.
