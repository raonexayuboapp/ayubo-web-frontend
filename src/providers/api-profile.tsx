"use client";
import { createContext, useContext } from "react";
const Mobile = createContext(false);
export function ApiProfile({
  value,
  children,
}: {
  value: boolean;
  children: React.ReactNode;
}) {
  return <Mobile.Provider value={value}>{children}</Mobile.Provider>;
}
export const useMobileApi = () => useContext(Mobile);
