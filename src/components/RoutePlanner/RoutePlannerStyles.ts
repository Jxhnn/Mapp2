
import { StyleSheet } from "react-native";
import { PickerSearchStyle } from "react-native-ui-lib";

const RoutePlannerStyles = StyleSheet.create({
  pickerContainer: {
    flex: 1,
  },
  sortableListContainer:{
    paddingBottom: 20
  },
  searchInputStyle: {
    placeholderTextColor: 'lightgray',
    color: "#000",

  } as PickerSearchStyle,
  routePlanner: {
		width: '90%',
		marginHorizontal: '5%',
        maxHeight: '80%'
	},
  header: {
		borderBottomWidth: 1,
		borderBottomColor: '#ddd',
	},
  row: {
		borderBottomWidth: StyleSheet.hairlineWidth,
		borderColor: '#eee',
		backgroundColor: 'white',
		flex: 1
	},
});

export default RoutePlannerStyles;