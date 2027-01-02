import { http, HttpResponse } from "msw";

import type {
  Channel,
  ChannelVideo,
  ChannelVideoPage,
  PublicVideoPage,
  UpdateChannelDto,
} from "@/lib/api/contracts";
import { env } from "@/lib/env";
import { buildChannelVideo, buildPublicVideo } from "@/mocks/factories/videos";
import { fail } from "@/mocks/handlers/_fail";

/*
 * Reserved triggers:
 *   token of `empty@example.com` → own channel `empty_channel`, without videos
 *   nickname `taken_handle` on PATCH → 409 NICKNAME_ALREADY_EXISTS
 *   GET /channels/missing_channel → 404; /channels/empty_channel → no videos
 */

export const EMPTY_ACCESS_TOKEN = "fixture-access-token-empty";

const TOTAL = 24;

const ownsNothing = (request: Request) =>
  request.headers.get("Authorization") === `Bearer ${EMPTY_ACCESS_TOKEN}`;

const channel = (nickname: string): Channel => ({
  name: nickname === "empty_channel" ? "Empty Channel" : "Mock Channel",
  nickname,
  description: "Videos about mocking",
});

/** Newest first: number 24 is the most recent one. */
const ownVideos: ChannelVideo[] = Array.from({ length: TOTAL }, (_, index) => {
  const number = TOTAL - index;
  const createdAt = new Date(Date.UTC(2026, 10, number)).toISOString();
  const kind = (["published", "draft", "processing", "failed"] as const)[
    index % 4
  ];
  return buildChannelVideo({
    public_id: `${kind}-video-${number}`,
    title: `Video ${number}`,
    status: kind === "processing" || kind === "failed" ? kind : "ready",
    published_at: kind === "published" ? createdAt : null,
    created_at: createdAt,
    thumbnail_url:
      index === 2 ? null : `http://storage.test/${number}/thumbnail.jpg`,
  });
});

const publicVideos = Array.from({ length: TOTAL }, (_, index) =>
  buildPublicVideo({
    public_id: `published-video-${TOTAL - index}`,
    title: `Video ${TOTAL - index}`,
    published_at: new Date(Date.UTC(2026, 10, TOTAL - index)).toISOString(),
  })
);

function pageOf<T>(request: Request, items: T[]) {
  const query = new URL(request.url).searchParams;
  const page = Number(query.get("page") ?? 1);
  const limit = Number(query.get("limit") ?? 20);
  return {
    items: items.slice((page - 1) * limit, page * limit),
    page,
    limit,
    total: items.length,
  };
}

// `/channels/me` comes first: `:nickname` would match it too.
export const handlers = [
  http.get(`${env.API_URL}/channels/me/videos`, ({ request }) =>
    HttpResponse.json<ChannelVideoPage>(
      pageOf(request, ownsNothing(request) ? [] : ownVideos)
    )
  ),

  http.get(`${env.API_URL}/channels/me`, ({ request }) =>
    HttpResponse.json<Channel>(
      channel(ownsNothing(request) ? "empty_channel" : "mock_channel")
    )
  ),

  http.patch(`${env.API_URL}/channels/me`, async ({ request }) => {
    const body = (await request.json()) as UpdateChannelDto;
    if (body.nickname === "taken_handle") {
      return fail(409, "NICKNAME_ALREADY_EXISTS");
    }
    return HttpResponse.json<Channel>({ ...channel("mock_channel"), ...body });
  }),

  http.get(`${env.API_URL}/channels/:nickname`, ({ params }) => {
    const nickname = String(params.nickname);
    if (nickname === "missing_channel") return fail(404, "CHANNEL_NOT_FOUND");
    return HttpResponse.json<Channel>(channel(nickname));
  }),

  http.get(
    `${env.API_URL}/channels/:nickname/videos`,
    ({ params, request }) => {
      const nickname = String(params.nickname);
      if (nickname === "missing_channel") return fail(404, "CHANNEL_NOT_FOUND");
      return HttpResponse.json<PublicVideoPage>(
        pageOf(request, nickname === "empty_channel" ? [] : publicVideos)
      );
    }
  ),
];
