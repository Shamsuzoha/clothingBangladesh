# clothingbangladesh.com

Every push to `main` goes live. Cloudflare runs `node build.mjs`, which turns `site/` and `static/` into the finished website in `public/`.

If a page has a mistake, such as a broken link or a missing title, the build stops and says what to fix. The version that is already live stays up.

## Where things are

| To change | Edit |
|---|---|
| The words on a page | `site/pages/` (one file per page, guides in `site/pages/guides/`) |
| Duty, VAT and customs fee rates | `site/data.json` |
| The menu, footer, email address, WhatsApp number, your name or social links | the top of `build.mjs` |
| Photos | `site/photos/` and `site/photos.json` (see below) |
| The quote form | `site/partials/form.html` |
| Colours, type and layout | `site/css/site.css` |
| Calculators | `site/js/calc.js` |
| Redirects and security headers | `worker.js` |
| Icons, fonts, downloads, share images | `static/` |

Each page starts with its settings between two `---` lines: the title and description Google shows, and the date it was last updated. Change `updated` when you change the facts on a page.

The sitemap, the breadcrumbs, the contents list on guides and the data Google reads are all made from the pages. Nothing needs to be kept in step by hand.

Your portfolio is the one exception. [Its page about the business](https://shamsuzoha.me/work/clothing-bangladesh/) repeats the 50-piece minimum, the three cities and the steps of an order. If one of them changes here, change it there too.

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

## Photos

The factory photos are borrowed from Wikimedia Commons until there are real ones. They show other factories in Bangladesh, and the website says so next to each one. Their licence, [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/), allows business use if the photographer is named, the licence is linked and changes are mentioned. The versions in `site/photos/` are shared under the same licence. The build stops if a borrowed photo is shown without its credit.

| File | Original | By | Made with |
|---|---|---|---|
| `fabric-dyeing-bangladesh` | [Knit fabric production](https://commons.wikimedia.org/wiki/File:Knit_Fabric_Production_in_a_RMG_factory_of_Bangladesh.JPG), 2013 | Fahad Faisal | `--crop .13 0 .7826` |
| `fabric-cutting-bangladesh` | [Knit fabric cutting](https://commons.wikimedia.org/wiki/File:Knit_Fabric_Cutting_in_a_RMG_factory_of_Bangladesh.JPG), 2012 | Fahad Faisal | `--crop .42 .39 .50` |
| `screen-printing-bangladesh` | [Octopus printing machine](https://commons.wikimedia.org/wiki/File:Octopus_printing_machine_in_a_RMG_factory_of_Bangladesh.JPG), 2012 | Fahad Faisal | `--crop .25 0 .6676 --filter blue` |
| `garment-sewing-bangladesh` | [Sewing for short pant](https://commons.wikimedia.org/wiki/File:Sewing_for_Short_Pant.jpg), 2014 | Fahad Faisal | `--crop .21 .43 .641` |
| `t-shirt-checking-bangladesh` | [T-shirt quality checking](https://commons.wikimedia.org/wiki/File:T-Shirt_Quality_Checking_in_a_RMG_factory_of_Bangladesh.JPG), 2012 | Fahad Faisal | `--crop .20 .44 .47` |
| `chattogram-port-containers` | [Port of Chittagong](https://commons.wikimedia.org/wiki/File:Stacking_Intermodal_container_in_Port_of_Chittagong_(11).jpg), 2014 | Moheen Reeyad | `--crop .19 .285 .62` |

To use a real photo in place of one of these:

1. Ask the factory, and anyone who can be recognised in it. Keep other brands' labels out of the picture.
2. Run `python3 tools/photo.py fabric-cutting-bangladesh ~/Pictures/my-photo.jpg`. It crops the photo, matches it to the others and removes the location saved by the phone.
3. In `site/photos.json`, describe the new photo in `alt` and delete its `label`, `by` and `source` lines.
4. Check the caption on each page that shows it. On the home page, change the line above the photos and the credit below them too, and on the About page the sentence about factory photos.

## Seeing it on your computer

    npx wrangler dev

That builds the site, runs it exactly as Cloudflare does, and rebuilds when a file changes. It needs Node 22 or newer.

## Visitor numbers

Cloudflare counts visits by itself. Look under Web Analytics in the Cloudflare dashboard. If you ever switch it off or add another tracker, update `site/pages/privacy.html` to match.

## Limits

Cloudflare's free plan allows 100,000 page views a day through `worker.js`. Images, fonts and styles don't count. If the site ever gets near that, either move to the paid plan or remove `run_worker_first` from `wrangler.jsonc` and set up the two redirects (http to https, www to no www) in the Cloudflare dashboard instead.
