import React, { useEffect, useState } from "react";
import { getSyncCardThemes } from "../../../services/api";

// Module-level cache (avoids repeated requests once loaded)
let cachedCataloguePromise = null;

const fetchSyncThemesOnce = () => {
    if (!cachedCataloguePromise) {
        cachedCataloguePromise = getSyncCardThemes()
            .then(data => data || null)
            .catch(() => null);
    }
    return cachedCataloguePromise;
};

// Sync card theme status below OTP Studio's Theme picker (accent swatch, version, and deprecation notice)
export default function SyncThemeBadge({ themeId }) {
    const [catalogue, setCatalogue] = useState(null);

    useEffect(() => {
        let active = true;
        fetchSyncThemesOnce().then(data => {
            if (active && data) setCatalogue(data);
        });
        return () => {
            active = false;
        };
    }, []);

    if (!catalogue?.themes?.length) return null;

    const cleanId = String(themeId || "modern").toLowerCase();
    const matched =
        catalogue.themes.find(t => t.id === cleanId) ||
        catalogue.themes.find(t => t.id === (catalogue.defaultThemeId || "modern"));

    if (!matched) return null;

    const isFallback = matched.id !== cleanId;
    const isDeprecated = matched.status === "deprecated";

    return (
        <div
            style={{
                display: "inline-flex",
                alignItems: "center",
                gap: "6px",
                marginTop: "6px",
                padding: "4px 9px",
                borderRadius: "999px",
                fontSize: "11.5px",
                lineHeight: 1.2,
                background: isDeprecated ? "rgba(245, 158, 11, 0.14)" : "rgba(99, 102, 241, 0.1)",
                border: `1px solid ${isDeprecated ? "rgba(245, 158, 11, 0.4)" : "rgba(99, 102, 241, 0.25)"}`,
                color: "inherit"
            }}
            title={`Sync Card Theme: ${matched.label} (v${matched.version}, ${matched.layoutVariant})`}
        >
            <span
                style={{
                    width: "8px",
                    height: "8px",
                    borderRadius: "50%",
                    background: matched.accentColor || "#6366f1",
                    display: "inline-block",
                    flexShrink: 0
                }}
            />
            <span>
                Sync card: <b>{matched.label}</b> · v{matched.version}
                {isFallback ? " (default fallback)" : ""}
                {isDeprecated ? " · Deprecated" : ""}
            </span>
        </div>
    );
}
