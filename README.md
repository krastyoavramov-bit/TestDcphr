# Personal Toolkit

A collection of practical browser-based tools.

## Photo Assistant

Open the [Photo Assistant](photography/index.html) (or the [published website](https://krastyoavramov-bit.github.io/TestDcphr/photography/)) for:
- Sony A7 IV-oriented shooting recipes for portraits, children, sports, events, landscapes, street, products, and low light.
- Exposure equivalence, ND filter, and full-frame depth-of-field calculators.
- Lightroom starting-point recipes and a repeatable editing workflow.
- Photography session pricing and monthly revenue calculators.
- Shoot preparation checklist, client notes, shot list, and a local image review checklist.

The Photo Assistant runs in the browser. Session notes and checklist state are stored in that browser's local storage. Selected photos are previewed locally and are not uploaded or transmitted. Settings are educational starting points and should be adapted to the scene and equipment.

## Survey Programmer Toolkit

Open the [Survey Components Playground](playground/index.html) (or the [published website](https://krastyoavramov-bit.github.io/TestDcphr/playground/)) to:
- Preview single-choice, multiple-choice, choice-card, and text-input components.
- Adjust colors, corner radius, text size, and option spacing.
- Copy generated CSS overrides or download them as a .css file.

Reusable files:
- javascript/validation.js
- javascript/survey-utils.js
- python/csv_quality_check.py
- css/survey-components.css

## Principles

- Browser-first tools with no backend dependency unless needed.
- Be clear about calculations, assumptions, and limitations.
- Keep user data local by default.
- Test and adapt recommendations before using them in real client work or live surveys.

## Install Photo Assistant as an app (PWA)

Open the published Photo Assistant in Safari on iPhone, tap Share, choose **Add to Home Screen**, enable **Open as Web App** if shown, then tap Add. On Android, open the site in Chrome and use **Install app** or **Add to Home screen** from the browser menu.

The PWA includes a web app manifest, app icon, and service worker for caching the app shell for offline reopening after the first successful online load. Some browser features and any future AI-powered analysis will still require an internet connection.
