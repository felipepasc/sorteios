import Link from "next/link";
import { GiftCard } from "@/components/brand/GiftCard";
import { Logo } from "@/components/brand/Logo";
import { StripedBackground } from "@/components/brand/StripedBackground";
import { HeroReveal } from "@/components/reveal/HeroReveal";

const BUTTON = "inline-flex h-12 items-center justify-center rounded-[1rem] px-6 text-base font-bold";

const STEPS = [
    {
        title: "Crie a sala",
        text: "Escolha amigo secreto, inimigo secreto ou sorteio, e marque o dia e a hora.",
    },
    {
        title: "Mande o link",
        text: "Cada pessoa entra pelo link, no celular mesmo. Sem planilha e sem papelzinho.",
    },
    {
        title: "Abra na hora",
        text: "No horário marcado o sorteio acontece sozinho e cada um abre o seu presente.",
    },
];

function TopBar() {
    return (
        <header className="mx-auto flex max-w-5xl items-center justify-between px-4 pt-4">
            <Logo />

            <Link
                href="/entrar"
                className="inline-flex h-11 items-center justify-center rounded-full bg-white/15 px-4 text-sm font-bold"
            >
                Entrar
            </Link>
        </header>
    );
}

function Hero() {
    return (
        <section className="mx-auto grid max-w-5xl items-center gap-8 px-4 pb-10 pt-8 lg:grid-cols-2 lg:gap-12 lg:pt-14">
            <div className="flex flex-col gap-5">
                <h1 className="font-display text-5xl font-extrabold leading-none lg:text-7xl">Amigo secreto sem confusão</h1>

                <p className="max-w-md text-lg leading-relaxed text-white/90">
                    Crie a sala, mande o link e a gente sorteia na hora marcada. Cada um descobre quem tirou abrindo o próprio presente.
                </p>

                <div className="flex flex-col gap-3 sm:flex-row">
                    <Link
                        href="/criar-conta"
                        className={`${BUTTON} bg-cranberry text-white hover:bg-cranberry/90`}
                    >
                        Criar sorteio
                    </Link>

                    <Link
                        href="/entrar"
                        className={`${BUTTON} border-2 border-white/40 text-white hover:bg-white/10`}
                    >
                        Entrar
                    </Link>
                </div>
            </div>

            <HeroReveal />
        </section>
    );
}

function Steps() {
    return (
        <section
            aria-labelledby="how"
            className="mx-auto max-w-5xl px-4 pb-12"
        >
            <h2
                id="how"
                className="mb-5 font-display text-3xl font-extrabold leading-none"
            >
                Como funciona
            </h2>

            <ol className="grid gap-4 md:grid-cols-3">
                {STEPS.map((step, index) => (
                    <li key={step.title}>
                        <GiftCard className="flex h-full flex-col gap-2">
                            <span className="inline-flex size-10 items-center justify-center rounded-full bg-gold font-display text-xl font-extrabold text-[#3B2A00]">
                                {index + 1}
                            </span>

                            <h3 className="font-display text-2xl font-extrabold leading-none">{step.title}</h3>

                            <p className="text-faded">{step.text}</p>
                        </GiftCard>
                    </li>
                ))}
            </ol>
        </section>
    );
}

function Footer() {
    return (
        <footer className="mx-auto max-w-5xl px-4 pb-10 text-sm text-white/75">
            Sorteios é um projeto de portfólio. Feito para brincar de amigo secreto sem dor de cabeça.
        </footer>
    );
}

export default function Page() {
    return (
        <StripedBackground>
            <TopBar />

            <main>
                <Hero />

                <Steps />
            </main>

            <Footer />
        </StripedBackground>
    );
}
