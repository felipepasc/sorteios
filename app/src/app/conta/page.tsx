"use client";

import { useState, type FormEvent, type ReactNode } from "react";
import { LogOut } from "lucide-react";
import type { Profile } from "@sorteios/common";
import { Button } from "@sorteios/ui/components/button";
import { FieldMessage } from "@sorteios/ui/components/field-message";
import { Skeleton } from "@sorteios/ui/components/skeleton";
import { AvatarPicker } from "@/components/account/AvatarPicker";
import { DeleteAccount } from "@/components/account/DeleteAccount";
import { PasskeyList } from "@/components/account/PasskeyList";
import { PasswordForm } from "@/components/account/PasswordForm";
import { SessionList } from "@/components/account/SessionList";
import { PRIMARY_BUTTON, SECONDARY_BUTTON } from "@/components/account/styles";
import { TextField } from "@/components/account/TextField";
import { GiftCard } from "@/components/brand/GiftCard";
import { LoadFailed } from "@/components/brand/LoadFailed";
import { PageShell } from "@/components/brand/PageShell";
import { patchApi } from "@/lib/api";
import { parseApiError } from "@/lib/api-error";
import { authClient } from "@/lib/auth-client";
import { clearJwtState } from "@/lib/auth-jwt";
import { useProfile } from "@/lib/utils/account";
import { clearReturnTo } from "@/lib/utils/return-to";

function Section({ title, children }: { title: string; children: ReactNode }) {
    return (
        <GiftCard className="flex flex-col gap-4">
            <h2 className="font-display text-2xl font-extrabold leading-none">{title}</h2>

            {children}
        </GiftCard>
    );
}

function ProfileSection({ profile, onChange }: { profile: Profile; onChange: (profile: Profile) => void }) {
    const [name, setName] = useState(profile.name);
    const [busy, setBusy] = useState(false);
    const [nameError, setNameError] = useState("");
    const [saved, setSaved] = useState(false);

    async function save(event: FormEvent) {
        event.preventDefault();
        setBusy(true);
        setNameError("");
        setSaved(false);

        try {
            onChange(await patchApi<Profile>("/me", { name: name.trim() }));
            setSaved(true);
        } catch (err) {
            const parsed = parseApiError(err, "Não deu para salvar agora. Tente de novo.");
            setNameError(parsed.fields.name ?? parsed.message);
        } finally {
            setBusy(false);
        }
    }

    const unchanged = name.trim() === profile.name;

    return (
        <Section title="Seu perfil">
            <AvatarPicker
                profile={profile}
                onChange={onChange}
            />

            <form
                onSubmit={save}
                className="flex flex-col gap-4"
            >
                <TextField
                    label="Nome"
                    name="name"
                    autoComplete="name"
                    maxLength={60}
                    required
                    error={nameError}
                    value={name}
                    onChange={(event) => setName(event.target.value)}
                />

                <TextField
                    label="E-mail"
                    name="email"
                    value={profile.email}
                    readOnly
                />

                {saved && <p className="font-medium text-pine">Nome salvo.</p>}

                <Button
                    type="submit"
                    disabled={busy || unchanged}
                    className={PRIMARY_BUTTON}
                >
                    Salvar
                </Button>
            </form>
        </Section>
    );
}

function SignOutButton() {
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState("");

    async function signOut() {
        setBusy(true);
        setError("");

        const result = await authClient.signOut();

        if (result.error) {
            setError("Não deu para sair agora. Tente de novo.");
            setBusy(false);

            return;
        }

        clearJwtState();
        clearReturnTo();
        window.location.assign("/");
    }

    return (
        <div className="flex flex-col gap-2">
            <FieldMessage message={error} />

            <Button
                type="button"
                variant="outline"
                disabled={busy}
                onClick={signOut}
                className={SECONDARY_BUTTON}
            >
                <LogOut />
                Sair
            </Button>
        </div>
    );
}

function AccountSkeleton() {
    return (
        <div className="flex flex-col gap-4">
            <Skeleton className="h-72 w-full rounded-[1.6rem] bg-white/20" />
            <Skeleton className="h-56 w-full rounded-[1.6rem] bg-white/20" />
        </div>
    );
}

export default function Page() {
    const { profile, error, mutate } = useProfile();

    return (
        <PageShell
            title="Minha conta"
            back="/sorteios"
        >
            {!profile && !error && <AccountSkeleton />}

            {error && (
                <LoadFailed
                    message={error.message}
                    onRetry={() => void mutate()}
                />
            )}

            {profile && (
                <div className="flex flex-col gap-4">
                    <ProfileSection
                        key={profile.id}
                        profile={profile}
                        onChange={(next) => mutate(next, { revalidate: false })}
                    />

                    <Section title="Senha">
                        <PasswordForm
                            email={profile.email}
                            hasPassword={profile.hasPassword}
                        />
                    </Section>

                    <Section title="Passkeys">
                        <PasskeyList />
                    </Section>

                    <Section title="Aparelhos conectados">
                        <SessionList />
                    </Section>

                    <Section title="Sair e apagar">
                        <SignOutButton />
                        <DeleteAccount />
                    </Section>
                </div>
            )}
        </PageShell>
    );
}
