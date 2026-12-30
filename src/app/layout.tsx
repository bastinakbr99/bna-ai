import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "BNA AI — All-in-One Cloud AI Hub",
  description:
    "BNA AI oleh Bastin Ni'am Akbar: Chatbot LLM, Audio to Text, Text to Audio, Translate Multi Language, Image to Text, Text to Image, Auto Caption, dan Chat with PDF.",
};

const themeScript = `
(function() {
  try {
    var saved = localStorage.getItem('bna-ai-theme');
    var isDark = saved ? saved === 'dark' : true;
    document.documentElement.classList.toggle('dark', isDark);
  } catch (e) {}
})();
`;

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="id" className="dark" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
      </head>
      <body className="min-h-screen font-sans antialiased selection:bg-sky-500/30 selection:text-sky-700 dark:selection:text-sky-200">
        {children}
      </body>
    </html>
  );
}
