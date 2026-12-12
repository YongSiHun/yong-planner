import { createContext, useContext } from 'react';
import { light } from './palette';

export const ThemeContext = createContext(light);

// 현재 화면에 적용된 테마 반환.
export function useTheme() {
  return useContext(ThemeContext);
}
