import { Suspense } from "react";
import { NewPasswordForm } from "@/app/(auth)/nova-senha/NewPasswordForm";

export default function Page() {
    return (
        <Suspense>
            <NewPasswordForm />
        </Suspense>
    );
}
