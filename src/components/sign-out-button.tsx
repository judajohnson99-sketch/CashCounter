"use client";

import { useRouter } from "next/navigation";
import { API_V1 } from "@/contracts/v1";
import { api } from "@/lib/api-client";

export function SignOutButton() {
  const router = useRouter();
  return (
    <button
      type="button"
      className="hover:underline"
      onClick={async () => {
        await api("POST", API_V1.logout);
        router.push("/");
        router.refresh();
      }}
    >
      Sign out
    </button>
  );
}
