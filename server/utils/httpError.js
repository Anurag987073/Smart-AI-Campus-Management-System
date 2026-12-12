export const httpError = (status, message) => {
  const e = new Error(message);
  e.statusCode = status;
  return e;
};
