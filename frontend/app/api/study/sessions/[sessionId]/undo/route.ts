import { undoRatingRequestSchema } from "../../../../../lib/persistence/study-api-schema";
import { getStudyService } from "../../../../../lib/server/study-service";
import { studyErrorResponse, studyJson } from "../../../http";

export const runtime = "nodejs";

interface UndoRouteContext {
  params: Promise<{ sessionId: string }>;
}

export async function POST(request: Request, context: UndoRouteContext) {
  try {
    const body = undoRatingRequestSchema.parse(await request.json());
    const { sessionId } = await context.params;
    return studyJson(getStudyService().undoRating({ ...body, sessionId }));
  } catch (error) {
    return studyErrorResponse(error);
  }
}