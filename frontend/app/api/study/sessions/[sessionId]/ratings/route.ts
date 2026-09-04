import { rateCardRequestSchema } from "../../../../../lib/persistence/study-api-schema";
import { getStudyService } from "../../../../../lib/server/study-service";
import { studyErrorResponse, studyJson } from "../../../http";

export const runtime = "nodejs";

interface RatingRouteContext {
  params: Promise<{ sessionId: string }>;
}

export async function POST(request: Request, context: RatingRouteContext) {
  try {
    const body = rateCardRequestSchema.parse(await request.json());
    const { sessionId } = await context.params;
    return studyJson(getStudyService().rateCard({ ...body, sessionId }));
  } catch (error) {
    return studyErrorResponse(error);
  }
}