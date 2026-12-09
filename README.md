# Hamropedia

**[hamropedia.com](https://hamropedia.com)** · News, study-abroad guides and free tools, explained simply.

Hamropedia (हाम्रो, "our", + encyclopedia) is a free website with clear, sourced articles
and a few useful tools. Every article shows when it was published and last
updated, and links to the official or named sources it is based on.

## Free courses: now on AI Engineer Path

The four courses that used to be here (AI & ML Roadmap, System Design, SQL and DSA) were removed
on 20 November 2026. ML foundations, SQL and system design now live on
**[AI Engineer Path](https://learn.hamropedia.com/)**, a separate site. The
menu, the footer and the home page link to it.

The old course pages were not redirected: they now show the "page not found" page, so search
engines drop them.

## Also on the site

- **[News](https://hamropedia.com/news/)**: important news explained in plain English, with
  [Nepali versions](https://hamropedia.com/ne/) of every story.
- **[Study abroad guides](https://hamropedia.com/category/study-abroad/)**: step-by-step guides for
  NOC, WES evaluation, UK student visas, the UKVI credibility interview and more, checked against
  the official websites.
- **[Tools](https://hamropedia.com/tools/)**, all running in your browser:
  [English to Nepali typing](https://hamropedia.com/tools/english-to-nepali/),
  [Nepali keyboard](https://hamropedia.com/tools/nepali-keyboard/),
  [Preeti to Unicode converter](https://hamropedia.com/tools/preeti-to-unicode/),
  [Nepali typing test](https://hamropedia.com/tools/nepali-typing-test/) and [practice](https://hamropedia.com/tools/nepali-typing-practice/) (Preeti, Unicode, English),
  [Loksewa typing test](https://hamropedia.com/tools/loksewa-typing-test/) (marked by the PSC syllabus tables),
  [Nepali date converter](https://hamropedia.com/tools/nepali-date-converter/) (BS ↔ AD),
  [age calculator](https://hamropedia.com/tools/age-calculator/) (BS and AD),
  [DV lottery photo tool](https://hamropedia.com/tools/dv-photo-tool/),
  [online Python compiler](https://hamropedia.com/tools/python-compiler/) (input, NumPy, pandas, Matplotlib, turtle) and
  [online Java compiler](https://hamropedia.com/tools/java-compiler/) (Java 21, Scanner input, suggestions).

## How the site is built

A hand-built static site (Node.js, no framework) hosted on GitHub Pages:

```bash
npm install
npm run dev      # build into dist/ and serve it at http://localhost:4321
npm test         # unit tests
npm run verify   # checks every page: links, titles, descriptions, canonicals
```

The two compilers run code in the reader's browser: Python with [Pyodide](https://pyodide.org/)
(loaded from jsDelivr) and Java with [CheerpJ](https://cheerpj.com/) (loaded from its own CDN,
under CheerpJ's free Community licence, which asks for the "Built with CheerpJ" credit shown on
the page). Two built files are committed and rebuilt only when their source changes:

```bash
npm run editor         # scripts/editor/entry.js -> public/vendor/codemirror/hp-editor.js (the code editor)
npm run java-launcher  # src/java-launcher/      -> public/vendor/java/hp-launcher.jar (needs a JDK)
```

## Author

Made by **Manoj Kumar Thapa**, AI software engineer in Birmingham, United Kingdom.

[GitHub](https://github.com/iammanoj807) · [Portfolio](https://iammanoj807.github.io/profile/) · [LinkedIn](https://www.linkedin.com/in/manoj-kumar-thapa-7595a5168)
