import { OAuth2GrantType, PieceAuth } from '@activepieces/pieces-framework';
import {
    AuthenticationType,
    httpClient,
    HttpMethod,
} from '@activepieces/pieces-common';
import { vecturaiApiBaseUrl } from './common/client';

export const vecturaiAuth = PieceAuth.OAuth2({
    displayName: 'VecturAI Connection',
    description:
        'Client-credentials connection to your VecturAI deployment. This is normally auto-provisioned for you server-side when the integration is enabled - you should not need to fill this in by hand unless an administrator has instructed you to.',
    // authUrl is a required field on OAuth2Property but is never used for CLIENT_CREDENTIALS
    authUrl: '',
    tokenUrl: `${vecturaiApiBaseUrl}/api/v1/oauth/token`,
    scope: [],
    grantType: OAuth2GrantType.CLIENT_CREDENTIALS,
    required: true,
    props: {
        user_secret: PieceAuth.SecretText({
            displayName: 'User Secret',
            description: 'Auto-provisioned per-user secret. Do not fill this in manually unless instructed.',
            required: true,
        }),
    },
    validate: async ({ auth }) => {
        try {
            await httpClient.sendRequest({
                method: HttpMethod.GET,
                url: `${vecturaiApiBaseUrl}/threads`,
                authentication: {
                    type: AuthenticationType.BEARER_TOKEN,
                    token: auth.access_token,
                },
            });
            return { valid: true };
        } catch (e) {
            return {
                valid: false,
                error: 'Invalid VecturAI connection. Please check the connection and try again.',
            };
        }
    },
});
