import sharp from "sharp";

export interface Upload {
    filename: string;
    contentType: string;
    content: Buffer;
}

/** Foto de 800×600 (não quadrada, para provar o corte). */
export function makePhoto(): Promise<Upload> {
    return makePhotoOf(800, 600);
}

/** Foto lisa de qualquer tamanho: pesa poucos KB mesmo com milhões de pixels. */
export async function makePhotoOf(width: number, height: number): Promise<Upload> {
    const content = await sharp({
        create: {
            width,
            height,
            channels: 3,
            background: "#3366cc",
        },
    })
        .jpeg()
        .toBuffer();

    return {
        filename: "foto.jpg",
        contentType: "image/jpeg",
        content,
    };
}

export function makeTextFile(): Upload {
    return {
        filename: "nota.txt",
        contentType: "text/plain",
        content: Buffer.from("isto não é uma imagem"),
    };
}

export function makeHugeFile(bytes: number): Upload {
    return {
        filename: "enorme.jpg",
        contentType: "image/jpeg",
        content: Buffer.alloc(bytes),
    };
}

/** Corpo `multipart/form-data` com o campo `file`, no formato que o `app.inject` aceita. */
export function multipartOf(upload: Upload) {
    const boundary = "----sorteios-teste";
    const head = `--${boundary}\r\nContent-Disposition: form-data; name="file"; filename="${upload.filename}"\r\n`;
    const type = `Content-Type: ${upload.contentType}\r\n\r\n`;
    const tail = `\r\n--${boundary}--\r\n`;

    return {
        payload: Buffer.concat([Buffer.from(head + type), upload.content, Buffer.from(tail)]),
        headers: { "content-type": `multipart/form-data; boundary=${boundary}` },
    };
}
