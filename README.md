# Carousel Gen (v1)

A powerful, entirely local-first web application for generating stunning carousel posts for Instagram, LinkedIn, and more. 

## Features
- **Local-First Architecture:** Everything runs in your browser. All state is saved to `localStorage`. No database required.
- **Showcase & Text Modes:** Create rich text slides with typography controls, or device mockup showcase slides.
- **AI Ghostwriter Integration:** Connects to OpenRouter or Google Gemini API to automatically draft carousel content.
- **Export to Images:** Uses `html2canvas` to slice and export high-quality image slides instantly.
- **Clone & Remix (Coming Soon):** Upload images of an existing carousel to clone its layout.

## Usage
Simply run a local server in this directory to avoid CORS issues:
```bash
npx serve -p 3000
```
Then open `http://localhost:3000` in your browser.
