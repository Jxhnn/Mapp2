
export type RoadClass = 'motorway' | 'trunk' | 'primary' | 'secondary' | 'tertiary' | 'residential' | 'unclassified' | 'service' | 'unknown';

export default interface Road {
  class: RoadClass;
  name?: string;
  maxspeed?: number;
}