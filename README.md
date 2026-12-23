# Everyday Calculators

A small project with three calculators in one page. Open `index.html` in a browser; no installation or server is needed. The HTML, CSS, and JavaScript are kept in separate files.

## Formulas

- **Advanced simple interest:** `annual interest = principal * annual rate / 100`; `interest = annual interest * time in years`. The default duration is one year, so a principal of INR 1000 at 20% gives INR 200 interest and INR 1200 total. The annual interest amount updates as soon as the principal and rate are valid, even while the duration or date inputs are incomplete. Duration mode converts years, months, and days with `years + months / 12 + days / 365`. Date mode counts the exact days between the start date and end date, then uses `days / 365`. The end date must be after today's date, not today's date itself. Total amount is `principal + interest`. Amounts are displayed in INR.
- **Adult BMI:** `BMI = weight in kg / (height in metres)^2`. Categories use the adult cutoffs: underweight below 18.5, normal from 18.5 to below 25, overweight from 25 to below 30, and obese from 30 upward. These cutoffs are not used for people under 18.
- **Daily calories:** The Mifflin-St Jeor equation first calculates resting energy. For the male formula, `BMR = 10 * weight(kg) + 6.25 * height(cm) - 5 * age + 5`. For the female formula, the final constant is `-161`. Daily estimate is `BMR * activity factor`. The available factors are 1.2, 1.375, 1.55, 1.725, and 1.9. This is an adult estimate, not a personal health recommendation.

## Input and output logic

Each form has its own calculation function in `script.js`. Shared helpers read numbers or choices, check allowed ranges, and return field errors. A valid calculation updates the result area. Submitting an incomplete form shows errors beside the relevant fields. Once all fields are filled, changes recalculate immediately. Clearing a form also clears errors and previous results, so an old answer is never shown for invalid input.

Age is included in the BMI form because the listed categories are adult categories. Both health-related calculators accept ages 18 to 120 only. Numeric fields also have reasonable limits to catch accidental entries. A combination that would produce a nonpositive resting energy value is rejected. The gender selection follows the two formula variants specified by the Mifflin-St Jeor equation.

## Mobile layout

Mobile layouts use single-column forms, 48px input and button heights, three compact duration inputs, stacked date inputs, and responsive result rows. The layout also supports narrow screens, longer result amounts, keyboard navigation, and a skip link. Input text stays at 16px to avoid focus zoom on iOS.

## SEO and Vercel

The HTML includes a descriptive title and meta description, Open Graph and Twitter metadata, semantic headings, an interest formula, worked examples, accessible FAQ accordions, and WebSite, WebPage, and WebApplication JSON-LD. The formula and FAQs are available in the original HTML, without waiting for JavaScript. No review scores or author credentials are invented.

`vercel.json` sets the build command to `node scripts/build.mjs` and the output directory to `dist`. The build uses `SITE_URL` when supplied, otherwise Vercel's `VERCEL_PROJECT_PRODUCTION_URL`. Enable access to system environment variables in Vercel, or set `SITE_URL` to the full HTTPS origin of your preferred live domain. Production builds write the canonical URL, absolute social-image URLs, absolute schema identifiers, `robots.txt`, and a one-page `sitemap.xml`. Preview builds use `noindex` and omit the sitemap.

For a local production build with your own domain in PowerShell:

```powershell
$env:SITE_URL = 'https://your-domain.com'
node scripts/build.mjs
```

Opening `index.html` still works directly. A local build without a domain omits canonical and sitemap URLs instead of pointing search engines at a placeholder domain. Other static hosts can serve `dist/` after building with `SITE_URL`.

After production deployment, submit `/sitemap.xml` in Google Search Console and inspect the homepage URL. Check the live page with PageSpeed Insights. Metadata and structured data improve page understanding but do not guarantee indexing, ranking, or a particular search appearance.

References: [Google SEO Starter Guide](https://developers.google.com/search/docs/fundamentals/seo-starter-guide), [sitemap documentation](https://developers.google.com/search/docs/crawling-indexing/sitemaps/build-sitemap), and [Vercel system environment variables](https://vercel.com/docs/environment-variables/system-environment-variables).

## Favicon

The calculator icon was generated with the built-in image generation tool. The original is retained in `assets/calculator-icon-source.png`. Browser icons are in `favicon.ico` (16px, 32px, and 48px) and `assets/favicon-32.png`; the Apple icon is `assets/apple-touch-icon.png`. The web manifest and header reference 192px and 512px exports. The production build uses the 512px icon for social previews.

The exact generation prompt is recorded in `assets/README.md`. To regenerate only the export sizes from an existing source on Windows:

```powershell
powershell.exe -NoProfile -ExecutionPolicy Bypass -File scripts/export-icons.ps1 -SourcePath assets/calculator-icon-source.png
```

## Challenges handled

- A blank number field must not be treated as zero.
- Invalid edits must remove the previous result instead of leaving a misleading value visible.
- The tab buttons need to work with a keyboard as well as a mouse.
- Adult BMI categories and calorie estimates should not be applied to children or teenagers.
