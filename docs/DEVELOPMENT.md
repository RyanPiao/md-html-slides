# Development Guide

## Prerequisites

- Node.js (see `.nvmrc` for version)
- A [Canva Developer](https://www.canva.com/developers/) account
- An app created in the Canva Developer Portal

## Setup

```bash
# Install dependencies
npm install

# Copy environment template and fill in your app ID
cp .env.template .env
```

Edit `.env` and set your `CANVA_APP_ID` from the Developer Portal.

## Development Server

```bash
npm start
```

This starts the local dev server with HMR. Open your Canva app in the Developer Portal preview to see changes live.

## Build

```bash
npm run build
```

Produces a production bundle in `dist/`. Upload this to the Canva Developer Portal under **Code upload**.

## Project Structure

```
md-html-slides/
├── src/
│   ├── index.tsx              # Entry point
│   └── intents/
│       └── design_editor/
│           ├── app.tsx        # Main app component + theme CSS
│           └── index.tsx      # Intent registration
├── styles/
│   └── components.css         # CSS modules for UI layout
├── scripts/                   # Build and dev server scripts
├── docs/
│   └── DEVELOPMENT.md         # This file
├── TERMS.md                   # Terms of use
├── PRIVACY.md                 # Privacy policy
└── README.md                  # User-facing readme
```

## Architecture

### Rendering Pipeline

1. User enters Markdown or HTML in the textarea
2. Markdown is parsed by [marked](https://github.com/markedjs/marked) with GFM and [marked-katex-extension](https://github.com/UziTech/marked-katex-extension) for LaTeX math
3. Content is wrapped in a `.reveal > .slides > section` structure so the theme CSS applies
4. A hidden div is sized to the render viewport (controlled by the Content scale slider)
5. [html2canvas](https://html2canvas.hertzen.com/) captures the div as a high-resolution PNG
6. The PNG is uploaded via the Canva Asset API and placed on a new page

### Theme System

The default theme (White Academia) is defined as a CSS string in `DEFAULT_THEME_CSS` inside `app.tsx`. It uses CSS custom properties for easy theming. Users can override any variable via the Custom CSS editor.

### Content Scale Slider

The slider controls the render viewport width. The formula is:

```
viewportWidth = 960 * (32 / sliderValue)
```

- Slider at 32 → 960px viewport → largest text
- Slider at 20 → 1536px viewport → medium text
- Slider at 12 → 2560px viewport → smallest text

The captured image is always scaled up to 4K resolution regardless of viewport size.

### Dollar Sign Handling

Currency amounts like `$50,000` are escaped before Markdown parsing so they are not interpreted as LaTeX math. The regex `$` followed by a digit is treated as currency; `$x$` (letter after `$`) is treated as inline math.

## Key Dependencies

| Package | Purpose |
|---------|---------|
| `marked` | Markdown to HTML |
| `marked-katex-extension` | LaTeX math in Markdown |
| `katex` | Math rendering |
| `html2canvas` | DOM to PNG capture |
| `@canva/app-ui-kit` | Canva UI components |
| `@canva/design` | Page and element APIs |
| `@canva/asset` | Image upload API |

## Deployment

1. Run `npm run build`
2. Go to the [Canva Developer Portal](https://www.canva.com/developers/)
3. Select your app → **Code upload**
4. Upload the `dist/` bundle
5. Fill in the **Text** and **Links** pages under Marketing
6. Submit for review
