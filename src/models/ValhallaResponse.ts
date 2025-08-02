
import ValhallaTrip from "./ValhallaTrip";

interface ValhallaResponse {
  trip: ValhallaTrip;
  error_code?: number;
  error?: string;
}

export default ValhallaResponse;