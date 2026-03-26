import { useState, useCallback, useMemo, useRef, useEffect } from "react";
import { useFeatureSupport } from "@canva/app-hooks";
import {
  Button,
  ProgressBar,
  Rows,
  Text,
  Alert,
  Slider,
} from "@canva/app-ui-kit";
import { addPage, getCurrentPageContext } from "@canva/design";
import { upload } from "@canva/asset";
import html2canvas from "html2canvas";
import { marked } from "marked";
import markedKatex from "marked-katex-extension";
import "katex/dist/katex.min.css";
import * as styles from "styles/components.css";

// Configure marked with GFM + KaTeX math support
marked.use(markedKatex({ nonStandard: true, throwOnError: false }));
marked.setOptions({
  gfm: true,
  breaks: true,
});

type InputMode = "markdown" | "html";
type Status = "idle" | "rendering" | "uploading" | "done" | "error";

const STORAGE_KEY = "md-html-slides-state";

// ─── Default theme: White Academia (synced from base-styles.css) ───
// Content is wrapped in .reveal > .slides > section at render time.
const DEFAULT_THEME_CSS = `
@import url('https://fonts.googleapis.com/css2?family=Merriweather:ital,wght@0,300;0,400;0,700;1,300;1,400&family=Source+Sans+3:wght@300;400;500;600;700&display=swap');

:root {
  --background-color: #FFFFFF;
  --section-divider-bg: #FFFFFF;
  --heading-font: "Merriweather", Georgia, serif;
  --body-font: "Source Sans 3", "Source Sans Pro", Helvetica, sans-serif;
  --base-font-size: 32px;
  --text-size: 16pt;
  --h1-size: 44pt;
  --h2-size: 28pt;
  --h3-size: 20pt;
  --footnote-size: 11pt;
  --primary-color: #2D2D2D;
  --secondary-color: #6B8BA4;
  --accent-color: #C47B5A;
  --text-color: #3A3632;
  --muted-color: #8C8580;
  --line-color: #D5CEC7;
  --danger-color: #A85C5C;
  --success-color: #6A8E6B;
  --slide-padding: 60px;
  --slide-padding-top: 48px;
  --content-gap: 24px;
  --box-radius: 4px;
}

.reveal {
  font-family: var(--body-font);
  font-size: var(--base-font-size);
  background-color: var(--background-color);
}

.reveal strong, .reveal b { font-weight: 600; }

.reveal h1, .reveal h2, .reveal h3, .reveal h4 {
  font-family: var(--heading-font);
  text-transform: none;
  color: var(--primary-color);
  font-weight: 700;
  line-height: 1.2;
}

.reveal h1 { font-size: var(--h1-size); letter-spacing: -0.02em; }
.reveal h2 { font-size: var(--h2-size); margin-bottom: 0; }
.reveal h3 { font-size: var(--h3-size); color: var(--accent-color); font-weight: 400; }

.reveal p, .reveal li, .reveal td, .reveal th, .reveal blockquote {
  font-size: var(--text-size);
  color: var(--text-color);
  line-height: 1.5;
  letter-spacing: 0.01em;
}

.reveal p { margin: 0.6em 0; }

.reveal ul { list-style: none; padding-left: 0; margin: 10px 0; }
.reveal ul li { position: relative; padding-left: 25px; margin-bottom: 8px; }
.reveal ul li::before {
  content: '';
  position: absolute;
  left: 2px;
  top: 0.65em;
  width: 5px;
  height: 5px;
  background: var(--muted-color);
  border-radius: 50%;
}

.reveal ul ul li::before {
  background: var(--line-color);
  width: 4px;
  height: 4px;
}

.reveal blockquote p { font-size: inherit; }

.reveal .slides section {
  height: 100%;
  display: block !important;
  padding: var(--slide-padding-top) var(--slide-padding) var(--slide-padding) var(--slide-padding) !important;
  box-sizing: border-box;
  text-align: left;
  overflow: hidden;
}

.reveal .slides section.stack { padding: 0 !important; }

.reveal .slides section > .content {
  flex: 1;
  display: flex;
  flex-direction: column;
  justify-content: flex-start;
  padding-top: var(--content-gap);
  text-align: left;
}

.reveal .slides section > .footnote {
  position: absolute;
  bottom: 12px;
  left: var(--slide-padding);
  right: var(--slide-padding);
  font-size: var(--footnote-size);
  color: var(--muted-color);
}

.reveal .slides section.section-divider {
  display: flex !important;
  flex-direction: column !important;
  justify-content: center !important;
  align-items: center !important;
  text-align: center;
}

.reveal .slides section.section-divider h1 {
  font-size: 44pt;
  text-align: center;
  color: var(--primary-color);
  font-weight: 700;
  letter-spacing: -0.02em;
}

.reveal .slides section.section-divider h1::after {
  content: '';
  display: block;
  width: 60px;
  height: 2px;
  background: var(--secondary-color);
  margin: 16px auto 0;
}

.reveal .slides section.section-divider h2 {
  color: var(--primary-color);
  font-size: 28pt;
}

.reveal .slides section.section-divider p {
  font-size: 14pt;
  color: var(--muted-color);
  font-weight: 300;
  letter-spacing: 0.08em;
  text-transform: uppercase;
  margin-top: 12px;
}

.reveal .slides section.section-divider .subtitle {
  font-size: 14pt;
  color: var(--muted-color);
  font-family: var(--body-font);
  font-weight: 300;
  margin-top: 8px;
  text-transform: none;
  letter-spacing: 0.02em;
}

.text-lg { font-size: 18pt !important; }
.text-xl { font-size: 20pt !important; }
.text-2xl { font-size: 24pt !important; }
.text-3xl { font-size: 28pt !important; }
.text-4xl { font-size: 32pt !important; }
.text-muted { color: var(--muted-color) !important; }
.text-center { text-align: center !important; }
.text-uppercase { text-transform: uppercase; letter-spacing: 0.1em; }
.font-light { font-weight: 300; }
.font-bold { font-weight: 600; }

.reveal .slides section:not(.section-divider) > h2 {
  flex-shrink: 0;
  margin: 0;
  padding-bottom: 10px;
  border-bottom: 1.5px solid var(--line-color);
}

.reveal blockquote {
  border-left: 3px solid var(--line-color);
  padding-left: 22px;
  margin: 18px 0;
  font-style: italic;
  font-weight: 300;
  background: none;
  box-shadow: none;
  width: 100%;
  max-width: none;
  color: var(--muted-color);
}

.reveal blockquote cite {
  display: block;
  margin-top: 10px;
  font-style: normal;
  color: var(--muted-color);
  font-size: 13pt;
}

.poll-option {
  padding: 10px 18px;
  border-radius: var(--box-radius);
  border: 1.5px solid var(--line-color);
  margin-bottom: 8px;
  font-size: 15pt;
  color: var(--text-color);
  font-family: var(--body-font);
}

.poll-option.correct {
  border-color: var(--success-color);
  background: rgba(106, 142, 107, 0.08);
}

.key-result {
  background: #F4F1ED;
  border-left: 3px solid var(--secondary-color);
  padding: 16px 22px;
  border-radius: var(--box-radius);
  margin: 14px 0;
}
.key-result p { margin: 0; font-size: 15pt; }

.misconception {
  background: #F9F0EE;
  border-left: 3px solid var(--danger-color);
  padding: 16px 22px;
  border-radius: var(--box-radius);
  margin: 14px 0;
}
.misconception p { margin: 4px 0; font-size: 15pt; }

.discussion-prompt {
  background: #EEF2F0;
  border-left: 3px solid var(--accent-color);
  padding: 16px 22px;
  border-radius: var(--box-radius);
  margin: 12px 0;
}
.discussion-prompt p { margin: 4px 0; font-size: 15pt; font-style: italic; }
.discussion-prompt .bloom-level {
  font-style: normal;
  font-weight: 500;
  color: var(--accent-color);
  font-size: 11pt;
  text-transform: uppercase;
  letter-spacing: 0.08em;
}

.stat-highlight { text-align: center; padding: 15px; }
.stat-highlight .number {
  font-size: 40pt;
  font-weight: 700;
  color: var(--secondary-color);
  font-family: var(--heading-font);
  line-height: 1.1;
}
.stat-highlight .label {
  font-size: 12pt;
  color: var(--muted-color);
  margin-top: 6px;
  letter-spacing: 0.02em;
}

.reveal table { width: 100%; border-collapse: collapse; margin: 10px 0; font-size: 13pt; }
.reveal table th {
  background: var(--primary-color);
  color: #FFFFFF;
  padding: 9px 14px;
  font-weight: 600;
  font-size: 13pt;
  text-align: left;
}
.reveal table td { padding: 8px 14px; border-bottom: 1px solid var(--line-color); font-size: 13pt; }
.reveal table tr:nth-child(even) { background: rgba(213, 206, 199, 0.15); }

.reveal img.figure { max-height: 380px; border-radius: 2px; box-shadow: 0 1px 4px rgba(0,0,0,0.06); }
.reveal img.figure-sm { max-height: 280px; border-radius: 2px; box-shadow: 0 1px 4px rgba(0,0,0,0.06); }

.reveal .MathJax { font-size: 100% !important; }

.card {
  border: 1px solid var(--line-color);
  border-radius: var(--box-radius);
  padding: 16px 20px;
}

/* KaTeX overrides */
.katex-display { margin: 0.8em 0; overflow-x: auto; }
`;

// ─── Utility functions ───

function getKatexCss(): string {
  const sheets = Array.from(document.styleSheets);
  for (const sheet of sheets) {
    try {
      const rules = Array.from(sheet.cssRules);
      const text = rules.map((r) => r.cssText).join("\n");
      if (text.includes("KaTeX")) return text;
    } catch { /* skip */ }
  }
  return "";
}

function delay(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

// Escape currency dollar signs ($50, $1,000) so they aren't parsed as LaTeX math.
// Keeps $x$, $\alpha$, etc. intact since math vars don't start with a digit.
function escapeCurrencyDollars(text: string): string {
  return text.replace(/\$(\d)/g, "\\$$1");
}

// Check if HTML has <section> tags (reveal.js format)
function hasRevealSections(html: string): boolean {
  return /<section[\s>]/i.test(html);
}

// Extract <style> blocks from HTML
function extractStyles(html: string): { styles: string; body: string } {
  const styleBlocks: string[] = [];
  const body = html.replace(/<style[^>]*>([\s\S]*?)<\/style>/gi, (_m, content) => {
    styleBlocks.push(content);
    return "";
  });
  return { styles: styleBlocks.join("\n"), body: body.trim() };
}

// Strip speaker notes and HTML comments from slide HTML
function stripNonVisual(html: string): string {
  return html
    .replace(/<aside[\s\S]*?<\/aside>/gi, "")  // speaker notes
    .replace(/<!--[\s\S]*?-->/g, "");            // HTML comments
}

// Split into slides
function splitSlides(text: string, mode: InputMode): string[] {
  if (mode === "html") {
    // Try splitting on </section>...<section> boundaries (reveal.js)
    if (hasRevealSections(text)) {
      const matches = text.match(/<section[\s\S]*?<\/section>/gi);
      if (matches && matches.length > 0) return matches;
    }
    // Fallback: split on ---
    return text.split(/\n\s*---\s*\n/).map((s) => s.trim()).filter(Boolean);
  }
  return text.split(/\n---\n/).map((s) => s.trim()).filter(Boolean);
}

// Reveal.js native slide dimensions (matches reveal.js default config)
const REVEAL_WIDTH = 960;
const REVEAL_HEIGHT = 700;

// Wrap content in reveal.js structure so theme selectors match
function wrapInReveal(html: string, width: number, height: number): string {
  const inner = hasRevealSections(html)
    ? `<div class="slides">${html}</div>`
    : `<div class="slides"><section>${html}</section></div>`;
  return `<div class="reveal" style="width:${width}px;height:${height}px;overflow:hidden;">${inner}</div>`;
}

// ─── Persistence ───

function loadState(): { inputText: string; mode: InputMode; fontSize: number; customCss: string; showCss: boolean } {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) return JSON.parse(raw);
  } catch { /* ignore */ }
  return { inputText: "", mode: "markdown", fontSize: 20, customCss: "", showCss: false };
}

function saveState(state: { inputText: string; mode: InputMode; fontSize: number; customCss: string; showCss: boolean }) {
  try { localStorage.setItem(STORAGE_KEY, JSON.stringify(state)); } catch { /* ignore */ }
}

// ─── Main Component ───

export const App = () => {
  const isSupported = useFeatureSupport();
  const canAddPage = isSupported(addPage);

  const initial = useMemo(() => loadState(), []);
  const [inputText, setInputText] = useState(initial.inputText);
  const [mode, setMode] = useState<InputMode>(initial.mode);
  const [fontSize, setFontSize] = useState(initial.fontSize);
  const [customCss, setCustomCss] = useState(initial.customCss);
  const [showCss, setShowCss] = useState(initial.showCss);
  const [status, setStatus] = useState<Status>("idle");
  const [progress, setProgress] = useState({ current: 0, total: 0 });
  const [errorMsg, setErrorMsg] = useState("");

  const hiddenDivRef = useRef<HTMLDivElement>(null);

  // Persist state
  useEffect(() => {
    saveState({ inputText, mode, fontSize, customCss, showCss });
  }, [inputText, mode, fontSize, customCss, showCss]);

  // Convert input to HTML based on mode
  const renderedHtml = useMemo(() => {
    const text = inputText.trim();
    if (!text) return "";
    if (mode === "markdown") return marked.parse(escapeCurrencyDollars(text)) as string;
    return text;
  }, [inputText, mode]);

  // Slide count for UI
  const slides = useMemo(() => {
    const text = inputText.trim();
    if (!text) return [];
    return splitSlides(text, mode);
  }, [inputText, mode]);

  // The combined CSS: default theme + any custom overrides
  const combinedCss = useMemo(() => {
    return customCss
      ? `${DEFAULT_THEME_CSS}\n/* === Custom overrides === */\n${customCss}`
      : DEFAULT_THEME_CSS;
  }, [customCss]);

  // Auto-fit: binary search for best CSS zoom that fits page
  async function findBestZoom(
    hiddenDiv: HTMLElement,
    innerHtml: string,
    pageWidth: number,
    pageHeight: number,
  ): Promise<number> {
    let lo = 0.5;
    let hi = 2.0;
    let best = 1.0;

    for (let i = 0; i < 10; i++) {
      const mid = Math.round((lo + hi) * 50) / 100;
      hiddenDiv.style.width = `${pageWidth}px`;
      hiddenDiv.style.height = "auto";
      hiddenDiv.innerHTML = `<div style="zoom:${mid};">${innerHtml}</div>`;
      await delay(50);
      if (hiddenDiv.scrollHeight <= pageHeight) {
        best = mid;
        lo = mid + 0.01;
      } else {
        hi = mid - 0.01;
      }
    }
    return best;
  }

  const handleInsert = useCallback(async () => {
    if (!inputText.trim()) return;

    setStatus("rendering");
    setErrorMsg("");

    try {
      const pageContext = await getCurrentPageContext();
      const pageWidth = pageContext.dimensions?.width ?? 1920;
      const pageHeight = pageContext.dimensions?.height ?? 1080;
      const SCALE = 4;

      const hiddenDiv = hiddenDivRef.current;
      if (!hiddenDiv) throw new Error("Render target not found");

      const katexCss = getKatexCss();
      const slideTexts = splitSlides(inputText.trim(), mode);
      setProgress({ current: 0, total: slideTexts.length });

      // Detect reveal.js HTML (has <section> tags)
      const isRevealHtml = mode === "html" && hasRevealSections(inputText);

      // For reveal.js HTML: render at page aspect ratio but scaled to match
      // reveal.js font sizing (960px base width). This ensures:
      // - Fonts/spacing match the original reveal.js presentation
      // - The captured image fills the Canva page perfectly (same aspect ratio)
      let renderWidth: number;
      let renderHeight: number;
      let captureScale: number;

      // Target: 4K output (minimum 3840px wide)
      const TARGET_WIDTH = 3840;

      // Slider controls viewport width for both modes:
      // Larger slider value → smaller viewport → bigger text on the slide
      // Slider 32 → 960px, 24 → 1280px, 20 → 1536px, 16 → 1920px, 12 → 2560px
      renderWidth = Math.round(REVEAL_WIDTH * (32 / fontSize));
      renderHeight = Math.round(renderWidth * (pageHeight / pageWidth));
      captureScale = Math.max(SCALE, Math.ceil(TARGET_WIDTH / renderWidth));

      // For HTML with its own <style> blocks, extract shared styles
      const hasOwnStyles = mode === "html" && /<style[\s>]/i.test(inputText);
      const sharedExtracted = hasOwnStyles ? extractStyles(inputText).styles : "";

      for (let i = 0; i < slideTexts.length; i++) {
        setProgress({ current: i + 1, total: slideTexts.length });

        // Parse slide content
        let slideHtml: string;
        if (mode === "markdown") {
          slideHtml = marked.parse(escapeCurrencyDollars(slideTexts[i]!)) as string;
        } else {
          // Strip speaker notes and comments for clean render
          const cleaned = stripNonVisual(slideTexts[i]!);
          const ex = extractStyles(cleaned);
          slideHtml = hasOwnStyles
            ? `<style>${sharedExtracted}\n${ex.styles}</style>${ex.body}`
            : cleaned;
        }

        // Build the full render HTML
        const wrappedContent = wrapInReveal(slideHtml, renderWidth, renderHeight);
        const fullStyleBlock = `<style>${katexCss}</style><style>${combinedCss}</style>`;
        const renderHtml = `${fullStyleBlock}${wrappedContent}`;

        // Render at viewport size controlled by slider (both modes)
        hiddenDiv.style.width = `${renderWidth}px`;
        hiddenDiv.style.height = `${renderHeight}px`;
        hiddenDiv.style.overflow = "hidden";
        hiddenDiv.innerHTML = renderHtml;
        await delay(500);

        // Capture
        setStatus("uploading");
        const canvas = await html2canvas(hiddenDiv, {
          width: renderWidth,
          height: renderHeight,
          scale: captureScale,
          backgroundColor: "#FFFFFF",
          useCORS: true,
          logging: false,
          allowTaint: true,
        });
        const dataUrl = canvas.toDataURL("image/png");

        // Upload
        const asset = await upload({
          type: "image",
          mimeType: "image/png",
          url: dataUrl,
          thumbnailUrl: dataUrl,
          aiDisclosure: "none",
        });

        // Add page
        await addPage({
          elements: [{
            type: "image",
            ref: asset.ref,
            altText: { text: `Slide ${i + 1}`, decorative: true },
            top: 0, left: 0, width: pageWidth, height: pageHeight,
          }],
        });

        if (i < slideTexts.length - 1) {
          setStatus("rendering");
          await delay(350);
        }
      }

      setStatus("done");
    } catch (err) {
      setStatus("error");
      setErrorMsg(err instanceof Error ? err.message : "Unknown error");
    }
  }, [inputText, mode, fontSize, combinedCss]);

  const isWorking = status === "rendering" || status === "uploading";

  return (
    <div className={styles.scrollContainer}>
      <Rows spacing="2u">
        <Text size="large" variant="bold">
          MD / HTML to Slides
        </Text>
        <Text>
          Supports LaTeX math, reveal.js HTML, and --- slide splitting.
        </Text>

        {/* Mode toggle */}
        <div className={styles.modeToggle}>
          <Button
            variant={mode === "markdown" ? "primary" : "secondary"}
            onClick={() => setMode("markdown")}
            disabled={isWorking}
          >
            Markdown
          </Button>
          <Button
            variant={mode === "html" ? "primary" : "secondary"}
            onClick={() => setMode("html")}
            disabled={isWorking}
          >
            HTML
          </Button>
        </div>

        {/* Input textarea */}
        <textarea
          className={styles.textarea}
          value={inputText}
          onChange={(e) => setInputText(e.target.value)}
          placeholder={
            mode === "markdown"
              ? "# Slide 1\n\nContent here...\n\n---\n\n# Slide 2\n\n$$E = mc^2$$"
              : '<section>\n  <h2>Slide Title</h2>\n  <div class="content">...</div>\n</section>'
          }
          rows={10}
          disabled={isWorking}
        />

        {/* Content scale control — always visible */}
        <Rows spacing="1u">
          <Text size="small" variant="bold">
            Content scale: {fontSize}
          </Text>
          <Slider
            min={12} max={32} step={1}
            value={fontSize} onChange={setFontSize}
            disabled={isWorking}
          />
        </Rows>

        {/* Custom CSS (collapsible) */}
        <Rows spacing="1u">
          <div className={styles.settingsRow}>
            <Text size="small" variant="bold">
              Custom CSS {customCss ? "(active)" : ""}
            </Text>
            <Button
              variant="secondary"
              onClick={() => setShowCss(!showCss)}
              disabled={isWorking}
            >
              {showCss ? "Hide" : "Edit"}
            </Button>
          </div>
          {showCss && (
            <>
              <textarea
                className={styles.cssTextarea}
                value={customCss}
                onChange={(e) => setCustomCss(e.target.value)}
                placeholder={":root {\n  --primary-color: #2D2D2D;\n  --background-color: #0a1628;\n  --text-color: #c8d6e5;\n}"}
                rows={6}
                disabled={isWorking}
              />
              {customCss && (
                <Button
                  variant="secondary"
                  onClick={() => setCustomCss("")}
                  disabled={isWorking}
                >
                  Clear custom CSS
                </Button>
              )}
            </>
          )}
        </Rows>

        {/* Live preview — thumbnail matching slide output */}
        {renderedHtml && (() => {
          const previewW = Math.round(REVEAL_WIDTH * (32 / fontSize));
          const previewH = Math.round(previewW * (9 / 16));
          return (
            <Rows spacing="1u">
              <Text size="small" variant="bold">
                Preview{slides.length > 1 ? ` (${slides.length} slides)` : ""}
              </Text>
              <div className={styles.previewContainer} ref={(el) => {
                if (el) {
                  const scale = el.clientWidth / previewW;
                  const inner = el.querySelector('div') as HTMLDivElement | null;
                  if (inner) {
                    inner.style.width = `${previewW}px`;
                    inner.style.height = `${previewH}px`;
                    inner.style.transform = `scale(${scale})`;
                  }
                }
              }}>
                <div
                  className={styles.previewScaler}
                  dangerouslySetInnerHTML={{
                    __html: `<style>${combinedCss}</style>${wrapInReveal(renderedHtml, previewW, previewH)}`,
                  }}
                />
              </div>
            </Rows>
          );
        })()}

        {/* Insert button */}
        <Button
          variant="primary"
          onClick={handleInsert}
          disabled={!inputText.trim() || isWorking || !canAddPage}
          stretch
          tooltipLabel={
            !canAddPage
              ? "Adding pages is not supported in this design type"
              : undefined
          }
        >
          {isWorking
            ? slides.length > 1
              ? `Inserting ${progress.current}/${progress.total}...`
              : status === "rendering" ? "Rendering..." : "Uploading..."
            : slides.length > 1
              ? `Insert ${slides.length} Slides`
              : "Insert to Page"}
        </Button>

        {isWorking && (
          <ProgressBar
            size="medium"
            value={slides.length > 1
              ? (progress.current / progress.total) * 100
              : status === "uploading" ? 66 : 33}
          />
        )}

        {status === "done" && (
          <Alert tone="positive">
            {progress.total > 1 ? `Inserted ${progress.total} slides!` : "Slide inserted!"}
          </Alert>
        )}

        {status === "error" && (
          <Alert tone="critical">Error: {errorMsg}</Alert>
        )}
      </Rows>

      {/* Hidden render target */}
      <div ref={hiddenDivRef} className={styles.hiddenRenderTarget} />
    </div>
  );
};
