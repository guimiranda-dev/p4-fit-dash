import {
  editionsCollection,
  legacyProgress,
  registeredMembers,
  verifyMobileToken,
} from "@/lib/admin";
import { readScores } from "@/lib/edition-store";
import { legacyScores, rankingResponse } from "@/lib/mobile-ranking";

export async function GET(request: Request) {
  return rankingResponse(request, verifyMobileToken, async (id) => {
    if (!id) {
      const [members, progress] = await Promise.all([
        registeredMembers(),
        legacyProgress(),
      ]);
      return legacyScores(members, progress);
    }
    const collection = editionsCollection();
    const edition = await collection.doc(id).get();
    if (!edition.get("started")) return null;
    return readScores(collection, id, registeredMembers);
  });
}
