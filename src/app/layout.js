import "./globals.css";

export const metadata = {
  title: { default: "LexiLoop — Vocabulary practice that sticks", template: "%s · LexiLoop" },
  description: "Short, focused vocabulary sessions with instant, AI-assisted feedback for B1–C1 learners.",
  applicationName: "LexiLoop",
};

export const viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#f6f7fb" },
    { media: "(prefers-color-scheme: dark)", color: "#0b0e1a" },
  ],
};

// Runs before first paint so the saved theme never flashes the wrong colours.
const themeScript = `(function(){try{var t=(JSON.parse(localStorage.getItem("lexiloop:v3")||"{}").prefs||{}).theme||"system";if(t==="system")t=matchMedia("(prefers-color-scheme: dark)").matches?"dark":"light";document.documentElement.dataset.theme=t}catch(e){document.documentElement.dataset.theme="light"}})()`;

export default function RootLayout({ children }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head><script dangerouslySetInnerHTML={{ __html: themeScript }} /></head>
      <body>{children}</body>
    </html>
  );
}
