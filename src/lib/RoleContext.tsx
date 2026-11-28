import { createContext, useContext } from "react";
import { Role } from "./roles";
export const RoleCtx = createContext<{ role: Role; setRole: (r: Role) => void }>({ role: "Visitor", setRole: () => {} });
export const useRole = () => useContext(RoleCtx);
