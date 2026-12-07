import { getPhoto } from "@/lib/mongo-app";
import { isAdmin, requestAccount } from "@/lib/request-account";

export async function GET(_request: Request, { params }: RouteContext<"/api/photos/[id]">) {
  const { id } = await params;
  if (!/^[0-9a-f-]{36}$/.test(id)) return new Response(null, { status: 404 });
  const identity = await requestAccount();
  const image = await getPhoto(id, identity, Boolean(identity && isAdmin(identity)));
  if (!image) return new Response(null, { status: 404 });
  return new Response(new Uint8Array(image), { headers: {
    "Content-Type": "image/jpeg", "Cache-Control": "private, no-store", "X-Content-Type-Options": "nosniff",
  } });
}
