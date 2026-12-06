import React, { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import Icon from "../../../components/Icons";

const EXPORT_SIZE = 512;
const STAGE_SIZE = 280;

// WhatsApp-style interactive 1:1 Logo Cropper (drag, pinch/wheel zoom, rotate, fill/fit)
export default function LogoCropModal({ file, onCancel, onApply }) {
    const [imgUrl, setImgUrl] = useState("");
    const [nat, setNat] = useState({ w: 0, h: 0 });
    const [mode, setMode] = useState("fill"); // "fill" (cover, WhatsApp default) | "fit" (contain, no cut)
    const [zoom, setZoom] = useState(1);
    const [rot, setRot] = useState(0); // 0, 90, 180, 270
    const [offset, setOffset] = useState({ x: 0, y: 0 });
    const [exporting, setExporting] = useState(false);

    const imgRef = useRef(null);
    const stageRef = useRef(null);
    const dragRef = useRef(null);
    const pinchRef = useRef(null);

    useEffect(() => {
        if (!file) return;
        const url = URL.createObjectURL(file);
        setImgUrl(url);
        setNat({ w: 0, h: 0 });
        setMode("fill");
        setZoom(1);
        setRot(0);
        setOffset({ x: 0, y: 0 });
        return () => URL.revokeObjectURL(url);
    }, [file]);

    // Lock body scroll while cropper is open
    useEffect(() => {
        if (!file) return;
        const prev = document.body.style.overflow;
        document.body.style.overflow = "hidden";
        const onKey = e => {
            if (e.key === "Escape") onCancel?.();
        };
        window.addEventListener("keydown", onKey);
        return () => {
            document.body.style.overflow = prev;
            window.removeEventListener("keydown", onKey);
        };
    }, [file, onCancel]);

    if (!file) return null;

    // Effective natural dimensions after rotation
    const rotated = rot % 180 !== 0;
    const effW = rotated ? nat.h : nat.w;
    const effH = rotated ? nat.w : nat.h;

    // Base scale so image fills (cover) or fits (contain) the STAGE_SIZE square at zoom=1
    const baseScale =
        effW > 0 && effH > 0
            ? mode === "fill"
                ? Math.max(STAGE_SIZE / effW, STAGE_SIZE / effH)
                : Math.min(STAGE_SIZE / effW, STAGE_SIZE / effH)
            : 1;

    const totalScale = baseScale * zoom;
    const dispW = effW * totalScale;
    const dispH = effH * totalScale;

    const clampOffset = (nx, ny, nextScale = totalScale, nextMode = mode) => {
        if (!effW || !effH) return { x: 0, y: 0 };
        const dw = effW * nextScale;
        const dh = effH * nextScale;
        if (nextMode === "fill") {
            const maxX = Math.max(0, (dw - STAGE_SIZE) / 2);
            const maxY = Math.max(0, (dh - STAGE_SIZE) / 2);
            return {
                x: Math.max(-maxX, Math.min(maxX, nx)),
                y: Math.max(-maxY, Math.min(maxY, ny))
            };
        }
        // Fit mode: allow panning inside stage with generous bounds
        const maxX = Math.max(STAGE_SIZE * 0.45, Math.abs(dw - STAGE_SIZE) / 2);
        const maxY = Math.max(STAGE_SIZE * 0.45, Math.abs(dh - STAGE_SIZE) / 2);
        return {
            x: Math.max(-maxX, Math.min(maxX, nx)),
            y: Math.max(-maxY, Math.min(maxY, ny))
        };
    };

    const updateZoom = nextZ => {
        const clampedZ = Math.max(1, Math.min(3.5, Number(nextZ)));
        setZoom(clampedZ);
        setOffset(cur => clampOffset(cur.x, cur.y, baseScale * clampedZ, mode));
    };

    const switchMode = nextMode => {
        setMode(nextMode);
        setZoom(1);
        setOffset({ x: 0, y: 0 });
    };

    const handleRotate = () => {
        setRot(r => (r + 90) % 360);
        setOffset({ x: 0, y: 0 });
    };

    const handleReset = () => {
        setMode("fill");
        setZoom(1);
        setRot(0);
        setOffset({ x: 0, y: 0 });
    };

    // Mouse / Pointer drag
    const onPointerDown = e => {
        if (e.pointerType === "touch") return; // touch handled below for pinch-zoom
        e.preventDefault();
        e.currentTarget.setPointerCapture?.(e.pointerId);
        dragRef.current = {
            startX: e.clientX,
            startY: e.clientY,
            origX: offset.x,
            origY: offset.y
        };
    };

    const onPointerMove = e => {
        if (!dragRef.current) return;
        const dx = e.clientX - dragRef.current.startX;
        const dy = e.clientY - dragRef.current.startY;
        setOffset(clampOffset(dragRef.current.origX + dx, dragRef.current.origY + dy));
    };

    const onPointerUp = () => {
        dragRef.current = null;
    };

    // Touch pan + 2-finger pinch zoom
    const onTouchStart = e => {
        if (e.touches.length === 1) {
            const t = e.touches[0];
            dragRef.current = {
                startX: t.clientX,
                startY: t.clientY,
                origX: offset.x,
                origY: offset.y
            };
            pinchRef.current = null;
        } else if (e.touches.length === 2) {
            const [a, b] = [e.touches[0], e.touches[1]];
            const dist = Math.hypot(b.clientX - a.clientX, b.clientY - a.clientY);
            pinchRef.current = { dist, startZoom: zoom };
            dragRef.current = null;
        }
    };

    const onTouchMove = e => {
        if (e.touches.length === 1 && dragRef.current) {
            const t = e.touches[0];
            const dx = t.clientX - dragRef.current.startX;
            const dy = t.clientY - dragRef.current.startY;
            setOffset(clampOffset(dragRef.current.origX + dx, dragRef.current.origY + dy));
        } else if (e.touches.length === 2 && pinchRef.current) {
            const [a, b] = [e.touches[0], e.touches[1]];
            const dist = Math.hypot(b.clientX - a.clientX, b.clientY - a.clientY);
            if (pinchRef.current.dist > 0) {
                const factor = dist / pinchRef.current.dist;
                updateZoom(pinchRef.current.startZoom * factor);
            }
        }
    };

    const onTouchEnd = () => {
        dragRef.current = null;
        pinchRef.current = null;
    };

    const onWheel = e => {
        e.preventDefault();
        const delta = e.deltaY < 0 ? 0.12 : -0.12;
        updateZoom(zoom + delta);
    };

    // Export pixel-exact 512x512 square PNG matching the exact crop viewport
    const handleApply = async () => {
        const img = imgRef.current;
        if (!img || !nat.w || !nat.h) return;
        setExporting(true);
        try {
            const canvas = document.createElement("canvas");
            canvas.width = EXPORT_SIZE;
            canvas.height = EXPORT_SIZE;
            const ctx = canvas.getContext("2d");
            ctx.imageSmoothingEnabled = true;
            ctx.imageSmoothingQuality = "high";

            // In Fit mode fill subtle white background so transparent/wide logos never look cut
            if (mode === "fit") {
                ctx.fillStyle = "#ffffff";
                ctx.fillRect(0, 0, EXPORT_SIZE, EXPORT_SIZE);
            }

            const ratio = EXPORT_SIZE / STAGE_SIZE;
            ctx.save();
            ctx.translate(
                EXPORT_SIZE / 2 + offset.x * ratio,
                EXPORT_SIZE / 2 + offset.y * ratio
            );
            ctx.rotate((rot * Math.PI) / 180);
            ctx.scale(totalScale * ratio, totalScale * ratio);
            ctx.drawImage(img, -nat.w / 2, -nat.h / 2, nat.w, nat.h);
            ctx.restore();

            const blob = await new Promise(resolve =>
                canvas.toBlob(b => resolve(b), "image/png", 0.96)
            );
            if (!blob) throw new Error("Could not crop image");

            const baseName = (file.name || "logo").replace(/\.[^.]+$/, "");
            const croppedFile = new File([blob], `${baseName}-logo.png`, {
                type: "image/png",
                lastModified: Date.now()
            });
            onApply?.(croppedFile);
        } catch {
            // Fallback to original file if canvas fails
            onApply?.(file);
        } finally {
            setExporting(false);
        }
    };

    // Shared CSS transform for both stage and mini previews
    const imgTransform = `translate(-50%, -50%) translate(${offset.x}px, ${offset.y}px) rotate(${rot}deg) scale(${totalScale})`;

    const previewScale = 44 / STAGE_SIZE;
    const miniTransform = `translate(-50%, -50%) translate(${offset.x * previewScale}px, ${offset.y * previewScale}px) rotate(${rot}deg) scale(${totalScale * previewScale})`;

    return createPortal(
        <div className="lcrop-backdrop" role="dialog" aria-modal="true" aria-label="Crop company logo">
            <div className="lcrop-card">
                <header className="lcrop-head">
                    <div>
                        <h3>Crop &amp; Align Logo</h3>
                        <p>Drag to position · Pinch or slide to zoom</p>
                    </div>
                    <button
                        type="button"
                        className="lcrop-icon-btn"
                        onClick={onCancel}
                        aria-label="Close cropper"
                    >
                        <Icon name="x" size={18} />
                    </button>
                </header>

                <div className="lcrop-stage-wrap">
                    <div
                        ref={stageRef}
                        className={`lcrop-stage ${mode === "fit" ? "is-fit" : ""}`}
                        style={{ width: STAGE_SIZE, height: STAGE_SIZE }}
                        onPointerDown={onPointerDown}
                        onPointerMove={onPointerMove}
                        onPointerUp={onPointerUp}
                        onPointerCancel={onPointerUp}
                        onTouchStart={onTouchStart}
                        onTouchMove={onTouchMove}
                        onTouchEnd={onTouchEnd}
                        onWheel={onWheel}
                    >
                        {imgUrl && (
                            <img
                                ref={imgRef}
                                src={imgUrl}
                                alt="Crop preview"
                                draggable={false}
                                className="lcrop-img"
                                style={{
                                    width: nat.w || "auto",
                                    height: nat.h || "auto",
                                    transform: imgTransform
                                }}
                                onLoad={e => {
                                    const el = e.currentTarget;
                                    setNat({ w: el.naturalWidth, h: el.naturalHeight });
                                    setOffset({ x: 0, y: 0 });
                                }}
                            />
                        )}
                        {/* WhatsApp-style rule-of-thirds grid + circle avatar guide */}
                        <div className="lcrop-grid" aria-hidden="true">
                            <span className="lcrop-corner tl" />
                            <span className="lcrop-corner tr" />
                            <span className="lcrop-corner bl" />
                            <span className="lcrop-corner br" />
                            <span className="lcrop-circle-guide" />
                        </div>
                    </div>
                </div>

                {/* Controls */}
                <div className="lcrop-controls">
                    <div className="lcrop-zoom-row">
                        <button
                            type="button"
                            className="lcrop-mini-btn"
                            onClick={() => updateZoom(zoom - 0.15)}
                            aria-label="Zoom out"
                        >
                            −
                        </button>
                        <input
                            type="range"
                            min="1"
                            max="3.5"
                            step="0.02"
                            value={zoom}
                            onChange={e => updateZoom(e.target.value)}
                            aria-label="Zoom level"
                        />
                        <button
                            type="button"
                            className="lcrop-mini-btn"
                            onClick={() => updateZoom(zoom + 0.15)}
                            aria-label="Zoom in"
                        >
                            +
                        </button>
                    </div>

                    <div className="lcrop-tool-row">
                        <div className="lcrop-seg">
                            <button
                                type="button"
                                className={mode === "fill" ? "active" : ""}
                                onClick={() => switchMode("fill")}
                            >
                                Fill Square
                            </button>
                            <button
                                type="button"
                                className={mode === "fit" ? "active" : ""}
                                onClick={() => switchMode("fit")}
                            >
                                Fit Whole Logo
                            </button>
                        </div>
                        <div className="lcrop-actions-mini">
                            <button type="button" className="lcrop-chip" onClick={handleRotate}>
                                <Icon name="refresh" size={13} /> Rotate
                            </button>
                            <button type="button" className="lcrop-chip" onClick={handleReset}>
                                Reset
                            </button>
                        </div>
                    </div>
                </div>

                {/* Live preview of exact square & circle output */}
                <footer className="lcrop-foot">
                    <div className="lcrop-previews">
                        <div className="lcrop-prev-item">
                            <span className={`lcrop-prev-box sq ${mode === "fit" ? "is-fit" : ""}`}>
                                {imgUrl && nat.w > 0 && (
                                    <img
                                        src={imgUrl}
                                        alt=""
                                        style={{ width: nat.w, height: nat.h, transform: miniTransform }}
                                    />
                                )}
                            </span>
                            <small>Verify page</small>
                        </div>
                        <div className="lcrop-prev-item">
                            <span className={`lcrop-prev-box cir ${mode === "fit" ? "is-fit" : ""}`}>
                                {imgUrl && nat.w > 0 && (
                                    <img
                                        src={imgUrl}
                                        alt=""
                                        style={{ width: nat.w, height: nat.h, transform: miniTransform }}
                                    />
                                )}
                            </span>
                            <small>Sync chat</small>
                        </div>
                    </div>
                    <div className="lcrop-foot-btns">
                        <button type="button" className="btn btn-secondary btn-sm" onClick={onCancel}>
                            Cancel
                        </button>
                        <button
                            type="button"
                            className="btn btn-primary btn-sm"
                            disabled={exporting || !nat.w}
                            onClick={handleApply}
                        >
                            {exporting ? "Saving..." : "Apply Logo"}
                        </button>
                    </div>
                </footer>
            </div>
        </div>,
        document.body
    );
}
