// Domain verification: ready-to-paste code for each supported stack.
// Users do not need to create a separate file; they only need to paste the code once into their project
// to serve the token at the /.well-known/sync-verify.txt URL.

export const VERIFY_PATH = "/.well-known/sync-verify.txt";

// OtpStudio language ID → verification stack ID.
export const LANG_TO_STACK = {
    node: "node",
    bun: "node",
    next: "next",
    nuxt: "nuxt",
    fastify: "fastify",
    react: "static",
    fastapi: "fastapi",
    flask: "flask",
    django: "django",
    php: "php",
    wordpress: "wordpress",
    go: "go",
    curl: "static"
};

export const VERIFY_STACK_GROUPS = [
    { id: "js", label: "JavaScript", items: ["node", "next", "next_pages", "nuxt", "fastify"] },
    { id: "py", label: "Python", items: ["flask", "flask_wsgi", "fastapi", "django"] },
    { id: "php", label: "PHP", items: ["php", "wordpress", "laravel"] },
    { id: "more", label: "Other", items: ["go", "java", "csharp", "ruby", "nginx"] },
    { id: "nocode", label: "No backend", items: ["static"] }
];

// Double-quoted string literal (JS / Python / Go / Java / C# / Ruby)
const dq = s => JSON.stringify(String(s));
// Single-quote escape for PHP / Nginx
const sq = s => String(s).replace(/\\/g, "\\\\").replace(/'/g, "\\'");

export function buildVerifyStacks({ token, domain } = {}) {
    const T = token || "YOUR_VERIFY_TOKEN";
    const D = domain || "yourdomain.com";

    const stacks = {
        node: {
            label: "Node / Express",
            icon: "node",
            lang: "js",
            file: "app.js  (or server.js)",
            where: "Open your main server file (the one with const app = express()). Paste this above your other routes, then restart the server.",
            code: `// Email Sender / Sync domain verification
app.get("/.well-known/sync-verify.txt", (req, res) => {
  res.type("text/plain").send(${dq(T)});
});`
        },
        next: {
            label: "Next.js (App Router)",
            icon: "next",
            lang: "js",
            file: "app/.well-known/sync-verify.txt/route.js",
            where: "Create this file inside your app/ folder (folders included), paste the code, save, and redeploy.",
            code: `// app/.well-known/sync-verify.txt/route.js
export const dynamic = "force-static";

export function GET() {
  return new Response(${dq(T)}, {
    headers: { "Content-Type": "text/plain; charset=utf-8" }
  });
}`
        },
        next_pages: {
            label: "Next.js (Pages Router)",
            icon: "next",
            lang: "text",
            file: "public/.well-known/sync-verify.txt",
            where: "Create a folder named .well-known inside your project's public/ folder, create sync-verify.txt inside it, paste ONLY the token below, save, and redeploy.",
            code: T,
            isFile: true
        },
        nuxt: {
            label: "Nuxt.js",
            icon: "nuxt",
            lang: "js",
            file: "server/middleware/sync-verify.ts",
            where: "Create this file inside your Nuxt project's server/middleware folder and paste the code. Then restart or redeploy.",
            code: `// server/middleware/sync-verify.ts
export default defineEventHandler((event) => {
  if (event.path.split("?")[0] === "/.well-known/sync-verify.txt") {
    setHeader(event, "content-type", "text/plain; charset=utf-8");
    return ${dq(T)};
  }
});`
        },
        fastify: {
            label: "Fastify",
            icon: "fastify",
            lang: "js",
            file: "server.js  (or app.js)",
            where: "Paste this next to your other routes (after const fastify = Fastify()), then restart the server.",
            code: `// Email Sender / Sync domain verification
fastify.get("/.well-known/sync-verify.txt", async (request, reply) => {
  return reply.type("text/plain").send(${dq(T)});
});`
        },
        flask: {
            label: "Flask (app.py)",
            icon: "flask",
            lang: "python",
            file: "app.py",
            where: "Open your app.py file (where app = Flask(__name__) is written). Paste this above app.run(), save, and restart your server.",
            code: `from flask import Response

# Email Sender / Sync domain verification
@app.route("/.well-known/sync-verify.txt")
def sync_verify():
    return Response(${dq(T)}, mimetype="text/plain")`
        },
        flask_wsgi: {
            label: "Flask / PythonAnywhere (WSGI)",
            icon: "flask",
            lang: "python",
            file: "/var/www/<username>_pythonanywhere_com_wsgi.py",
            where: "In PythonAnywhere, open the Web tab and click your WSGI configuration file link. Paste these lines at the very bottom (after application = ...), click Save, then press the green Reload button.",
            code: `# Paste at the bottom of your WSGI file (after application = ...)
@application.route("/.well-known/sync-verify.txt")
def sync_verify():
    return ${dq(T)}, 200, {"Content-Type": "text/plain"}`
        },
        fastapi: {
            label: "FastAPI",
            icon: "fastapi",
            lang: "python",
            file: "main.py  (your main FastAPI file)",
            where: "Paste this in the file where app = FastAPI() is created, then restart uvicorn.",
            code: `from fastapi.responses import PlainTextResponse

# Email Sender / Sync domain verification
@app.get("/.well-known/sync-verify.txt", response_class=PlainTextResponse)
def sync_verify():
    return ${dq(T)}`
        },
        django: {
            label: "Django",
            icon: "django",
            lang: "python",
            file: "views.py + urls.py",
            where: "Two small pastes: the function goes in any views.py, and the path() line goes into the urlpatterns list in your project's main urls.py. Then restart.",
            code: `# 1) views.py
from django.http import HttpResponse

def sync_verify(request):
    return HttpResponse(${dq(T)}, content_type="text/plain")

# 2) urls.py  (inside urlpatterns = [ ... ])
from . import views
path(".well-known/sync-verify.txt", views.sync_verify),`
        },
        php: {
            label: "PHP (index.php Router)",
            icon: "php",
            lang: "php",
            file: "index.php  (very top)",
            where: "Only if all URLs on your site route through index.php. Paste right after the opening <?php. On normal Apache/cPanel PHP hosting without a router, pick Static / cPanel instead.",
            code: `<?php
// Email Sender / Sync domain verification
if (parse_url($_SERVER['REQUEST_URI'], PHP_URL_PATH) === '/.well-known/sync-verify.txt') {
    header('Content-Type: text/plain; charset=utf-8');
    echo '${sq(T)}';
    exit;
}`
        },
        wordpress: {
            label: "WordPress",
            icon: "wordpress",
            lang: "php",
            file: "Appearance → Theme File Editor → functions.php",
            where: "WordPress admin → Appearance → Theme File Editor → functions.php. Paste at the very bottom and click Update File. A snippets plugin (e.g. WPCode) works too.",
            code: `// Email Sender / Sync domain verification
add_action('init', function () {
    $path = parse_url($_SERVER['REQUEST_URI'] ?? '', PHP_URL_PATH);
    if ($path === '/.well-known/sync-verify.txt') {
        header('Content-Type: text/plain; charset=utf-8');
        echo '${sq(T)}';
        exit;
    }
});`
        },
        laravel: {
            label: "Laravel",
            icon: "php",
            lang: "php",
            file: "routes/web.php",
            where: "Open routes/web.php and paste this at the bottom. Then run php artisan route:clear if routes are cached.",
            code: `use Illuminate\\Support\\Facades\\Route;

// Email Sender / Sync domain verification
Route::get('/.well-known/sync-verify.txt', function () {
    return response('${sq(T)}', 200)->header('Content-Type', 'text/plain');
});`
        },
        go: {
            label: "Go",
            icon: "go",
            lang: "go",
            file: "main.go",
            where: "Paste the handler with your other routes in main(), then rebuild and restart your server.",
            code: `// Email Sender / Sync domain verification
http.HandleFunc("/.well-known/sync-verify.txt", func(w http.ResponseWriter, r *http.Request) {
    w.Header().Set("Content-Type", "text/plain; charset=utf-8")
    w.Write([]byte(${dq(T)}))
})`
        },
        java: {
            label: "Java Spring Boot",
            icon: "java",
            lang: "java",
            file: "SyncVerifyController.java",
            where: "Create this class next to your other controllers (same package as your @SpringBootApplication or below it) and restart the app.",
            code: `import org.springframework.http.MediaType;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
public class SyncVerifyController {
    // Email Sender / Sync domain verification
    @GetMapping(value = "/.well-known/sync-verify.txt", produces = MediaType.TEXT_PLAIN_VALUE)
    public String verify() {
        return ${dq(T)};
    }
}`
        },
        csharp: {
            label: "ASP.NET Core",
            icon: "csharp",
            lang: "csharp",
            file: "Program.cs",
            where: "Paste this in Program.cs after var app = builder.Build(); and before app.Run();, then redeploy.",
            code: `// Email Sender / Sync domain verification
app.MapGet("/.well-known/sync-verify.txt", () =>
    Results.Text(${dq(T)}, "text/plain"));`
        },
        ruby: {
            label: "Ruby on Rails",
            icon: "ruby",
            lang: "ruby",
            file: "config/routes.rb",
            where: "Paste inside Rails.application.routes.draw do ... end in config/routes.rb, then restart the server.",
            code: `# Email Sender / Sync domain verification
get "/.well-known/sync-verify.txt", to: proc {
  [200, { "Content-Type" => "text/plain" }, [${dq(T)}]]
}`
        },
        nginx: {
            label: "Nginx (VPS)",
            icon: "curl",
            lang: "bash",
            file: "/etc/nginx/sites-available/your-site",
            where: "Paste inside your HTTPS server { ... } block, then run: sudo nginx -t && sudo systemctl reload nginx",
            code: `# Email Sender / Sync domain verification
location = /.well-known/sync-verify.txt {
    default_type text/plain;
    return 200 '${sq(T)}';
}`
        },
        static: {
            label: "Static / cPanel / Vercel / Netlify / React",
            icon: "globe",
            lang: "text",
            file: ".well-known/sync-verify.txt",
            where: "Only for static sites, cPanel / shared hosting, Vercel, Netlify, GitHub Pages, React or Vite builds. Create a folder named .well-known in your site's public root (public_html, or the public/ folder of Vite / React / Next), create a file named sync-verify.txt inside it, paste the text below as the ONLY content, save, and redeploy.",
            code: T,
            isFile: true
        }
    };

    return { stacks, domain: D };
}

export function getVerifyStack(stacks, id) {
    return stacks[id] || stacks.node;
}
