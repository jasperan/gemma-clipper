# Visual assets

## Welcome landscape

- Asset: [`frontend/public/alpine-still.png`](../../frontend/public/alpine-still.png)
- Method: built-in image generation, generated specifically for the studio welcome screen on 2026-09-14.
- Purpose: an illustrative film still, not uploaded footage or evidence of a completed clipping job.
- Frontend treatment: responsive cropping, CSS crop guide, and a decorative timeline. The illustration does not behave as an editing control.

Generation prompt:

> Use case: photorealistic-natural. Asset type: atmospheric landscape still for the welcome screen of Gemma Clipper, a professional video editing application. Generate one wide cinematic landscape photograph, 16:9 composition: a vast dark teal alpine lake beneath jagged dramatic Dolomite-like peaks, pale apricot sunlight catching the highest ridge, atmospheric mist in the distance, tiny evergreen silhouettes, beautiful deep sage and copper color grading, subtle analog film texture, natural realistic detail. Low lake-level viewpoint with the sculptural mountain ridge on the right half; spacious calm sky in the upper third; no people. This is a polished landscape film still that can also crop beautifully vertically. No text, logos, borders, user interface, symbols, or watermark.

## README screenshots

`studio-desktop.png`, `project-desktop.png`, and `studio-mobile.png` are browser screenshots of the implemented frontend, captured with local API fixtures and external requests intercepted. The project screenshot reuses the generated landscape as a fixture thumbnail. Scores, descriptions, job status, and connection status are demonstration data; no live GPU inference was performed.

Desktop viewport: 1440 × 960. Mobile viewport: 390 × 844. Images include the full scrollable page. External web fonts were unavailable during capture, so the screenshots show the font stack's local fallback.
