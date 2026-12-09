import { ConflictError, ForbiddenError, InvalidInputError, NotFoundError } from "@/core/errors";

export class RoomNotFoundError extends NotFoundError {
    constructor() {
        super("room_not_found", "Sala não encontrada.");
    }
}

export class NotRoomOwnerError extends ForbiddenError {
    constructor() {
        super("not_room_owner", "Só quem criou a sala pode fazer isso.");
    }
}

export class RoomClosedError extends ConflictError {
    constructor() {
        super("room_closed", "Essa sala não aceita mais mudanças: o sorteio já aconteceu, falhou ou foi cancelado.");
    }
}

export class RoomFullError extends ConflictError {
    constructor() {
        super("room_full", "Essa sala já tem o máximo de 100 participantes.");
    }
}

export class WrongRoomPasswordError extends ForbiddenError {
    constructor() {
        super("wrong_room_password", "Senha da sala incorreta. Confira com quem te convidou.");
    }
}

export class DrawTooSoonError extends InvalidInputError {
    constructor() {
        super("draw_too_soon", { drawAt: "Escolha uma data pelo menos 5 minutos à frente." });
    }
}

export class DrawImpossibleError extends ConflictError {
    constructor() {
        super("draw_impossible", "Com essas restrições ninguém consegue sortear. Tire alguma restrição antes.");
    }
}

export class InvalidWinnersCountError extends InvalidInputError {
    constructor() {
        super("invalid_winners_count", { winnersCount: "Só sorteio de vencedores tem quantidade de vencedores." });
    }
}

export class ExclusionNotAllowedError extends ConflictError {
    constructor() {
        super("exclusion_not_allowed", "Restrição só vale para amigo ou inimigo secreto, e entre dois participantes diferentes.");
    }
}

export class MemberNotFoundError extends NotFoundError {
    constructor() {
        super("member_not_found", "Essa pessoa não está na sala.");
    }
}

export class WishlistDisabledError extends ConflictError {
    constructor() {
        super("wishlist_disabled", "Essa sala não tem lista de desejos.");
    }
}
