import logoMark from "../assets/logo-mark.png";
import logoFull from "../assets/logo-full.png";
import logoWordmark from "../assets/logo-wordmark.png";

export function LogoMark({ size = 32, className = "" }) {
    return (
        <img
            src={logoMark}
            width={size}
            height={size}
            alt="Email Sender"
            className={className}
            draggable="false"
            style={{ objectFit: "contain", display: "block" }}
        />
    );
}

export function LogoFull({ width = 150, className = "" }) {
    return (
        <img
            src={logoFull}
            style={{ width, height: "auto", display: "block" }}
            alt="Email Sender"
            className={className}
            draggable="false"
        />
    );
}

// Exact wordmark cropped directly from logo-full.png (matches Login page)
export function BrandWordmark({ height = 30, className = "" }) {
    return (
        <img
            src={logoWordmark}
            alt="Email Sender"
            className={`brand-wordmark ${className}`.trim()}
            draggable="false"
            style={{
                height,
                width: "auto",
                maxWidth: "100%",
                objectFit: "contain",
                display: "block"
            }}
        />
    );
}

export function Brand({ size = 30 }) {
    return (
        <span className="row" style={{ gap: 9, alignItems: "center" }}>
            <LogoMark size={size} />
            <BrandWordmark height={Math.max(18, Math.round(size * 0.66))} />
        </span>
    );
}
