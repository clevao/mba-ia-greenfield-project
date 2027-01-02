import { handlers as authHandlers } from "./auth";
import { handlers as videoHandlers } from "./videos";
import { handlers as categoryHandlers } from "./categories";
import { handlers as channelHandlers } from "./channels";
import { handlers as watchHandlers } from "./watch";
import { handlers as seedHandlers } from "./_seed";

export const handlers = [...authHandlers, ...videoHandlers, ...categoryHandlers, ...channelHandlers, ...watchHandlers, ...seedHandlers];
