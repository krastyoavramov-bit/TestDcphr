/**
 * Survey validation helpers.
 * Platform-neutral utilities intended to be adapted to a survey platform.
 */

/**
 * Returns true when a value contains a meaningful answer.
 * Handles strings, arrays, numbers, booleans, null and undefined.
 */
function isAnswered(value) {
  if (value === null || value === undefined) return false;
  if (typeof value === "string") return value.trim().length > 0;
  if (Array.isArray(value)) return value.length > 0 && value.some(isAnswered);
  return true; // 0 and false can be valid answers.
}

/**
 * Validates a required answer and returns a structured result.
 */
function validateRequired(value, questionId = "question") {
  return {
    valid: isAnswered(value),
    questionId,
    error: isAnswered(value) ? null : "This question is required."
  };
}

if (typeof module !== "undefined") {
  module.exports = { isAnswered, validateRequired };
}
