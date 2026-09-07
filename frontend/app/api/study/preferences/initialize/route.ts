import { initializePreferencesRequestSchema } from "../../../../lib/persistence/study-api-schema";
import { getStudyService } from "../../../../lib/server/study-service";
import { studyErrorResponse, studyJson } from "../../http";

export const runtime = "nodejs";

export async function POST(request: Request) {
  try {
    const command = initializePreferencesRequestSchema.parse(await request.json());
    return studyJson(getStudyService().initializePreferences(command));
  } catch (error) {
    return studyErrorResponse(error);
  }
}