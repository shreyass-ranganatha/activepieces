import { UserIdentityProvider } from '@activepieces/shared'
import { authenticationService } from '../../authentication/authentication.service'
import { FlagEntity } from '../../flags/flag.entity'
import { system } from '../../helper/system/system'
import { AppSystemProp } from '../../helper/system/system-props'
import { platformService } from '../../platform/platform.service'
import { databaseConnection } from '../database-connection'
import { DataSeed } from './data-seed'

const PROD_ADMIN_SEEDED_FLAG = 'PROD_ADMIN_SEEDED'
const log = system.globalLogger()

const alreadySeeded = async (): Promise<boolean> => {
    const flagRepo = databaseConnection().getRepository(FlagEntity)
    const flag = await flagRepo.findOneBy({ id: PROD_ADMIN_SEEDED_FLAG })
    return flag?.value === true
}

const seedProdAdmin = async (): Promise<void> => {
    const email = system.get(AppSystemProp.BOOTSTRAP_ADMIN_EMAIL)
    const password = system.get(AppSystemProp.BOOTSTRAP_ADMIN_PASSWORD)
    if (!email || !password) {
        return
    }
    if (await alreadySeeded()) {
        return
    }

    const response = await authenticationService(log).signUp({
        email,
        password,
        firstName: 'Admin',
        lastName: 'User',
        trackEvents: false,
        platformId: null,
        newsLetter: false,
        provider: UserIdentityProvider.EMAIL,
    })

    await platformService(log).createPlatformWithProject({
        identityId: response.id,
        name: 'VecturAI',
        invalidatePreviousTokens: true,
        isFirstPlatform: true,
        callerTokenVersion: undefined,
    })

    const flagRepo = databaseConnection().getRepository(FlagEntity)
    await flagRepo.save({
        id: PROD_ADMIN_SEEDED_FLAG,
        value: true,
    })

    log.info({ email }, '[prodAdminSeed#seedProdAdmin] Admin and platform created')
}

export const prodAdminSeed: DataSeed = {
    run: seedProdAdmin,
}
