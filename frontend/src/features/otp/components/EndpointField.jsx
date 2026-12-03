import Icon from "../../../components/Icons";
import { CopyButton } from "../../../components/ui/Bits";

// OTP Server Endpoint — এখন ফিক্সড (এডিট করা যাবে না), শুধু Copy করা যাবে
export default function EndpointField({ endpoint }) {
    return (
        <div className="otp-endpoint-box">
            <div className="otp-endpoint-label">
                <Icon name="lock" size={13} />
                <span>OTP Server Endpoint URL</span>
                <span className="otp-endpoint-pill">Fixed</span>
            </div>
            <div className="otp-endpoint-val">
                <code className="mono truncate" title={endpoint}>
                    {endpoint}
                </code>
                <CopyButton text={endpoint} label="Copy" successMsg="Endpoint copied" />
            </div>
        </div>
    );
}
