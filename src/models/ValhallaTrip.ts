
import TripSummary from "./TripSummary";
import ValhallaLeg from "./ValhallaLeg";

interface ValhallaTrip {
  legs: ValhallaLeg[];
  summary: TripSummary;
}

export default ValhallaTrip;