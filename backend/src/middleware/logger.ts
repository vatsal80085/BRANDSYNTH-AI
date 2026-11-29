import morgan from "morgan";

morgan.token("requestId", (_request, response) => {
  const id = response?.getHeader("X-Request-Id");
  return typeof id === "string" ? id : "unassigned";
});

export const logger = morgan(":method :url :status :response-time ms requestId=:requestId");
