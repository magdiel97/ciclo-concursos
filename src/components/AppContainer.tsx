"use client";

import React, { useState } from "react";
import AuthGate, { type AuthUser } from "./AuthGate";
import StudyWorkspace from "./StudyWorkspace";

interface AppContainerProps {
  initialUser: AuthUser | null;
}

export default function AppContainer({ initialUser }: AppContainerProps) {
  const [user, setUser] = useState<AuthUser | null>(initialUser);

  async function handleLogout() {
    await fetch("/api/auth/logout", { method: "POST" });
    setUser(null);
  }

  if (!user) {
    return <AuthGate onAuthenticated={(u) => setUser(u)} />;
  }

  return <StudyWorkspace user={user} onLogout={handleLogout} />;
}
