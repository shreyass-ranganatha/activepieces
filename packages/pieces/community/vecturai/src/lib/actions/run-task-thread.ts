import { createAction, Property } from '@activepieces/pieces-framework';
import { HttpMethod } from '@activepieces/pieces-common';
import { vecturaiAuth } from '../auth';
import {
    vecturaiApiCall,
    vecturaiCommon,
    VecturaiFindOrCreateThreadResponse,
} from '../common/client';
import { runTaskThreadActionOutputSchema } from '../output-schemas';

export const runTaskThread = createAction({
    auth: vecturaiAuth,
    name: 'run_task_thread',
    displayName: 'Run Task Thread',
    description:
        'Finds the Task Thread mapped to a metadata key/value (auto-creating it if none exists), delivers a message into it, and waits for the run to finish.',
    classification: 'WRITE',
    audience: 'both',
    aiMetadata: {
        description:
            'Finds an existing VecturAI thread whose metadata has the given key/value (or atomically creates one - titled from Thread Title, tagged with Task Thread Type for its system-prompt block - if none exists), then sends Message into that thread as a new run and polls until terminal status, same wait/poll contract as Create a Thread Run. Built for "one thread per external record": call this on every change to that record with the record\'s stable id as Match Key/Value, and every change lands as a new human message in the SAME thread instead of spawning a new one each time. The thread resolution is idempotent; the message send is not - every call posts a new message.',
        idempotent: false,
    },
    outputSchema: runTaskThreadActionOutputSchema,
    props: {
        workspace_id: Property.ShortText({
            displayName: 'Workspace ID',
            description: 'Workspace to scope/create this thread in. Leave blank for no workspace scope.',
            required: false,
        }),
        match_key: Property.ShortText({
            displayName: 'Match Metadata Key',
            description:
                'Metadata key identifying the thread for this external record, e.g. "salesforce_opportunity_id".',
            required: true,
        }),
        match_value: Property.ShortText({
            displayName: 'Match Metadata Value',
            description: "Value to match, e.g. the Opportunity's Salesforce Id.",
            required: true,
        }),
        additional_match_metadata: Property.Object({
            displayName: 'Additional Match Metadata',
            description:
                'Extra key/value pairs ANDed with Match Key/Value to identify the thread. Rarely needed.',
            required: false,
            advanced: true,
        }),
        title: Property.ShortText({
            displayName: 'Thread Title',
            description:
                "Title for the thread if it needs to be created, e.g. the Opportunity's Name. Ignored if a matching thread is found.",
            required: false,
        }),
        task_thread_type: Property.ShortText({
            displayName: 'Task Thread Type',
            description:
                'Registry key selecting the system-prompt block (TASK_THREAD_PROMPTS in prompts.py), e.g. "salesforce_opportunity_tracker". Ignored if a matching thread is found.',
            required: false,
        }),
        task_thread_params: Property.Object({
            displayName: 'Task Thread Params',
            description:
                'Template values for the Task Thread system-prompt block (e.g. opportunity_name, opportunity_id). Ignored if a matching thread is found.',
            required: false,
            advanced: true,
        }),
        message: Property.LongText({
            displayName: 'Message',
            description: 'The human message describing the change, delivered into the mapped thread.',
            required: true,
        }),
        file: Property.File({
            displayName: 'File Attachment',
            description: 'Optional file to send along with the message (e.g. the Salesforce attachment that triggered this run).',
            required: false,
        }),
        assistant_id: Property.ShortText({
            displayName: 'Assistant ID',
            description: 'The assistant/graph to run.',
            required: false,
            defaultValue: 'orchestra',
        }),
    },
    async run(context) {
        const {
            workspace_id,
            match_key,
            match_value,
            additional_match_metadata,
            title,
            task_thread_type,
            task_thread_params,
            message,
            file,
            assistant_id,
        } = context.propsValue;
        const accessToken = context.auth.access_token;

        const matchMetadata: Record<string, unknown> = {
            ...(additional_match_metadata ?? {}),
            [match_key]: match_value,
        };

        const findOrCreateResponse = await vecturaiApiCall<VecturaiFindOrCreateThreadResponse>({
            accessToken,
            method: HttpMethod.POST,
            path: '/threads/find-or-create',
            body: {
                match_metadata: matchMetadata,
                ...(workspace_id ? { workspace_id } : {}),
                ...(title ? { title } : {}),
                ...(task_thread_type ? { task_thread_type } : {}),
                ...(task_thread_params ? { task_thread_params } : {}),
            },
        });
        const thread = findOrCreateResponse.body;

        const runResult = await vecturaiCommon.runThreadAndAwait({
            accessToken,
            threadId: thread.thread_id,
            message,
            file,
            assistantId: assistant_id,
        });

        return { thread_id: thread.thread_id, created: thread.created, ...runResult };
    },
});
