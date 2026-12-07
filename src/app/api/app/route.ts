import { guestEnabled } from "@/auth";
import { AppInputError } from "@/lib/account-data";
import { actions, browserImport, requiresAdmin } from "@/lib/app-schema";
import { getAppData, importBrowserData, MongoUnavailable } from "@/lib/mongo-app";
import { isAdmin, isSameOrigin, requestAccount, startGuest } from "@/lib/request-account";

const headers = { "Cache-Control": "private, no-store" };
const reject = (error: string, status: number) => Response.json({ error }, { headers, status });
const respond = (data: Awaited<ReturnType<typeof getAppData>>) => Response.json(data, { headers });

function failure(error: unknown) {
  if (error instanceof AppInputError) return reject(error.message, 400);
  if (error instanceof MongoUnavailable) return reject(error.message, 503);
  console.error("La Cà Lô Cồ database request failed", error instanceof Error ? error.name : "unknown");
  return reject("Tạm thời không kết nối được dữ liệu. Bạn hãy thử lại.", 503);
}

export async function GET() {
  try {
    const account = await requestAccount();
    if (!account) return reject("Hãy đăng nhập hoặc mở chế độ khách.", 401);
    return respond(await getAppData(account, isAdmin(account)));
  } catch (error) {
    return failure(error);
  }
}

export async function POST(request: Request) {
  if (!isSameOrigin(request)) return reject("Yêu cầu không hợp lệ.", 403);
  if (!request.headers.get("content-type")?.startsWith("application/json")) return reject("Yêu cầu không hợp lệ.", 415);
  const contentLength = Number(request.headers.get("content-length") || "0");
  if (contentLength > 900_000) return reject("Nội dung gửi lên quá lớn.", 413);
  let body: unknown;
  try {
    const raw = await request.text();
    if (raw.length > 900_000) return reject("Nội dung gửi lên quá lớn.", 413);
    body = JSON.parse(raw);
  } catch {
    return reject("Nội dung gửi lên không hợp lệ.", 400);
  }
  if (!body || typeof body !== "object" || !("type" in body)) return reject("Yêu cầu không hợp lệ.", 400);

  try {
    if (body.type === "guest" && guestEnabled) {
      const account = await startGuest(request);
      return respond(await getAppData(account, isAdmin(account)));
    }

    const account = await requestAccount();
    if (!account) return reject("Phiên đã hết hạn. Bạn hãy đăng nhập lại.", 401);
    const admin = isAdmin(account);
    if (body.type === "importBrowserData") {
      const migration = browserImport.safeParse(body);
      if (!migration.success) return reject("Không đọc được dữ liệu cũ trên trình duyệt.", 400);
      await importBrowserData(account, migration.data.snapshot);
      return respond(await getAppData(account, admin));
    }
    if (requiresAdmin(body.type) && !admin) {
      return reject("Chỉ quản trị viên mới có quyền thực hiện thao tác này.", 403);
    }
    const action = actions.safeParse(body);
    if (!action.success) {
      const issue = action.error.issues.find((entry) => entry.code === "custom");
      return reject(issue && !issue.message.startsWith("Invalid") ? issue.message : "Bạn hãy kiểm tra lại các thông tin đã nhập.", 400);
    }

    return respond(await getAppData(account, admin, action.data));
  } catch (error) {
    return failure(error);
  }
}
