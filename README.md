# Portfolio Website

Personal site of Adefela Shittu, live at **[adefela-portfolio.netlify.app](https://adefela-portfolio.netlify.app)**. A static site with no dependencies: Node builds HTML from JSON content.

## Edit
- Words, roles, skills and certifications: `content/site.json`
- Case studies: `content/work/<slug>.json` (`group` is `product` or `lab`)
- Design: `src/styles.css`; behaviour: `src/main.js`
- Files copied as-is (CV PDF, favicon, share image, redirects): `static/`

## Run
    node build.mjs        # builds dist/ and fails if any internal link is broken
    node serve.mjs        # preview at http://127.0.0.1:4173
    node tools/check.mjs  # with serve running: overflow at 320px, reduced motion, one h1 per page

The check needs Google Chrome. If it isn't on your PATH as `google-chrome`, set `CHROME` to its location.

Requires Node 22 or later.

## Deploy (Netlify)
`netlify.toml` sets the build command (`node build.mjs`), the publish folder (`dist`) and the security headers.
Push to the connected repo and Netlify builds it. To deploy by hand, drag `dist/` into Netlify's deploy page.

## Screenshots to add
A `placeholder` item in a case study's `evidence` list names a screenshot it needs. Placeholders are hidden on the site, and the build lists them.
To add a screenshot, put the image in `static/img/` and replace that placeholder with your own entry.
