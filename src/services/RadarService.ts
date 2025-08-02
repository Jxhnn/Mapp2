
import Radar from '../models/Radar';

import radarsFR from '@/assets/radars-FR.json';


class RadarService {
  
  static loadRadars = async (): Promise<Radar[]> => {
    return radarsFR;
  }
};

export default RadarService;