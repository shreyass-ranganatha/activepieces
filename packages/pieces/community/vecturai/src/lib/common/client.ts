import {
  AuthenticationType,
  httpClient,
  HttpMessageBody,
  HttpMethod,
  HttpResponse,
} from '@activepieces/pieces-common';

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
};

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
