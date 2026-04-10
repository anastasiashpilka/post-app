declare module 'react-native-slider-color-picker' {
  import { ImageSourcePropType, StyleProp, ViewStyle } from 'react-native';

  interface SliderPickerProps {
    oldColor: string;
    trackImage: ImageSourcePropType;
    thumbImage?: ImageSourcePropType;
    onValueChange?: (value: number) => void;
    onSlidingComplete?: (value: number) => void;
    style?: StyleProp<ViewStyle>;
    disabled?: boolean;
  }

  export const SliderHuePicker: React.FC<SliderPickerProps>;
  export const SliderSaturationPicker: React.FC<SliderPickerProps>;
  export const SliderValuePicker: React.FC<SliderPickerProps>;
}