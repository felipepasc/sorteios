import { Suspense } from "react";
import { EntrarForm } from "@/app/(auth)/entrar/EntrarForm";

export default function Page() {
    return (
        <Suspense>
            <EntrarForm />
        </Suspense>
    );
}
