import {GameDetails} from '../models/game-details'
import jwt from 'jsonwebtoken'
import {SyncPlayerPayload, SyncedPlayer} from '../models/sync-player'

export const getGameDetailsById = async (
    gameId: string,
): Promise<GameDetails> => {
    const managementApiUrl = process.env.MANAGEMENT_API_URL

    if (!managementApiUrl) {
        throw new Error('MANAGEMENT_API_URL is not configured')
    }

    const gameDetailsUrl = `${managementApiUrl}/games/${gameId}`

    console.log('Getting game details from Management API:', gameDetailsUrl)

    const response = await fetch(gameDetailsUrl)

    if (!response.ok) {
        const errorBody = await response.text()

        console.error('Management API game details error:', {
            status: response.status,
            statusText: response.statusText,
            body: errorBody,
            gameDetailsUrl,
        })

        throw new Error(
            `Error getting game details from Management API: ${response.status} ${errorBody}`,
        )
    }

    return response.json()
}

export const updateGameResult = async (
    gameId: string,
    homeScore: number,
    awayScore: number,
) => {
    const managementApiUrl = process.env.MANAGEMENT_API_URL
    const jwtSecret = process.env.JWT_SECRET

    if (!managementApiUrl) {
        throw new Error('MANAGEMENT_API_URL is not configured')
    }
    if (!jwtSecret) {
        throw new Error('JWT_SECRET is not configured')
    }

    const serviceToken = jwt.sign(
        {
            role: 'service',
            source: 'analytics-api',
        },
        jwtSecret,
        { expiresIn: '5m' },
    )

    const response = await fetch(
        `${managementApiUrl}/games/${gameId}/result`,
        {
            method: 'PATCH',
            headers: {
                'Content-Type': 'application/json',
                Authorization: `Bearer ${serviceToken}`,
            },
            body: JSON.stringify({
                home_score: homeScore,
                away_score: awayScore,
                status: 'completed',
            }),
        },
    )

    if (!response.ok) {
        const errorBody = await response.text()
        throw new Error(`Error updating game result: ${errorBody}`)
    }

    return response.json()
}

export const syncPlayersWithManagementApi = async (
    players: SyncPlayerPayload[]
) : Promise<SyncedPlayer []> => {
    const managementApiUrl = process.env.MANAGEMENT_API_URL

    if (!managementApiUrl) {
        throw new Error('MANAGEMENT_API_URL is not configured')
    }

    const response = await fetch(`${managementApiUrl}/players/sync`, {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json',
        },
        body: JSON.stringify({ players }),
    })

    if (!response.ok) {
        const errorBody = await response.text()
        throw new Error(`Error syncing players with Management API: ${errorBody}`)
    }

    return response.json()
}

export const updateGameDate = async (
    gameId: string,
    gameDate: string,
) => {
    const managementApiUrl = process.env.MANAGEMENT_API_URL
    const jwtSecret = process.env.JWT_SECRET

    if (!managementApiUrl) {
        throw new Error('MANAGEMENT_API_URL is not configured')
    }
    if (!jwtSecret) {
        throw new Error('JWT_SECRET is not configured')
    }

    const serviceToken = jwt.sign(
        {
            role: 'service',
            source: 'analytics-api',
        },
        jwtSecret,
        { expiresIn: '5m' },
    )

    const response = await fetch(
        `${managementApiUrl}/games/${gameId}/date`,
        {
            method: 'PATCH',
            headers: {
                'Content-Type': 'application/json',
                Authorization: `Bearer ${serviceToken}`,
            },
            body: JSON.stringify({
                date: gameDate,
            }),
        },
    )

    if (!response.ok) {
        const errorBody = await response.text()
        throw new Error(`Error updating game date: ${errorBody}`)
    }

    return response.json()
}