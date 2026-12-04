import { useId } from "react";
import logoMark from "../assets/logo-mark.png";
import logoFull from "../assets/logo-full.png";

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

// Styled brand wordmark matching the main logo:
// italic cyan-blue "EMAIL" + rocket dart arrow + orange "SENDER" with arrow cutout through R
export function BrandWordmark({ height = 34, className = "" }) {
    const uid = useId().replace(/:/g, "");
    const width = Math.round(height * (410 / 64));
    return (
        <svg
            className={`brand-wordmark ${className}`.trim()}
            viewBox="0 0 410 64"
            width={width}
            height={height}
            role="img"
            aria-label="Email Sender"
            style={{ display: "block", maxWidth: "100%", height: "auto" }}
        >
            <defs>
                <linearGradient id={`${uid}-blue`} x1="0%" y1="0%" x2="0%" y2="100%">
                    <stop offset="0%" stopColor="#1de2ff" />
                    <stop offset="48%" stopColor="#147dff" />
                    <stop offset="100%" stopColor="#003d9e" />
                </linearGradient>
                <linearGradient id={`${uid}-dart-top`} x1="0%" y1="0%" x2="100%" y2="100%">
                    <stop offset="0%" stopColor="#2be6ff" />
                    <stop offset="100%" stopColor="#0a66ff" />
                </linearGradient>
                <linearGradient id={`${uid}-orange`} x1="0%" y1="0%" x2="0%" y2="100%">
                    <stop offset="0%" stopColor="#ffb800" />
                    <stop offset="50%" stopColor="#ff6b00" />
                    <stop offset="100%" stopColor="#d93800" />
                </linearGradient>
                {/* Speed-notch cutouts on EMAIL */}
                <mask id={`${uid}-email-mask`}>
                    <rect x="0" y="0" width="410" height="64" fill="#ffffff" />
                    <polygon points="4,22 22,25 14,30 2,28" fill="#000000" />
                    <polygon points="0,37 18,39 11,44 0,43" fill="#000000" />
                    <polygon points="105,36 124,33 116,41 101,42" fill="#000000" />
                </mask>
                {/* Rocket-arrow cutout slicing horizontally through the R in SENDER */}
                <mask id={`${uid}-sender-mask`}>
                    <rect x="0" y="0" width="410" height="64" fill="#ffffff" />
                    <path
                        d="M342,35 L378,30 L375,23 L396,31.5 L373,43 L376,36 L341,40 Z"
                        fill="#000000"
                    />
                </mask>
            </defs>

            {/* EMAIL */}
            <g mask={`url(#${uid}-email-mask)`}>
                <text
                    x="14"
                    y="50"
                    transform="skewX(-12)"
                    fontFamily="'Plus Jakarta Sans','IBM Plex Sans','Segoe UI',system-ui,sans-serif"
                    fontWeight="900"
                    fontSize="47"
                    letterSpacing="1.5"
                    fill={`url(#${uid}-blue)`}
                >
                    EMAIL
                </text>
            </g>

            {/* Center rocket / paper-plane dart between EMAIL and SENDER */}
            <g transform="translate(173, 18)">
                <polygon points="0,4 22,12 6,15" fill={`url(#${uid}-dart-top)`} />
                <polygon points="6,15 22,12 1,24 8,16" fill="#003d9e" />
                <polygon points="3,12 14,12.5 6,15.5" fill="#7ff2ff" opacity="0.7" />
            </g>

            {/* SENDER with rocket-arrow cutout in R */}
            <g mask={`url(#${uid}-sender-mask)`}>
                <text
                    x="206"
                    y="50"
                    transform="skewX(-12)"
                    fontFamily="'Plus Jakarta Sans','IBM Plex Sans','Segoe UI',system-ui,sans-serif"
                    fontWeight="900"
                    fontSize="47"
                    letterSpacing="1.2"
                    fill={`url(#${uid}-orange)`}
                >
                    SENDER
                </text>
            </g>
        </svg>
    );
}

export function Brand({ size = 30 }) {
    return (
        <span className="row" style={{ gap: 9, alignItems: "center" }}>
            <LogoMark size={size} />
            <BrandWordmark height={Math.max(18, Math.round(size * 0.72))} />
        </span>
    );
}
