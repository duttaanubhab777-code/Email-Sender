// Same per-flow details the backend puts in every OTP email (backend/src/services/otpTemplate.service.js),
// so the Template Studio preview matches the email that is really sent.

export const FLOW_META = {
    register: {
        badge: "🎉 New account",
        codeLabel: "Email verification code",
        note: "Didn't create an account? You can safely ignore this email."
    },
    login: {
        badge: "🔐 Sign-in",
        codeLabel: "Sign-in code",
        note: "Wasn't you? Someone may know your password. Change it as soon as you can."
    },
    reset: {
        badge: "🔑 Password reset",
        codeLabel: "Password reset code",
        note: "Didn't ask for a reset? Ignore this email and your password stays the same."
    },
    verify: {
        badge: "🛡️ Security check",
        codeLabel: "Security verification code",
        note: "Didn't start this action? Secure your account and contact support."
    }
};

export const FROM_NAME_OPTIONS = [
    { value: "{{companyName}} via Email Sender", hint: "Default · clear co-branding" },
    { value: "{{companyName}}", hint: "Looks like your own brand" },
    { value: "{{companyName}} Security", hint: "Great for login & reset" },
    { value: "{{companyName}} Team", hint: "Friendly, human" },
    { value: "{{companyName}} Verify", hint: "Short & purposeful" },
    { value: "{{companyName}} Accounts", hint: "Account notices" },
    { value: "{{companyName}} (No-Reply)", hint: "Clearly automated" },
    { value: "Email Sender", hint: "Neutral platform name" }
];
