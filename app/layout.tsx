import "@fontsource/fredoka/latin-600.css";
import "@fontsource/dm-sans/latin-500.css";
import "@fontsource/dm-sans/latin-800.css";
import "./style.css";
import "@fontsource/noto-sans-telugu/telugu-600.css";
import "@fontsource/noto-sans-bengali/bengali-600.css";
import "@fontsource/noto-sans-devanagari/devanagari-600.css";
import "@fontsource/noto-sans-gujarati/gujarati-600.css";
import "@fontsource/noto-sans-gurmukhi/gurmukhi-600.css";
import "@fontsource/noto-sans-kannada/kannada-600.css";
import "@fontsource/noto-sans-malayalam/malayalam-600.css";
import "@fontsource/noto-sans-oriya/oriya-600.css";
import "@fontsource/noto-sans-tamil/tamil-600.css";

export const metadata = { title: "Kal Se Pakka · Squats with Mummy", description: "A hands-free squat coach in ten Indian languages and English. Mummy counts your reps, roasts your excuses and listens when you need to stop." };

export default function Layout({children}: {children: React.ReactNode}) {
  return <html lang="en"><body>{children}</body></html>;
}
