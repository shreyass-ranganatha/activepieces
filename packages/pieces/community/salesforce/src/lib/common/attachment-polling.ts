import { DedupeStrategy, HttpMethod, Polling } from '@activepieces/pieces-common';
import { AppConnectionValueForAuthProperty } from '@activepieces/pieces-framework';
import dayjs from 'dayjs';
import { querySalesforceApi } from './index';
import { salesforceAuth } from '../..';

export function createParentAttachmentPolling(
    parentObjectType: string
): Polling<AppConnectionValueForAuthProperty<typeof salesforceAuth>, Record<string, never>> {
    return {
        strategy: DedupeStrategy.TIMEBASED,
        items: async ({ auth, lastFetchEpochMS }) => {
            const isoDate = dayjs(lastFetchEpochMS).toISOString();

            const classicQuery = `
                SELECT FIELDS(ALL) FROM Attachment
                WHERE Parent.Type = '${parentObjectType}' AND SystemModstamp > ${isoDate}
                LIMIT 200
            `;
            const classicResponse = await querySalesforceApi<{ records: { SystemModstamp: string }[] }>(HttpMethod.GET, auth, classicQuery);
            const classicAttachments = classicResponse.body?.['records'] || [];

            const recentParentsQuery = `SELECT Id FROM ${parentObjectType} WHERE SystemModstamp > ${isoDate} LIMIT 200`;
            const recentParentsResponse = await querySalesforceApi<{ records: { Id: string }[] }>(HttpMethod.GET, auth, recentParentsQuery);
            const recentParentIds = recentParentsResponse.body?.['records'].map((p) => `'${p.Id}'`);

            let fileLinks: any[] = [];
            if (recentParentIds && recentParentIds.length > 0) {
                const filesQuery = `
                    SELECT FIELDS(ALL) FROM ContentDocumentLink
                    WHERE LinkedEntityId IN (${recentParentIds.join(',')}) AND SystemModstamp > ${isoDate}
                    LIMIT 200
                `;
                const filesResponse = await querySalesforceApi<{ records: { SystemModstamp: string }[] }>(HttpMethod.GET, auth, filesQuery);
                fileLinks = filesResponse.body?.['records'] || [];
            }

            const classicItems = classicAttachments.map((item: any) => ({
                epochMilliSeconds: dayjs(item.SystemModstamp).valueOf(),
                data: { ...item, attachment_type: 'Classic' },
            }));

            const fileItems = fileLinks.map((item: any) => ({
                epochMilliSeconds: dayjs(item.SystemModstamp).valueOf(),
                data: { ...item, attachment_type: 'File' },
            }));

            const allItems = [...classicItems, ...fileItems];
            return allItems.sort((a, b) => a.epochMilliSeconds - b.epochMilliSeconds);
        },
    };
}
