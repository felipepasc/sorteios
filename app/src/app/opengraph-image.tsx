import { ImageResponse } from "next/og";

export const alt = "Sorteios: amigo secreto sem confusão";

export const size = {
    width: 1200,
    height: 630,
};

export const contentType = "image/png";

const STRIPES = "repeating-linear-gradient(135deg, #0E4D3C 0px, #0E4D3C 26px, #11583F 26px, #11583F 52px)";

const PAGE_STYLE = {
    width: "100%",
    height: "100%",
    display: "flex",
    alignItems: "center",
    justifyContent: "space-between",
    padding: "0 90px",
    backgroundImage: STRIPES,
    color: "#FFFFFF",
} as const;

const TITLE_STYLE = {
    fontSize: 96,
    fontWeight: 800,
    lineHeight: 1.02,
    letterSpacing: -2,
} as const;

const SUBTITLE_STYLE = {
    marginTop: 26,
    fontSize: 36,
    lineHeight: 1.3,
    color: "#F2B134",
} as const;

const GIFT_PARTS = [
    { left: 20, right: 20, bottom: 0, height: 210, borderRadius: 22, background: "#D7263D" },
    { left: 140, width: 50, bottom: 0, height: 210, background: "#F2B134" },
    { left: 0, right: 0, top: 70, height: 84, borderRadius: 22, background: "#E8394E" },
    { left: 140, width: 50, top: 70, height: 84, background: "#F2B134" },
    { left: 70, top: 6, width: 90, height: 80, borderRadius: "50% 50% 10% 50%", border: "20px solid #F2B134" },
    { left: 170, top: 6, width: 90, height: 80, borderRadius: "50% 50% 50% 10%", border: "20px solid #F2B134" },
];

function Gift() {
    return (
        <div style={{ display: "flex", position: "relative", width: 330, height: 330 }}>
            {GIFT_PARTS.map((part, index) => (
                <div
                    key={index}
                    style={{ position: "absolute", ...part }}
                />
            ))}
        </div>
    );
}

export default function OpenGraphImage() {
    return new ImageResponse(
        (
            <div style={PAGE_STYLE}>
                <div style={{ display: "flex", flexDirection: "column", maxWidth: 650 }}>
                    <div style={TITLE_STYLE}>Amigo secreto sem confusão</div>

                    <div style={SUBTITLE_STYLE}>Crie a sala, mande o link e abra o presente na hora do sorteio.</div>
                </div>

                <Gift />
            </div>
        ),
        size,
    );
}
