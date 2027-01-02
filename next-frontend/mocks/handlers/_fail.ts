import type { ApiErrorEnvelope } from "@/lib/api/contracts";

// Typed as a plain Response so the error branch fits handlers of any success shape.
export const fail = (statusCode: number, error: string): Response => {
  const body: ApiErrorEnvelope = { statusCode, error, message: error };
  return Response.json(body, { status: statusCode });
};
