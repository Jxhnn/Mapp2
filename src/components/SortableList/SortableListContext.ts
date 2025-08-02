import { createContext } from 'react';

import type { ViewProps, FlatListProps } from 'react-native';
import { SharedValue } from 'react-native-reanimated';
import { SortableListProps } from 'react-native-ui-lib';
import { Data, OrderChangeInfo, SortableListItemProps } from 'react-native-ui-lib/src/components/sortableList/types';
import { Dictionary } from 'react-native-ui-lib/src/typings/common';



export interface SortableListContextType<ItemT extends SortableListItemProps> {
	data: Data<ItemT>;
	itemsOrder: SharedValue<string[]>;
	lockedIds: SharedValue<Dictionary<boolean>>;
	onChange: (info: OrderChangeInfo) => void;
	itemSize: SharedValue<number>;
	horizontal?: FlatListProps<ItemT>['horizontal'];
	onItemLayout: ViewProps['onLayout'];
	enableHaptic?: boolean;
	scale?: number;
	itemProps?: SortableListProps<ItemT>['itemProps'];
}

// eslint-disable-next-line @typescript-eslint/ban-ts-comment
// @ts-ignore
const SortableListContext = createContext<SortableListContextType<SortableListItemProps>>({});

export default SortableListContext;