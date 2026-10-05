// The MRT network as the sim sees it: stations, lines, and which district each station serves.
import type { MrtNetwork } from '../../shared/types';

export class MrtModel {
  readonly net: MrtNetwork;
  private readonly stationDistrict = new Map<string, string | null>();
  private readonly districtStation = new Map<string, string>();
  readonly linesAt = new Map<string, string[]>();

  constructor(net: MrtNetwork) {
    this.net = net;
    for (const s of net.stations) {
      this.stationDistrict.set(s.id, s.district);
      if (s.district) this.districtStation.set(s.district, s.id);
      this.linesAt.set(s.id, []);
    }
    for (const line of net.lines)
      for (const stop of line.stops) this.linesAt.get(stop)?.push(line.id);
  }

  stationOf(district: string): string | undefined {
    return this.districtStation.get(district);
  }

  districtOf(station: string): string | null {
    return this.stationDistrict.get(station) ?? null;
  }

  line(id: string) {
    return this.net.lines.find((l) => l.id === id);
  }

  station(id: string) {
    return this.net.stations.find((s) => s.id === id);
  }

  isInterchange(station: string): boolean {
    return (this.linesAt.get(station)?.length ?? 0) > 1;
  }
}
