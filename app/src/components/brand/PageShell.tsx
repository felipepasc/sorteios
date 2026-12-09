"use client";

import Link from "next/link";
import type { ReactNode } from "react";
import { ChevronLeft } from "lucide-react";
import type { Profile } from "@sorteios/common";
import { Logo } from "@/components/brand/Logo";
import { MemberAvatar } from "@/components/brand/MemberAvatar";
import { StripedBackground, type BrandVariant } from "@/components/brand/StripedBackground";
import { useApi } from "@/lib/swr";

interface PageShellProps {
    title: string | null;
    eyebrow?: ReactNode;
    back?: string;
    variant?: BrandVariant;
    children: ReactNode;
}

const TOUCH_TARGET = "inline-flex h-11 min-w-11 items-center justify-center rounded-full";

function AccountSlot() {
    const { data: profile, isLoading } = useApi<Profile>("/me");

    if (isLoading) {
        return <span className="size-11 animate-pulse rounded-full bg-white/20" />;
    }

    if (!profile) {
        return (
            <Link
                href="/entrar"
                className={`${TOUCH_TARGET} bg-white/15 px-4 text-sm font-bold`}
            >
                Entrar
            </Link>
        );
    }

    return (
        <Link
            href="/conta"
            aria-label="Minha conta"
            className={TOUCH_TARGET}
        >
            <MemberAvatar
                name={profile.name}
                avatarUrl={profile.avatarUrl}
            />
        </Link>
    );
}

/** Barra do topo (voltar, logo e conta) e o título da página sobre o fundo listrado. */
export function PageShell({ title, eyebrow, back, variant = "gift", children }: PageShellProps) {
    return (
        <StripedBackground variant={variant}>
            <header className="mx-auto flex max-w-xl items-center justify-between gap-2 px-4 pt-4">
                <div className="flex items-center gap-1">
                    {back && (
                        <Link
                            href={back}
                            aria-label="Voltar"
                            className={`${TOUCH_TARGET} bg-white/15`}
                        >
                            <ChevronLeft className="size-6" />
                        </Link>
                    )}

                    <Link
                        href="/"
                        className="inline-flex h-11 items-center"
                    >
                        <Logo />
                    </Link>
                </div>

                <AccountSlot />
            </header>

            <main className="mx-auto max-w-xl px-4 pb-12 pt-6">
                {eyebrow && <div className="mb-3">{eyebrow}</div>}

                {title === null ? (
                    <div className="mb-5 h-10 w-3/4 animate-pulse rounded-xl bg-white/20" />
                ) : (
                    <h1 className="mb-5 font-display text-4xl font-extrabold leading-none">{title}</h1>
                )}

                {children}
            </main>
        </StripedBackground>
    );
}
