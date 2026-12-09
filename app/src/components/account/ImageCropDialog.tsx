"use client";

import { useRef, useState, type ChangeEvent, type SyntheticEvent } from "react";
import ReactCrop, { centerCrop, convertToPixelCrop, makeAspectCrop, type Crop, type PixelCrop } from "react-image-crop";
import "react-image-crop/dist/ReactCrop.css";
import { ImageIcon } from "lucide-react";
import { Button } from "@sorteios/ui/components/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@sorteios/ui/components/dialog";
import { FieldMessage } from "@sorteios/ui/components/field-message";
import { PRIMARY_BUTTON, SECONDARY_BUTTON } from "@/components/account/styles";

const OUTPUT_SIZE = 512;
const OUTPUT_QUALITY = 0.9;
const CROP_WIDTH_PERCENT = 90;

const READ_ERROR = "Não deu para abrir essa imagem. Escolha uma foto em JPG, PNG ou WEBP.";
const CROP_ERROR = "Não deu para recortar a foto. Tente com outra imagem.";

interface ImageCropDialogProps {
    open: boolean;
    onOpenChange: (open: boolean) => void;
    onImageCropped: (image: Blob) => void;
    title: string;
    description: string;
}

function squareCrop(width: number, height: number): Crop {
    const crop = makeAspectCrop({ unit: "%", width: CROP_WIDTH_PERCENT }, 1, width, height);

    return centerCrop(crop, width, height);
}

function canvasToBlob(canvas: HTMLCanvasElement): Promise<Blob | null> {
    return new Promise((resolve) => canvas.toBlob(resolve, "image/jpeg", OUTPUT_QUALITY));
}

/** Desenha só a parte escolhida, em quadrado de até 512 px: a api ainda confere e padroniza o tamanho. */
async function cropToBlob(image: HTMLImageElement, crop: PixelCrop): Promise<Blob | null> {
    const scaleX = image.naturalWidth / image.width;
    const scaleY = image.naturalHeight / image.height;
    const sourceWidth = crop.width * scaleX;
    const sourceHeight = crop.height * scaleY;
    const side = Math.min(OUTPUT_SIZE, sourceWidth, sourceHeight);

    const canvas = document.createElement("canvas");
    canvas.width = side;
    canvas.height = side;

    const context = canvas.getContext("2d");

    if (!context) {
        return null;
    }

    context.imageSmoothingQuality = "high";
    context.drawImage(image, crop.x * scaleX, crop.y * scaleY, sourceWidth, sourceHeight, 0, 0, side, side);

    return canvasToBlob(canvas);
}

/** Escolher a foto, ajustar o recorte redondo e devolver o quadrado já cortado. */
export function ImageCropDialog({ open, onOpenChange, onImageCropped, title, description }: ImageCropDialogProps) {
    const [source, setSource] = useState("");
    const [crop, setCrop] = useState<Crop>();
    const [finished, setFinished] = useState<PixelCrop>();
    const [error, setError] = useState("");
    const imageRef = useRef<HTMLImageElement>(null);
    const inputRef = useRef<HTMLInputElement>(null);

    function reset() {
        URL.revokeObjectURL(source);
        setSource("");
        setCrop(undefined);
        setFinished(undefined);
        setError("");
    }

    function close() {
        reset();
        onOpenChange(false);
    }

    function pickFile(event: ChangeEvent<HTMLInputElement>) {
        const file = event.target.files?.[0];

        event.target.value = "";

        if (!file) {
            return;
        }

        reset();
        setSource(URL.createObjectURL(file));
    }

    function imageLoaded(event: SyntheticEvent<HTMLImageElement>) {
        const { width, height } = event.currentTarget;
        const initial = squareCrop(width, height);

        setCrop(initial);
        setFinished(convertToPixelCrop(initial, width, height));
    }

    async function save() {
        const image = imageRef.current;

        if (!image || !finished) {
            return;
        }

        const blob = await cropToBlob(image, finished);

        if (!blob) {
            setError(CROP_ERROR);

            return;
        }

        onImageCropped(blob);
        close();
    }

    return (
        <Dialog
            open={open}
            onOpenChange={close}
        >
            <DialogContent className="max-h-dvh overflow-y-auto rounded-[1.6rem] sm:max-w-md">
                <DialogHeader>
                    <DialogTitle className="font-display text-2xl font-extrabold">{title}</DialogTitle>

                    <DialogDescription>{description}</DialogDescription>
                </DialogHeader>

                <input
                    ref={inputRef}
                    type="file"
                    accept="image/*"
                    aria-label="Escolher imagem"
                    onChange={pickFile}
                    className="hidden"
                />

                {source && (
                    <div className="flex justify-center overflow-hidden rounded-[1rem] bg-ink/5">
                        <ReactCrop
                            crop={crop}
                            aspect={1}
                            circularCrop
                            onChange={(_, percentCrop) => setCrop(percentCrop)}
                            onComplete={setFinished}
                        >
                            <img
                                ref={imageRef}
                                src={source}
                                alt="Imagem para recortar"
                                onLoad={imageLoaded}
                                onError={() => setError(READ_ERROR)}
                                className="max-h-[50dvh] object-contain"
                            />
                        </ReactCrop>
                    </div>
                )}

                <FieldMessage message={error} />

                <Button
                    type="button"
                    variant="outline"
                    onClick={() => inputRef.current?.click()}
                    className={SECONDARY_BUTTON}
                >
                    <ImageIcon />
                    {source ? "Trocar imagem" : "Escolher imagem"}
                </Button>

                <DialogFooter>
                    <Button
                        type="button"
                        disabled={!finished}
                        onClick={save}
                        className={PRIMARY_BUTTON}
                    >
                        Usar esta foto
                    </Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    );
}
