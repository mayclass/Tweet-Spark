import "./globals.css";

export const metadata = {
  title: "Tweet Spark",
  description: "Generate 2 tweet variants from your TXT reference file. Works in free mode without paid AI API.",
  applicationName: "Tweet Spark",
  keywords: ["tweet writer", "content writing", "social media", "free tweet generator"],
  openGraph: {
    title: "Tweet Spark",
    description: "Turn your reference tweets into two clean draft variants.",
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: "Tweet Spark",
    description: "Generate 2 tweet variants from your reference TXT file.",
  },
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
