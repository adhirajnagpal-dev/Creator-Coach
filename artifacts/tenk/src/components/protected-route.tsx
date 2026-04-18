import { AppLayout } from "@/components/layout";
import { Route, Switch, useLocation } from "wouter";
import { useAuth } from "@/lib/auth";

export function ProtectedRoute({ component: Component, ...rest }: any) {
  const { isAuthenticated } = useAuth();
  const [, setLocation] = useLocation();

  if (!isAuthenticated) {
    setLocation("/login");
    return null;
  }

  return <Component {...rest} />;
}
