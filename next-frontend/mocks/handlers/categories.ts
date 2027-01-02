import { http, HttpResponse } from "msw";

import type { Categories } from "@/lib/api/contracts";
import { env } from "@/lib/env";
import { CATEGORIES } from "@/mocks/factories/videos";

export const handlers = [
  http.get(`${env.API_URL}/categories`, () =>
    HttpResponse.json<Categories>(CATEGORIES)
  ),
];
