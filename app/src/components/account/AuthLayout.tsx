import Link from "next/link";
import type { ReactNode } from "react";
import { GiftCard } from "@/components/brand/GiftCard";
import { Logo } from "@/components/brand/Logo";
import { StripedBackground } from "@/components/brand/StripedBackground";

interface AuthLayoutProps {
    title: string;
    subtitle?: string;
    children: ReactNode;
}

/** O cartão branco de entrada sobre o fundo listrado. */
export function AuthLayout({ title, subtitle, children }: AuthLayoutProps) {
    return (
        <StripedBackground>
            <div className="mx-auto flex min-h-dvh max-w-md flex-col gap-6 px-4 py-6">
                <Link
                    href="/"
                    className="inline-flex h-11 items-center self-start"
                >
                    <Logo />
                </Link>

                <GiftCard className="animate-screen-in rounded-[1.6rem] p-6">
                    <h1 className="font-display text-4xl font-extrabold leading-none">{title}</h1>

                    {subtitle && <p className="mt-2 text-faded">{subtitle}</p>}

                    <div className="mt-6 flex flex-col gap-4">{children}</div>
                </GiftCard>
            </div>
        </StripedBackground>
    );
}
