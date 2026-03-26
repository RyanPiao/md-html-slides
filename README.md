# MD / HTML to Slides

A Canva app that converts Markdown and HTML content into full-page images inserted directly onto new Canva pages.

## Features

- **Markdown rendering** with LaTeX math via KaTeX — inline `$...$` and display `$$...$$` equations
- **Reveal.js HTML sections** — paste existing presentation HTML and render each section as a separate Canva slide
- **Custom CSS injection** — apply colour palettes, fonts, and grid layouts that match an existing theme
- **Adjustable content scale** — control how large content appears on the slide
- **Multi-slide batch processing** — split Markdown with `---` separators or use HTML `<section>` tags to generate all slides in one action
- **4K PNG output** — clear display at any screen resolution

## How to Use

1. Open a Canva presentation and launch **MD / HTML to Slides** from the Apps panel
2. Choose **Markdown** or **HTML** mode
3. Paste your content into the editor
4. Adjust the **Content scale** slider to control text size on the slide
5. Check the **Preview** thumbnail to see how the slide will look
6. Click **Insert to Page** to add a new page with your rendered content

### Markdown Mode

Write standard Markdown with GitHub Flavoured Markdown support. Separate slides with `---` on its own line.

```markdown
## Slide One

Content for the first slide.

---

## Slide Two

$$E = mc^2$$
```

### HTML Mode

Paste reveal.js-style HTML with `<section>` tags. Each section becomes a separate slide.

```html
<section>
  <h2>Slide Title</h2>
  <div class="content">
    <p>Slide content here.</p>
  </div>
</section>
```

### Custom CSS

Click **Edit** next to Custom CSS to override the default theme. Use CSS variables to quickly change colours and fonts:

```css
:root {
  --primary-color: #1a1a2e;
  --background-color: #0a1628;
  --text-color: #c8d6e5;
  --accent-color: #e2b04a;
}
```

## Links

- [Terms of Use](TERMS.md)
- [Privacy Policy](PRIVACY.md)
- [Report an Issue](https://github.com/RyanPiao/md-html-slides/issues)

## Development

See [docs/DEVELOPMENT.md](docs/DEVELOPMENT.md) for build instructions, architecture notes, and contribution guidelines.
