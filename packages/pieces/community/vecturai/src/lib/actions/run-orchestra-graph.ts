import { createAction, Property } from '@activepieces/pieces-framework';
import { HttpMethod } from '@activepieces/pieces-common';
import { vecturaiAuth } from '../auth';
import { vecturaiApiCall, vecturaiCommon, VecturaiThread } from '../common/client';
import { runOrchestraGraphActionOutputSchema } from '../output-schemas';

export const createAThreadRun = createAction({
    auth: vecturaiAuth,
    name: 'create_a_thread_run',
    displayName: 'Create a Thread Run',
    description:
        "Creates a new run in a given Thread ID (or starts a Thread when no Thread ID is provided) and waits for the run to finish, returning its final output",
    classification: 'WRITE',
    audience: 'both',
    aiMetadata: {
        description:
            "Runs the VecturAI Orchestra agent graph with a user message and polls until the run reaches a terminal status (success/error/timeout/interrupted) before returning the graph's final output. Starts a new thread automatically when no thread_id is given, or continues an existing conversation when one is. An optional file can be attached alongside the message. Fails the step if the run errors, backend-times-out, or doesn't reach a terminal status within the poll budget - it never silently returns a partial/in-progress result. Not idempotent: each call advances the conversation, so retries can duplicate turns.",
        idempotent: false,
    },
    outputSchema: runOrchestraGraphActionOutputSchema,
    props: {
        workspace_id: Property.ShortText({
            displayName: 'Workspace ID',
            description:
                'Workspace to scope this run to. Leave blank to use no workspace scope.',
            required: false,
        }),
        thread_id: Property.ShortText({
            displayName: 'Thread ID',
            description:
                'Existing conversation thread to continue. Leave blank to start a new conversation (a new thread is created automatically).',
            required: false,
        }),
        message: Property.LongText({
            displayName: 'Message',
            description: 'The human message to send to the assistant.',
            required: true,
        }),
        file: Property.File({
            displayName: 'File Attachment',
            description:
                'Optional file to send along with the message. Spreadsheets (.xlsx/.csv), Word documents (.docx), PowerPoint (.pptx), plain text, and JSON are read and given to the assistant as text; PDFs and images are sent natively for the assistant to read directly.',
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
        const { workspace_id, thread_id, message, assistant_id, file } =
            context.propsValue;
        const accessToken = context.auth.access_token;

        let resolvedThreadId = thread_id;
        if (!resolvedThreadId) {
            const threadResponse = await vecturaiApiCall<VecturaiThread>({
                accessToken,
                method: HttpMethod.POST,
                path: '/threads',
                body: {
                    metadata: workspace_id ? { workspace_id } : {},
                },
            });
            resolvedThreadId = threadResponse.body.thread_id;
        }

        const runResult = await vecturaiCommon.runThreadAndAwait({
            accessToken,
            threadId: resolvedThreadId,
            message,
            file,
            assistantId: assistant_id,
        });

        return { thread_id: resolvedThreadId, ...runResult };
    },
});
