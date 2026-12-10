import Splash from "./ui/Splash";

// Full-screen loader; now uses the animated Splash component.
export default function Spinner({ text }) {
    return <Splash text={text} />;
}
