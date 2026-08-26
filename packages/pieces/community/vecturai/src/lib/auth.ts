import { PieceAuth } from '@activepieces/pieces-framework';
import {
  AuthenticationType,
  httpClient,
  HttpMethod,
} from '@activepieces/pieces-common';
import { vecturaiApiBaseUrl } from './common/client';

export const vecturaiAuth = PieceAuth.SecretText({
  displayName: 'VecturAI API Key',
  description:
    'Your VecturAI API key. An administrator generates one from your VecturAI deployment via POST /api/v1/api-keys (or the equivalent API Keys page in the VecturAI dashboard) and pastes the resulting secret here. Keys look like "vk_xxxxxxxxxxxxxxxx".',
  required: true,
  validate: async ({ auth }) => {
    try {
      await httpClient.sendRequest({
        method: HttpMethod.GET,
        url: `${vecturaiApiBaseUrl}/api/v1/api-keys`,
        authentication: {
          type: AuthenticationType.BEARER_TOKEN,
          token: auth,
        },
      });
      return { valid: true };
    } catch (e) {
      return {
        valid: false,
        error: 'Invalid VecturAI API Key. Please check the key and try again.',
      };
    }
  },
});
