/**
 * Survey Programmer Toolkit
 * Reusable, platform-neutral survey helpers.
 * No dependencies. Works in browsers and CommonJS environments.
 */

const SurveyUtils = (() => {
  "use strict";

  const isAnswered = (value) => {
    if (value === null || value === undefined) return false;
    if (typeof value === "string") return value.trim().length > 0;
    if (Array.isArray(value)) return value.length > 0 && value.some(isAnswered);
    return true; // 0 and false may be legitimate responses.
  };

  const normalizeText = (value) =>
    value === null || value === undefined ? "" : String(value).trim();

  const countSelections = (value) => {
    if (Array.isArray(value)) return value.filter(isAnswered).length;
    if (value && typeof value === "object") {
      return Object.values(value).filter((item) => item === true || isAnswered(item)).length;
    }
    return isAnswered(value) ? 1 : 0;
  };

  const validateRequired = (value, questionId = "question") => ({
    valid: isAnswered(value),
    questionId,
    error: isAnswered(value) ? null : "This question is required."
  });

  const validateEmail = (value, questionId = "email") => {
    const email = normalizeText(value);
    const valid = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
    return { valid, questionId, error: valid ? null : "Enter a valid email address." };
  };

  const validateNumberRange = (value, min, max, questionId = "number") => {
    const number = typeof value === "number" ? value : Number(normalizeText(value));
    const valid = normalizeText(value) !== "" && Number.isFinite(number) &&
      (min === undefined || number >= min) &&
      (max === undefined || number <= max);
    return {
      valid,
      questionId,
      error: valid ? null : `Enter a number${min !== undefined ? ` from ${min}` : ""}${max !== undefined ? ` to ${max}` : ""}.`
    };
  };

  const validateSelectionCount = (value, { min = 0, max = Infinity } = {}, questionId = "multi") => {
    const count = countSelections(value);
    const valid = count >= min && count <= max;
    return {
      valid,
      questionId,
      count,
      error: valid ? null : `Select between ${min} and ${max === Infinity ? "any" : max} options.`
    };
  };

  const validatePattern = (value, pattern, message = "The answer format is invalid.", questionId = "question") => {
    const regex = pattern instanceof RegExp ? pattern : new RegExp(pattern);
    const valid = regex.test(normalizeText(value));
    return { valid, questionId, error: valid ? null : message };
  };

  const validateAll = (validators) => {
    const results = validators.map((validator) => validator());
    return {
      valid: results.every((result) => result.valid),
      results,
      errors: results.filter((result) => !result.valid)
    };
  };

  return {
    isAnswered,
    normalizeText,
    countSelections,
    validateRequired,
    validateEmail,
    validateNumberRange,
    validateSelectionCount,
    validatePattern,
    validateAll
  };
})();

if (typeof module !== "undefined" && module.exports) {
  module.exports = SurveyUtils;
}
if (typeof window !== "undefined") {
  window.SurveyUtils = SurveyUtils;
}
