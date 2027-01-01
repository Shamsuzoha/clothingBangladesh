# clothingbangladesh.com

Every push to `main` goes live. Cloudflare runs `node build.mjs`, which turns `site/` and `static/` into the finished website in `public/`.

If a page has a mistake, such as a broken link or a missing title, the build stops and says what to fix. The version that is already live stays up.

## Where things are

| To change | Edit |
|---|---|
| The words on a page | `site/pages/` (one file per page, guides in `site/pages/guides/`) |
| Duty, VAT and customs fee rates | `site/data.json` |
| The menu, footer, email address or social links | the top of `build.mjs` |
| The quote form | `site/partials/form.html` |
| Colours, type and layout | `site/css/site.css` |
| Calculators | `site/js/calc.js` |
| Redirects and security headers | `worker.js` |
| Icons, fonts, downloads, share images | `static/` |

Each page starts with its settings between two `---` lines: the title and description Google shows, and the date it was last updated. Change `updated` when you change the facts on a page.

The sitemap, the breadcrumbs, the contents list on guides and the data Google reads are all made from the pages. Nothing needs to be kept in step by hand.

## Changing a duty rate

1. Edit the number in `site/data.json`, and set `checked` to today.
2. Set `updated` to today on the pages that show rates.
3. Read the duty guide, the calculator page and the hoodie page. The tables and the calculator update themselves, but a few sentences there, and the $13 hoodie example, are typed by hand.

Worth checking:

- **After 25 January 2027:** the US decision on raising its extra tariff on Bangladesh from 10%.
- **Every 1 October:** the US merchandise processing fee limits.
- **Every 1 January:** VAT rates in the EU, and the US, UK, Canadian and Australian tariffs.
- **24 November 2029:** Bangladesh is due to leave the least developed country group, which starts the clock on the 0% rates.

## Adding a page

Copy a page in `site/pages/`, change the settings and the words, and link to it from at least one other page. Add it to the menu or footer in `build.mjs` if it belongs there. Then make its share image:

    node build.mjs && node tools/share-images.mjs

## Seeing it on your computer

    npx wrangler dev

That builds the site, runs it exactly as Cloudflare does, and rebuilds when a file changes. It needs Node 22 or newer.

## Visitor numbers

Cloudflare counts visits by itself. Look under Web Analytics in the Cloudflare dashboard. If you ever switch it off or add another tracker, update `site/pages/privacy.html` to match.

## Limits

Cloudflare's free plan allows 100,000 page views a day through `worker.js`. Images, fonts and styles don't count. If the site ever gets near that, either move to the paid plan or remove `run_worker_first` from `wrangler.jsonc` and set up the two redirects (http to https, www to no www) in the Cloudflare dashboard instead.
