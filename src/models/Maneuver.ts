
interface Maneuver {
  instruction: string;
  verbal_post_transition_instruction: string;
  verbal_transition_alert_instruction: string;
  type: number;
  distance: number;
  time: number;
  begin_shape_index: number;
  end_shape_index: number;
}

export default Maneuver;