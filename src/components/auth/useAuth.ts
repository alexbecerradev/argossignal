import { useContext } from "react";

import { AuthContext, type AuthContextValue } from "@/components/auth/AuthProvider";

export function useAuth(): AuthContextValue {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error("AuthProvider is missing: wrap the app root, not individual components.");
  }
  return context;
}
