import { createCardRequestSchema } from "../../../lib/persistence/study-api-schema";
import { getStudyService } from "../../../lib/server/study-service";
import { studyErrorResponse, studyJson } from "../http";

export const runtime = "nodejs";

export async function POST(request: Request) {
  try {
    const command = createCardRequestSchema.parse(await request.json());
    return studyJson(getStudyService().createCard(command), 201);
  } catch (error) {
    return studyErrorResponse(error);
  }
}