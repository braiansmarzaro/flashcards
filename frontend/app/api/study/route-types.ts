export interface StudyApiError {
  error: {
    code: string;
    message: string;
    issues: Array<{ path: string; message: string }>;
  };
  state?: unknown;
}