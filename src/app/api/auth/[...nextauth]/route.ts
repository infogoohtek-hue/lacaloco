import { googleEnabled, handlers } from "@/auth";

const unavailable = () => Response.json({ error: "Chưa cấu hình đăng nhập Google." }, { status: 503 });

export const GET = googleEnabled ? handlers.GET : unavailable;
export const POST = googleEnabled ? handlers.POST : unavailable;
