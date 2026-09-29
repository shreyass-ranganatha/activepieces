import {
  AuthenticationType,
  httpClient,
  HttpMessageBody,
  HttpMethod,
  HttpResponse,
} from '@activepieces/pieces-common';
import { ApFile } from '@activepieces/pieces-framework';

export async function vecturaiApiCall<T extends HttpMessageBody>({
  accessToken,
  method,
  path,
  body,
  queryParams,
}: {
  accessToken: string;
  method: HttpMethod;
  path: string;
  body?: unknown;
  queryParams?: Record<string, string>;
}): Promise<HttpResponse<T>> {
  return await httpClient.sendRequest<T>({
    method,
    url: `${vecturaiApiBaseUrl}${path}`,
    authentication: {
      type: AuthenticationType.BEARER_TOKEN,
      token: accessToken,
    },
    queryParams,
    body,
  });
}

export const vecturaiCommon = {
  registerWebhook: async ({
    eventType,
    targetUrl,
    workspaceId,
    accessToken,
  }: {
    eventType: string;
    targetUrl: string;
    workspaceId?: string;
    accessToken: string;
  }): Promise<VecturaiWebhookSubscription> => {
    const response = await vecturaiApiCall<VecturaiWebhookSubscription>({
      accessToken,
      method: HttpMethod.POST,
      path: '/api/v1/webhooks/subscriptions',
      body: {
        event_type: eventType,
        target_url: targetUrl,
        ...(workspaceId ? { workspace_id: workspaceId } : {}),
      },
    });
    return response.body;
  },

  unregisterWebhook: async (
    subscriptionId: string,
    accessToken: string
  ): Promise<void> => {
    await vecturaiApiCall({
      accessToken,
      method: HttpMethod.DELETE,
      path: `/api/v1/webhooks/subscriptions/${subscriptionId}`,
    });
  },

  listWorkspaces: async (accessToken: string): Promise<VecturaiWorkspace[]> => {
    const workspaces: VecturaiWorkspace[] = [];
    const size = 100;
    let page = 1;

    while (true) {
      const response = await vecturaiApiCall<VecturaiWorkspacesSummaryResponse>({
        accessToken,
        method: HttpMethod.GET,
        path: '/api/v1/workspaces/summary',
        queryParams: { page: String(page), size: String(size) },
      });
      workspaces.push(...response.body.workspaces);
      if (
        response.body.workspaces.length < size ||
        workspaces.length >= response.body.total
      ) {
        break;
      }
      page += 1;
    }

    return workspaces;
  },

  runThreadAndAwait: async ({
    accessToken,
    threadId,
    message,
    file,
    assistantId,
  }: {
    accessToken: string;
    threadId: string;
    message: string;
    file?: ApFile;
    assistantId?: string;
  }): Promise<{
    run_id: string;
    status: string;
    run_output: Record<string, unknown> | null;
    final_message: unknown;
  }> => {
    const content: Record<string, unknown>[] = [{ type: 'text', text: message }];
    if (file) {
      content.push({
        type: 'file',
        mime_type: resolveMimeType(file.extension),
        base64: file.base64,
        metadata: { filename: file.filename },
      });
    }

    const createResponse = await vecturaiApiCall<VecturaiRun>({
      accessToken,
      method: HttpMethod.POST,
      path: `/threads/${threadId}/runs`,
      body: {
        assistant_id: assistantId || 'orchestra',
        input: {
          messages: [{ role: 'user', content }],
        },
      },
    });

    const runId = createResponse.body.run_id;
    let run = createResponse.body;
    const deadline = Date.now() + MAX_WAIT_MS;

    while (!TERMINAL_STATUSES.has(run.status)) {
      if (Date.now() >= deadline) {
        throw new Error(
          `VecturAI run ${runId} did not reach a terminal status within ${MAX_WAIT_MS / 1000
          }s (last status: "${run.status}").`
        );
      }
      await sleep(POLL_INTERVAL_MS);
      const pollResponse = await vecturaiApiCall<VecturaiRun>({
        accessToken,
        method: HttpMethod.GET,
        path: `/threads/${threadId}/runs/${runId}`,
      });
      run = pollResponse.body;
    }

    if (FAILURE_STATUSES.has(run.status)) {
      throw new Error(
        run.error_message ||
        `VecturAI run ${runId} ended with status "${run.status}".`
      );
    }

    return {
      run_id: runId,
      status: run.status,
      run_output: run.output,
      final_message: extractFinalMessage(run.output),
    };
  },
};

const POLL_INTERVAL_MS = 2000;
const MAX_WAIT_MS = 570_000;
const TERMINAL_STATUSES = new Set(['success', 'error', 'timeout', 'interrupted']);
const FAILURE_STATUSES = new Set(['error', 'timeout']);

const EXTENSION_MIME_MAP: Record<string, string> = {
  xlsx: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  xls: 'application/vnd.ms-excel',
  csv: 'text/csv',
  docx: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  pptx: 'application/vnd.openxmlformats-officedocument.presentationml.presentation',
  txt: 'text/plain',
  json: 'application/json',
  pdf: 'application/pdf',
};

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function resolveMimeType(extension: string | undefined): string {
  if (!extension) {
    return 'application/octet-stream';
  }
  return EXTENSION_MIME_MAP[extension.toLowerCase()] ?? 'application/octet-stream';
}

function extractFinalMessage(runOutput: unknown): unknown {
  if (typeof runOutput !== 'object' || runOutput === null) {
    return null;
  }
  const messages = (runOutput as Record<string, unknown>)['messages'];
  if (!Array.isArray(messages)) {
    return null;
  }
  for (let i = messages.length - 1; i >= 0; i--) {
    const message = messages[i];
    if (typeof message !== 'object' || message === null) {
      continue;
    }
    const record = message as Record<string, unknown>;
    const role = record['role'];
    const type = record['type'];
    const isAssistantMessage =
      role === 'assistant' ||
      role === 'ai' ||
      type === 'assistant' ||
      type === 'ai';
    if (isAssistantMessage) {
      return record['content'] ?? null;
    }
  }
  return null;
}

const DEFAULT_VECTURAI_API_BASE_URL = 'http://vecturai:8000';

export const vecturaiApiBaseUrl =
  process.env['VECTURAI_API_BASE_URL'] ?? DEFAULT_VECTURAI_API_BASE_URL;

export type VecturaiThread = {
  thread_id: string;
  status: string;
  metadata: Record<string, unknown>;
  user_id: string;
  created_at: string;
  updated_at: string;
};

export type VecturaiFindOrCreateThreadResponse = VecturaiThread & { created: boolean };

export type VecturaiWorkspace = {
  id: string;
  name: string;
  description: string | null;
  status: string;
  is_default: boolean;
  user_id: string;
  created_at: string;
  updated_at: string;
  participant_count: number;
  is_owner: boolean;
  rfps_count: number;
  threads_count: number;
  shareable_domains: string[];
  is_bot_integration: boolean;
  metadata_json: Record<string, unknown>;
};

export type VecturaiWorkspacesSummaryResponse = {
  workspaces: VecturaiWorkspace[];
  total: number;
  page: number;
  size: number;
};

export type VecturaiWebhookSubscription = {
  id: string;
  event_type: string;
  workspace_id: string | null;
  target_url: string;
  created_at: string;
};

export type VecturaiRun = {
  run_id: string;
  thread_id: string;
  assistant_id: string;
  status: string;
  input: Record<string, unknown>;
  output: Record<string, unknown> | null;
  error_message: string | null;
  created_at: string;
  updated_at: string;
};
