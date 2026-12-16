// Removes MongoDB operator keys ($where, $ne, ...) and dotted keys from request bodies
// so user input can never be interpreted as a query operator (NoSQL injection).
const clean = (value) => {
  if (Array.isArray(value)) {
    value.forEach(clean);
  } else if (value && typeof value === "object") {
    for (const key of Object.keys(value)) {
      if (key.startsWith("$") || key.includes(".")) {
        delete value[key];
      } else {
        clean(value[key]);
      }
    }
  }
  return value;
};

export const sanitizeInput = (req, res, next) => {
  if (req.body === undefined || req.body === null) req.body = {};
  clean(req.body);
  next();
};

export const requireString = (value, max = 200) =>
  typeof value === "string" && value.trim().length > 0 && value.length <= max;
