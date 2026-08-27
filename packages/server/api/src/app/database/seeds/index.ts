import { devDataSeed } from './dev-seeds'
import { knowledgeBaseSeed } from './knowledge-base-seed'
import { prodAdminSeed } from './prod-admin-seed'
import { rolesSeed } from './role-seed'

export const databaseSeeds = {
    async run() {
        const seeds = [
            rolesSeed,
            devDataSeed,
            prodAdminSeed,
            knowledgeBaseSeed,
        ]
        for (const seed of seeds) {
            await seed.run()
        }
    },
}