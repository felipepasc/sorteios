"use client";

import { useEffect } from "react";
import { startJwtAutoRefresh } from "@/lib/auth-jwt";

/** Liga a renovação automática do JWT uma vez por carregamento de página. */
export function AuthJwtBootstrap() {
    useEffect(() => {
        startJwtAutoRefresh();
    }, []);

    return null;
}
