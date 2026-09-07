import { updatePreferencesRequestSchema } from "../../../lib/persistence/study-api-schema";
import { getStudyService } from "../../../lib/server/study-service";
import { studyErrorResponse, studyJson } from "../http";

export const runtime = "nodejs";

export async function PUT(request: Request) {
  try {
    const command = updatePreferencesRequestSchema.parse(await request.json());
    return studyJson(getStudyService().updatePreferences(command));
  } catch (error) {
    return studyErrorResponse(error);
  }
}