export interface SyncPlayerPayload {
    team_id: string
    number: number
    full_name: string
}

export interface SyncedPlayer {
    id: string
    team_id: string
    first_name: string
    last_name: string
    number: number
}