
import { RoadClass } from "../models/Road";

class DistanceUtils {

  static getWarningDistance = (roadClass: RoadClass): number => {
    switch (roadClass) {
      case 'motorway':
        // 4km
        return 4000;
      case 'trunk':
      case 'primary':
        // 2km
        return 2000;
      default:
        // 500m
        return 500;
    }
  };
}

export default DistanceUtils;