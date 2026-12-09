import { InvalidInputError } from "@/core/errors";

export class InvalidImageError extends InvalidInputError {
    constructor() {
        super("invalid_image", { file: "Envie uma foto em JPG, PNG, WebP ou HEIC." }, "Esse arquivo não é uma foto aceita.");
    }
}

export class ImageTooLargeError extends InvalidInputError {
    constructor() {
        super("image_too_large", { file: "A foto passa de 5 MB." }, "A foto é grande demais. Envie uma de até 5 MB.");
    }
}
