# Survey Programmer Toolkit

A practical collection of reusable tools for survey programming, quality assurance, and workflow automation.

## Project structure

- `javascript/validation.js` - small required-answer validation helpers.
- `javascript/survey-utils.js` - reusable validation, selection counting, and normalization utilities.
- `python/csv_quality_check.py` - basic CSV structure and blank-value checks.
- `css/survey-components.css` - accessible, responsive survey UI components.
- `playground/index.html` - interactive browser playground for previewing components and generating CSS overrides.

## Components Playground

Open [playground/index.html](playground/index.html) in a browser (or use GitHub Pages) to:
- Preview single-choice, multiple-choice, choice-card, and text-input components.
- Adjust primary and hover colors, corner radius, text size, and option spacing.
- Toggle helper text and interact with the live preview.
- Copy generated CSS overrides or download them as a `.css` file.

The playground runs locally in the browser. It does not collect or transmit respondent answers. For deployment, enable GitHub Pages in the repository settings and use the published page URL.

## JavaScript

The library works in browsers and CommonJS environments, with no dependencies.

Browser:
```html
<script src="javascript/survey-utils.js"></script>
<script>
  const result = SurveyUtils.validateRequired("Some answer", "Q1");
  console.log(result.valid);
</script>
```

Node.js:
```js
const SurveyUtils = require("./javascript/survey-utils");

console.log(SurveyUtils.validateEmail("person@example.com"));
console.log(SurveyUtils.validateSelectionCount(["A", "B"], { min: 1, max: 3 }));
```

Available helpers:
- `isAnswered(value)`
- `normalizeText(value)`
- `countSelections(value)`
- `validateRequired(value, questionId)`
- `validateEmail(value, questionId)`
- `validateNumberRange(value, min, max, questionId)`
- `validateSelectionCount(value, limits, questionId)`
- `validatePattern(value, pattern, message, questionId)`
- `validateAll(validators)`

## CSS

Load `css/survey-components.css` and add the `spt` class to a wrapper:

```html
<div class="spt">
  <fieldset class="spt-question">
    <legend class="spt-question__title">Choose one option</legend>
    <div class="spt-options">
      <label class="spt-option">
        <input type="radio" name="Q1" value="yes">
        <span class="spt-option__text">Yes</span>
      </label>
      <label class="spt-option">
        <input type="radio" name="Q1" value="no">
        <span class="spt-option__text">No</span>
      </label>
    </div>
  </fieldset>
</div>
```

Customize the design with CSS variables such as `--spt-primary`, `--spt-border`, and `--spt-radius`.

## Principles

- No collection or transmission of respondent data by default.
- Avoid dependencies unless they provide clear value.
- Keep examples platform-neutral where possible.
- Preserve accessible labels, keyboard focus, and reduced-motion preferences.
- Test edge cases and document assumptions.

## Platform note

These utilities are platform-neutral starting points. Test and adapt selectors, lifecycle hooks, and data formats before using them in a live Confirmit project.

## License

Private project. Add a license only if the repository is intended to become public.
