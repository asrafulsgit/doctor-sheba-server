import {
  TErrorSources,
  TGenericErrorResponse,
} from "../interfaces/error.types";
import httpStatus from "http-status";

export const handlerZodError = (err: any): TGenericErrorResponse => {
  const errorSources: TErrorSources[] = err.issues.map(
    (issue: { path: [string]; message: string }) => ({
      path: issue.path.join("."),
      message: issue.message,
    }),
  );
   
  return {
    statusCode: httpStatus.BAD_REQUEST,
    message: err.issues[0]?.message || "Validation Error",
    errorSources,
  };
};
