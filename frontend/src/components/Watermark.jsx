import badge from "../assets/logo-mark.png";

// A clean, in-flow footer credit at the bottom of the page; it stays visible without covering content or modals.
export default function Watermark() {
    return (
        <footer className="wm-wrap" aria-label="Creator credit">
            <div className="wm">
                <img src={badge} alt="" draggable="false" />
                <span>
                    Created by <b>Anubhab Dutta</b>
                </span>
            </div>
        </footer>
    );
}
