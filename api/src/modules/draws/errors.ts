import { ConflictError, NotFoundError } from "@/core/errors";

export class ResultNotReadyError extends ConflictError {
    constructor() {
        super("result_not_ready", "O sorteio ainda não aconteceu. O resultado aparece assim que a sala for sorteada.");
    }
}

export class NotInDrawError extends NotFoundError {
    constructor() {
        super("not_in_draw", "Você não participou desse sorteio.");
    }
}
