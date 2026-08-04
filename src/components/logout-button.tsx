"use client";

import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { apiPost } from "@/lib/api-client";

export function LogoutButton() {
  const router = useRouter();
  async function onLogout() {
    await apiPost("/api/auth/logout");
    router.push("/login");
    router.refresh();
  }
  return (
    <Button variant="ghost" size="sm" onClick={onLogout}>
      Sign out
    </Button>
  );
}
