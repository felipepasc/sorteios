import Link from "next/link";
import { PRIMARY_BUTTON } from "@/components/account/styles";
import { GiftCard } from "@/components/brand/GiftCard";
import { Logo } from "@/components/brand/Logo";
import { StripedBackground } from "@/components/brand/StripedBackground";

export default function NotFound() {
    return (
        <StripedBackground>
            <main className="mx-auto flex min-h-dvh max-w-xl flex-col gap-6 px-4 py-8">
                <Link
                    href="/"
                    className="inline-flex h-11 items-center self-start"
                >
                    <Logo />
                </Link>

                <h1 className="font-display text-5xl font-extrabold leading-none">Esse presente não está aqui</h1>

                <GiftCard className="flex flex-col gap-4">
                    <p>A página que você procura não existe ou mudou de lugar. Confira o endereço ou volte para o começo.</p>

                    <Link
                        href="/"
                        className={`${PRIMARY_BUTTON} inline-flex items-center justify-center`}
                    >
                        Voltar ao início
                    </Link>
                </GiftCard>
            </main>
        </StripedBackground>
    );
}
