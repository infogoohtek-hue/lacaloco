import { randomUUID } from "node:crypto";
import { MongoClient, MongoServerError } from "mongodb";
import { AppInputError, approvedVenues, countPlanVotes, newAccount, toAppData, updateAccount, type AccountData } from "./account-data";
import type { AccountIdentity, Plan, Submission } from "./app-model";
import { requiresAdmin, type AppAction } from "./app-schema";
import type { Venue } from "./catalog";
import type { PlanVoter } from "./plan-voter";
import { venueImages } from "./venue-images";

type AccountDocument = { _id: string; revision: number; data: AccountData };
type VenueDocument = Venue & { _id: string; deletedAt?: string };
type MongoConnection = {
  uri: string;
  databaseName: string;
  client: MongoClient;
  indexes?: Promise<unknown>;
};

const mongo = globalThis as typeof globalThis & { lacaloMongo?: MongoClient | MongoConnection };

async function collections() {
  const uri = process.env.MONGODB_URI;
  if (!uri) throw new MongoUnavailable("Ứng dụng chưa được cấu hình MongoDB.");
  const databaseName = process.env.MONGODB_DB || "lacalo";
  const previous = mongo.lacaloMongo;
  // Next.js can reload env variables while the MongoDB client survives in globalThis.
  const existing = previous instanceof MongoClient ? undefined : previous;
  const client = existing?.uri === uri ? existing.client : new MongoClient(uri, {
    serverSelectionTimeoutMS: 5000, maxPoolSize: 12, ignoreUndefined: true,
  });
  const connection: MongoConnection = existing?.client === client && existing.databaseName === databaseName
    ? existing
    : { uri, databaseName, client };
  mongo.lacaloMongo = connection;
  const previousClient = previous instanceof MongoClient ? previous : previous?.client;
  if (previousClient && previousClient !== client) {
    void previousClient.close().catch((error: unknown) => {
      console.error("La Cà Lô Cồ could not close the previous MongoDB client", error instanceof Error ? error.name : "unknown");
    });
  }

  const database = client.db(databaseName);
  const accounts = database.collection<AccountDocument>("accounts");
  const venues = database.collection<VenueDocument>("venues");
  connection.indexes ??= Promise.all([
    accounts.createIndex({ "data.plans.id": 1 }, { unique: true, sparse: true }),
    accounts.createIndex({ "data.submissions.id": 1 }, { sparse: true }),
    accounts.createIndex({ "data.submissions.status": 1 }),
  ]).catch((error: unknown) => {
    connection.indexes = undefined;
    throw error;
  });
  await connection.indexes;
  return { accounts, venues };
}

export class MongoUnavailable extends Error {}

async function changeAccount(identity: AccountIdentity, apply: (account: AccountData) => void) {
  const { accounts } = await collections();
  for (let attempt = 0; attempt < 8; attempt++) {
    const previous = await accounts.findOne({ _id: identity.id });
    const data = previous?.data ?? newAccount(identity);
    data.identity = identity;
    apply(data);
    if (previous) {
      const result = await accounts.updateOne({ _id: identity.id, revision: previous.revision }, {
        $set: { data }, $inc: { revision: 1 },
      });
      if (result.matchedCount) return data;
    } else {
      try {
        await accounts.insertOne({ _id: identity.id, revision: 0, data });
        return data;
      } catch (error) {
        if (!(error instanceof MongoServerError && error.code === 11000)) throw error;
      }
    }
  }
  throw new MongoUnavailable("Dữ liệu vừa thay đổi. Bạn hãy thử lại.");
}

async function catalog(includeModeration: boolean) {
  const { accounts, venues } = await collections();
  const [managed, contributing] = await Promise.all([
    venues.find().project<Omit<VenueDocument, "_id">>({ _id: 0 }).toArray(),
    accounts.aggregate<{ entries: Submission[] }>([
      { $match: { "data.submissions.status": { $in: includeModeration ? ["approved", "pending"] : ["approved"] } } },
      { $project: { _id: 0, entries: { $map: {
        input: { $filter: { input: "$data.submissions", as: "item", cond: {
          $in: ["$$item.status", includeModeration ? ["approved", "pending"] : ["approved"]],
        } } },
        as: "item", in: { $mergeObjects: ["$$item", { image: { $cond: [
          { $ifNull: ["$$item.image", false] }, { $concat: ["/api/photos/", "$$item.id"] }, null,
        ] } }] },
      } } } },
    ]).toArray(),
  ]);
  const entries = contributing.flatMap(({ entries }) => entries)
    .sort((first, second) => (second.reviewedAt ?? second.date).localeCompare(first.reviewedAt ?? first.date));
  const deleted = new Set(managed.filter(({ deletedAt }) => deletedAt).map(({ id }) => id));
  const community = entries.filter(({ id, venueId, status }) => status === "approved" && !deleted.has(venueId ?? id));
  return {
    venues: approvedVenues(community, managed.filter(({ deletedAt }) => !deletedAt))
      .filter(({ id }) => !deleted.has(id)),
    community,
    moderation: includeModeration ? entries.filter(({ status }) => status === "pending") : [],
  };
}

function publicPhoto(photos: Submission[]) {
  return photos.map((item) => ({ ...item, image: item.image ? "/api/photos/" + item.id : null }));
}

export async function getAppData(identity: AccountIdentity, admin: boolean, action?: AppAction) {
  const now = new Date();
  if (action && requiresAdmin(action.type) && !admin) {
    throw new AppInputError("Chỉ quản trị viên mới có quyền thực hiện thao tác này.");
  }

  let current = await catalog(admin);
  if (action?.type === "saveVenue") {
    const existing = action.id ? current.venues.find(({ id }) => id === action.id) : undefined;
    if (action.id && !existing) throw new AppInputError("Không tìm thấy quán này.");
    if (action.image && action.image !== existing?.image && !(await venueImages()).includes(action.image)) {
      throw new AppInputError("Hãy chọn ảnh trong thư viện của ứng dụng.");
    }

    const id = existing?.id ?? randomUUID();
    const addressChanged = existing?.address !== action.address || existing?.area !== action.area;
    const { venues } = await collections();
    const replacement = {
      id, name: action.name, kind: action.kind, address: action.address, area: action.area,
      price: action.price, hours: action.hours || (action.closes ? "Đến " + action.closes : ""),
      opens: action.opens || undefined, closes: action.closes || undefined, phone: action.phone || undefined,
      sourceUrl: action.source || undefined,
      image: action.avatar ? undefined : action.image ?? undefined,
      avatar: action.avatar === undefined && !action.image ? existing?.avatar : action.avatar ?? undefined,
      updatedAt: now.toISOString(),
      distance: addressChanged ? null : (existing?.distance ?? null),
      mapId: addressChanged ? undefined : existing?.mapId,
      rating: addressChanged ? null : (existing?.rating ?? null),
    };
    try {
      await venues.replaceOne({ _id: id, deletedAt: { $exists: false } }, replacement, { upsert: true });
    } catch (error) {
      if (error instanceof MongoServerError && error.code === 11000) {
        throw new AppInputError("Quán vừa thay đổi. Hãy tải lại danh sách rồi thử lại.");
      }
      throw error;
    }
    current = await catalog(admin);
  } else if (action?.type === "deleteVenue") {
    const venue = current.venues.find(({ id }) => id === action.id);
    if (venue) {
      const { venues } = await collections();
      // Keep a deletion marker so a seed venue or an approved submission cannot reappear.
      await venues.updateOne({ _id: venue.id }, {
        $set: { deletedAt: now.toISOString() },
        $setOnInsert: venue,
      }, { upsert: true });
      current = await catalog(admin);
    }
  } else if (action?.type === "moderate") {
    const { accounts } = await collections();
    const owner = await accounts.findOne({
      "data.submissions": { $elemMatch: { id: action.id, status: "pending" } },
    }, { projection: { "data.identity": 1 } });
    if (!owner) throw new AppInputError("Nội dung đã được xử lý hoặc không tồn tại.");
    await changeAccount(owner.data.identity, (account) => updateAccount(account, action, now, current.venues));
    current = await catalog(admin);
  } else if (action) {
    await changeAccount(identity, (account) => {
      if (action.type === "submit" && action.image) {
        const used = account.submissions.reduce((size, item) => size + (item.image?.length ?? 0), 0);
        if (used + action.image.length > 10_000_000) throw new AppInputError("Thư viện ảnh đóng góp đã đầy. Bạn có thể gửi nội dung chữ.");
      }
      updateAccount(account, action, now, current.venues);
    });
    if (action.type === "submit" && admin) current = await catalog(admin);
  }

  const { accounts } = await collections();
  const saved = await accounts.findOne({ _id: identity.id });
  const account = saved?.data ?? newAccount(identity);
  account.identity = identity;
  account.submissions = publicPhoto(account.submissions);
  return toAppData(account, now, current.venues, current.community, current.moderation, admin,
    admin ? await venueImages() : []);
}

export async function getSharedPlan(id: string, voter: PlanVoter) {
  const { accounts } = await collections();
  const owner = await accounts.findOne({ "data.plans.id": id }, { projection: { "data.plans.$": 1 } });
  const plan = owner?.data.plans[0];
  if (!plan) return null;

  const { venues } = await catalog(false);
  const available = new Map(venues.map((venue) => [venue.id, venue]));
  const options = plan.options.flatMap((option) => available.get(option) ?? []);
  const summary: Pick<Plan, "title" | "time" | "closed" | "winner"> = {
    title: plan.title, time: plan.time, closed: plan.closed, winner: plan.winner,
  };
  const browserVote = voter.browserId ? plan.guestVotes?.[voter.browserId] : undefined;
  const voted = owner._id === voter.accountId ? plan.voted : browserVote ?? null;
  return { plan: summary, options, voteCounts: countPlanVotes(plan, new Set(options.map(({ id }) => id))), voted };
}

export async function saveSharedPlanVote(id: string, venueId: string, voter: PlanVoter) {
  const { accounts } = await collections();
  const owner = await accounts.findOne({ "data.plans.id": id }, { projection: { "data.plans.$": 1 } });
  const plan = owner?.data.plans[0];
  if (!plan) throw new AppInputError("Không tìm thấy kèo này.");
  if (plan.closed) throw new AppInputError("Kèo đã chốt và đã ngừng nhận bình chọn.");

  const { venues } = await catalog(false);
  if (!plan.options.includes(venueId) || !venues.some(({ id }) => id === venueId)) {
    throw new AppInputError("Quán này không còn trong danh sách bình chọn.");
  }

  const isOwner = owner._id === voter.accountId;
  if (!isOwner && !voter.browserId) throw new AppInputError("Không lưu được phiên bình chọn.");
  const field = isOwner ? "voted" : `guestVotes.${voter.browserId}`;
  // Bump the same revision used by the organizer's edits and close action.
  const result = await accounts.updateOne({
    _id: owner._id,
    "data.plans": { $elemMatch: { id, closed: false, options: venueId } },
  }, { $set: { [`data.plans.$.${field}`]: venueId }, $inc: { revision: 1 } });
  if (!result.matchedCount) throw new AppInputError("Kèo vừa thay đổi. Hãy xem lại kết quả bình chọn.");
}

export async function getPhoto(id: string, identity: AccountIdentity | null, admin: boolean) {
  const { accounts } = await collections();
  const access = admin ? {} : { $or: [
    { "data.submissions.status": "approved" },
    ...(identity ? [{ _id: identity.id }] : []),
  ] };
  const [photo] = await accounts.aggregate<{ image: string | null }>([
    { $match: { "data.submissions.id": id } },
    { $unwind: "$data.submissions" },
    { $match: { "data.submissions.id": id, ...access } },
    { $project: { _id: 0, image: "$data.submissions.image" } },
    { $limit: 1 },
  ]).toArray();
  const image = photo?.image;
  return image?.startsWith("data:image/jpeg;base64,") ? Buffer.from(image.slice(23), "base64") : null;
}

export async function importBrowserData(identity: AccountIdentity, snapshot: {
  displayName?: string;
  saved: string[];
  following: string[];
  answers?: string[][];
  groups: AccountData["groups"];
  plans: AccountData["plans"];
}) {
  const { venues } = await catalog(false);
  const allowed = new Set(venues.map(({ id }) => id));
  await changeAccount(identity, (account) => {
    if (account.legacyImported) return;

    account.displayName ??= snapshot.displayName;
    account.answers ??= snapshot.answers ?? null;
    account.saved = [...new Set([...account.saved, ...snapshot.saved.filter((id) => allowed.has(id))])];
    account.following = [...new Set([...account.following, ...snapshot.following.filter((id) => allowed.has(id))])];

    const groupMap = new Map(snapshot.groups.map(({ id, name }) => {
      const newId = randomUUID();
      account.groups.push({ id: newId, name });
      return [id, newId];
    }));
    for (const plan of snapshot.plans) {
      const options = plan.options.filter((id) => allowed.has(id));
      if (options.length < 2) continue;
      const voted = plan.voted && options.includes(plan.voted) ? plan.voted : null;
      const winner = plan.closed && plan.winner && options.includes(plan.winner) ? plan.winner : null;
      account.plans.push({
        ...plan, id: randomUUID(), options, voted, winner, closed: Boolean(winner),
        group: plan.group ? (groupMap.get(plan.group) ?? null) : null,
      });
    }
    account.legacyImported = true;
  });
}
