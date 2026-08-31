import { createAction, Property } from '@activepieces/pieces-framework';
import { HttpMethod } from '@activepieces/pieces-common';
import { vecturaiAuth } from '../auth';
import { vecturaiApiCall, VecturaiThread } from '../common/client';
import { createThreadActionOutputSchema } from '../output-schemas';

export const createThread = createAction({
    auth: vecturaiAuth,
    name: 'create_thread',
    displayName: 'Create Thread',
    description: 'Creates a new conversation thread in VecturAI.',
    classification: 'WRITE',
    audience: 'both',
    aiMetadata: {
        description:
            'Creates a new conversation thread, optionally scoped to a workspace and/or given a custom thread ID and name. Use before Run Orchestra Graph when you need the thread ID up front (e.g. to store it) rather than letting a run auto-create one. Not idempotent with an auto-generated ID: each call creates a distinct thread. Supplying a fixed thread_id with "Do nothing" for If Thread Exists makes retries safe.',
        idempotent: false,
    },
    outputSchema: createThreadActionOutputSchema,
    props: {
        workspace_id: Property.ShortText({
            displayName: 'Workspace ID',
            description: 'Workspace to associate this thread with. Leave blank for no workspace.',
            required: false,
        }),
        thread_name: Property.ShortText({
            displayName: 'Thread Name',
            description: 'A human-readable name for the thread.',
            required: false,
        }),
        thread_id: Property.ShortText({
            displayName: 'Thread ID',
            description:
                'Custom thread ID to use instead of an auto-generated one. Leave blank to auto-generate.',
            required: false,
            advanced: true,
        }),
        if_exists: Property.StaticDropdown({
            displayName: 'If Thread Exists',
            description:
                'Behavior when a thread with the given Thread ID already exists.',
            required: false,
            defaultValue: 'raise',
            options: {
                options: [
                    { label: 'Raise an error', value: 'raise' },
                    { label: 'Do nothing (return the existing thread)', value: 'do_nothing' },
                ],
            },
        }),
    },
    async run(context) {
        const { workspace_id, thread_name, thread_id, if_exists } =
            context.propsValue;

        const metadata: Record<string, string> = {};
        if (workspace_id) {
            metadata['workspace_id'] = workspace_id;
        }
        if (thread_name) {
            metadata['name'] = thread_name;
        }

        const body: Record<string, unknown> = { metadata };
        if (thread_id) {
            body['thread_id'] = thread_id;
        }
        if (if_exists) {
            body['if_exists'] = if_exists;
        }

        const response = await vecturaiApiCall<VecturaiThread>({
            accessToken: context.auth.access_token,
            method: HttpMethod.POST,
            path: '/threads',
            body,
        });

        return response.body;
    },
});
