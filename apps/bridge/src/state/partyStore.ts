import crypto from 'node:crypto';
import { EventEmitter } from 'node:events';
import type {
  BridgeStatusPayload,
  PartySyncEvent,
  PokemonInstance,
  SyncSource,
} from '@rr41/shared';

export interface PartyStoreEvents {
  partyChanged: [PartySyncEvent];
  statusChanged: [BridgeStatusPayload];
}

export class PartyStore extends EventEmitter<PartyStoreEvents> {
  private lastEvent: PartySyncEvent | null = null;
  private lastChecksum: string | null = null;
  private connectedClients = 0;
  private watcherEnabled = false;
  private saveFilePath: string | null = null;
  private lastError: string | null = null;

  public computePartyChecksum(party: PokemonInstance[]): string {
    const canonical = JSON.stringify(party);
    return crypto.createHash('sha256').update(canonical).digest('hex').slice(0, 16);
  }

  public getLastEvent(): PartySyncEvent | null {
    return this.lastEvent;
  }

  public getStatus(): BridgeStatusPayload {
    return {
      watcherEnabled: this.watcherEnabled,
      saveFilePath: this.saveFilePath,
      connectedClients: this.connectedClients,
      lastSyncAt: this.lastEvent?.timestamp ?? null,
      lastSource: this.lastEvent?.source ?? null,
      lastError: this.lastError,
    };
  }

  public setWatcherState(enabled: boolean, saveFilePath: string | null): void {
    this.watcherEnabled = enabled;
    this.saveFilePath = saveFilePath;
    this.emit('statusChanged', this.getStatus());
  }

  public setConnectedClients(count: number): void {
    this.connectedClients = count;
    this.emit('statusChanged', this.getStatus());
  }

  public setLastError(message: string | null): void {
    this.lastError = message;
    this.emit('statusChanged', this.getStatus());
  }

  /**
   * Atualiza o estado da party. Emite `partyChanged` apenas quando houver diff real
   * no conteúdo da party (ou quando forceBroadcast = true).
   */
  public updateParty(
    party: PokemonInstance[],
    source: SyncSource,
    meta?: PartySyncEvent['meta'],
    forceBroadcast = false,
  ): { changed: boolean; event: PartySyncEvent } {
    const normalizedParty = party.slice(0, 6).map((mon, idx) => ({
      ...mon,
      slot: idx,
    }));

    const checksum = this.computePartyChecksum(normalizedParty);
    const changed = forceBroadcast || checksum !== this.lastChecksum;

    const event: PartySyncEvent = {
      timestamp: new Date().toISOString(),
      source,
      party: normalizedParty,
      meta: {
        ...meta,
        checksum,
      },
    };

    if (changed) {
      this.lastChecksum = checksum;
      this.lastEvent = event;
      this.lastError = null;
      this.emit('partyChanged', event);
      this.emit('statusChanged', this.getStatus());
    }

    return { changed, event };
  }
}
