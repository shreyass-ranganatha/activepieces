import { createAction, Property } from '@activepieces/pieces-framework';
import { HttpMethod } from '@activepieces/pieces-common';
import { vecturaiAuth } from '../auth';
import { vecturaiApiCall, VecturaiWorkspace } from '../common/client';
import { createWorkspaceActionOutputSchema } from '../output-schemas';

export const createWorkspace = createAction({
    auth: vecturaiAuth,
    name: 'create_workspace',
    displayName: 'Create Workspace',
    description: 'Creates a new workspace in VecturAI.',
    classification: 'WRITE',
    audience: 'both',
    aiMetadata: {
        description:
            'Creates a new VecturAI workspace with a name and optional description. Use to set up a fresh workspace before creating threads or scoping runs to it. Each call creates a distinct workspace, so retries duplicate.',
        idempotent: false,
    },
    outputSchema: createWorkspaceActionOutputSchema,
    props: {
        name: Property.ShortText({
            displayName: 'Name',
            description: 'The workspace name. 1-100 characters.',
            required: true,
        }),
        description: Property.LongText({
            displayName: 'Description',
            description: 'A description for the workspace. Max 500 characters.',
            required: false,
        }),
        is_default: Property.Checkbox({
            displayName: 'Set as Default',
            description: "Make this the user's default workspace.",
            required: false,
            defaultValue: false,
        }),
    },
    async run(context) {
        const { name, description, is_default } = context.propsValue;

        const response = await vecturaiApiCall<VecturaiWorkspace>({
            accessToken: context.auth.access_token,
            method: HttpMethod.POST,
            path: '/api/v1/workspaces/create',
            body: {
                name,
                description,
                is_default,
            },
        });

        const workspace = response.body;
        return {
            id: workspace.id,
            name: workspace.name,
            description: workspace.description,
            status: workspace.status,
            created_at: workspace.created_at,
            updated_at: workspace.updated_at,
            is_default: workspace.is_default,
            user_id: workspace.user_id,
            participant_count: workspace.participant_count,
            is_owner: workspace.is_owner,
            rfps_count: workspace.rfps_count,
            threads_count: workspace.threads_count,
            shareable_domains: Array.isArray(workspace.shareable_domains)
                ? workspace.shareable_domains.join(', ')
                : null,
            is_bot_integration: workspace.is_bot_integration,
            metadata_json: workspace.metadata_json,
        };
    },
});
