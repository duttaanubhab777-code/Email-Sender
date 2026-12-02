import badge from "../assets/logo-mark.png";

// পেজের নিচে সুন্দর in-flow ফুটার ক্রেডিট — কোনো লেখা বা মডালকে ঢাকে না, তবু সব পেজে পরিষ্কার দেখা যায়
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
