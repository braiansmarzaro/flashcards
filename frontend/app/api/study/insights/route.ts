import { studyErrorResponse, studyJson } from "../http";
import { getStudyService } from "../../../lib/server/study-service";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export function GET(request: Request) {
  try {
    const timeZone = new URL(request.url).searchParams.get("timeZone") ?? "";
    return studyJson(getStudyService().loadPersonalInsights(timeZone));
  } catch (error) {
    return studyErrorResponse(error);
  }
}