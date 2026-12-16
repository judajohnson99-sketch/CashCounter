"use client";

import { useState } from "react";
import type { ApiResult } from "@/lib/api-client";

export interface FormState {
  pending: boolean;
  error: string | null;
  fields: Record<string, string>;
}

/** Small helper: runs an API call and maps errors to a message plus per-field errors. */
export function useApiForm() {
  const [state, setState] = useState<FormState>({ pending: false, error: null, fields: {} });
  async function run<T>(call: () => Promise<ApiResult<T>>): Promise<T | null> {
    setState({ pending: true, error: null, fields: {} });
    const res = await call();
    if (res.ok) {
      setState({ pending: false, error: null, fields: {} });
      return res.data;
    }
    const fields = res.error.details?.fields ?? {};
    setState({ pending: false, error: res.error.message, fields });
    return null;
  }
  return { state, run };
}
