import { studyErrorResponse, studyJson } from "../http";
import { getStudyService } from "../../../lib/server/study-service";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export function GET() {
  try {
    return studyJson(getStudyService().loadState());
  } catch (error) {
    return studyErrorResponse(error);
  }
}