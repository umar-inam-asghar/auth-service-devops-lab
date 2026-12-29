import { errorJson, json, requireViewer } from "../../../lib/auth";
import { BOARD_TIMEZONE, formatBoardDate, todayInBoardTz } from "../../../lib/time";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const identity = await requireViewer(request);
  if (identity instanceof Response) return identity;
  if (identity.kind !== "person") {
    return errorJson("this board is for a signed-in person", 403);
  }
  return json({
    name: identity.name || "Signed in",
    email: identity.email,
    simulated: identity.simulated,
    today: todayInBoardTz(),
    todayLabel: formatBoardDate(),
    timezone: BOARD_TIMEZONE,
  });
}
